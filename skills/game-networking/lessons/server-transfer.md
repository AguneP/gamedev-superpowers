# Server transfer

Also called: seamless zone transfer, zone handoff, server meshing, sharding, cross-server travel, seamless travel, MMO zone borders, cell borders, authority handoff, world server handover, SpatialOS, zone load balancing.

As a player approaches a boundary, server A can prepare server B while A still simulates movement. Compare a cold transfer with one that starts early. The pause is the preparation time left at the crossing. This simplified model assumes an instantaneous final commit.

**Read first** [High-Level Development of Multiserver Online Games](https://doi.org/10.1155/2008/327387) by Frank Glinka et al.. Explains how overlapping regions can prepare a destination before the crossing.

## When to use it

Use for planned movement between zones. Loading scenery, subscribing to neighbors and transferring write authority are separate operations.

## When not to use it

Do not build a multi-server handoff protocol for a game that runs in one server process, uses lobbies and matches, or changes areas behind a loading screen; a scene change that saves state through a session service is enough. Signals that you need it: one continuous world split across several server processes, and players crossing the border during play. Start with the loading screen version and add early preparation only when the measured pause at the border is unacceptable.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Stage a snapshot at B while A owns the player. Freeze at an agreed tick, apply the final delta and atomically change the owner and epoch. Reject stale writes and resume from the next input.

- **Unity:** Preload additive scenes, then coordinate the owner record and reconnection in your session service.
- **Unreal:** Seamless travel can preserve selected actors during map changes. A separate server process still needs a transfer protocol.
- **Godot:** Stage the destination scene with threaded loading. Restore stable entity IDs before routing new peer input.

## Symptoms

- freeze at zone border
- server handoff duplicates inventory
- seamless travel stalls

## Mistakes to avoid

Two active writers can duplicate rewards. Enforce the epoch at the write destination. On timeout read the owner record before resuming either side. The example protocol is illustrative and independent of Bungie’s implementation.

## Check that it worked

Simulate a crossing at 150 ms latency and 2% loss and measure the pause, from the last tick simulated on A to the first accepted input on B. Report it for a cold transfer and for one prepared early, and assert the prepared one stays under your limit (for example 500 ms). Send a stale write with the old epoch to A after the transfer and assert it is rejected and state is unchanged. Kill B mid-transfer and assert the player resumes with exactly one owner. Run 1,000 random transfers with random drops and assert no duplicated or lost entities and rewards.

## In VR

Continue local head tracking during a stall. Avoid snapping the tracking origin to a delayed network pose.

## Shipped games

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)

## Sources

- [High-Level Development of Multiserver Online Games](https://doi.org/10.1155/2008/327387) (Frank Glinka et al., 2008, Section 7 · Seamless Game World and Zone Migration). Explains how overlapping regions can prepare a destination before the crossing.
- [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s) (Justin Truman, 2015, GDC 2015 · Public bubbles and physics hosts). Bungie separates mission continuity from the machines simulating a local encounter.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 10, Dedicated Servers & Sharding). Covers server authority handoffs, session state and cross-zone persistence.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/server-transfer

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
