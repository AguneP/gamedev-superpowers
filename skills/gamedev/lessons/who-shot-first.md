# Who shot first: Halo: Reach networking

Also called: host authority, prediction, shot first, hiding latency, sequence diagram, state replication, unreliable events, network priority, relevance, favor the shooter.

Decide who is right, then decide where the delay hides. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/who-shot-first/

## Symptoms

- 'I shot first and still died'
- a shield or parry was pressed in time and did not count
- the button feels dead until the server answers
- players warp after a paired animation
- a pile of props suddenly uses the whole packet
- 16 players work on the LAN and not over the internet

## Use it when

Use this way of deciding for any server or host authoritative action game, feature by feature, before writing its netcode. It matters most for timed defensive moves, throws, melee trades and paired animations. It matters less in co-op, where trusting the client costs little, and it does not apply to lockstep or rollback games, where every machine runs the same simulation.

## Not when

Do not shorten defensive timers for latency without a cap and the designer's agreement: the other players lose reaction time. Do not use host-decided confirmation in a rollback fighting game, where the frame itself is replayed.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Who decides each result: fairness against responsiveness
- Where the round trip is hidden in the animation
- Changing timers or rules so latency costs the player who cares less
- Delivery guarantee per message: eventual, none or reliable
- Priority and relevance rules per object
- Which machine hosts: a better host can matter as much as less bandwidth
- Cosmetic smoothing of corrections, kept apart from the simulated position

## Shipping bar

What a shipped version does that a first working version leaves out: Each mechanic is split: the animation starts at once, the result waits for the host, and the delay has a named hiding place or a changed timer. The bandwidth target is met in a full match with no lag marks from testers, using a per-object profiler that replays with the recording.

Signs of the first-try version, to look for in a render or a run:
- Every mechanic is networked the same way
- The wind-up only starts when the server replies
- Invulnerability starts later than the player saw it
- Nobody can say why one object was updated late

Measured cost: Halo: Reach reported a 16-player game without perceived lag at 250 kbit/s total, and about 1.8 ms of one Xbox 360 hardware thread for prioritization on the host at maximum bandwidth.

From [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc).

## Targets and checks

For each timed mechanic, script the press on the last frame it should work and run it at 0, 100 and 200 ms round trip: the result must match the client's screen or the design note must say why not. Log bytes per object type per client and check no idle class is in the top five. Confirm an object left alone eventually reaches every client at its final state. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before networking a mechanic, draw it as a two-column sequence diagram (client, host) with one-way latency on every arrow. Mark which steps are cosmetic and predicted and which change game state and are decided by the host. For each, name where the round trip is hidden: a wind-up, a camera move, an effect covering the delay, or a shortened timer on the host. If the diagram shows no place where it is paid, expect a warp or a disagreement and redesign. If nothing hides it, propose a change to the mechanic to the designer and state who benefits and who sees it. For replication, treat state as eventually delivered and events as droppable, and rank objects per client by relevance and gameplay rules, with a cap on how many stale low-priority objects may jump into one packet. Test with added latency, jitter and loss and record moments players mark as lag.

- **Unity:** Netcode for GameObjects: decide in Rpc(SendTo.Server) methods, start the wind-up animation locally, and confirm with NetworkVariable state; measure round trip with NetworkManager.NetworkConfig.NetworkTransport.GetCurrentRtt. Netcode for Entities ranks ghosts by the Importance set on GhostAuthoringComponent.
- **Unreal:** Start montages locally and confirm through server RPCs and replicated properties; use unreliable multicasts for droppable events. Per-actor NetPriority and GetNetPriority rank what fits a saturated connection; APlayerState::GetPingInMilliseconds gives the round trip estimate.
- **Godot:** Use @rpc methods to the server for requests, start the animation in the caller, and replicate state with MultiplayerSynchronizer; unreliable RPCs suit droppable events. Godot has no per-object priority, so rank updates in your own code.

## Traps

Predicting a result on the client with no plan for the answer being no. Waiting for the host before showing anything at all, so the button feels broken. Hiding the lag from the wrong player: the one who pressed the button cares about the exact frame, the others rarely do. Sending everything reliably, which builds a queue on a bad line. One priority for a whole class of objects, which once let idle grenades on the ground eat about a fifth of Reach's bandwidth. Judging lag by whether the testers won.

## In VR

A hand or head action must show at once on the person doing it. Hide the round trip in the effect on the target, never in the player's own arm.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc) (David Aldridge (Bungie), 2011). The source of this lesson. Protocols from minute 15, priority from 21, grenade, armor lock and assassinations from 26, the four design rules from 52, tools and savings from 57.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking) (David Aldridge (Bungie), 2011). The session's own page, with the official summary.
- [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw) (Timothy Ford (Blizzard), 2017). The dedicated-server contrast: it predicts abilities and hits and takes mispredictions back.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve). Prediction, interpolation and lag compensation in another shipped engine, and the oddities each one causes.
- [State Synchronization](https://gafferongames.com/post/state_synchronization/) (Glenn Fiedler, 2015). A small, complete version of ranking state updates into a packet.

Shipped games:

- **Halo: Reach**: Deciding per feature what to predict, what to keep authoritative and how to prioritize replication made 16-player console matches feel fair. [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking)
