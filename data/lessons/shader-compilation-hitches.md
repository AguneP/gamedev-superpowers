## Why compiling shaders on first draw causes 400 ms gameplay freezes

Every modern PC gamer knows the symptom: you walk around a corner, a new enemy fires a plasma bolt for the first time, and the game locks solid for half a second (`#StutterStruggle`). Replaying the exact same encounter two minutes later runs at a locked `120 fps`.

Here is the hardware math behind that hitch:

- At `60 fps`, your entire CPU + GPU budget is **`16.67 ms`** (`8.33 ms` at `120 fps`).
- Offline compilation only translates HLSL/GLSL into portable bytecode (**DXIL** or **SPIR-V**). Because NVIDIA Ada, AMD RDNA 3, Intel Xe, and Apple Silicon have completely different instruction sets (ISA), register files, and wave widths, the **graphics driver must compile bytecode into native GPU machine code at runtime** inside `vkCreateGraphicsPipelines` / `CreateGraphicsPipelineState`.
- Compiling **one** complex PBR or VFX Pipeline State Object (PSO) from cold bytecode takes **`15–120 ms`** on a desktop CPU core (and `200+ ms` on handhelds like Steam Deck or mobile drivers).
- Spawning one new boss with `4` unique material variants × (`Depth Prepass` + `Shadow` + `GBuffer` + `Transparent VFX`) triggers **`10–16` synchronous PSO builds** on the render thread — stalling the frame for **`250–600 ms`**!

---

## The hardware mental model: why PSOs explode combinatorially

In OpenGL and DirectX 11, you bound shaders and blend/depth states independently, hiding compilation hitches inside the driver until the first `Draw()` call (where the driver panicked, stalled, and compiled a hidden variant anyway).

Modern APIs (Vulkan, DX12, Metal) expose the hardware truth: modern GPUs do **not** have separate fixed-function blending or vertex-fetch silicon. The driver literally **inlines** color-blend math, render-target format conversion, MSAA sample export, and vertex unpacking *directly into the shader ISA*. Change one render-target format (`RGBA8` → `RGBA16F`) or enable `alphaBlend`, and the driver must recompile the whole pipeline!

```text
  Offline Build (Dev PC)                   Runtime (Player PC)
  ──────────────────────                   ───────────────────────────────────────
  HLSL / GLSL + #ifdefs                    SPIR-V / DXIL + Fixed-Function State
          │                                (Blend, Depth, MSAA, RT Formats, Layout)
          ▼                                                 │
  [DXC / glslang]                                           ▼
  Portable Bytecode                        [GPU Driver Backend Compiler]  ◄── 15–120 ms!
  (DXIL / SPIR-V)                          Register alloc + ISA scheduling
                                                            │
                                                            ▼
                                           Native GPU Machine Code (RDNA / Ada ISA)
                                           Cached on disk per (GPU + Driver Version)
```

Now multiply your shader feature flags: `12` boolean `#ifdef` keywords (`USE_NORMAL_MAP`, `USE_SKINNING`, `USE_FOG`, `USE_INSTANCING`, ...) × `4` render passes × `3` blend/MSAA states = `2¹² × 12 = 49,152` possible PSOs! You cannot precompile `49,152` pipelines on a loading screen — that would take **20 minutes**.

Eliminating hitches requires a **three-part strategy**:

1. **Prune permutations ruthlessly:** Replace compile-time `#ifdef` flags with dynamic uniform branches (modern GPUs execute uniform `if (flags & HAS_FOG)` at nearly **zero cost** because every thread in the warp takes the same path!) and bindless buffers. Shrink `50,000` theoretical PSOs down to **`300–2,000` actual PSOs**.
2. **Ship a recorded PSO manifest + prewarm on background threads:** During QA playthroughs, log every unique `PsoDesc` actually drawn into a compact manifest file shipped with the game. On launch (or title screen), compile every entry in parallel across worker threads into a persistent `VkPipelineCache` / `ID3D12PipelineLibrary`.
3. **Never block the render thread on a cache miss (async compile + fallback):** If an unrecorded PSO appears mid-gameplay, kick its compilation onto a low-priority background thread and immediately draw with a precompiled **uber-fallback PSO** (or skip non-essential particles for `2–3` frames) until the real PSO lands cleanly.

