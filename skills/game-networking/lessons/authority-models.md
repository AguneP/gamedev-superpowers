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

## Do not use it when

Do not pay for dedicated servers and full validation in a small co-op or local-network game among friends where cheating does not matter; host authority is enough there.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Write down an authority table: for each piece of state (position, health, inventory, score, doors, cosmetics) name the owner. Default to server authority for anything that affects other players, the score or the economy. Let clients send requests (inputs or intents), never results. Validate every request on the server (range, cooldown, ownership, rate). Use client-side prediction for the local player's movement and cosmetic-only client authority where cheating cannot matter.

- **Unity:** Netcode for GameObjects is server-authoritative by default; use server RPCs for requests and NetworkVariables written only by the server. Client-owned NetworkTransform is a deliberate client-authority exception.
- **Unreal:** The server is authoritative; clients call Server RPCs on owned actors, and the server validates with WithValidation and replicates the result.
- **Godot:** Use set_multiplayer_authority to choose the owner per node; send requests with RPCs to the server (peer 1) and replicate results with MultiplayerSynchronizer.

## Traps

Trusting values from clients (damage dealt, new position, item granted). Splitting authority for one object between machines so both write it. Making the server authoritative but not predicting locally, so the game feels laggy. Forgetting that on a player-hosted server the host has client-like powers over others.

## Check that it worked

Write a hostile client test: send pickup requests from out of range, repeated requests, and requests for items another player owns, and assert the server rejects them and state is unchanged. Have two clients grab the same item within 5 ms under simulated latency and assert exactly one owner results on every machine.

## In VR

Hands and head move too fast to wait for a server; keep them client-authoritative (predicted) for presentation and let the server own interactions that change shared state.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Client-Server Game Architecture](https://www.gabrielgambetta.com/client-server-game-architecture.html) (Gabriel Gambetta, article). Why an authoritative server is the base for cheat-resistant games, with the trade-offs.
- [What Every Programmer Needs To Know About Game Networking](https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/) (Glenn Fiedler, 2010). Peer-to-peer lockstep versus client/server, and why games moved to an authoritative server.
- [Networking Overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine) (Epic Games, UE 5). Server authority, ownership and RPC rules in a shipped engine.
- [High-level multiplayer](https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html) (Godot Engine, stable). Multiplayer authority per node and RPC permissions.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 6, Network Topologies and Sample Games). Client-server versus peer-to-peer topologies and who owns what.
