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

## Do not use it when

Do not use ORCA for a handful of agents where separation steering looks fine, or for pushing crowds where contact is expected. Do not use it as a pathfinder: it never routes around walls on its own.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Use ORCA per the RVO2 library: for each neighbor within neighborDist (max N nearest, default 10) build a half-plane line {point = v_A + u/2, direction} from the truncated velocity obstacle with time horizon tau (cutoff circle, left leg, right leg cases; collision case uses 1/dt). Solve linearProgram2 (closest velocity to preferred within max speed satisfying all lines); on failure run linearProgram3 (minimize max violation). Preferred velocity comes from the path's next corner. Use a spatial grid for neighbor queries. Add a tiny deterministic perturbation to preferred velocity to break symmetry. Debug view: per agent velocity and preferred velocity, ORCA half-planes for a selected agent, overlap count.

- **Unity:** NavMeshAgent's obstacle avoidance is an RVO-style velocity sampling (quality and priority settings), not ORCA. For large crowds with ORCA, port RVO2 to C# (open ports exist) and run it in a Burst job, with NavMesh.CalculatePath for routes.
- **Unreal:** Detour Crowd (DetourCrowdAIController) uses sampled velocity obstacles with adaptive sampling; the separate RVO Avoidance option on CharacterMovementComponent is a simpler RVO. Mass AI uses its own avoidance for large crowds.
- **Godot:** NavigationAgent2D/3D with avoidance_enabled uses RVO2 (Godot integrates the RVO2 library, including ORCA for 2D); set radius, neighbor_distance, max_neighbors and time_horizon, and use set_velocity / velocity_computed.

## Traps

Updating each agent's velocity in place while others still read it; compute all new velocities, then apply. A time horizon too long (agents dodge things far away and wander) or too short (last-moment swerves). Feeding the goal direction instead of the path's next corner as the preferred velocity, so agents avoid each other into walls. Perfectly symmetric setups that deadlock; perturb. Brute-force neighbor search over all agents; use a grid. Expecting it to handle static walls without obstacle lines (RVO2 adds them separately).

## Check that it worked

Count overlapping pairs per second (target: 0 with all agents on ORCA). Measure time per agent per step and neighbors considered. Run the Circle test with 100+ agents and check all reach their goals within a time limit; log deadlocked agents.

## In VR

Agents avoiding the VR player must treat the headset as a moving obstacle with a larger personal-space radius (about 0.6–1 m); people find it uncomfortable when characters brush past at the edge of their body.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Reciprocal n-Body Collision Avoidance](https://doi.org/10.1007/978-3-642-19457-3_1) (Jur van den Berg, Stephen J. Guy, Ming Lin, Dinesh Manocha, 2011). The ORCA paper: half-planes from truncated velocity obstacles, the linear program, and the collision-free guarantee.
- [Reciprocal Velocity Obstacles for real-time multi-agent navigation](https://doi.org/10.1109/ROBOT.2008.4543489) (Jur van den Berg, Ming Lin, Dinesh Manocha, 2008). The reciprocal idea: each agent takes half the avoidance, which removes the oscillation of plain velocity obstacles.
- [Motion Planning in Dynamic Environments Using Velocity Obstacles](https://doi.org/10.1177/027836499801700706) (Paolo Fiorini, Zvi Shiller, 1998). The original velocity obstacle for robots moving among moving obstacles.
- [RVO2 Library](https://github.com/snape/RVO2) (Jur van den Berg, Stephen J. Guy, Jamie Snape, Ming C. Lin, Dinesh Manocha). The reference C++ implementation with the Circle, Blocks and Roadmap examples; the code is short and readable.
