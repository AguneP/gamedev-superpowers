# Authority models

Also called: authority, authoritative server, client authority, host authority, dedicated server, cheat prevention.

Who decides what is true when two players disagree?. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/authority-models/

## Symptoms

- items duplicated between players
- cheaters teleport or grant items
- two players both win the same pickup
- game state differs per player

## Use it when

Decide it before writing any networked gameplay. Competitive games, games with trading or money, and anything with more than a few strangers need server authority. Small co-op games among friends can accept client or host authority to save server cost.

## Not when

Do not pay for dedicated servers and full validation in a small co-op or local-network game among friends where cheating does not matter; host authority is enough there.

## Targets and checks

Write a hostile client test: send pickup requests from out of range, repeated requests, and requests for items another player owns, and assert the server rejects them and state is unchanged. Have two clients grab the same item within 5 ms under simulated latency and assert exactly one owner results on every machine. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write down an authority table: for each piece of state (position, health, inventory, score, doors, cosmetics) name the owner. Default to server authority for anything that affects other players, the score or the economy. Let clients send requests (inputs or intents), never results. Validate every request on the server (range, cooldown, ownership, rate). Use client-side prediction for the local player's movement and cosmetic-only client authority where cheating cannot matter.

- **Unity:** Netcode for GameObjects in its client-server topology is server-authoritative by default: use server RPCs for requests and NetworkVariables written only by the server. NetworkTransform's Authority Mode is Server by default; set it to Owner only as a deliberate exception. The distributed authority topology hands objects to clients, so do not choose it where cheating matters.
- **Unreal:** The server is authoritative. Clients call Server RPCs on actors they own; check range, cooldown and ownership inside the _Implementation, ignore the request when it fails, and replicate the result. WithValidation is not for that: returning false from _Validate disconnects the client, so keep it for input an honest client can never send.
- **Godot:** Use set_multiplayer_authority to choose the owner per node. Mark request RPCs @rpc("any_peer", "call_remote", "reliable"), because by default only the authority may call an RPC, send them with rpc_id(1, ...), read the sender with multiplayer.get_remote_sender_id(), and replicate results with MultiplayerSynchronizer.

## Traps

Trusting values from clients (damage dealt, new position, item granted). Splitting authority for one object between machines so both write it. Making the server authoritative but not predicting locally, so the game feels laggy. Forgetting that on a player-hosted server the host has client-like powers over others.

## In VR

Hands and head move too fast to wait for a server; keep them client-authoritative (predicted) for presentation and let the server own interactions that change shared state.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Client-Server Game Architecture](https://www.gabrielgambetta.com/client-server-game-architecture.html) (Gabriel Gambetta, article). Why an authoritative server is the base for cheat-resistant games, with the trade-offs.
- [What Every Programmer Needs To Know About Game Networking](https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/) (Glenn Fiedler, 2010). Peer-to-peer lockstep versus client/server, and why games moved to an authoritative server.
- [Networking Overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine) (Epic Games, UE 5). Server authority, ownership and RPC rules in a shipped engine.
- [High-level multiplayer](https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html) (Godot Engine, stable). Multiplayer authority per node and RPC permissions.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 6, Network Topologies and Sample Games). Client-server versus peer-to-peer topologies and who owns what.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://www.youtube.com/watch?v=h47zZrqjgLc) (David Aldridge (Bungie), 2011, Minute 12 on authority, minutes 26 to 34 on the grenade). Authority decided in a shipped shooter: the host keeps almost all of it against cheating, and one grenade throw is worked through three ways, ending with the client predicting the animation and the host creating the grenade.
