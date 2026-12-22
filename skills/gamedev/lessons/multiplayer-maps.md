# Multiplayer maps

Also called: multiplayer map design, map balance, sightlines, spawn timing, choke point, lanes, three lane map, death heatmap, spawn camping, rotation, c-clamp, competitive maps.

Arrival times, sightlines and routes, checked on real matches. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/multiplayer-maps/

## Symptoms

- one side always wins on this map
- spawn camping
- one sniper spot dominates the map
- players run around and find nobody
- nobody uses that lane
- is my map balanced
- how long should it take to reach the objective

## Use it when

Maps where players fight other players, in teams or free for all. Decide the main mode and the audience first, because the same map cannot be fully tuned for casual and competitive play.

## Not when

Not for co-op or PvE maps, where the computer's side need not get a fair fight (use encounter design). Don't copy another game's seconds or distances: speed, time to kill and team size set them. Don't rebalance from a handful of matches or one skill level.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Spawn locations and run speed: set arrival times at every contested point
- Respawn delay: with the run back, how much a death costs
- Sightline length and cover: which weapons rule where
- Ways into a held position: how hard it is to break
- Links between lanes: how fast defenders rotate and attackers pinch
- Team size and time to kill: the same map plays cramped or empty
- Power weapons and objectives: pull the fights to where they are
- Weapons and abilities: a dominant position can be a weapon problem

## Shipping bar

What a shipped version does that a first working version leaves out: On Dirty Bomb, Splash Damage measured each map's main paths, aiming for 8 to 12 seconds from spawn to an objective in 8v8, checked combat ranges and the indoor to outdoor ratio so the whole roster had room, and playtested every day during map development.

Signs of the first-try version, to look for in a render or a run:
- Run times to the objective were never measured
- One weapon range dominates the whole map
- Only the person who built it knows the map has been balanced

From [Blocktober: Dirty Bomb](https://splashdamage.com/?p=5172).

## Targets and checks

Arrival times at each contested point match the advantage you intend; no sightline is longer than the intended maximum unless it is deliberate and can be flanked; over enough matches the win rate by side is close to the target and death and position maps show no unused lane or single dominant spot. State the number of matches behind each claim.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before changing geometry, measure: for each team, the run time from spawn to every objective and choke point (navmesh path length over run speed, then confirmed in game), the sightlines longer than the longest intended weapon range, and the number of separate ways into each held position. Change one thing at a time and measure again. In real matches log death and shooter positions, time from spawn to first contact and win rate by side before calling the map balanced.

- **Unity:** NavMesh.CalculatePath for spawn-to-objective path length; Physics.Linecast between sampled positions for sightlines.
- **Unreal:** Get Path Length for spawn-to-objective routes; line traces between sampled positions for sightlines.
- **Godot:** NavigationServer3D.map_get_path for routes; PhysicsDirectSpaceState3D.intersect_ray for sightlines.

## Traps

Judging balance from the top view. Trusting a team that knows every angle. Reading a heatmap without knowing where the shooters stood. Copying another game's seconds and distances when your speed and weapons differ. Letting the art pass add cover, darkness or strong color that changes what players can see, after the layout was balanced.

## Variants

Teams measure maps in different ways, and each way answers a different question. None replaces the others.

- **Timed runs** (before the first playtest): Plot the main routes and time them from spawn to objective. Cost: minutes per change, no players needed. Good: catches arrival and respawn problems in grey boxes. Watch out: says nothing about who wins the fight on arrival.
- **Watching engagements** (early playtests): Watch where players meet and stop to shoot, and whether they find each other at all. Cost: playtests and an attentive designer. Good: finds empty areas and overlooks that are too strong. Watch out: impressions from a small group who know the map.
- **Death heatmaps** (once many matches are played): Plot where players die across many matches. Cost: logging and enough matches to mean something. Good: shows a side or position that is favoured. Watch out: shows where, not why: you still need the shooter's position and the footage.
- **Telemetry around patterns** (testing a design idea): Record what players do near a choke point, arena or sniper spot and compare it with what you intended. Cost: instrumentation and a designed comparison. Good: tests the design idea itself. Watch out: results depend on the other features of the spot.
- **Public test queue** (grey boxes, before art): Put grey-box maps in front of live players before art starts. Cost: players willing to play unfinished maps. Good: results your own team would not have predicted. Watch out: designers end up reading data, and players judge rough maps.

## In VR

Players move more slowly or by teleport and aim with their hands, so measure run times and engagement ranges again with VR players; numbers from a flat-screen map do not carry over.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Blocktober: Dirty Bomb](https://splashdamage.com/?p=5172) (Splash Damage, 2020). Designers on a shipped objective shooter: path timing from spawn, combat ranges, daily playtests and what the art pass can break.
- [Level Design Workshop: The Holy Grail of Multiplayer Level Design: Maps for Casual and Competitive Play](https://www.gdcvault.com/play/1025183/) (Andrew Yoder, 2018). The session summary: a public queue of grey-box maps as outside, data-driven iteration, and whether one map can serve both audiences.
- [My Public Work on Paladins](https://andrewyoderdesign.blog/2018/07/07/my-public-work-on-paladins/) (Andrew Yoder, 2018). What the designer concluded afterwards about competitive maps on Paladins and what it cost other players.
- [The Making Of: Dust 2](https://www.johnsto.co.uk/design/making-dust2) (Dave Johnston). Arches, chokepoints and sightlines in one of the most played shooter maps, from its author.
- [Deathmatch Map Design: The Architecture of Flow](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow) (James Holloway, 2013). Designers from 343, Certain Affinity and Respawn on distances, time between objectives and what to watch in early tests.
- [Halo 3: How Microsoft Labs Invented a New Science of Play](https://www.wired.com/2007/08/ff-halo-2/) (Clive Thompson, 2007). Bungie's playtest lab, including the heatmap that exposed a lopsided multiplayer map.
- [Controlled Ruptures - Making VALORANT's Fracture](https://playvalorant.com/en-gb/news/dev/controlled-ruptures-making-valorant-s-fracture/) (Joe Lansford, Brian Yam). How a map built around attacking from two sides had to give defenders a safer way to rotate.
- [The Science of Level Design: Design Patterns and Analysis of Player Behavior in First-Person Shooter Levels](https://escholarship.org/uc/item/1m25b5j5.pdf) (Kenneth M. Hullett, 2012). Telemetry showing that a layout pattern's measured effect can differ from the intended one. Its levels are single-player.
