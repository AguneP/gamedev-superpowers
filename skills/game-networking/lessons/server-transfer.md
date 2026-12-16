# Server transfer

As a player approaches a boundary, server A can prepare server B while A still simulates movement. Compare a cold transfer with one that starts early. The pause is the preparation time left at the crossing. This simplified model assumes an instantaneous final commit.

## When to use it

Use for planned movement between zones. Loading scenery, subscribing to neighbors and transferring write authority are separate operations.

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

## In VR

Continue local head tracking during a stall. Avoid snapping the tracking origin to a delayed network pose.

## Shipped games

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)

## Sources

- [High-Level Development of Multiserver Online Games](https://doi.org/10.1155/2008/327387) (Frank Glinka et al., 2008, Section 7 · Seamless Game World and Zone Migration). Explains how overlapping regions can prepare a destination before the crossing.
- [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s) (Justin Truman, 2015, GDC 2015 · Public bubbles and physics hosts). Bungie separates mission continuity from the machines simulating a local encounter.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 10, Dedicated Servers & Sharding). Covers server authority handoffs, session state and cross-zone persistence.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/server-transfer
