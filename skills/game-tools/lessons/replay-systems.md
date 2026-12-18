# Replay systems

Also called: replay system, input recording, kill cam, ghost, deterministic replay, snapshot replay, rewind, desync detection.

Record inputs or snapshots so any run can be played back exactly. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/replay-systems/

## Symptoms

- i cannot reproduce a bug a tester saw
- replay diverges after a few seconds
- players want kill cams or ghosts
- the replay plays a different match after an update
- rewind mechanic uses too much memory

## Use it when

Use input recording for deterministic games (fighting games, RTS, puzzle games, lockstep multiplayer) and for reproducing bugs in any game you can make deterministic. Use snapshots for kill cams, sports highlights, rewind mechanics, spectators and games that are not deterministic (most physics-heavy 3D games). Ghosts in racing games can be either: a ghost is just a recorded transform track.

## Do not use it when

Do not chase full determinism in a physics-heavy game just to get kill cams; snapshots are cheaper. Do not build an input replay without a desync check; silent divergence wastes more time than no replay.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Choose: input replay (requires determinism) or snapshot replay. Input replay: record {tick, input bitfield/axes} for every player each fixed tick, plus initial state hash, RNG seed and build version; playback uses the same fixed dt and seeded RNG, ignores live input. Add a desync detector: store a hash of key state every N ticks and compare on playback; stop and report the first mismatching tick. Snapshot replay: record transforms and anim state every 2-4 ticks into a ring buffer, delta-compress, interpolate on playback; scrubbing seeks to nearest keyframe. Attach the replay file to every bug report.

- **Unity:** Unity physics is not guaranteed deterministic across machines; record snapshots (transforms, Animator state) for kill cams, or keep gameplay in your own fixed-step deterministic code for input replays. Use a seeded System.Random and FixedUpdate.
- **Unreal:** The DemoNetDriver replay system (DemoRec / DemoPlay, UGameInstance::StartRecordingReplay) records replicated state, so it works without determinism; Chaos physics needs explicit settings for deterministic resimulation.
- **Godot:** Run gameplay in _physics_process with a fixed tick and a seeded RandomNumberGenerator, record inputs per tick, and replay them; for snapshots, record transforms into a ring buffer and interpolate with a Tween or manual lerp.

## Traps

Stepping the simulation with variable frame time during recording or playback, so the same inputs give a different run. Any unseeded or shared random generator, including inside libraries and particle code that affects gameplay. Iterating unordered containers whose order varies run to run. Not storing the build version, so a replay from last week's build silently plays a different game. No desync detection, so you only notice divergence when the replay looks wrong minutes later.

## Check that it worked

Record a 10-minute session and play it back three times on two machines, comparing state hashes every second (target: identical for input replay). Measure bytes per second of recording. Change the build version and check old replays are rejected with a clear message.

## In VR

Replays are valuable for VR comfort testing: record head and hand poses with timestamps and play them back on a desktop camera to see exactly what the tester saw when they felt sick.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [The Implementation of Rewind in Braid](https://www.gdcvault.com/play/1012210/The-Implementation-of-Rewind-in) (Jonathan Blow, 2010). Recording and compressing the full state every frame to rewind time indefinitely, and the memory budget that made it work.
- [Determinism in League of Legends: Introduction](https://technology.riotgames.com/news/determinism-league-legends-introduction) (Riot Games, 2017). Making a large existing game deterministic so server recordings replay exactly: sources of divergence and how they were found.
- [Developing Your Own Replay System](https://www.gamedeveloper.com/programming/developing-your-own-replay-system) (Cyrille Wagner, 2004). A practical overview of input versus state recording, file formats and pitfalls.
- [Replay System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/replay-system-in-unreal-engine) (Epic Games, 2024). Unreal's built-in replays record the network stream (a snapshot approach) and play it back through the replication system.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford, 2017). Overwatch's ECS: systems run in a fixed order each tick, components hold only data, and that order is what makes prediction and replays (the kill cam) possible.
