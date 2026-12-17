# Steering behaviors

Also called: Reynolds steering, boids, flocking, seek and flee, obstacle avoidance, RVO, ORCA, crowd avoidance, local avoidance, separation alignment cohesion, Detour Crowd, NavMeshAgent avoidance.

Each unit decides the velocity it would like to have, compares it with the one it has and pushes toward the difference, up to a limit. That one step gives smooth curves in place of sharp turns. Other wishes are more pushes: slow down near the goal, stay away from neighbors, go around a rock. Add them together and a group moves like a group. In the demo the top robots run at full speed into one point, and the bottom ones brake and spread out.

**Read first** [Steering Behaviors For Autonomous Characters](https://www.red3d.com/cwr/steer/gdc99/) by Craig W. Reynolds. The source: seek, flee, arrive, pursuit, evasion, wander, obstacle avoidance, path following, separation, cohesion, alignment, all from steering = desired - velocity.

## When to use it

Use it for crowds, flocks, fish, homing missiles and cars that should move smoothly over open ground. Combine it with a path or a flow field where there are walls, because steering only sees what is nearby and gets stuck in a dead end.

## When not to use it

Do not use steering alone for movement in mazes, corridors or tile maps with walls: it only sees what is nearby and gets stuck in dead ends. Use a path (A* or navmesh) and add steering only for local avoidance. If the engine's own agents (NavMeshAgent, Detour crowd, NavigationAgent avoidance) already look right, do not write your own. Hand-written steering fits flocks, fish, missiles and units on open ground. With only a few units and turn-based movement it adds nothing.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Each step, compute the desired velocity for each behavior, subtract the current velocity, weight and add the results, and limit the total. Scale the desired speed down inside the arrival radius. Push away from neighbors closer than about two body widths. Limit the final speed, and turn the model toward its velocity slowly.

- **Unity:** NavMeshAgent handles path following and obstacle avoidance; add your own steering on top for flocking, or drive agents manually with agent.velocity.
- **Unreal:** UCrowdFollowingComponent (Detour Crowd) or RVO Avoidance on CharacterMovementComponent; Mass AI for large crowds.
- **Godot:** NavigationAgent3D with avoidance_enabled (RVO); use velocity_computed for the safe velocity.

## Symptoms

- units overshoot and orbit their target
- groups clump into one point
- movement looks robotic on paths

## Mistakes to avoid

Giving every behavior full strength, so two of them cancel out and the unit freezes between a wall and its goal. Let the urgent one win. Dividing by a distance of zero when two units stand on the same spot. Checking every unit against every other one. Turning the model to its exact velocity when it is nearly still, which makes it twitch.

## Check that it worked

Assert no unit exceeds its speed limit and no velocity is NaN, including a test with two units on exactly the same spot. Arrival test: the unit reaches the goal radius, ends below 0.05 speed and flips direction fewer than three times near the target. With 100 units run 10 s and assert the smallest pairwise distance stays near one body width or more. Put a unit between a wall and its goal and assert it still moves. At 500 units check the neighbour search uses a grid and the step stays within budget. Draw the desired and steering vectors for a screenshot.

## In VR

Enemies that steer into the player's personal space feel threatening in VR. Add a comfort radius (≈0.5–1 m) to separation from the player.

## Sources

- [Steering Behaviors For Autonomous Characters](https://www.red3d.com/cwr/steer/gdc99/) (Craig W. Reynolds, 1999). The source: seek, flee, arrive, pursuit, evasion, wander, obstacle avoidance, path following, separation, cohesion, alignment, all from steering = desired - velocity.
- [Flocks, Herds, and Schools: A Distributed Behavioral Model](https://doi.org/10.1145/37401.37406) (Craig W. Reynolds, 1987). Boids: emergent group motion from three local rules.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) (Mat Buckland, 2005, Ch. 3 How to Create Autonomous Moving Game Agents). Full C++ implementation of the Reynolds behaviors and how to combine them (weighted sum vs prioritised).
- [Reciprocal Velocity Obstacles for Real-Time Multi-Agent Navigation](https://doi.org/10.1109/ROBOT.2008.4543489) (Jur van den Berg, Ming Lin, Dinesh Manocha, 2008). RVO, the avoidance model behind engine crowd systems, for when separation alone causes jitter.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 21 Techniques for Formation Movement Using Steering Circles). Steering groups in formation with turning limits.
- [The Nature of Code, 2nd ed.](https://natureofcode.com/autonomous-agents/) (Daniel Shiffman, 2024, Chapter 5 · Autonomous agents). Compare desired velocity with current velocity to compute steering.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/steering-behaviors

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
