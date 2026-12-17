# Shader compilation hitches

Also called: PSO, pipeline state object, PSO precaching, PSO cache, shader stutter, shader compilation stutter, first-time stutter, shader warmup, ShaderVariantCollection, GraphicsStateCollection, ubershaders, pipeline cache.

Modern graphics APIs need a compiled pipeline state object (shaders plus blend, depth and vertex-layout state) before something can be drawn. If that combination was never compiled on this machine, the CPU compiles it on the spot, which can take from a few to hundreds of milliseconds and shows up as a hitch the first time an effect, material or enemy appears. The fix is to know which pipelines the game uses and compile them ahead of time: during loading, from a recorded cache shipped with the game, or by the platform. Consoles usually ship precompiled pipelines, so this matters most on PC, but the same first-use pattern applies to any lazy shader work.

**Read first** [Setting up PSO Precaching & Bundled PSOs for Unreal Engine](https://tomlooman.com/unreal-engine-psocaching/) by Tom Looman. Step-by-step: why PSO hitches happen, enabling `r.PSOPrecaching`, validating with `stat PSOPrecache` and Insights, then recording (-logPSO) and shipping a bundled PSO cache, with automation tips. Updated through UE 5.8.

## When to use it

Any PC or console game on DirectX 12, Vulkan or Metal, and Android: the first time a material, effect or vertex layout is drawn, it can stall for tens to hundreds of milliseconds. Consoles avoid most of it with offline compilation, PC does not.

## When not to use it

Tell it apart from the other hitches this way: shader compilation happens only the first time a material, effect or vertex layout is drawn, is smooth the second time, and comes back after you clear the shader or driver cache. The capture shows CPU time inside pipeline or shader creation on the render thread (in Unity, a marker such as Shader.CreateGPUProgram), not file reads. If the hitch repeats on every spawn it is garbage collection or instantiation, and if the first use stalls on file reads or texture uploads it is asset loading; a warm-up will fix neither. Skip building a warm-up system on consoles that ship precompiled pipelines, on OpenGL ES or WebGL targets, or in a game with a handful of materials that shows no first-use stall on a cold cache.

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

## Check that it worked

Clear the shader and driver cache (or use a fresh machine), then run a script that triggers every effect, enemy and material once, logging frame time in ms. Assert that no frame is above 2x the median, and that the number of pipeline compilations during gameplay is zero after the loading screen (Unreal: stat PSOPrecache and r.PSOPrecache.Validation=2; Unity: no CreateGPUProgram markers in the Profiler after warm-up). Repeat the same run after a driver update or cache wipe, because a warm dev machine hides the problem.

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

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/shader-compilation-hitches

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