---

## Complete C++ non-blocking Async PSO Cache with Fallback

This self-contained C++20 `PsoCache` hashes canonical pipeline keys, serves ready PSOs lock-free on the hot render path (or via brief shared lock), dispatches misses asynchronously to a worker thread pool, and returns an instant precompiled fallback PSO so `renderFrame()` **never stalls**.

```cpp
#include <atomic>
#include <condition_variable>
#include <cstdint>
#include <functional>
#include <mutex>
#include <queue>
#include <shared_mutex>
#include <thread>
#include <unordered_map>
#include <vector>

// Canonical, tightly packed PSO key (every state that forces GPU ISA recompilation).
struct PsoDesc {
    uint64_t vertexShaderHash;
    uint64_t fragmentShaderHash;
    uint32_t renderTargetFormatsHash;
    uint16_t blendStateId;
    uint16_t depthRasterStateId;
    uint8_t  msaaSamples;
    uint8_t  vertexLayoutId;
    uint16_t pad = 0;

    bool operator==(const PsoDesc& o) const = default;
};

struct PsoDescHash {
    size_t operator()(const PsoDesc& d) const noexcept {
        uint64_t h = d.vertexShaderHash ^ (d.fragmentShaderHash * 0x9E3779B97F4A7C15ull);
        h ^= (uint64_t(d.renderTargetFormatsHash) << 32) | (uint64_t(d.blendStateId) << 16) | d.depthRasterStateId;
        h ^= (uint64_t(d.msaaSamples) << 8) | d.vertexLayoutId;
        h ^= h >> 33;
        h *= 0xff51afd7ed558ccdull;
        h ^= h >> 33;
        return static_cast<size_t>(h);
    }
};

using NativePipeline = void*; // VkPipeline or ID3D12PipelineState*

// Provided by your RHI backend (thread-safe when using external VkPipelineCache / D3D12 device).
NativePipeline compileNativePso(const PsoDesc& desc);

class AsyncPsoCache {
public:
    explicit AsyncPsoCache(NativePipeline fallbackPso, size_t workerThreads = 2)
        : fallbackPso_(fallbackPso) {
        for (size_t i = 0; i < workerThreads; ++i) {
            workers_.emplace_back([this] { workerLoop(); });
        }
    }

    ~AsyncPsoCache() {
        {
            std::lock_guard<std::mutex> lock(queueMutex_);
            stopping_ = true;
        }
        queueCv_.notify_all();
        for (auto& t : workers_) t.join();
    }

    // Call during boot/loading screen with all manifest PSOs recorded in QA.
    void prewarmBatch(const std::vector<PsoDesc>& manifest) {
        for (const auto& desc : manifest) {
            enqueueIfMissing(desc);
        }
    }

    // Hot render-thread lookup: NEVER blocks waiting for the GPU driver compiler!
    NativePipeline getOrFallback(const PsoDesc& desc) {
        {
            std::shared_lock<std::shared_mutex> readLock(mapMutex_);
            auto it = table_.find(desc);
            if (it != table_.end()) {
                NativePipeline ready = it->second->handle.load(std::memory_order_acquire);
                return ready ? ready : fallbackPso_;
            }
        }
        // Cache miss: register entry as pending and compile asynchronously.
        enqueueIfMissing(desc);
        return fallbackPso_;
    }

    size_t pendingCount() const {
        return pendingJobs_.load(std::memory_order_relaxed);
    }

private:
    struct Entry {
        std::atomic<NativePipeline> handle{nullptr};
    };

    void enqueueIfMissing(const PsoDesc& desc) {
        Entry* targetEntry = nullptr;
        {
            std::unique_lock<std::shared_mutex> writeLock(mapMutex_);
            auto& ptr = table_[desc];
            if (ptr) return; // Already compiled or currently compiling
            ptr = std::make_unique<Entry>();
            targetEntry = ptr.get();
        }

        pendingJobs_.fetch_add(1, std::memory_order_relaxed);
        {
            std::lock_guard<std::mutex> lock(queueMutex_);
            queue_.push({desc, targetEntry});
        }
        queueCv_.notify_one();
    }

    void workerLoop() {
        while (true) {
            Job job;
            {
                std::unique_lock<std::mutex> lock(queueMutex_);
                queueCv_.wait(lock, [this] { return stopping_ || !queue_.empty(); });
                if (stopping_ && queue_.empty()) return;
                job = queue_.front();
                queue_.pop();
            }

            // Heavy 15-120 ms driver backend compile happens completely off the render thread.
            NativePipeline pso = compileNativePso(job.desc);
            job.entry->handle.store(pso ? pso : fallbackPso_, std::memory_order_release);
            pendingJobs_.fetch_sub(1, std::memory_order_relaxed);
        }
    }

    struct Job { PsoDesc desc; Entry* entry; };

    NativePipeline fallbackPso_;
    mutable std::shared_mutex mapMutex_;
    std::unordered_map<PsoDesc, std::unique_ptr<Entry>, PsoDescHash> table_;

    std::mutex queueMutex_;
    std::condition_variable queueCv_;
    std::queue<Job> queue_;
    std::vector<std::thread> workers_;
    std::atomic<size_t> pendingJobs_{0};
    bool stopping_ = false;
};
```

