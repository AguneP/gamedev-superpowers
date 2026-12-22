# Snapshot compression and delta encoding

Also called: delta compression, delta encoding, quantization, smallest three, baseline, bit packing, snapshot compression.

Send only what changed since the last snapshot the client confirmed. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/snapshot-delta-compression/

## Symptoms

- snapshots too large
- bandwidth spikes under packet loss
- client state corrupted after a lost packet
- objects jitter by a millimeter

## Use it when

Whenever snapshots carry many entities whose state often repeats: physics props at rest, players standing still, doors, pickups. Use it once quantization alone no longer fits the bandwidth budget.

## Not when

Do not build custom delta encoding when the engine's replication already sends only changed properties and fits the budget. For tiny games with a few entities, quantization alone is enough.

## Targets and checks

Log bytes per snapshot and baseline age per client over a match. Run with simulated loss of 0%, 5% and 20% and check the client's decoded state equals the server's quantized state every tick (hash both). Compare average size against raw floats; aim for at least a 5× reduction in typical scenes. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Quantize every replicated field to the precision the game needs (positions to millimeters over the world bounds, angles to 9–10 bits per component with smallest-three quaternions, velocities to bounded ranges). Encode each snapshot as a delta against the newest snapshot the client has acknowledged, with a per-entity changed bit and per-field changed bits for large entities. Keep a ring buffer of sent snapshots per client, send a full snapshot when no baseline is available, and bit-pack the result. Measure bytes per snapshot at 0%, 5% and 20% loss.

- **Unity:** Netcode for GameObjects' NetworkTransform has Use Half Float Precision, Use Quaternion Synchronization and Use Quaternion Compression, and sends only the axes that moved past their threshold. Netcode for Entities delta-compresses against acknowledged snapshots; set the precision per field with [GhostField(Quantization = 100)].
- **Unreal:** Replication already sends changed properties only; use quantized types (FVector_NetQuantize, NetQuantize10/100) and NetSerialize for compact custom structs, or the Iris replication system's serializers.
- **Godot:** MultiplayerSynchronizer sends watched properties only when they change ('on change' mode); quantize values yourself before syncing them.

## Traps

Delta-encoding against the previous sent snapshot instead of an acknowledged one, which breaks the first time a packet is lost. Quantizing differently on the server's simulation and the encoding, so the client's predicted state drifts. Running out of history when acks are delayed. Compressing before deciding relevance, so the bytes go to objects the client does not need.

## In VR

Avatar head and hand poses compress well with smallest-three rotations and positions quantized relative to the player's origin.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Snapshot Compression](https://gafferongames.com/post/snapshot_compression/) (Glenn Fiedler, 2015). Worked example from raw floats to quantized, smallest-three and delta-encoded snapshots, with bandwidth at each step.
- [Snapshot Interpolation](https://gafferongames.com/post/snapshot_interpolation/) (Glenn Fiedler, 2014). Why the client needs a buffer of snapshots and what loss does to it.
- [State Synchronization](https://gafferongames.com/post/state_synchronization/) (Glenn Fiedler, 2015). Sending state with priority accumulators when the full snapshot does not fit.
- [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php) (Fabien Sanglard, 2012). How Quake 3 delta-compressed snapshots against the last acknowledged one.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 4, Object Serialization). Bit packing and compression of replicated state.
- [The TRIBES Engine Networking Model](https://www.gamedevs.org/uploads/tribes-networking-model.pdf) (Mark Frohnmayer, Tim Gift (Dynamix), Ghost Stream Manager, pages 8 to 11). The other way to send only what changed: a mask of changed fields per object and per client, and notice of lost packets, so a lost field is sent again only if nothing newer has gone out.

Shipped games:

- **Quake III Arena**: The server sends delta-compressed snapshots against the last one the client acknowledged over plain UDP, so lost packets never need resending. [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php)
