## Mental model: threads are SIMD lanes, not CPU threads

The biggest mistake programmers make on their first compute shader is thinking of GPU threads like OS threads. They are not.

A GPU executes threads in lockstep bundles called **warps** (NVIDIA, 32 lanes) or **wavefronts** (AMD, 32 or 64 lanes). All lanes in a warp run **the same instruction at the same time**, so the hardware behaves like a wide SIMD machine:

```text
Workgroup (64 threads) — sits on ONE compute unit / SM, shares 16–32 KB fast LDS
├── Wave 0: [lane 0 .. lane 31]  <-- executes 1 instruction in lockstep
└── Wave 1: [lane 32 .. lane 63] <-- executes 1 instruction in lockstep
```

Three hardware facts follow immediately from this layout:

1. **Branch divergence runs both paths.** If 1 lane in a 32-lane warp takes the `if` branch and 31 lanes take `else`, the hardware executes *both* blocks one after the other with execution masks. If the two cost the same, throughput drops in half.
2. **Coalesced memory reads are everything.** When lanes `0..31` read contiguous 4-byte floats `buf[i]`, the memory controller satisfies the entire warp in **one 128-byte cache-line transaction**. If lanes read `buf[i * 17]` (strided) or `buf[randomIndex[i]]` (scattered), one instruction explodes into up to 32 separate memory fetches.
3. **Barriers only work inside one workgroup.** Threads inside a workgroup share fast on-chip memory (`var<workgroup>` in WGSL, `groupshared` in HLSL, `shared` in GLSL) and can wait at `workgroupBarrier()`. Different workgroups cannot synchronize with each other inside a single dispatch—you have to end the dispatch and start a second pass.

---

## The classic trap: atomic contention vs shared-memory reduction

Suppose you want to count living particles (or sum an array of 100,000 numbers) on the GPU.

The naive kernel has every thread call `atomicAdd(&total, value)`. All 100,000 threads serialize on **one single memory address in L2/VRAM**—turning a massively parallel GPU into a slow single-threaded queue.

The GPU-native pattern reduces inside fast on-chip shared memory first, then emits **one atomic per workgroup** (cutting atomic traffic by 64× or 256×):

```wgsl
@group(0) @binding(0) var<storage, read>       input: array<u32>;
@group(0) @binding(1) var<storage, read_write> total: atomic<u32>;

const GROUP_SIZE: u32 = 64u;
var<workgroup> scratch: array<u32, 64>;

@compute @workgroup_size(64)
fn sum_reduce(
    @builtin(global_invocation_id)  gid: vec3u,
    @builtin(local_invocation_index) li: u32,
) {
    // 1. Guard the tail! Because we dispatch ceil(N / 64) groups,
    //    the final group has threads with gid.x >= arrayLength(&input).
    //    Never return early BEFORE a workgroupBarrier() — pad with 0 instead!
    let n = arrayLength(&input);
    scratch[li] = select(0u, input[gid.x], gid.x < n);
    workgroupBarrier();

    // 2. Sequential-addressing tree reduction:
    //    stride = 32, 16, 8, 4, 2, 1.
    //    Adjacent lanes touch adjacent banks -> zero shared-memory bank conflicts.
    for (var stride = GROUP_SIZE >> 1u; stride > 0u; stride >>= 1u) {
        if (li < stride) {
            scratch[li] += scratch[li + stride];
        }
        // Barrier MUST be in uniform control flow (outside the if)!
        workgroupBarrier();
    }

    // 3. Only lane 0 touches global memory: 1 atomic per 64 elements.
    if (li == 0u) {
        atomicAdd(&total, scratch[0]);
    }
}
```

And on the CPU side, **always round the dispatch count up**:

```js
// WRONG: Math.floor(n / 64) silently drops the last (n % 64) items.
// RIGHT: ceil(n / 64) covers every item; the kernel pads extra lanes with 0.
const groups = Math.ceil(n / 64);
pass.dispatchWorkgroups(groups);
```

> [!WARNING] Never put `return` or `if (gid.x >= n)` above a `workgroupBarrier()`
> In WGSL, SPIR-V, and HLSL, every thread in a workgroup must reach the same `workgroupBarrier()`. An early `return` on tail threads causes an infinite GPU hang (TDR driver reset) or fails shader validation.

---

## Sizing workgroups and keeping occupancy high

Why is `64` the standard safe default?

- It is a multiple of both **32** (NVIDIA warps, RDNA wave32, Apple Silicon) and **64** (AMD GCN/RDNA wave64). A 33-thread workgroup wastes 31 of 32 lanes in its second warp.
- Larger groups (512 or 1,024) are *not* automatically faster. Each core has a fixed pool of registers and shared memory (on an NVIDIA core 65,536 registers, which is 256 KB, and 64 KB or more of shared memory). A register-heavy 1,024-thread kernel can limit a core to 1 resident workgroup, starving latency hiding when threads wait on VRAM (~300–500 cycles).

| Workload | Good workgroup shape | Why |
| --- | --- | --- |
| 1D particles / culling / prefix sum | `(64, 1, 1)` or `(128, 1, 1)` | Linear coalesced buffer reads |
| 2D image filter / Hi-Z / tile lighting | `(8, 8, 1)` or `(16, 16, 1)` | 2D texture cache locality (Morton/swizzled tiles) |
| 3D volume / froxel grid | `(4, 4, 4)` | 3D spatial locality without exceeding 64 threads |

---

## The hidden killer: CPU readback stalls

GPUs run 1 to 3 frames *behind* the CPU command stream. Calling a blocking readback (`ComputeBuffer.GetData`, `buffer_get_data`, or `await mapAsync()` inside the frame loop) forces the CPU to wait until the GPU has finished everything before it, which can cost most of a frame.

Keep compute data on the GPU:
- **Particles:** Compute writes position/velocity to a storage buffer; the vertex shader reads the exact same buffer directly (`drawIndirect` or vertex-pulling). Zero CPU involvement.
- **Culling:** Compute writes visible instance IDs and atomically increments the indirect draw count; `DrawIndexedIndirect` consumes it on the GPU.
- **When the CPU truly needs a number** (like an on-screen particle count or telemetry): use a ring of 2–3 staging buffers (`AsyncGPUReadback` / non-blocking `mapAsync`) and accept that the number is 2–3 frames old.

---

## When to use it — and when not to

- **Use compute shaders** for many thousands of independent items whose output stays on the GPU: particles, frustum/Hi-Z culling, skinning, cloth/fluid grids, light clustering, terrain generation.
- **Skip compute shaders** for a few hundred items (dispatch + barrier overhead beats the loop), for gameplay decisions the CPU needs *this* frame (AI, hitboxes), or for full-screen pixel-independent image ops where a plain fragment shader is simpler.
