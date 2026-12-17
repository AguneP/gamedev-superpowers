# Client-side prediction and reconciliation

Also called: prediction and reconciliation, server reconciliation, input prediction, rubber banding, CharacterMovementComponent prediction, Mover plugin, Network Prediction, netfox, resimulation, predicted ghosts, server correction, lag hiding.

In an online game the server owns the truth, but a round trip to it takes 50 to 200 ms. If the player waited for the server before moving, every input would feel late. Client-side prediction runs the player's own movement locally the instant the input is pressed and sends the input to the server with a sequence number. When the server's authoritative state comes back, the client rewinds to it, replays every input the server has not seen yet, and only then shows the result, which is reconciliation. If the prediction was right the correction is invisible; if not, the error is smoothed away over a few frames instead of snapping. Lag compensation is the server-side partner: when checking a shot, the server rewinds other players to where the shooter saw them.

**Read first** [Client-Side Prediction and Server Reconciliation](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html) by Gabriel Gambetta. The clearest walk-through with a live demo: predict locally, number your inputs, and replay unacknowledged ones when the server state arrives.

## When to use it

Any online game where a player controls a character through a server with noticeable latency: shooters, action games, physics-light platformers. Not needed for turn-based games, or for local multiplayer and lockstep RTS, where everyone waits for the same inputs anyway.

## When not to use it

Don't add prediction and reconciliation to turn-based, lockstep or local-only games, or when latency is so low (about 50 ms or less) that waiting for the server feels fine. If the engine already predicts (Unreal's CharacterMovementComponent, Netcode for Entities predicted ghosts), use it and write your own only for custom movement. Predict only the local player; other players are interpolated. If your movement runs through a physics engine that is not deterministic on a fixed step, prediction will correct constantly.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Predict only the local player (movement, firing, cooldowns), never other players, who are interpolated. Run the movement code as a deterministic function of state and input on a fixed tick, shared by client and server. Keep a ring buffer of unacknowledged inputs with sequence numbers; on each server update, reset to the server state, replay the buffered inputs, and blend any remaining position error out over about 100 ms. For hit detection, rewind other players on the server to the shooter's view time, capped at a maximum rewind (about 200 ms).

- **Unity:** Netcode for Entities: predicted ghosts (GhostAuthoringComponent > Predicted), PredictedSimulationSystemGroup, IInputComponentData with automatic rollback/resimulation; Netcode for GameObjects has no built-in prediction.
- **Unreal:** CharacterMovementComponent client prediction via FSavedMove_Character and ServerMove/ClientAdjustPosition; Network Prediction plugin or the Mover plugin (UE 5.4+, still marked experimental) for custom pawns.
- **Godot:** No built-in prediction: buffer numbered inputs, replay on server snapshot from MultiplayerSynchronizer/RPCs, or use a community addon such as netfox.

## Symptoms

- your own character responds a ping-length after you press a key
- you snap back or rubber-band when the server corrects you
- you shot right at someone but the hit did not count
- movement feels fine on LAN but terrible at 100 ms
- client and server disagree on doors, lifts or physics objects

## Mistakes to avoid

Predicting with different code or a different tick rate than the server, so every update is a correction. Snapping to the corrected position instead of smoothing it. Predicting other players, which makes them teleport. Running the simulation on variable frame time. No cap on lag-compensation rewind, so high-ping players hit people who are already behind cover.

## Check that it worked

Run client and server with simulated latency of 50, 100 and 200 ms and about 2% packet loss, using the transport's network simulator or Unreal's `Net PktLag` and `Net PktLoss` console commands. Log the difference between predicted and server position at every acknowledgement: with identical code it should be near zero on open ground, and corrections per minute should be rare. Assert the same input sequence gives identical state on client and server. Check the smoothing: no single-frame position jump over about 5 cm at 60 fps, and press-to-motion delay of one frame at every ping.

## In VR

The local head and hands are never predicted or corrected by the server; they always follow tracking. Predict only locomotion and held objects, and correct with gentle blending, because a server snap that moves the camera can cause motion sickness.

## Shipped games

- **Overwatch**: An ECS architecture with a fixed simulation tick made prediction, rollback and resimulation manageable in a competitive shooter. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
- **Rocket League**: A fixed 120 Hz physics tick with client prediction and server corrections keeps a physics-driven car game playable online. [It IS Rocket Science! The Physics of 'Rocket League' Detailed](https://gdcvault.com/play/1024972/It-IS-Rocket-Science-The)
- **Halo: Reach**: Deciding per feature what to predict, what to keep authoritative and how to prioritize replication made 16-player console matches feel fair. [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking)
- **Half-Life (1998)**: Half-Life's client predicts the local player's movement right away so input feels instant, then corrects to the server. When you fire, the server rewinds other players to where you saw them, so you hit what you aimed at even with lag. [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization)
- **Quake III Arena**: The server sends delta-compressed snapshots against the last one the client acknowledged over plain UDP, so lost packets never need resending. [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php)

## Sources

- [Client-Side Prediction and Server Reconciliation](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html) (Gabriel Gambetta, 2017). The clearest walk-through with a live demo: predict locally, number your inputs, and replay unacknowledged ones when the server state arrives.
- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://www.gamedevs.org/uploads/latency-compensation-in-client-server-protocols.pdf) (Yahn W. Bernier (Valve), 2001). The Half-Life paper that defined input prediction, shared movement code on client and server, and server-side lag compensation for hit detection.
- [Lag Compensation](https://www.gabrielgambetta.com/lag-compensation.html) (Gabriel Gambetta, 2017). Why the server rewinds other players to what the shooter saw, and the 'shot behind cover' trade-off that comes with it.
- ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). Deterministic fixed-tick simulation, input prediction, rollback and resimulation in a shipped competitive shooter.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking) (David Aldridge (Bungie), 2011). How a console shooter decides what to predict, what to make authoritative and how to prioritize replication on limited bandwidth.
- [What Every Programmer Needs To Know About Game Networking](https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/) (Glenn Fiedler, 2010). The history from peer-to-peer lockstep to client/server with prediction, and why each model was adopted.
- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) (Yahn W. Bernier (Valve), 2001). The classic Half-Life netcode paper: client-side prediction of your own movement plus server-side lag compensation that rewinds other players when you shoot.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve, 2009). How Source sends snapshots at a tick rate, interpolates entities about 100 ms in the past, predicts the local player, and rewinds for hit checks.
- [Quake Source Code Review: network](https://fabiensanglard.net/quakeSource/quakeSourceNetWork.php) (Fabien Sanglard, 2009). Quake's client/server split and its prediction section, the lineage Half-Life's netcode came from.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Ch. 8 Improved Latency Handling: Client Side Prediction; Server Side Rewind). Predicting the local player, reconciling with the server, and rewinding to judge hits.
- [8 Frames in 16ms: Rollback Networking in 'Mortal Kombat' and 'Injustice 2'](https://www.gdcvault.com/play/1025471/8-Frames-in-16ms-Rollback) (Michael Stallone (NetherRealm Studios), 2018). Moving a shipped engine from lockstep to rollback: what had to change to resimulate up to 8 frames inside one 16 ms frame.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/client-prediction

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
