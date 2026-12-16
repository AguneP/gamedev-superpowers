# Steering behaviors

Each unit decides the velocity it would like to have, compares it with the one it has and pushes toward the difference, up to a limit. That one step gives smooth curves in place of sharp turns. Other wishes are more pushes: slow down near the goal, stay away from neighbors, go around a rock. Add them together and a group moves like a group. In the demo the top robots run at full speed into one point, and the bottom ones brake and spread out.

## When to use it

Use it for crowds, flocks, fish, homing missiles and cars that should move smoothly over open ground. Combine it with a path or a flow field where there are walls, because steering only sees what is nearby and gets stuck in a dead end.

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

## In VR

Enemies that steer into the player's personal space feel threatening in VR. Add a comfort radius (≈0.5–1 m) to separation from the player.

## Sources

- [Steering Behaviors For Autonomous Characters](https://www.red3d.com/cwr/steer/gdc99/) (Craig W. Reynolds, 1999). The source: seek, flee, arrive, pursuit, evasion, wander, obstacle avoidance, path following, separation, cohesion, alignment, all from steering = desired - velocity.
- [Flocks, Herds, and Schools: A Distributed Behavioral Model](https://doi.org/10.1145/37401.37406) (Craig W. Reynolds, 1987). Boids: emergent group motion from three local rules.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) (Mat Buckland, 2005, Ch. 3 How to Create Autonomous Moving Game Agents). Full C++ implementation of the Reynolds behaviors and how to combine them (weighted sum vs prioritised).
- [Reciprocal Velocity Obstacles for Real-Time Multi-Agent Navigation](https://doi.org/10.1109/ROBOT.2008.4543489) (Jur van den Berg, Ming Lin, Dinesh Manocha, 2008). RVO, the avoidance model behind engine crowd systems, for when separation alone causes jitter.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 21 Techniques for Formation Movement Using Steering Circles). Steering groups in formation with turning limits.
- [The Nature of Code, 2nd ed.](https://natureofcode.com/autonomous-agents/) (Daniel Shiffman, 2024, Chapter 5 · Autonomous agents). Compare desired velocity with current velocity to compute steering.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/steering-behaviors
