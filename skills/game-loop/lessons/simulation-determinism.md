# Deterministic simulation

Also called: state hash, replay divergence, stable ordering.

Catch the first tick where two replays disagree. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/simulation-determinism/

## Symptoms

- A replay diverges only when jobs complete in reverse order
- A replay awards a pickup to the wrong player on another CPU

## Do not use it when

Avoid promising cross-platform equality after testing only one build.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Record tick-indexed inputs and canonical state hashes. Sort contested events by stable IDs and dump differing fields on the first mismatch.

- **Unity:** Sort gameplay events before applying them in FixedUpdate.
- **Unreal:** Stabilize event order across tick tasks.
- **Godot:** Use explicit IDs for ties in _physics_process.

## Traps

A hash collision can hide a difference. Compare actual fields at the first suspect tick, including random generator state.

## Check that it worked

Replay twice with reversed entity storage and different display rates. Assert identical ownership and per-tick hashes.

## In VR

Record sampled controller input per tick for repeatable tests.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Determinism](https://box2d.org/posts/2024/08/determinism/) (Erin Catto). See why parallel creation order and floating-point contraction affect repeatability.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) (Glenn Fiedler (Gaffer On Games), 2010). What decides whether a fixed step and a clean integrator give the same result on two machines: compilers, instruction sets and operation order. Read it before promising determinism.
- [DOOM source: g_game.c — demo record/playback](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/g_game.c) (id Software, 1997). Demos store only each tic's player input (ticcmd); playback feeds those inputs back into the same deterministic game loop.

Shipped games:

- **Factorio**: A value that is cached but not saved can break determinism. Each unit group stored its top speed and recalculated it on load, so a game loaded while a unit was walking on slow ground no longer matched the others. [Friday Facts #340: Deep Desyncs](https://factorio.com/blog/post/fff-340)
