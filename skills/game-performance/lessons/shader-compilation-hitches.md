# Shader compilation hitches

Modern graphics APIs need a compiled pipeline state object (shaders plus blend, depth and vertex-layout state) before something can be drawn. If that combination was never compiled on this machine, the CPU compiles it on the spot, which can take from a few to hundreds of milliseconds and shows up as a hitch the first time an effect, material or enemy appears. The fix is to know which pipelines the game uses and compile them ahead of time: during loading, from a recorded cache shipped with the game, or by the platform. Consoles usually ship precompiled pipelines, so this matters most on PC, but the same first-use pattern applies to any lazy shader work.

## When to use it

Any PC or console game on DirectX 12, Vulkan or Metal, and Android: the first time a material, effect or vertex layout is drawn, it can stall for tens to hundreds of milliseconds. Consoles avoid most of it with offline compilation, PC does not.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Collect every pipeline state the game uses (record during playtests or use the engine's PSO precaching), ship that cache, and compile it during loading screens or the first boot with a progress bar. Precache the states for effects that appear for the first time mid-game (first explosion, first boss, weather). Keep material permutations under control, and as a fallback draw with a simpler or ubershader variant until the specialised one is ready instead of stalling the frame.

- **Unity:** Record a GraphicsStateCollection (PSO tracing) in play sessions, ship it, and call WarmUp during loading; ShaderVariantCollection.WarmUp for older pipelines; strip unused variants to keep the list small.
- **Unreal:** r.PSOPrecaching=1 plus a bundled PSO cache recorded with -logPSO and r.ShaderPipelineCache.Enabled; check with `stat PSOPrecache` (r.PSOPrecache.Validation=2). Advanced Shader Delivery on DX12 since UE 5.8.4.
- **Godot:** Godot 4.x compiles pipelines in the background and falls back to ubershaders; keep the number of distinct material/shader combinations low and show new materials once during loading if hitches remain.

## Symptoms

- a hitch the first time an explosion, spell or new material appears, then smooth afterwards
- first run after install or driver update stutters much more than later runs
- hitches line up with new enemy types or areas, not with load on the CPU or GPU
- stutter reports on PC that QA on a warm machine never sees
- long 'compiling shaders' wait at startup or on the first level load

## Mistakes to avoid

Testing only on dev machines whose driver cache is already warm, so hitches never show. Too many material permutations, so the cache never covers them all. Compiling the cache on the main thread during gameplay. Forgetting effects that only appear late in the game. Clearing the shader cache on every patch without recompiling during loading.

## In VR

A shader hitch in VR is a dropped frame that reprojection has to cover, and a long one can freeze or black out the view. Warm up everything a level can spawn during the loading screen. Consoles (including PSVR2 on PS5) ship shaders precompiled for one GPU, so remaining hitches there are usually loading or GC; on Quest and PC VR, ship and warm a pipeline cache, since drivers and GPUs vary.

## Shipped games

- **DOOM Eternal**: GPU triangle culling plus merging survivors into one indirect draw per pipeline state saved up to 5 ms, and only works because the engine keeps very few uber shader variants. [Rendering the Hellscape of Doom Eternal](https://advances.realtimerendering.com/s2020/RenderingDoomEternal.pdf)

## Sources

- [Setting up PSO Precaching & Bundled PSOs for Unreal Engine](https://tomlooman.com/unreal-engine-psocaching/) (Tom Looman, 2023). Step-by-step: why PSO hitches happen, enabling `r.PSOPrecaching`, validating with `stat PSOPrecache` and Insights, then recording (-logPSO) and shipping a bundled PSO cache, with automation tips. Updated through UE 5.8.
- [PSO Precaching for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/pso-precaching-for-unreal-engine) (Epic Games, 2026). Epic's description of how precaching collects PSOs at load time from the components and materials in a level.
- [Warm up PSOs](https://docs.unity3d.com/Manual/shader-prewarm.html) (Unity, 2026). Unity's PSO tracing and warm-up workflow (GraphicsStateCollection) for DX12, Vulkan and Metal.
- [Reducing stutter from shader (pipeline) compilations](https://docs.godotengine.org/en/stable/tutorials/performance/pipeline_compilations.html) (Godot Engine, 2026). Godot 4's approach: ubershaders and background pipeline compilation, plus what the developer still has to do.
- [Ubershaders: A Ridiculous Solution to an Impossible Problem](https://dolphin-emu.org/blog/2017/07/30/ubershaders/) (Dolphin Emulator team, 2017). Clear explanation of the problem and of the ubershader alternative: run one generic shader while the specialized pipeline compiles in the background.
- [Managing Graphics Pipeline State in Direct3D 12](https://learn.microsoft.com/en-us/windows/win32/direct3d12/managing-graphics-pipeline-state-in-direct3d-12) (Microsoft, 2026). The API-level definition of a pipeline state object and why switching to a new one is not free.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/shader-compilation-hitches
