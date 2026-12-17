---
name: game-networking
description: "MUST read before writing multiplayer or online game code, including netcode, sync, clients, servers, lobbies, prediction, interpolation, lockstep, lag compensation, RPCs, replication, interest management or host migration. Also for rubber-banding, teleporting or desync. Use even for simple requests."
---

# Multiplayer

Send requests, predict motion, filter updates and transfer players between servers.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
