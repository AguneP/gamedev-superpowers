# Particle system

Also called: particles, emitter, VFX Graph, Niagara, Shuriken, GPUParticles3D, CPUParticles, Cascade, particle effects, fire smoke sparks, VFX, ParticleProcessMaterial.

Fire, smoke, sparks and rain are the same machine with different numbers. An emitter releases small sprites at some rate. Each one gets a starting speed and a lifetime, then gravity and drag take over while it fades and changes size. No single particle matters, and the group reads as fire. In the demo every square in the ground is one particle of the pool, lit while it is in use.

**Read first** [Particle Systems — A Technique for Modeling a Class of Fuzzy Objects](https://doi.org/10.1145/357318.357320) by William T. Reeves. The original paper (Star Trek II Genesis effect): emitters, randomized initial attributes, lifetime, and the vocabulary every engine still uses.

## When to use it

Use it for anything loose and short-lived: dust, sparks, smoke, leaves, magic. Run it on the GPU once you need tens of thousands. Use an animated sprite for one explosion that must look the same every time, and real objects for debris the player can touch.

## When not to use it

Do not write your own particle system when the engine has one; configure it. Use an animated sprite for one explosion that must look identical each time, and real physics objects for debris the player can touch. Do not move to GPU particles (VFX Graph, Niagara GPU) for a few hundred particles: the CPU system is simpler and supports collisions. If an effect is slow because of big transparent sprites, adding or removing particles will not help; that is overdraw, so check the overdraw view and test at 50% resolution before changing counts.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Describe an effect with data: rate, lifetime range, starting speed and angle range, gravity, drag, and curves for size and opacity over life. Keep particles in a fixed array and reuse the dead ones. Carry the fraction of unspawned particles to the next frame, so the rate does not depend on frame rate. Set a maximum count for each effect.

- **Unity:** Particle System (CPU) for small counts and collisions; VFX Graph (GPU, compute) for thousands. Set Max Particles to the real peak.
- **Unreal:** Niagara: CPU or GPU sim per emitter; Fixed Bounds on GPU emitters; Scalability settings per platform. For many short bursts, push events into a Niagara Data Channel instead of spawning a component per effect.
- **Godot:** GPUParticles3D (GPU) or CPUParticles3D; ParticleProcessMaterial curves for size/colour over life.

## Symptoms

- effects allocate every frame
- spawning many particles spikes the CPU
- effects look uniform and fake

## Mistakes to avoid

Spawning a fixed number per frame, so the fire is twice as thick at 120 fps. Adding more particles when bigger or better textures would do. Filling the screen with large transparent sprites, which hurts the GPU far more than the simulation does. Giving every particle the same lifetime, so the whole cloud vanishes at once.

## Check that it worked

Log the live particle count over time and assert the peak stays under the maximum you set. Run at 30 fps and 120 fps for 5 s and assert the number of particles spawned is equal within 2%. Fire 20 effects at once and check p99 frame time stays under budget, with GPU ms at the worst moment compared before and after. Take a screenshot of the effect at 1, 25, 50 and 100% of its life to check the size and opacity curves.

## Variants

A particle effect has two separate choices: where the simulation runs and what each particle is drawn as. The rows start with the simulation and then go through the rendering options.

- **CPU particles** (1983 →): Each frame the CPU spawns, ages and moves particles in a pool, then uploads their positions to draw as billboards. Cost: low for hundreds to a few thousand; CPU time and upload grow with the count. Good: full control: collision with the game world, events and gameplay hooks, easy to debug. Watch out: the count is capped by CPU time and the per-frame upload.
- **GPU particles** (2014 (compute)): Keep particle state in GPU buffers. A compute shader spawns, integrates and collides particles against the depth buffer, sorts them with a bitonic sort, and draws them with indirect arguments. Cost: low CPU cost; GPU time grows with the count, into tens of thousands and beyond. Good: very large counts with almost no CPU work, and depth-buffer collision. Watch out: the CPU cannot easily read the state back for gameplay; the world is only seen through depth; sorting for blending costs.
- **Soft particles** (2007): In the sprite's pixel shader, read the scene depth and fade alpha by the gap between the sprite and the surface behind it, so the quad does not cut a hard line through the floor. Cost: low; one depth read per particle pixel. Good: smoke and fog meet walls and floors without visible quad edges. Watch out: needs readable scene depth (often a copy); does not reduce overdraw; large sprites that intersect each other still show lines.
- **Flipbook with motion-vector blending** (2010s →): Play a sprite sheet of a baked simulation. Between two frames, warp each one along stored motion vectors and cross-fade, so a sheet with few frames still moves smoothly. In Unity's VFX Graph this is the Flipbook Motion Blend UV mode. Cost: low; a few texture samples per pixel and memory for the sheet and the vectors. Good: film-quality fire, smoke and explosions at low runtime cost, smooth with fewer frames. Watch out: a fixed look that does not react to wind, lights or gameplay; needs a bake pipeline for the vectors.
- **Mesh particles** (2010s →): Each particle draws a small 3D mesh (debris, shards, leaves, rocks) instead of a billboard, instanced from the same particle data. Cost: medium; triangles multiplied by the particle count. Good: correct perspective, rotation, depth and shadows; reads as solid objects. Watch out: much heavier than sprites per particle; needs its own LOD or a low count.
- **Lit particles (six-way lighting)** (2023, Unity VFX Graph): Bake smoke lighting from six directions into textures. At runtime, weight them by the scene's light directions, so a flat sprite shades like a volume under moving lights. Cost: low to medium; extra texture samples per pixel and a baking step. Good: smoke, dust and clouds react to lights from any side without simulating a volume. Watch out: diffuse only (reflection probes do not affect it); a bake per effect; not real shadowing.

## In VR

Particles are flat quads; stereo makes that obvious when they are close. Use soft particles, mesh particles near the camera, and keep big translucent particles out of the player's face (fill cost x2).

## Shipped games

- **DOOM (2016)**: A clustered forward renderer applies decals and lights per cluster from one atlas, lights particles into a separate atlas at lower rate, and uses dynamic resolution to hold 60 fps on consoles. [The Devil is in the Details: idTech 666](https://advances.realtimerendering.com/s2016/Siggraph2016_idTech6.pdf)

## Sources

- [Particle Systems — A Technique for Modeling a Class of Fuzzy Objects](https://doi.org/10.1145/357318.357320) (William T. Reeves, 1983). The original paper (Star Trek II Genesis effect): emitters, randomized initial attributes, lifetime, and the vocabulary every engine still uses.
- [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) (Iain Cantlay (NVIDIA), 2007). Rendering particles at reduced resolution to cut fill cost, and how to upsample without halos.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §13.8 Particle Systems). Sorting, soft particles, lighting particles, GPU simulation.
- [Niagara Data Channels for Projectile Impacts](https://tomlooman.com/unreal-engine-niagara-data-channels/) (Tom Looman, 2026). Uses Niagara Data Channels so one or a few Niagara components render thousands of burst effects (impacts, decals) instead of one component per effect. Code from Project Orion.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/particle-system

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
