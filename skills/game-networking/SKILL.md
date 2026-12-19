---
name: game-networking
description: "Multiplayer and netcode: interpolation, client prediction, RPCs and replication, lag compensation, lockstep, interest management, server transfer and host migration. Use when writing online game code (clients, servers, lobbies, sync), or for rubber-banding, teleporting players, hits that do not count or desync. Use it for small changes too: the lessons list starting values and engine traps."
---

# Multiplayer

Who owns the truth, how state travels, how latency is hidden, how bandwidth is budgeted, and how peers connect and recover.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [network](../game-verify/network.md), [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Authority models](lessons/authority-models.md) (authority, authoritative server, client authority, host authority, dedicated server, cheat prevention) | items duplicated between players; cheaters teleport or grant items; two players both win the same pickup |
| [RPCs & replicated state](lessons/rpc-replication.md) (RPC, remote procedure call, NetworkVariable, RepNotify, replicated variables, late joiner) | gate stays closed for late joiners; RPC arrived before the state; reconnecting loses a switch |
| [Interpolation and extrapolation (netcode)](lessons/network-interpolation.md) (snapshot interpolation, entity interpolation, dead reckoning, extrapolation, jitter buffer, interpolation delay) | other players jitter or teleport; remote players move smoothly but are hard to hit; characters slide past corners and snap back |
| [Client-side prediction and reconciliation](lessons/client-prediction.md) (prediction and reconciliation, server reconciliation, input prediction, rubber banding, CharacterMovementComponent prediction, Mover plugin) | your own character responds a ping-length after you press a key; you snap back or rubber-band when the server corrects you; you shot right at someone but the hit did not count |
| [Tick rate and bandwidth budgets](lessons/tick-rate-bandwidth.md) (tick rate, send rate, update rate, bandwidth budget, snapshot rate, cl_updaterate) | enemies are behind where they appear; server bandwidth bill too high; players on mobile data lag |
| [Interest management](lessons/interest-management.md) (relevancy, area of interest, AOI, network culling, NetCullDistanceSquared, Replication Graph) | bandwidth spikes in crowds; players pop in near a boundary; replication graph sends too much |
| [State sync with a priority accumulator](lessons/state-sync-priority.md) (priority accumulator, state synchronization priority, replication priority, network update priority, priority scheduling, weighted fair queueing) | some networked objects stop updating; far away objects drift out of sync on clients; resting props never snap back to where the server has them |
| [Lag compensation (server rewind)](lessons/lag-compensation.md) (server rewind, hit registration, hitreg, favor the shooter, backwards reconciliation, shot behind cover) | players must aim ahead of moving targets by their ping; 'I was already behind the wall' complaints in killcams; hit markers appear but no damage is dealt |
| [NAT traversal and relays](lessons/nat-traversal.md) (NAT, NAT traversal, hole punching, STUN, TURN, ICE) | some players can never join each other; connection works on LAN but not online; peer-to-peer connection drops in lobby |
| [Snapshot compression and delta encoding](lessons/snapshot-delta-compression.md) (delta compression, delta encoding, quantization, smallest three, baseline, bit packing) | snapshots too large; bandwidth spikes under packet loss; client state corrupted after a lost packet |
| [Deterministic lockstep and input replays](lessons/deterministic-lockstep.md) (lockstep, input replay, replays, RTS netcode, deterministic simulation, desync) | players see different outcomes of the same battle; a replay plays back correctly at first, then units walk into walls; the whole game stutters when one player's connection hiccups |
| [Rollback netcode](lessons/rollback-netcode.md) (rollback netcode, GGPO, input delay, delay-based netcode, resimulation, prediction) | online inputs feel delayed; opponent teleports during online matches; desync after rollback |
| [Server transfer](lessons/server-transfer.md) (seamless zone transfer, zone handoff, server meshing, sharding, cross-server travel, seamless travel) | freeze at zone border; server handoff duplicates inventory; seamless travel stalls |
| [Host migration](lessons/host-migration.md) (host leaves, host disconnect, migrate host, peer-to-peer session recovery, HostMigrationToken, Photon Fusion) | host quits and match ends; progress rolls back after disconnect; two hosts after reconnect |
