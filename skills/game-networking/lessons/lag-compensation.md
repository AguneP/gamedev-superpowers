# Lag compensation (server rewind)

Also called: server rewind, hit registration, hitreg, favor the shooter, backwards reconciliation, shot behind cover, peeker's advantage, hitbox history, unlagged, Source engine lag compensation, rewind hitboxes, ping advantage.

In a server-authoritative shooter, each client sees other players slightly in the past: their positions arrive with network latency and are then interpolated (Source's default is about 100 ms behind). If the server tested shots against current positions, players would have to lead targets by their ping. Lag compensation fixes this: the server keeps a short history of every player's hitboxes, and when a shot command arrives it rewinds the targets to where the shooter saw them (current time minus latency minus interpolation delay), runs the hit test, then restores them. Bernier described this for Half-Life in 2001, Source exposes it as CLagCompensationManager with one second of history by default, and Overwatch and VALORANT discuss tuning it. The trade-off is that the victim can be hit after reaching cover on their own screen, because the shooter's view was older. Games cap how far back they will rewind and often reduce or drop compensation for very high pings.

**Read first** [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) by Yahn W. Bernier (Valve). The classic Half-Life netcode paper: client prediction plus server-side lag compensation, including the case where a lagged shooter hits someone who already ducked behind a crate.

## When to use it

Any client-server game with fast hitscan or short-flight weapons where players aim at moving opponents. Less useful for slow projectiles simulated on the server, melee with long windups, or lockstep games where everyone already sees the same state.

## When not to use it

Don't add server rewind for slow projectiles simulated on the server, long-windup melee, single-player or lockstep games, or when latency is so low (LAN, under 30 to 50 ms) that nobody complains about hit registration. If your netcode stack already provides it (Photon Fusion, Netcode for Entities), use that instead of writing your own history. Never trust a hit reported by the client. Cap the rewind, and reduce or drop compensation for very high pings.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add server-side lag compensation: every server tick, store each player's hitbox transforms in a ring buffer covering MAX_REWIND (e.g. 200 ms). Clients stamp each fire command with the tick and interpolation fraction they were rendering. On receipt, compute targetTime = that render time, clamp it to now - MAX_REWIND, interpolate every other player's hitboxes to targetTime, run the ray or shape test, restore, and apply damage. Never rewind the shooter or static world. Log rewind amounts, and add a debug overlay that draws the rewound hitboxes next to the current ones.

- **Unity:** Not in Netcode for GameObjects out of the box; you keep the hitbox history yourself. Netcode for Entities and third-party stacks (e.g. Photon Fusion) offer lag-compensated physics queries; check your package's docs for the history length.
- **Unreal:** Character Movement gives client prediction but no built-in hit rewind. Keep a per-character ring buffer of bone or capsule transforms on the server, rewind in your weapon's server fire RPC, and use a dedicated collision channel for rewound hitboxes.
- **Godot:** No built-in lag compensation in the high-level multiplayer API. Store transforms per physics tick on the server and do the rewound test with PhysicsDirectSpaceState3D queries against separate hitbox shapes.

## Symptoms

- players must aim ahead of moving targets by their ping
- 'I was already behind the wall' complaints in killcams
- hit markers appear but no damage is dealt
- high-ping players dominate or are useless, depending on the build
- hitboxes in a debug view trail behind the character models

## Mistakes to avoid

Using the client's claimed hit result instead of a server test (trivial to cheat). Rewinding by ping only and forgetting the client's interpolation delay, so shots land consistently behind. Unlimited rewind, so a player on a 500 ms connection can kill you half a second after you reached cover. Rewinding the world geometry or doors inconsistently with players. Storing history at a different rate or pose than the client renders, so hitboxes do not match the animation the shooter saw.

## Check that it worked

Test with a moving target: a bot strafes at constant speed on the server, and a client with simulated 100 ms and 200 ms ping shoots at what it sees; aimed shots at the visible centre should register at about 95% or better. Log the rewind amount for every shot and assert it never exceeds MAX_REWIND (for example 200 ms). Draw rewound and current hitboxes in a debug overlay and compare with the client's rendered pose at the stamped time. Confirm a 500 ms client is clamped, and that positions are restored after every shot (compare before and after).

## In VR

VR shooters need rewind for hands and weapons as well as bodies: the shot's origin and direction come from a tracked controller, so send the controller pose with the fire command rather than reconstructing it on the server. Keep MAX_REWIND modest, because VR players notice 'shot behind cover' more when they physically ducked. This applies to Quest, PC VR and PSVR2 players, including cross-play sessions with different latencies.

## Sources

- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) (Yahn W. Bernier (Valve), 2001). The classic Half-Life netcode paper: client prediction plus server-side lag compensation, including the case where a lagged shooter hits someone who already ducked behind a crate.
- [Lag Compensation](https://developer.valvesoftware.com/wiki/Lag_Compensation) (Valve, 2026). Source's implementation: by default only players are rewound, with one second of location and animation history; sv_unlag and sv_maxunlag control it.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve, 2009). How Source sends snapshots at a tick rate, interpolates entities about 100 ms in the past, predicts the local player and rewinds for hit checks.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford, 2017). Blizzard's ECS gameplay architecture and how its networked simulation leverages determinism to stay responsive and accurate in a fast shooter.
- [Peeking into VALORANT's Netcode](https://technology.riotgames.com/news/peeking-valorants-netcode) (Matt deWet, David Straily, 2020). Explains rewinding the world for hit registration and why the rewind window is limited, so a very laggy player cannot hit you long after you reach cover.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/lag-compensation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