> [!TIP] Vulkan Graphics Pipeline Library (`VK_EXT_graphics_pipeline_library`) cuts link hitches by 30×
> Modern Vulkan drivers (and DX12 State Object Libraries) let you compile a pipeline's four stages independently — vertex input, pre-rasterization (VS), fragment shader (FS), and fragment output (blend/RT formats) — and link them at runtime in **`~0.2–1.5 ms`** instead of `40–100 ms`! That eliminates the combinatorial multiplication between materials and render-target/blend states.

---

## Real compilation numbers and cache lifetimes

| Compilation path | Time per PSO (desktop CPU) | Notes |
| --- | --- | --- |
| Cold DXIL/SPIR-V → GPU ISA | **`15–120 ms`** | Register allocation + instruction scheduling dominates |
| Warm `VkPipelineCache` / `D3D12PipelineLibrary` hit | **`0.05–0.5 ms`** | `100×–300×` faster — deserializes native ISA directly |
| Vulkan GPL fast-link (precompiled stages) | **`0.2–1.5 ms`** | Slight runtime perf penalty (`~1–3%`) until optimized async |
| Prewarming `2,000` cold PSOs across `8` cores | **`~5–15 seconds`** | Done once after install or GPU driver update (show progress bar!) |

**Always validate your binary cache header on load.** Every GPU driver update changes the driver's ISA compiler and **invalidates** saved binary PSO caches (`pipelineCacheUUID` / `driverVersion` mismatch). If you skip version checks or forget to clear stale caches, `VkPipelineCache` silently misses on every single PSO and every player experiences cold-compile stutters right after updating their drivers.

---

## Common failure modes and when NOT to build an async PSO streamer

- **Spawning `N` compiler threads = `hardware_concurrency()` during gameplay:** Saturating every CPU core with background shader compilation starves the game simulation and audio threads, turning a single 200 ms freeze into `5` seconds of choppy `25 fps` frame pacing! Cap background compile workers to `1–2` low-priority threads during gameplay, and only unleash all cores on the loading screen.
- **Recording QA PSO manifests on only one hardware configuration:** If QA records PSOs on `SDR 1080p` without MSAA, every player enabling `HDR10` (`R10G10B10A2` swapchain) or `4× MSAA` misses the entire manifest and hitches through the whole game! Abstract runtime display/MSAA formats into the manifest generator so prewarming instantiates PSOs for the *player's* active settings.
- **Falling back to an invisible PSO on gameplay-critical hazards:** Skipping an enemy laser beam for 3 frames while its VFX PSO compiles causes unfair hits. Always prewarm gameplay-critical combat shaders synchronously during level load, and reserve async fallback strictly for cosmetic materials and incidental effects.
- **When NOT to build a complex async PSO cache:** If your game is a 2D title, retro 3D game, or indie project with fewer than **`30–50` total PSOs**, do not build an async fallback pipeline manager. Simply compile all `40` PSOs upfront during your `250 ms` boot splash screen and enjoy zero hitches forever with 20 lines of code.
