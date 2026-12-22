# NAT traversal and relays

Also called: NAT, NAT traversal, hole punching, STUN, TURN, ICE, relay, symmetric NAT, Steam Datagram Relay.

Two players behind home routers, and no address to dial. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/nat-traversal/

## Symptoms

- some players can never join each other
- connection works on LAN but not online
- peer-to-peer connection drops in lobby
- players get attacked after matches

## Use it when

Whenever players host or connect directly: peer-to-peer fighting games, co-op with a player host, voice chat, and LAN-like play over the internet. Dedicated-server games do not need it, because the server has a public address.

## Not when

Do not use peer-to-peer with traversal for competitive games with many players or valuable economies; a dedicated server avoids traversal and protects player addresses.

## Targets and checks

Log the connection type (direct, relayed, failed) for every session in a playtest across many home networks; failures must be zero once the relay exists. Test with routers configured as symmetric NAT on both sides and confirm the relay fallback connects within the timeout. Leave a lobby idle for 10 minutes and confirm it stays connected. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For peer-to-peer or player-hosted sessions, use the platform's NAT traversal service (Steam Networking Sockets / SDR, Epic Online Services P2P, console services, or WebRTC ICE with STUN and TURN) instead of writing your own. Gather candidates (local, server-reflexive via STUN, relay via TURN), punch with simultaneous sends, and fall back to the relay automatically within a few seconds. Log the connection type per session and track the relay rate.

- **Unity:** Use sessions in the Multiplayer Services SDK (com.unity.services.multiplayer), which now contains Relay, with Netcode for GameObjects or Netcode for Entities; or Steamworks' Networking Sockets through a Steam transport. Unity Relay sends all traffic through the relay, while Steam tries the direct path when you allow it.
- **Unreal:** Set the platform's net driver as GameNetDriver in the NetDriverDefinitions of DefaultEngine.ini: SteamSocketsNetDriver from the Steam Sockets plugin, or /Script/SocketSubsystemEOS.NetDriverEOSBase from Socket Subsystem EOS for peer-to-peer over Epic Online Services. Both bring NAT traversal and relays.
- **Godot:** Use WebRTCMultiplayerPeer with STUN and TURN servers in the ICE server list. WebRTC works out of the box only in web exports: desktop and mobile builds need the webrtc-native GDExtension. A platform SDK through GDExtension also works.

## Traps

Shipping without a relay, so a share of players can never connect to each other. Punching from only one side. Letting NAT mappings expire during a quiet lobby (send keep-alives every few seconds). Exposing players' IP addresses to opponents when a relay would hide them, which invites attacks on their connection.

## In VR

Voice is a large share of a social VR room's traffic. A relay adds a hop to every voice packet, so try the direct path first and measure the voice round trip on both.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Peer-to-Peer Communication Across Network Address Translators](https://bford.info/pub/net/p2pnat/) (Bryan Ford, Pyda Srisuresh, Dan Kegel, 2005). The classic description of UDP and TCP hole punching and the NAT behaviors that break it.
- [RFC 5128: State of Peer-to-Peer Communication across NATs](https://www.rfc-editor.org/rfc/rfc5128) (IETF, 2008). Survey of traversal techniques and how often they succeed.
- [RFC 4787: NAT Behavioral Requirements for Unicast UDP](https://www.rfc-editor.org/rfc/rfc4787) (IETF, 2007). Mapping and filtering behaviors (endpoint-independent and dependent) behind the NAT types.
- [RFC 8445: Interactive Connectivity Establishment (ICE)](https://www.rfc-editor.org/rfc/rfc8445) (IETF, 2018). Candidate gathering and checks from direct paths to relays, as used by WebRTC.
- [Steam Datagram Relay](https://partner.steamgames.com/doc/features/multiplayer/steamdatagramrelay) (Valve, Steamworks). A relay network that also hides player IP addresses.
