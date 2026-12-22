# Netcode in an ECS: Overwatch

Also called: ECS netcode, entity component system, command frame, singleton component, deferred side effects, rollback and replay, client prediction, misprediction, time dilation, input redundancy.

Keep netcode in a few systems by keeping state out of them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/ecs-netcode/

## Symptoms

- effects and sounds play twice after a correction
- prediction works for movement but breaks with abilities
- client and server disagree and nobody can find why
- every new ability needs netcode changes
- the killcam or replay world reads the live game's state

## Use it when

Use it when a server-authoritative action game predicts more than plain movement: abilities, weapons or projectiles that have to be rewound and replayed. It also pays off when two simulations must run side by side, as Overwatch's killcam does. A game that only predicts a character can use the engine's character movement, and converting a working object-oriented game to ECS just to get netcode is rarely worth it.

## Not when

Do not rewrite a working game into ECS to get prediction; put the same discipline (explicit state, one step function, deferred side effects) into the code you have. Do not predict outcomes a player cannot accept having taken back, such as a death.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Fixed tick length: responsiveness against CPU and bandwidth
- How far the client runs ahead: missing inputs on the server against felt delay
- Input redundancy in each packet: hides loss without resends
- Which components are predicted: resimulation cost and how much can be taken back
- Where side effects are created: whether a replay duplicates them
- Quantization: whether client and server compare equal
- Rewind clamp: shooter's accuracy against victims hit behind cover

## Shipping bar

What a shipped version does that a first working version leaves out: Inputs since the last acknowledged state travel in every packet; when the server runs short of inputs it says so and the client simulates slightly faster until the buffer refills; side effects are queued and created in one place; only entities the shot can cross are rewound; above about 220 ms round trip hit impacts wait for the server.

Signs of the first-try version, to look for in a render or a run:
- Lost packets become lost button presses
- The same impact effect or sound plays again after a correction
- The server rewinds the whole world for every shot
- A high-ping shooter hits players long after they reached cover

From [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw).

## Targets and checks

Force a correction every tick in a test build and compare with a run without it: state hashes must match and each effect must be spawned once. Run with 150 ms of added latency and 5% loss and log mispredictions per minute with the component that differed. Grep predicted systems for fields, statics and direct spawn calls; there should be none. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before adding prediction to an ECS game, list every piece of state the predicted frame reads or writes and put it in components: no fields in systems, no statics, one-off state in singleton components. Run predicted systems on a fixed tick in an explicit order with the same code on client and server. Keep per-tick ring buffers of inputs and of the predicted components; on a server state that differs, restore it and re-run only the predicted systems up to the present. Route spawns of effects, sounds and damage into pending-record components that one system drains after simulation, keyed by tick and source so a replay cannot add them twice. Send the last unacknowledged inputs in every packet. For hit tests, rewind entities that have a history component and only those the shot's path can cross, and keep damage as a separate component applied on the server.

- **Unity:** Netcode for Entities: put predicted gameplay in PredictedSimulationSystemGroup, filter queries on the Simulate tag so only entities being resimulated run, and use prediction smoothing for corrections. Lag compensation is queried through PhysicsWorldHistorySingleton. Every snapshot can trigger several resimulated ticks, so profile the client's catch-up cost.
- **Unreal:** Mass gives fragments (data) and stateless processors, but its documentation describes no prediction or rollback: keep predicted characters on CharacterMovementComponent, or write your own tick-stamped history for a fragment set.
- **Godot:** No built-in ECS or rollback. Keep predicted state in plain data objects stepped from _physics_process in a fixed order, and keep nodes as the view; netfox is an addon with rollback for server-authoritative games.

## Traps

Leaving state in a system or a static, so a replay starts from the present instead of the past. Spawning effects and sounds from inside predicted code, so they play once per replay. Iterating entities in an order that differs between client and server. Predicting damage or death on the client and then taking it back. Using the ECS as the structure for everything, including physics, pathfinding and audio internals, which have their own data and only need a thin component in front.

## In VR

Do not predict or correct the head: it follows the headset on the client. Predict hands and held objects only if a correction can be smoothed where the player cannot feel it snap.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw) (Timothy Ford (Blizzard), 2017). The source of this lesson: the ECS rules, singletons and deferment from minute 1, the clock, prediction and input loss from minute 25, hit registration from minute 35.
- [Introduction to prediction](https://docs.unity3d.com/Packages/com.unity.netcode@1.5/manual/intro-to-prediction.html) (Unity Technologies, 2025). A shipping ECS netcode package: the client running ahead by a few ticks, rollback and replay, and what resimulation costs.
- [Prediction in Netcode for Entities](https://docs.unity3d.com/Packages/com.unity.netcode@1.5/manual/prediction.html) (Unity Technologies, 2025). Which systems belong in the predicted group and which entities a resimulated tick touches.
- [Overview of Mass Entity in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-entity-in-unreal-engine) (Epic Games). Unreal's data-oriented framework: fragments hold data, processors are stateless. Read what it gives you before planning netcode on it.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc) (David Aldridge (Bungie), 2011). A different answer from a game without prediction of most mechanics: the host decides, and the lag is hidden feature by feature.

Shipped games:

- **Overwatch**: An entity component system on a fixed tick made prediction and resimulation manageable: components hold state and no behavior, systems hold behavior and no state, and systems run in a set order. One-off state moved into singleton components. Large side effects such as impact effects are queued and created in one place later in the frame. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
