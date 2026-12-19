# Results differ between runs, machines or players

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Change only the frame rate. If the result changes, the cause is time handling. If it does not, look for a random seed, the load order or floating point differences between platforms.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Game feel

- shake is not frame-rate independent: [Screen shake](../../game-feel/lessons/screen-shake.md)

## Systems design

- move speed slowly drifts after many buffs are applied and removed: [Stat systems and modifiers](../../game-balance/lessons/stat-modifiers.md)

## 2D game art

- animation speed changes with frame rate: [Sprite sheet animation](../../game-art-2d/lessons/sprite-sheet-animation.md)

## 3D modeling

- checker squares differ in size: [Texel density](../../game-art-3d/lessons/texel-density.md)

## Audio

- footsteps out of sync with feet: [Sound variation and footstep systems](../../game-audio/lessons/sound-variation.md)
- layers drift out of sync with each other: [Adaptive music](../../game-audio/lessons/adaptive-music.md)

## Game loop & time

- game runs faster on faster machines; smoothing/follow speed changes with frame rate: [Delta time](../../game-loop/lessons/delta-time.md)
- physics behaves differently at different frame rates; jumps reach different heights: [Fixed timestep](../../game-loop/lessons/fixed-timestep.md)
- A replay diverges only when jobs complete in reverse order: [Deterministic simulation](../../game-loop/lessons/simulation-determinism.md)

## Collisions & queries

- it only happens at low frame rates: [Tunneling](../../game-collision/lessons/tunneling.md)

## Gameplay systems

- the same seed gives a different world; generation differs between platforms: [Seeded noise](../../gameplay-systems/lessons/seeded-noise.md)
- multiplayer abilities desync or feel laggy because prediction was added per ability: [Ability systems: tags, costs, cooldowns](../../gameplay-systems/lessons/gameplay-ability-system.md)
- replays diverge only between platforms or compiler settings: [Fixed-point math](../../gameplay-systems/lessons/fixed-point-math.md)

## Architecture

- a sound or achievement fires twice, or not at all, depending on load order: [Event bus and observer](../../game-architecture/lessons/event-bus.md)
- replays slowly diverge from what happened; network desyncs that cannot be reproduced locally: [Command pattern](../../game-architecture/lessons/command-pattern.md)
- pause state gets out of sync: [Game state stack](../../game-architecture/lessons/game-state-stack.md)
- behavior differs between editor and build, or between runs: [Update order and tick groups](../../game-architecture/lessons/update-order-and-tick-groups.md)
- NullReferenceException on Instance because a scene loaded in a different order: [Service locator and dependency injection](../../game-architecture/lessons/service-locator-and-dependency-injection.md)

## 3D graphics

- attached effects drift on turns: [Coordinate spaces](../../game-rendering/lessons/coordinate-spaces.md)
- accumulated rotations drift and skew: [Quaternions](../../game-rendering/lessons/quaternions.md)

## Performance

- numbers differ wildly between runs because vsync or editor overhead is still on: [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)
- artifacts around fast-moving objects at low frame rates: [Frame generation](../../game-performance/lessons/frame-generation.md)

## Multiplayer

- game state differs per player: [Authority models](../../game-networking/lessons/authority-models.md)
- far away objects drift out of sync on clients: [State sync with a priority accumulator](../../game-networking/lessons/state-sync-priority.md)
- players see different outcomes of the same battle; desyncs only between PC builds from different compilers or CPUs: [Deterministic lockstep and input replays](../../game-networking/lessons/deterministic-lockstep.md)
- desync after rollback: [Rollback netcode](../../game-networking/lessons/rollback-netcode.md)

## Physics engines

- joints drift apart or separate under load: [Constraints and solvers](../../game-physics/lessons/constraint-solvers.md)

## Tools & pipeline

- replay diverges after a few seconds: [Replay systems](../../game-tools/lessons/replay-systems.md)

## Animation

- animation and collider drift apart; root motion character desyncs or rubber-bands in multiplayer: [Root motion and motion warping](../../game-animation/lessons/root-motion.md)
- Predicted feet drift on turns outside the training set: [Learned motion matching](../../game-animation/lessons/learned-motion-matching.md)
