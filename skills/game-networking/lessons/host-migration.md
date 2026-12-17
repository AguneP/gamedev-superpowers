# Host migration

Also called: host leaves, host disconnect, migrate host, peer-to-peer session recovery, HostMigrationToken, Photon Fusion, session recovery, player-hosted games, listen server host quits, host quit, new host.

When a player-host disconnects, the replacement may have only a checkpoint. Compare the last confirmed tick with the last saved tick. A retained input log can close the gap if the simulation replays deterministically.

**Read first** [Disconnect & Reconnect Sample](https://doc.photonengine.com/fusion/v2/technical-samples/fusion-disconnect-reconnect) by Photon. Walk through restoring objects from a previously uploaded snapshot.

## When to use it

Use for player-hosted sessions that must survive a departure. Decide which state can roll back and which transactions need separate durable storage.

## When not to use it

Do not build host migration for dedicated-server games, for short matches where ending the session is acceptable, or for turn-based games with small state: restore the last save or let players rejoin. Check whether your networking layer already provides it (some provide a migration token) before writing your own. Replaying inputs only works with a deterministic simulation; if yours is not, restore the checkpoint and accept the rollback.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Elect one successor through a session service, invalidate the old lease, restore a versioned snapshot and replay available confirmed inputs exactly once. Test an abrupt disconnect between checkpoints.

- **Unity:** Photon Fusion’s Unity sample uses HostMigrationToken and HostMigrationResume to restore network objects.
- **Unreal:** Keep stable player IDs outside transient connections and rebuild replicated actors on the successor.
- **Godot:** Recreate the multiplayer peer, remap peer IDs and reapply authority consistently on all peers.

## Symptoms

- host quits and match ends
- progress rolls back after disconnect
- two hosts after reconnect

## Mistakes to avoid

A snapshot held only by the departing host cannot help. Replicate checkpoints before failure. A replay also needs random seeds, timers and a contiguous history. Never reissue external purchases during replay.

## Check that it worked

In a three-peer test, kill the host process abruptly (no clean disconnect) between checkpoints. Assert exactly one successor is elected within a limit (for example 5 s), no two peers believe they are host, and a hash of world state at the same tick is equal on all peers after replay. Assert each external purchase or reward is issued once, not again on replay. Run it 100 times with random kill ticks, under 150 ms latency and 2% loss.

## In VR

Preserve local tracking and show a reconnect status. Restore shared anchors before avatars resume.

## Shipped games

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)

## Sources

- [Disconnect & Reconnect Sample](https://doc.photonengine.com/fusion/v2/technical-samples/fusion-disconnect-reconnect) (Photon, Fusion 2, Host migration). Walk through restoring objects from a previously uploaded snapshot.
- [Shared World Shooter: Destiny’s Networked Mission Architecture — slides](https://media.gdcvault.com/gdc2015/presentations/Truman_Justin_Shared_World_Shooter.pdf) (Justin Truman, 2015, Slides 48–53 and speaker notes). Follow what happens when a player hosting physics leaves a public area.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 6, Peer-to-Peer & Host Migration). Explains host election, state snapshots and resuming cleanly after a host disconnects.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/host-migration

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
