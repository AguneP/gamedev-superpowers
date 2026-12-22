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

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- State or event: whether a client who missed the moment still needs the result
- Reliability and ordering of each message
- Who is sent it: the owner, those who can see it, or everyone
- Priority when the packet is full
- Frequency and size of each update
- What happens to state for a client who joins or returns late

## Shipping bar

What a shipped version does that a first working version leaves out: Halo: Reach keeps two kinds of traffic apart. State data is guaranteed to arrive eventually, so a late or distant client still ends up correct. Events only explain a change, such as why a vehicle lost a wheel, carry no delivery guarantee and can be dropped for someone who could not see it happen. Because nothing is fully reliable, a priority layer can fill each packet with what matters to that client and never build a backlog.

Signs of the first-try version, to look for in a render or a run:
- A player who joins late, or walks into the room later, sees a door, pickup or wreck in its old state
- A lasting change is sent only as a one-off call, so one lost or skipped packet leaves machines different
- Cosmetic effects are sent reliably and delay the data that matters when the connection is bad
- Latency grows and stays high during a busy fight because reliable messages queue up

From [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc).

## Targets and checks

Join-late test: on the host open the gate, then connect a second client and assert it reads gate.open == true on the first frame after spawn (log the value). Send a request from a wrong sender or from out of range and assert the server ignores it and the flag is unchanged. Deliver the same request twice and assert the final state equals one delivery. Repeat with network emulation of 150 ms latency and 2% loss and assert all peers converge within about one second of the last change. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Sort every networked message into one of two kinds. A lasting fact (door open, score, owner, health) is a replicated variable that only the server writes: apply its current value without animation when the object appears on a client, and animate only when it changes later. A momentary cue (muzzle flash, hit sound) is an RPC, sent unreliably when losing one does not matter. A client request is a server RPC that carries an object ID and the value it wants (open = true), never a toggle and never a result: check the sender, range and permission on the server, then set the variable once. Do not rely on an RPC and a property from the same tick arriving in order. Test a client that joins before the change, one that joins after it and one that reconnects.

- **Unity:** In Netcode for GameObjects use an [Rpc(SendTo.Server)] request and a server-written NetworkVariable<bool>. Any connected client may call such an RPC by default: check rpcParams.Receive.SenderClientId, or set InvokePermission = RpcInvokePermission.Owner. Apply the variable's current value in OnNetworkSpawn and animate from OnValueChanged.
- **Unreal:** Route Server RPCs through an owned actor. Replicate the flag with RepNotify and share pose logic with initialization.
- **Godot:** Mark the request @rpc("any_peer", "call_remote", "reliable"), send it with rpc_id(1, ...) and check multiplayer.get_remote_sender_id() inside it. Synchronize the flag with MultiplayerSynchronizer.

## Traps

A toggle can undo itself on retry. Set an explicit value. Avoid depending on a property arriving before an RPC in the same tick.

## In VR

Keep local hand feedback immediate while waiting for confirmation. Let the shared gate follow the confirmed state.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [RPC vs NetworkVariable](https://docs.unity3d.com/Packages/com.unity.netcode.gameobjects@2.13/manual/learn/rpcvnetvar.html) (Unity, NGO 2.13, Choosing between NetworkVariables or RPCs). Explains why a connected audience and a future observer need different information.
- [Replicated Object Execution Order](https://dev.epicgames.com/documentation/unreal-engine/replicated-object-execution-order-in-unreal-engine) (Epic Games, UE 5, RPCs and replicated properties). Check the actual ordering guarantees before coupling messages.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 5, Object Replication (RPCs as Serialized Objects)). Step-by-step C++ design of stateful object replication alongside remote procedure calls.
- [High-level multiplayer](https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html) (Godot Engine, stable). RPC modes, authority and MultiplayerSynchronizer for replicated state.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc) (David Aldridge (Bungie), 2011, Minutes 14 to 17). State and events as two promises: the newest state arrives eventually, while an event may be dropped and only explains why something changed. Good for choosing between a replicated value and a call.
- [The TRIBES Engine Networking Model](https://www.gamedevs.org/uploads/tribes-networking-model.pdf) (Mark Frohnmayer, Tim Gift (Dynamix)). The design Bungie's talk builds on: data sorted by the delivery it needs, from never resent to guaranteed in order to only the latest value.
