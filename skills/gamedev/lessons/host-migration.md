# Host migration

Also called: host leaves, host disconnect, migrate host, peer-to-peer session recovery, HostMigrationToken, Photon Fusion, session recovery, player-hosted games, listen server host quits, host quit, new host.

Recover a session after the host leaves. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/host-migration/

## Symptoms

- host quits and match ends
- progress rolls back after disconnect
- two hosts after reconnect

## Use it when

Use for player-hosted sessions that must survive a departure. Decide which state can roll back and which transactions need separate durable storage.

## Not when

Do not build host migration for dedicated-server games, for short matches where ending the session is acceptable, or for turn-based games with small state: restore the last save or let players rejoin. Check whether your networking layer already provides it (some provide a migration token) before writing your own. Replaying inputs only works with a deterministic simulation; if yours is not, restore the checkpoint and accept the rollback.

## Targets and checks

In a three-peer test, kill the host process abruptly (no clean disconnect) between checkpoints. Assert exactly one successor is elected within a limit (for example 5 s), no two peers believe they are host, and a hash of world state at the same tick is equal on all peers after replay. Assert each external purchase or reward is issued once, not again on replay. Run it 100 times with random kill ticks, under 150 ms latency and 2% loss. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Elect one successor through a session service, invalidate the old lease, restore a versioned snapshot and replay available confirmed inputs exactly once. Test an abrupt disconnect between checkpoints.

- **Unity:** Netcode for Entities has host migration built on Unity's sessions: the host uploads snapshots at intervals and the new host restores the last one, so progress since then is lost. Netcode for GameObjects has none in client-server mode; its distributed authority topology promotes a new session owner instead. Photon Fusion passes a HostMigrationToken to HostMigrationResume to restore network objects.
- **Unreal:** Nothing built in for a listen server: when the host leaves, clients are disconnected. Keep stable player IDs outside transient connections, have the successor open the map as a listen server, restore the state and let the others travel to it.
- **Godot:** Recreate the multiplayer peer, remap peer IDs and reapply authority consistently on all peers.

## Traps

A snapshot held only by the departing host cannot help. Replicate checkpoints before failure. A replay also needs random seeds, timers and a contiguous history. Never reissue external purchases during replay.

## In VR

Preserve local tracking and show a reconnect status. Restore shared anchors before avatars resume.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Disconnect & Reconnect Sample](https://doc.photonengine.com/fusion/v2/technical-samples/fusion-disconnect-reconnect) (Photon, Fusion 2, Host migration). Walk through restoring objects from a previously uploaded snapshot.
- [Shared World Shooter: Destiny’s Networked Mission Architecture — slides](https://media.gdcvault.com/gdc2015/presentations/Truman_Justin_Shared_World_Shooter.pdf) (Justin Truman, 2015, Slides 48–53 and speaker notes). Follow what happens when a player hosting physics leaves a public area.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 6, Network Topologies and Sample Games). Client-server and peer-to-peer topologies, and what it means when one player's machine is the server.
- [Shared World Shooter: Destiny's Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s) (Justin Truman (Bungie), GDC 2015). Host migration of mission hosts in a shipped console game.

Shipped games:

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)
