# Deterministic simulation

Also called: state hash, replay divergence, stable ordering.

Give the same runner the coin, whichever job finishes first. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/simulation-determinism/

## Symptoms

- A replay diverges only when jobs complete in reverse order
- A replay awards a pickup to the wrong player on another CPU

## Use it when

Use a repeatability test for input replays, synchronized simulations and bugs that depend on job completion order.

## Not when

Avoid promising cross-platform equality after testing only one build.

## Targets and checks

Compare the original run with playbacks at different display rates, worker counts and entity storage orders. Assert identical winners and per-tick state in stable ID order. Log the first differing field, including random stream positions. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

State the supported builds and platforms. Record initial state and tick-indexed inputs. Resolve simultaneous claims in a defined order using persistent IDs. Compare post-tick gameplay state in canonical order against the original run. On mismatch, report the sampled tick and compare per-tick field traces to locate the first differing value.

- **Unity:** Sort gameplay events before applying them in FixedUpdate.
- **Unreal:** Stabilize event order across tick tasks.
- **Godot:** Use explicit IDs for ties in _physics_process.

## Traps

Sorting scores after awarding the wrong player only makes the report easier to read. Resolve the tie before changing state. Avoid using memory addresses or worker completion order as identifiers. A matching hash can hide a collision or a missing field.

## In VR

Record sampled controller input per tick for repeatable tests.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Determinism](https://box2d.org/posts/2024/08/determinism/) (Erin Catto). See why parallel creation order and floating-point contraction affect repeatability.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) (Glenn Fiedler (Gaffer On Games), 2010). What decides whether a fixed step and a clean integrator give the same result on two machines: compilers, instruction sets and operation order. Read it before promising determinism.
- [DOOM source: g_game.c — demo record/playback](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/g_game.c) (id Software, 1997). Demos store only each tic's player input (ticcmd); playback feeds those inputs back into the same deterministic game loop.
- [Determinism in League of Legends: Fixing Divergences](https://www.riotgames.com/en/news/determinism-league-legends-fixing-divergences) (Rick Hoskinson, 2018). Compare original and replay logs by frame and by field. See how Riot limits the cost of detailed logging.

Shipped games:

- **Factorio**: A value that is cached but not saved can break determinism. Each unit group stored its top speed and recalculated it on load, so a game loaded while a unit was walking on slow ground no longer matched the others. [Friday Facts #340: Deep Desyncs](https://factorio.com/blog/post/fff-340)
- **League of Legends**: Riot built Chronobreak so tournament officials could replay server inputs up to a chosen moment and reconnect players there. To test playback, engineers compared named game fields frame by frame against the live match. [Determinism in League of Legends: Fixing Divergences](https://www.riotgames.com/en/news/determinism-league-legends-fixing-divergences)
