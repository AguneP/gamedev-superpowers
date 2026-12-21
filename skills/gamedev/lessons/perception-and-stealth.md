# Perception and stealth

Also called: view cone, line of sight, awareness meter, detection meter, AI perception, sound propagation, stealth AI, AIPerception.

View cones, line of sight, awareness meters and sound that follows corridors. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/perception-and-stealth/

## Symptoms

- enemies see me through walls
- guards spot me instantly
- guards hear me through walls
- the player is invisible when crouching behind low cover
- stealth feels unfair or random
- too many raycasts for ai vision

## Use it when

Use cones, line of sight and a meter in any game where hiding or flanking matters: stealth, shooters with flanking, horror. Use path-based hearing when walls should block sound (stealth, horror); plain distance is fine for loud shooters. For simple arcade enemies, a range check is enough and is honest as long as walls do not exist.

## Not when

Do not build a full awareness model for enemies in arcade games where being seen is the point; a range check is clearer. Do not propagate sound along paths in wide open levels where walls are rare; straight-line distance is enough.

## Targets and checks

Count raycasts per second at peak guard count and keep under budget. Write test scenes: player behind full wall (never detected), behind half wall crouching (never), standing (detected within designed time), in the dark at range (slower, measure seconds). Check sound through a wall with a long path around is not heard. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement perception per guard on a 10 Hz staggered timer: (1) range check, (2) cone check with dot(forward, toTarget) >= cos(fov/2), (3) raycasts from eye to target head, chest and feet; visibility = fraction of rays clear. Awareness meter += dt * rate * visibility * distanceFactor * lightFactor * centerFactor; decays when unseen; thresholds: 0.3 suspicious (investigate), 1.0 alerted. Sounds: emit with position and loudness; a guard hears if navmesh path length to the source <= loudness (cap the path search distance). Store last known position. Debug view: cones, rays (green clear, red blocked), meter per guard, sound rings.

- **Unity:** Cone check with Vector3.Angle or a dot product; line of sight with Physics.Raycast or Physics.Linecast on a walls layer; batch many rays with RaycastCommand in a job. Hearing: NavMesh.CalculatePath and sum the corners for path length.
- **Unreal:** AIPerceptionComponent with UAISenseConfig_Sight (PeripheralVisionAngleDegrees, SightRadius, LoseSightRadius) and UAISenseConfig_Hearing (ReportNoiseEvent). Implement IAISightTargetInterface::CanBeSeenFrom to test several bones. Hearing ignores walls by default; filter with a navigation path query for propagation.
- **Godot:** Cone via dot product on the facing vector; line of sight with PhysicsDirectSpaceState3D.intersect_ray; hearing via NavigationServer3D.map_get_path and summing segment lengths.

## Traps

One ray to the player's pivot (at the feet), so a player behind a knee-high crate is invisible and one standing in a doorway with feet hidden is invisible too. Instant detection, so stealth turns into trial and error; use a meter. Hearing through walls with a straight-line distance check. Perception every frame for every guard on the main thread. Not showing the player the meter or the cone in some form, so they cannot learn the rules.

## In VR

In VR the player leans and crouches with their real body: test line of sight against the headset and hands, not only a capsule, and let real crouching behind cover work, because players will try it.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Modeling Perception and Awareness in Tom Clancy's Splinter Cell Blacklist](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter28_Modeling_Perception_and_Awareness_in_Tom_Clancy's_Splinter_Cell_Blacklist.pdf) (Martin Walsh, 2015). The shipped system: vision shapes beyond a cone, partial visibility from several body points, awareness that builds over time, and sound propagation through the level.
- [AI Perception in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/ai-perception-in-unreal-engine) (Epic Games, 2024). Sight with peripheral angle and lose-sight radius, hearing from noise events, and how stimuli age in memory.
- [GDC 2005 Proceeding: Handling Complexity in the Halo 2 AI](https://www.gamedeveloper.com/programming/gdc-2005-proceeding-handling-complexity-in-the-i-halo-2-i-ai) (Damian Isla, 2005). Halo 2's behavior DAG, its perception and memory layers and why the AI's knowledge is kept apart from its decisions.
