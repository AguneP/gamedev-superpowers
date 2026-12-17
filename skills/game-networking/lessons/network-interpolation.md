# Interpolation and extrapolation (netcode)

Also called: snapshot interpolation, entity interpolation, dead reckoning, extrapolation, jitter buffer, interpolation delay, rollback netcode, GGPO, netcode rollback, NetworkTransform, smoothing remote players, choppy remote players.

The upper lane holds the newest received state. The lower lane plays back older snapshots in server timestamp order. Its default target is 150 ms behind live motion, including 50 ms of simulated transit and 100 ms of extra buffering. When the next position arrives too late, the lower robot has nothing left to play back and must guess or stop.

**Read first** [Snapshot Interpolation](https://gafferongames.com/post/snapshot_interpolation/) by Glenn Fiedler. Buffering snapshots and rendering in the past: how much delay you need for a given send rate and packet loss.

## When to use it

Use for remote motion when updates are sparse or uneven. Treat teleports as discontinuities and clear stale samples.

## When not to use it

Do not interpolate the local player: it makes your own character lag behind input, so use prediction there. Snapshot interpolation does not fit deterministic lockstep or rollback games, where every peer simulates the same state. If updates arrive every frame on a LAN or in a small co-op game, the engine's own smoothing (NetworkTransform interpolation, character movement smoothing) is enough; do not write a buffer unless remote objects visibly stutter. Remote objects that snap at 10-30 Hz updates are the signal to interpolate. Shots that feel late are a lag-compensation problem, not an interpolation one.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Buffer snapshots by server timestamp. Subtract transit and a jitter allowance from estimated server time once. Blend the two positions around that target and use spherical interpolation for rotations. If the newer sample is missing, hold or extrapolate briefly. This demo caps prediction at 250 ms.

- **Unity:** Netcode for GameObjects: NetworkTransform interpolation (and its buffer settings); Netcode for Entities: GhostAuthoring interpolated vs predicted ghosts.
- **Unreal:** Character movement smooths simulated proxies (NetworkSmoothingMode = Exponential/Linear); Network Prediction plugin for custom pawns.
- **Godot:** MultiplayerSynchronizer replicates state; interpolate in _process from buffered snapshots (no built-in buffer).

## Symptoms

- other players jitter or teleport
- remote players move smoothly but are hard to hit
- characters slide past corners and snap back
- movement is choppy at 20 Hz send rate

## Mistakes to avoid

Setting the remote transform directly from each packet. An interpolation delay shorter than the send interval plus jitter, so the buffer keeps running dry. Extrapolating forever. Interpolating the local player (it then lags behind the input). Using local receive time instead of server time stamps.

## Check that it worked

Run with simulated 150 ms latency, 30 ms jitter and 2% loss at a 20 Hz send rate. Record a remote entity's position every rendered frame for 10 s and assert the largest frame-to-frame step is under 2x the median step (no snapping). Count frames with an empty buffer (extrapolating) and assert they are under 1%, and that extrapolation never exceeds the cap (250 ms). Assert the render delay equals your configured value within one frame. Teleport an entity and assert nothing is blended across the jump.

## Variants

Multiplayer synchronization architectures trade input responsiveness, bandwidth, cheat resistance and simulation determinism.

- **Deterministic lockstep** (1990s → (RTS)): Send only player inputs; every peer runs an identical fixed-point simulation at the same tick. Cost: tiny bandwidth, input delay = RTT. Good: scales to thousands of RTS units with kilobytes per second. Watch out: one slow peer stalls everyone; floating-point desync bugs are ruthless.
- **Rollback netcode (GGPO)** (2006 → (fighting games)): Predict remote inputs locally with zero delay; if a real input disagrees, rewind state and fast-forward. Cost: extra CPU resimulation. Good: crisp local feel in frame-tight 1v1 fighting and action games. Watch out: requires fast, deterministic snapshot save/restore; heavy for large player counts.
- **Server-authoritative snapshots + interpolation** (1999 → (Quake III, Source)): Server simulates truth and broadcasts world snapshots; clients render remote entities ~100 ms in the past. Cost: moderate bandwidth, smooth remote motion. Good: cheat-resistant, immune to packet jitter for remote actors. Watch out: local player feels sluggish unless paired with client-side prediction.
- **Client-side prediction + lag compensation** (2000 → (Counter-Strike, Overwatch)): Predict own movement immediately, reconcile against server snapshots, and rewind server hitboxes on shots. Cost: server history buffers + shared move code. Good: responsive FPS/action controls even at 80–120 ms ping. Watch out: high-ping shooters can hit targets who already ducked behind cover locally.

## In VR

Remote players' heads and hands are interpolated the same way; send hand poses at a steady rate and smooth them, since jittery remote hands are very visible in VR.

## Shipped games

- **Overwatch**: An ECS architecture with a fixed simulation tick made prediction, rollback and resimulation manageable in a competitive shooter. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
- **Rocket League**: A fixed 120 Hz physics tick with client prediction and server corrections keeps a physics-driven car game playable online. [It IS Rocket Science! The Physics of 'Rocket League' Detailed](https://gdcvault.com/play/1024972/It-IS-Rocket-Science-The)
- **Halo: Reach**: Deciding per feature what to predict, what to keep authoritative and how to prioritize replication made 16-player console matches feel fair. [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking)
- **Half-Life (1998)**: Half-Life's client predicts the local player's movement right away so input feels instant, then corrects to the server. When you fire, the server rewinds other players to where you saw them, so you hit what you aimed at even with lag. [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization)
- **Quake III Arena**: The server sends delta-compressed snapshots against the last one the client acknowledged over plain UDP, so lost packets never need resending. [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php)

## Sources

- [Snapshot Interpolation](https://gafferongames.com/post/snapshot_interpolation/) (Glenn Fiedler, 2014). Buffering snapshots and rendering in the past: how much delay you need for a given send rate and packet loss.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve, 2004). Interpolation delay (cl_interp), extrapolation limits, prediction and lag compensation as shipped in the Source engine.
- [Entity Interpolation](https://www.gabrielgambetta.com/entity-interpolation.html) (Gabriel Gambetta, 2017). A clear, interactive explanation of interpolation versus prediction and why remote entities are shown in the past.
- [Overwatch Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). Prediction, interpolation and rollback in a shipped competitive shooter.
- [Lag Compensation](https://developer.valvesoftware.com/wiki/Lag_Compensation) (Valve, 2007). The server-side rewind of player hitboxes in Source, with the coding side of it.
- [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php) (Fabien Sanglard, 2012). Snapshots delta-compressed against the last acknowledged state, a clean contrast to DOOM's input-only lockstep.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Ch. 8 Improved Latency Handling: Client Side Interpolation). Rendering remote objects slightly in the past to hide jitter.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/network-interpolation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
