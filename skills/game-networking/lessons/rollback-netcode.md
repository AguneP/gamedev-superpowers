# Rollback netcode

Also called: rollback netcode, GGPO, input delay, delay-based netcode, resimulation, prediction, fighting game netcode.

Guess the other player's input, and rewrite history when you were wrong. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rollback-netcode/

## Symptoms

- online inputs feel delayed
- opponent teleports during online matches
- desync after rollback
- effects play twice

## Use it when

Two to a few players with tight timing and a small, deterministic state: fighting games, platform fighters, sports and racing games with few cars. It suits peer-to-peer play. It is impractical when the state is huge (large physics worlds, many AI agents) or the simulation is too expensive to run several times per frame.

## Do not use it when

Do not use rollback for many-player games, large physics worlds or anything whose state is too big to save and re-simulate several times per frame; use client/server prediction instead.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Make the gameplay simulation deterministic and separable from rendering, with save and load of the full state in under about 0.5 ms. Each frame: apply local input after a small fixed input delay (1–3 frames); predict missing remote input as the last confirmed input; save state; simulate. When a remote input for frame f arrives and differs from the prediction, load the state for f and re-simulate to the current frame. Cap the rollback window (for example 8 frames) and stall instead of exceeding it. Exchange state checksums for confirmed frames to detect desyncs.

- **Unity:** Keep the simulation in plain C# structs stepped by your own fixed tick and render from its state; use a library such as a GGPO port or Photon Quantum, which is built around rollback.
- **Unreal:** Unreal's replication is not rollback-based; run the fight simulation in a deterministic module you step yourself (or use a rollback plugin) and drive actors from its state.
- **Godot:** Run the deterministic simulation in your own fixed-step loop or use a rollback addon such as the community 'Godot Rollback Netcode' plugin; avoid physics engine state in the rolled-back part.

## Traps

Non-deterministic simulation (floating point differences, unordered iteration, wall-clock reads), which desyncs after a rollback. Triggering sounds and particles during re-simulation, so they play twice. Saving state by deep-copying object graphs that are too slow to save every frame. Zero input delay on bad connections, so every few frames a large rollback visibly teleports the opponent.

## Check that it worked

Run two clients with simulated latency (0–200 ms) and loss, exchange a checksum of the state at every confirmed frame and assert they match for 10 minutes. Log rollback depth and time spent re-simulating per frame; the worst frame must stay inside the frame budget. Record and replay the input logs and check the replay reproduces the final state hash.

## In VR

Rollback suits VR fighting and sports games with few players, but hands and head can never be rolled back visually; predict and correct only the shared simulation.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [GGPO: Good Game, Peace Out Rollback Network SDK](https://github.com/pond3r/ggpo) (Tony Cannon, GitHub). The rollback library many fighting games adopted, with its API for save, load and advance.
- [8 Frames in 16ms: Rollback Networking in 'Mortal Kombat' and 'Injustice 2'](https://www.gdcvault.com/play/1025471/8-Frames-in-16ms-Rollback) (Michael Stallone (NetherRealm Studios), GDC 2018). Moving a shipped engine from lockstep to rollback, and fitting re-simulation into one frame.
- [GGPO](https://www.ggpo.net/) (GGPO, site). How rollback hides latency compared with input delay.
- [Netcode [p1]: Fightin' Words](https://words.infil.net/w02-netcode.html) (Infil, 2020). An illustrated comparison of delay-based and rollback netcode in real fighting games.
- [Deterministic Lockstep](https://gafferongames.com/post/deterministic_lockstep/) (Glenn Fiedler, 2014). The determinism rollback depends on, and input-only networking.
