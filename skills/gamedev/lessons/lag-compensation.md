# Lag compensation (server rewind)

Also called: server rewind, hit registration, hitreg, favor the shooter, backwards reconciliation, shot behind cover, peeker's advantage, hitbox history, unlagged, Source engine lag compensation, rewind hitboxes, ping advantage.

Check the shot against what the shooter actually saw. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/lag-compensation/

## Symptoms

- players must aim ahead of moving targets by their ping
- 'I was already behind the wall' complaints in killcams
- hit markers appear but no damage is dealt
- high-ping players dominate or are useless, depending on the build
- hitboxes in a debug view trail behind the character models

## Use it when

Any client-server game with fast hitscan or short-flight weapons where players aim at moving opponents. Less useful for slow projectiles simulated on the server, melee with long windups, or lockstep games where everyone already sees the same state.

## Not when

Don't add server rewind for slow projectiles simulated on the server, long-windup melee, single-player or lockstep games, or when the round trip plus the interpolation delay stays under about 30 to 50 ms, so nobody misses because of it (100 ms of interpolation alone is enough to miss, even on a LAN). If your netcode stack already provides it (Photon Fusion, Netcode for Entities), use that instead of writing your own history. Never trust a hit reported by the client. Cap the rewind, and reduce or drop compensation for very high pings.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Rewind time (round trip plus interpolation delay): shots that land behind or ahead of the target by a constant distance.
- Rewind cap: deaths behind cover against misses for high-ping players.
- Interpolation delay and send rate: how far back the rewind has to go in the first place.
- Hitbox pose on the server against the animation on the client: hits that fail on one body part or during one animation.
- Hit marker shown before the server confirms: a marker with no damage is a feedback bug, not a rewind bug.

## Shipping bar

What a shipped version does that a first working version leaves out: VALORANT rewinds the world to what the shooter saw: client and server share one timeline of 128 Hz moves, so a shot carries the simulation time it was aimed at. The rewind has a tuned limit, so a player on a very slow link cannot kill someone well after they reached cover. Riot also attacks the advantage of the player who peeks, with shorter buffering, higher tick rate and client frame rate and its own network routing, and backs it with level design and weapon rules that favor the defender.

Signs of the first-try version, to look for in a render or a run:
- A player has to lead a moving target by an amount that depends on their ping
- There is no cap on the rewind, and a player dies long after getting behind cover
- The rewind time is estimated from ping alone, not the time the shooter's screen showed
- Hits that look right on the shooter's screen are rejected under normal network conditions
- The peeker's lead in milliseconds has never been added up

Measured cost: With 35 ms round trip, 128 ticks and a 60 FPS client, Riot puts its changes at about 40 ms (28%) off the peeker's lead.

From [Peeking into VALORANT's Netcode](https://technology.riotgames.com/news/peeking-valorants-netcode).

## Targets and checks

Test with a moving target: a bot strafes at constant speed on the server, and a client with simulated 50, 100 and 150 ms ping shoots at what it sees; aimed shots at the visible centre should register at about 95% or better at every ping inside the cap. Log the rewind for every shot: it should be close to the round trip plus the interpolation delay, and never above MAX_REWIND. Draw rewound and current hitboxes in a debug overlay and compare with the client's rendered pose at the stamped time. Confirm a 500 ms client is clamped, and that positions are restored after every shot (compare before and after). Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add server-side lag compensation: every server tick, store each player's hitbox transforms in a ring buffer covering MAX_REWIND: the highest ping you want to support plus the interpolation delay, e.g. 150 + 100 = 250 ms. Clients stamp each fire command with the tick and interpolation fraction they were rendering. On receipt, compute targetTime = that render time, clamp it to now - MAX_REWIND, interpolate every other player's hitboxes to targetTime, run the ray or shape test, restore, and apply damage. Never rewind the shooter or static world. Log rewind amounts, and add a debug overlay that draws the rewound hitboxes next to the current ones.

- **Unity:** Not in Netcode for GameObjects: keep the hitbox history yourself. Netcode for Entities has it: enable lag compensation in NetCodePhysicsConfig and query PhysicsWorldHistorySingleton for the collision world at the tick the client saw. Photon Fusion also offers lag-compensated queries.
- **Unreal:** Character Movement gives client prediction but no built-in hit rewind. Keep a per-character ring buffer of bone or capsule transforms on the server, rewind in your weapon's server fire RPC, and use a dedicated collision channel for rewound hitboxes.
- **Godot:** No built-in lag compensation in the high-level multiplayer API. Store transforms per physics tick on the server and do the rewound test with PhysicsDirectSpaceState3D queries against separate hitbox shapes.

## Traps

Using the client's claimed hit result instead of a server test (trivial to cheat). Rewinding by ping only and forgetting the client's interpolation delay, so shots land consistently behind. Unlimited rewind, so a player on a 500 ms connection can kill you half a second after you reached cover. Rewinding the world geometry or doors inconsistently with players. Storing history at a different rate or pose than the client renders, so hitboxes do not match the animation the shooter saw.

## In VR

VR shooters need rewind for hands and weapons as well as bodies: the shot's origin and direction come from a tracked controller, so send the controller pose with the fire command rather than reconstructing it on the server. Keep MAX_REWIND modest, because VR players notice 'shot behind cover' more when they physically ducked. This applies to Quest, PC VR and PSVR2 players, including cross-play sessions with different latencies.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) (Yahn W. Bernier (Valve), 2001). The classic Half-Life netcode paper: client prediction plus server-side lag compensation, including the case where a lagged shooter hits someone who already ducked behind a crate.
- [Lag Compensation](https://developer.valvesoftware.com/wiki/Lag_Compensation) (Valve, 2026). Source's implementation: by default only players are rewound, with one second of location and animation history; sv_unlag and sv_maxunlag control it.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve, 2009). How Source sends snapshots at a tick rate, interpolates entities about 100 ms in the past, predicts the local player and rewinds for hit checks.
- [Lag Compensation](https://www.gabrielgambetta.com/lag-compensation.html) (Gabriel Gambetta, 2017). Why the server rewinds other players to what the shooter saw, and the 'shot behind cover' trade-off that comes with it.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford, 2017). Blizzard's ECS gameplay architecture and how its networked simulation leverages determinism to stay responsive and accurate in a fast shooter.
- [Peeking into VALORANT's Netcode](https://technology.riotgames.com/news/peeking-valorants-netcode) (Matt deWet, David Straily, 2020). Explains rewinding the world for hit registration and why the rewind window is limited, so a very laggy player cannot hit you long after you reach cover.

Shipped games:

- **Half-Life (1998)**: Half-Life's client predicts the local player's movement right away so input feels instant, then corrects to the server. When you fire, the server rewinds other players to where you saw them, so you hit what you aimed at even with lag. [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization)
