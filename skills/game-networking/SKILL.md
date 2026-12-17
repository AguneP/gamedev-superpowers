---
name: game-networking
description: "Use when building multiplayer: prediction, interpolation, lockstep, lag compensation, RPCs, interest management and host migration. Also when players rubber-band or desync."
---

# Multiplayer

Send requests, predict motion, filter updates and transfer players between servers.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Interpolation and extrapolation (netcode)](lessons/network-interpolation.md) (snapshot interpolation, entity interpolation, dead reckoning, extrapolation, jitter buffer, interpolation delay) | other players jitter or teleport; remote players move smoothly but are hard to hit; characters slide past corners and snap back |
| [Client-side prediction and reconciliation](lessons/client-prediction.md) (prediction and reconciliation, server reconciliation, input prediction, rubber banding, CharacterMovementComponent prediction, Mover plugin) | your own character responds a ping-length after you press a key; you snap back or rubber-band when the server corrects you; you shot right at someone but the hit did not count |
| [RPCs & replicated state](lessons/rpc-replication.md) (RPC, remote procedure call, NetworkVariable, RepNotify, replicated variables, late joiner) | gate stays closed for late joiners; RPC arrived before the state; reconnecting loses a switch |
| [Lag compensation (server rewind)](lessons/lag-compensation.md) (server rewind, hit registration, hitreg, favor the shooter, backwards reconciliation, shot behind cover) | players must aim ahead of moving targets by their ping; 'I was already behind the wall' complaints in killcams; hit markers appear but no damage is dealt |
| [Deterministic lockstep and input replays](lessons/deterministic-lockstep.md) (lockstep, input replay, replays, RTS netcode, deterministic simulation, desync) | players see different outcomes of the same battle; a replay plays back correctly at first, then units walk into walls; the whole game stutters when one player's connection hiccups |
| [Interest management](lessons/interest-management.md) (relevancy, area of interest, AOI, network culling, NetCullDistanceSquared, Replication Graph) | bandwidth spikes in crowds; players pop in near a boundary; replication graph sends too much |
| [Server transfer](lessons/server-transfer.md) (seamless zone transfer, zone handoff, server meshing, sharding, cross-server travel, seamless travel) | freeze at zone border; server handoff duplicates inventory; seamless travel stalls |
| [Host migration](lessons/host-migration.md) (host leaves, host disconnect, migrate host, peer-to-peer session recovery, HostMigrationToken, Photon Fusion) | host quits and match ends; progress rolls back after disconnect; two hosts after reconnect |
