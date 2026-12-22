# Reciprocal collision avoidance (RVO/ORCA)

Also called: RVO, ORCA, RVO2, velocity obstacle, reciprocal velocity obstacles, crowd simulation, local avoidance, Detour Crowd.

Each agent picks a velocity that cannot collide, assuming the other dodges half. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rvo-crowd-avoidance/

## Symptoms

- units jam and push through each other
- crowd agents jitter when passing
- agents oscillate left and right when meeting head on
- rts units overlap
- crowd avoidance is slow with many agents

## Use it when

Use it for crowds of agents moving in open areas: RTS units, pedestrians, zombies, flocks of vehicles, sports players. Use it as the local layer under a navmesh or flow field path. For a few agents, steering separation is simpler. For tightly packed, pushing crowds (concerts, mosh pits), add physics or a density-based model, because ORCA keeps agents apart rather than letting them press together.

## Not when

Do not use ORCA for a handful of agents where separation steering looks fine, or for pushing crowds where contact is expected. Do not use it as a pathfinder: it never routes around walls on its own.

## Targets and checks

Count overlapping pairs per second (target: 0 with all agents on ORCA). Measure time per agent per step and neighbors considered. Run the Circle test with 100+ agents and check all reach their goals within a time limit; log deadlocked agents. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Use ORCA per the RVO2 library: for each neighbor within neighborDist (max N nearest, default 10) build a half-plane line {point = v_A + u/2, direction} from the truncated velocity obstacle with time horizon tau (cutoff circle, left leg, right leg cases; collision case uses 1/dt). Solve linearProgram2 (closest velocity to preferred within max speed satisfying all lines); on failure run linearProgram3 (minimize max violation). Preferred velocity comes from the path's next corner. Use a spatial grid for neighbor queries. Add a tiny deterministic perturbation to preferred velocity to break symmetry. Debug view: per agent velocity and preferred velocity, ORCA half-planes for a selected agent, overlap count.

- **Unity:** NavMeshAgent's obstacle avoidance uses reciprocal velocity obstacles (set Quality and Priority on the component). For large crowds with ORCA, port RVO2 to C# (open ports exist) and run it in a Burst job, with NavMesh.CalculatePath for routes.
- **Unreal:** Detour Crowd (DetourCrowdAIController) uses sampled velocity obstacles with adaptive sampling; the separate RVO Avoidance option on CharacterMovementComponent is a simpler RVO. Mass AI uses its own avoidance for large crowds.
- **Godot:** NavigationAgent2D/3D with avoidance_enabled uses RVO2; set radius, neighbor_distance, max_neighbors, max_speed, time_horizon_agents and time_horizon_obstacles, assign velocity each physics frame and move with the vector the velocity_computed signal returns. NavigationAgent3D avoids on the flat plane unless use_3d_avoidance is on.

## Traps

Updating each agent's velocity in place while others still read it; compute all new velocities, then apply. A time horizon too long (agents dodge things far away and wander) or too short (last-moment swerves). Feeding the goal direction instead of the path's next corner as the preferred velocity, so agents avoid each other into walls. Perfectly symmetric setups that deadlock; perturb. Brute-force neighbor search over all agents; use a grid. Expecting it to handle static walls without obstacle lines (RVO2 adds them separately).

## In VR

Agents avoiding the VR player must treat the headset as a moving obstacle with a larger personal-space radius (about 0.6–1 m); people find it uncomfortable when characters brush past at the edge of their body.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Reciprocal n-Body Collision Avoidance](https://doi.org/10.1007/978-3-642-19457-3_1) (Jur van den Berg, Stephen J. Guy, Ming Lin, Dinesh Manocha, 2011). The ORCA paper: half-planes from truncated velocity obstacles, the linear program, and the collision-free guarantee.
- [Reciprocal Velocity Obstacles for Real-Time Multi-Agent Navigation](https://doi.org/10.1109/ROBOT.2008.4543489) (Jur van den Berg, Ming Lin, Dinesh Manocha, 2008). The reciprocal idea: each agent takes half the avoidance, which removes the oscillation of plain velocity obstacles.
- [Motion Planning in Dynamic Environments Using Velocity Obstacles](https://doi.org/10.1177/027836499801700706) (Paolo Fiorini, Zvi Shiller, 1998). The original velocity obstacle for robots moving among moving obstacles.
- [RVO2 Library](https://github.com/snape/RVO2) (Jur van den Berg, Stephen J. Guy, Jamie Snape, Ming C. Lin, Dinesh Manocha). The reference C++ implementation with the Circle, Blocks and Roadmap examples; the code is short and readable.
