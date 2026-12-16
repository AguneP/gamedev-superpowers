# RPCs & replicated state

A remote procedure call (RPC) asks another machine to run code. Replicated state describes what is true now. Move the join time past the gate opening. Even reliable delivery to everyone connected at that instant leaves the newcomer with a closed gate.

## When to use it

Use requests for intent, state for persistent consequences and transient events for sounds. A new observer needs the current gate pose, even if it missed every animation.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Send an open request with a gate ID. Validate the sender and range on the server, set the open flag once and initialize each observer from that flag. Test joining before and after the change.

- **Unity:** In Netcode for GameObjects use an [Rpc(SendTo.Server)] request and a server-written NetworkVariable<bool>. Apply its current value in OnNetworkSpawn.
- **Unreal:** Route Server RPCs through an owned actor. Replicate the flag with RepNotify and share pose logic with initialization.
- **Godot:** Check multiplayer.get_remote_sender_id() inside the request RPC. Synchronize the flag with MultiplayerSynchronizer.

## Symptoms

- gate stays closed for late joiners
- RPC arrived before the state
- reconnecting loses a switch

## Mistakes to avoid

A toggle can undo itself on retry. Set an explicit value. Avoid depending on a property arriving before an RPC in the same tick.

## In VR

Keep local hand feedback immediate while waiting for confirmation. Let the shared gate follow the confirmed state.

## Sources

- [RPC vs NetworkVariable](https://mp-docs.dl.it.unity3d.com/netcode/current/learn/rpcvnetvar/) (Unity, NGO, Choosing between RPCs and NetworkVariables). Explains why a connected audience and a future observer need different information.
- [Replicated Object Execution Order](https://dev.epicgames.com/documentation/unreal-engine/replicated-object-execution-order-in-unreal-engine) (Epic Games, UE 5, RPCs and replicated properties). Check the actual ordering guarantees before coupling messages.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 5, Object Replication & Chapter 6, RPCs). Step-by-step C++ design of stateful object replication alongside remote procedure calls.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/rpc-replication
