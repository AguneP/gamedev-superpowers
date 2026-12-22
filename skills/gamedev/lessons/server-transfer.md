# Server transfer

Also called: seamless zone transfer, zone handoff, server meshing, sharding, cross-server travel, seamless travel, MMO zone borders, cell borders, authority handoff, world server handover, SpatialOS, zone load balancing.

Cross a zone without losing authority. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/server-transfer/

## Symptoms

- freeze at zone border
- server handoff duplicates inventory
- seamless travel stalls

## Use it when

Use for planned movement between zones. Loading scenery, subscribing to neighbors and transferring write authority are separate operations.

## Not when

Do not build a multi-server handoff protocol for a game that runs in one server process, uses lobbies and matches, or changes areas behind a loading screen; a scene change that saves state through a session service is enough. Signals that you need it: one continuous world split across several server processes, and players crossing the border during play. Start with the loading screen version and add early preparation only when the measured pause at the border is unacceptable. Check first whether the freeze at the border is the client loading assets; streaming fixes that, a handoff does not.

## Targets and checks

Simulate a crossing at 150 ms latency and 2% loss and measure the pause, from the last tick simulated on A to the first accepted input on B. Report it for a cold transfer and for one prepared early, and assert the prepared one stays under your limit (for example 500 ms). After the transfer let A send one more write with the old epoch to the database and to B, and assert both reject it and the state is unchanged. Kill B mid-transfer and assert the player resumes with exactly one owner. Run 1,000 random transfers with random drops and assert no duplicated or lost entities and rewards. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Stage a snapshot at B while A owns the player. Freeze at an agreed tick, apply the final delta and atomically change the owner and epoch. Reject stale writes and resume from the next input.

- **Unity:** Preload additive scenes, then coordinate the owner record and reconnection in your session service.
- **Unreal:** Seamless travel keeps selected actors through a map change inside one server process. Moving a player between server processes needs your own transfer protocol; the MultiServerReplication plugin connects several server processes but is still experimental in 5.9.
- **Godot:** Stage the destination scene with threaded loading. Restore stable entity IDs before routing new peer input.

## Traps

Two active writers can duplicate rewards. Enforce the epoch at the write destination. On timeout read the owner record before resuming either side. The example protocol is illustrative and independent of Bungie’s implementation.

## In VR

Continue local head tracking during a stall. Avoid snapping the tracking origin to a delayed network pose.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [High-Level Development of Multiserver Online Games](https://doi.org/10.1155/2008/327387) (Frank Glinka et al., 2008, Section 7 · Seamless Game World and Zone Migration). Explains how overlapping regions can prepare a destination before the crossing.
- [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s) (Justin Truman, 2015, GDC 2015 · Public bubbles and physics hosts). Bungie separates mission continuity from the machines simulating a local encounter.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 9, Scalability (server partitioning and instancing)). Covers server authority handoffs, session state and cross-zone persistence.
- [Shared World Shooter: Destiny's Networked Mission Architecture (slides)](https://media.gdcvault.com/gdc2015/presentations/Truman_Justin_Shared_World_Shooter.pdf) (Justin Truman (Bungie), GDC 2015). Slides on moving players between activity hosts and the shared world.

Shipped games:

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)
