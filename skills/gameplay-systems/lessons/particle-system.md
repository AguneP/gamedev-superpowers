# Particle system

Fire, smoke, sparks and rain are the same machine with different numbers. An emitter releases small sprites at some rate. Each one gets a starting speed and a lifetime, then gravity and drag take over while it fades and changes size. No single particle matters, and the group reads as fire. In the demo every square in the ground is one particle of the pool, lit while it is in use.

## When to use it

Use it for anything loose and short-lived: dust, sparks, smoke, leaves, magic. Run it on the GPU once you need tens of thousands. Use an animated sprite for one explosion that must look the same every time, and real objects for debris the player can touch.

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

## In VR

Particles are flat quads; stereo makes that obvious when they are close. Use soft particles, mesh particles near the camera, and keep big translucent particles out of the player's face (fill cost x2).

## Shipped games

- **DOOM (2016)**: A clustered forward renderer applies decals and lights per cluster from one atlas, lights particles into a separate atlas at lower rate, and uses dynamic resolution to hold 60 fps on consoles. [The Devil is in the Details: idTech 666](https://advances.realtimerendering.com/s2016/Siggraph2016_idTech6.pdf)

## Sources

- [Particle Systems — A Technique for Modeling a Class of Fuzzy Objects](https://doi.org/10.1145/357318.357320) (William T. Reeves, 1983). The original paper (Star Trek II Genesis effect): emitters, randomized initial attributes, lifetime, and the vocabulary every engine still uses.
- [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) (Iain Cantlay (NVIDIA), 2007). Rendering particles at reduced resolution to cut fill cost, and how to upsample without halos.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §13.8 Particle Systems). Sorting, soft particles, lighting particles, GPU simulation.
- [Niagara Data Channels for Projectile Impacts](https://tomlooman.com/unreal-engine-niagara-data-channels/) (Tom Looman, 2026). Uses Niagara Data Channels so one or a few Niagara components render thousands of burst effects (impacts, decals) instead of one component per effect. Code from Project Orion.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/particle-system
