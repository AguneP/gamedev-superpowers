# RPCs & replicated state

Also called: RPC, remote procedure call, NetworkVariable, RepNotify, replicated variables, late joiner, Netcode for GameObjects, MultiplayerSynchronizer, MultiplayerSpawner, replication, server RPC, state synchronization.

What should a late joiner see?. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rpc-replication/

## Symptoms

- gate stays closed for late joiners
- RPC arrived before the state
- reconnecting loses a switch

## Use it when

Use requests for intent, state for persistent consequences and transient events for sounds. A new observer needs the current gate pose, even if it missed every animation.

## Not when

Do not carry lasting state (door open, score, owner) in a one-shot RPC: anyone who joins or reconnects later never sees it. Do not replicate a variable for a pure event such as a hit sound or muzzle flash either; use a transient RPC or event for that. Skip network wrappers entirely in a single-player or local-only game. The signal that you need replicated state is a late joiner or reconnecting player seeing the wrong world (a closed gate that is open). A request that toggles state should send an explicit value, not 'flip it', because a retry undoes it.

## Targets and checks

Join-late test: on the host open the gate, then connect a second client and assert it reads gate.open == true on the first frame after spawn (log the value). Send a request from a wrong sender or from out of range and assert the server ignores it and the flag is unchanged. Deliver the same request twice and assert the final state equals one delivery. Repeat with network emulation of 150 ms latency and 2% loss and assert all peers converge within about one second of the last change. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Send an open request with a gate ID. Validate the sender and range on the server, set the open flag once and initialize each observer from that flag. Test joining before and after the change.

- **Unity:** In Netcode for GameObjects use an [Rpc(SendTo.Server)] request and a server-written NetworkVariable<bool>. Apply its current value in OnNetworkSpawn.
- **Unreal:** Route Server RPCs through an owned actor. Replicate the flag with RepNotify and share pose logic with initialization.
- **Godot:** Check multiplayer.get_remote_sender_id() inside the request RPC. Synchronize the flag with MultiplayerSynchronizer.

## Traps

A toggle can undo itself on retry. Set an explicit value. Avoid depending on a property arriving before an RPC in the same tick.

## In VR

Keep local hand feedback immediate while waiting for confirmation. Let the shared gate follow the confirmed state.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [RPC vs NetworkVariable](https://mp-docs.dl.it.unity3d.com/netcode/current/learn/rpcvnetvar/) (Unity, NGO, Choosing between RPCs and NetworkVariables). Explains why a connected audience and a future observer need different information.
- [Replicated Object Execution Order](https://dev.epicgames.com/documentation/unreal-engine/replicated-object-execution-order-in-unreal-engine) (Epic Games, UE 5, RPCs and replicated properties). Check the actual ordering guarantees before coupling messages.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 5, Object Replication & Chapter 6, RPCs). Step-by-step C++ design of stateful object replication alongside remote procedure calls.
- [High-level multiplayer](https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html) (Godot Engine, stable). RPC modes, authority and MultiplayerSynchronizer for replicated state.
