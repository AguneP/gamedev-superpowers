# GPU particles

Also called: GPU particles, compute particles, dead list, depth buffer collision, Niagara GPU, VFX Graph, GPUParticles3D, indirect draw.

Keep a million particles on the GPU and never bring them back. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/gpu-particles/

## Symptoms

- particle update takes several milliseconds on the CPU
- uploading particle positions every frame is slow
- particles fall through the floor or walls
- GPU particle count flickers or stalls the frame
- particles stop colliding when the surface is off screen

## Use it when

Use GPU particles for large visual-only effects: sparks, rain, snow, dust, smoke, magic, swarms of debris, anything with thousands to millions of particles that do not feed back into gameplay. Keep CPU particles for small counts, effects that must trigger gameplay events, or platforms without compute shaders.

## Do not use it when

Keep particles on the CPU when they must drive gameplay (damage, pickups), when counts are small (a few hundred), or on targets without compute. Avoid depth-buffer collision for effects that must collide with off-screen geometry; use distance fields or simple shapes.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement GPU particles in compute with structured buffers: a particle buffer (position, velocity, age, lifetime, size, color index), a dead-list index buffer with an atomic counter, and an alive list built each frame. Emit kernel: for each requested spawn, pop an index from the dead list and initialize it. Simulate kernel: one thread per alive particle; integrate with semi-implicit Euler (gravity, drag, curl noise or vector field), collide against the depth buffer (project, compare with scene depth, reconstruct normal from neighboring depths, reflect with restitution), age, and on death push the index back to the dead list; otherwise append to the next alive list. Write the alive count into an indirect draw argument buffer; draw camera-facing quads with DrawIndirect, sorted by depth (radix sort on keys) only if alpha-blended. No GPU-to-CPU readback. Cap particles per emitter, and expose spawn rate, lifetime and the collision toggle.

- **Unity:** VFX Graph (HDRP and URP) for GPU particles: Spawn, Initialize, Update and Output contexts compile to compute shaders. Use Collide with Depth Buffer in Update for scene collisions. The Shuriken Particle System is CPU-side.
- **Unreal:** Niagara emitter > Emitter Properties > Sim Target: GPUCompute Sim. Use the Collision module with Depth Buffer or Distance Fields mode. GPU emitters need Fixed Bounds set, since bounds are not read back.
- **Godot:** GPUParticles3D with a ParticleProcessMaterial or a custom particle shader; add GPUParticlesCollisionBox3D, SDF or HeightField nodes for collisions. CPUParticles3D is the fallback for the Compatibility renderer.

## Traps

Reading particle counts back to the CPU to decide how many to draw, which stalls; use indirect draws. Allocating new buffers when the effect grows instead of a fixed pool. Sorting every particle system even when it is additive and order does not matter. Expecting depth collisions to work against geometry off screen or behind other objects. Huge overlapping alpha-blended quads, where overdraw costs far more than the simulation.

## Check that it worked

Capture a frame and confirm there is no GPU-to-CPU readback and no per-frame buffer upload larger than the emitter parameters. Raise the count to the target (for example 1M) and measure simulate and draw GPU time separately. Check the alive count stays stable with constant emission. Drop particles on a floor and walls and confirm they do not tunnel at the expected maximum speed.

## In VR

Simulate once and draw for both eyes; depth-buffer collision must use one eye's depth (or a combined one), so particles near edges can collide differently per eye. Watch overdraw, which costs double in stereo.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [High-Speed, Off-Screen Particles, GPU Gems 3 chapter 23](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) (Iain Cantlay (NVIDIA), 2007). The other half of the cost: rendering large particle effects to a low-resolution target to cut fill rate and overdraw.
- [Advanced Visual Effects with DirectX 11: Compute-Based GPU Particle Systems](https://www.gdcvault.com/play/1020002/Advanced-Visual-Effects-with-DirectX) (Gareth Thomas (AMD), 2014). The compute-shader design used since: particle pool, dead list, depth-buffer collisions, sorting and tiled rendering.
- [GPUParticles11](https://github.com/GPUOpen-LibrariesAndSDKs/GPUParticles11) (AMD GPUOpen, 2016). The full source of that talk's system: emit, simulate, depth collision, bitonic sort and the tiled renderer.
- [Visual Effect Graph](https://docs.unity3d.com/Packages/com.unity.visualeffectgraph@17.0/manual/index.html) (Unity Technologies, 2025). Unity's GPU particle system: compute-based simulation, depth-buffer collision blocks, GPU events and sorting.
- [Overview of Niagara Effects for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-niagara-effects-for-unreal-engine) (Epic Games, 2025). Niagara's CPU and GPU simulation targets, and what each one can and cannot do.
- [GPUParticles3D](https://docs.godotengine.org/en/stable/classes/class_gpuparticles3d.html) (Godot Engine, 2025). Godot's GPU particle node: amount, lifetime, draw order, collision with GPUParticlesCollision shapes and heightfields.
