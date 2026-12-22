# AI director

Also called: AI director, Left 4 Dead director, dynamic pacing, dynamic difficulty adjustment, DDA, intensity, adaptive spawning, drama manager.

Pace the game by tracking player stress: build up, peak, then relax. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/ai-director/

## Symptoms

- the game is boring between waves
- weak players get overwhelmed and quit
- every run plays the same
- difficulty spikes feel random
- enemies spawn in front of the player

## Use it when

Use it in replayable action games where pacing matters more than authored encounters: co-op shooters, horde modes, survival, roguelites, horror (pace scares by stress). Use it lightly to place pickups and to decide when to spawn ambient threats in open worlds. Do not let it replace authored set pieces that need to play the same every time.

## Not when

Do not use a director in games whose appeal is mastering fixed encounters (soulslikes, speedrun-focused games). Do not use it to hide unfair difficulty; it should shape pacing, not rubber-band skill.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- What raises and lowers intensity: with damage alone, strong players never reach a peak.
- Peak, fade and relax lengths: the rhythm. Too long a relax is the usual cause of 'boring between waves'.
- Wave size and make-up: how hard the peak is, and whether two runs feel different.
- Where enemies come from: out of view, ahead or behind, and with a sound that announces them. Enemies appearing in view is a spawn-point problem, not a pacing one.
- Items: health and ammo placed for the team's state soften a run without touching the enemies.
- Base difficulty: weak players overwhelmed in every phase need a different difficulty, not a different rhythm.

## Targets and checks

Log per session: time in each phase, intensity curve, deaths, and time spent 'bored' (no enemies, low intensity) and 'overwhelmed' (intensity near 1). Compare strong and weak player sessions; both should show peaks and valleys. Check no spawn ever happens inside the view frustum. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement a director: per player intensity in [0,1]; += 0.02 per point of damage (health out of 100), += up to 0.1 per enemy killed, more the closer it died, += 0.5 on incapacitation; decays at about 0.05 per second, and only while no enemy is engaging that player. Treat these as starting values and tune them on logged sessions. State machine on the max intensity across players: BuildUp (spawn waves every N s until intensity >= peak, default 0.8), SustainPeak (3-5 s), PeakFade (only a trickle of single enemies until intensity < 0.3 and no player is in a fight), Relax (30-45 s of the same trickle, or until the team has moved far enough toward the goal). Spawn only in areas out of view and ahead along the flow (navmesh distance to goal). Log intensity, phase and spawns per minute. Debug view: intensity graph with phase bands, spawn markers.

- **Unity:** Write the director as a singleton service with a coroutine or update loop; spawn with NavMesh.SamplePosition at points out of the camera frustum (GeometryUtility.TestPlanesAABB) and ahead along the path.
- **Unreal:** A director fits a World Subsystem or GameMode component; use EQS to find spawn points out of sight and ahead of players, and Mass Spawner for hordes. Track intensity from damage events.
- **Godot:** An autoload singleton running the phase machine; VisibleOnScreenNotifier3D or frustum checks to reject visible spawn points; NavigationServer3D path distance for 'ahead of the player'.

## Traps

Spawning in view of the player, which breaks immersion. Using only damage taken as stress, so a skilled player is never pushed. Relax phases so long the game is boring, or so short there is no relief. Making difficulty purely adaptive so skilled players are punished and weak ones are carried; keep a skill floor and ceiling. Opaque tuning: without logging intensity and phases per session, nobody can tell why a run felt flat.

## In VR

In VR, intensity should include comfort: long peaks in VR are more tiring, so shorten peaks and lengthen relax phases, and never spawn threats directly behind the player's head without an audio cue.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The AI Systems of Left 4 Dead](https://steamcdn-a.akamaihd.net/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) (Michael Booth, 2009). The director's intensity tracking, the build-up, peak, fade and relax cycle, and procedural population ahead of the survivors.
- [Replayable Cooperative Game Design: Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf) (Michael Booth, 2009). The design side: structured unpredictability, adaptive dramatic pacing and why the director serves cooperation.
- [The case for dynamic difficulty adjustment in games](https://doi.org/10.1145/1178477.1178573) (Robin Hunicke, 2005). Hamlet, an early system that adjusted supply and demand of items from player state, and the design risks of adjusting behind the player's back.

Shipped games:

- **Left 4 Dead**: Valve used the highest of four survivor intensity estimates to pace encounters. The director maintained full pressure for 3 to 5 seconds after a peak, then let the fight wind down. The navigation mesh helped it place new threats out of sight. [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
