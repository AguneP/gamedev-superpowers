# Vertex Block Descent

Also called: VBD, AVBD, vertex block descent, implicit Euler, variational, block coordinate descent, Chebyshev acceleration, vertex coloring.

Move one vertex at a time, downhill in energy. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/vertex-block-descent/

## Symptoms

- soft body explodes at a large time step
- XPBD cloth stretches and I cannot afford more iterations
- heavy object crushes the light soft body under it
- deformables too slow on the GPU because of constraint colors

## Use it when

Large deformable meshes, cloth or particle systems on the GPU where the step is big, the budget is fixed and staying stable matters more than exact convergence. For a few ropes or a banner, position-based dynamics is less work. For rigid stacks and joints use the engine's solver, or look at AVBD: plain VBD does not guarantee hard constraints.

## Not when

Do not choose it for a small cloth that position-based dynamics already handles, for rigid stacks that need hard constraints, or for stiff, high-resolution meshes where a correction must cross hundreds of vertices: each iteration carries it at most as many links as there are colors.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- substeps: accuracy and how deep contacts get
- iterations per substep: how stiff the material looks
- first guess: resting contact and free fall
- Chebyshev spectral radius: convergence against overshoot
- contact stiffness kc: overlap against stability
- stiffness ratio in the mesh: convergence
- collision detection frequency: cost against missed hits
- element type and material model: the Hessian being solved

## Targets and checks

One vertex of mass 1 kg on a 500 N/m spring under 10 m/s^2 must settle at 20.0 mm of stretch at 30, 60 and 120 Hz, with 1 and 8 iterations. Then flatten a test mesh completely and release it: it must recover without non-finite values. Rest a soft cube on a slope at a friction coefficient that should hold it, and check that it does. Record time per substep at the target vertex count on the target GPU, with collision detection timed separately. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement per-vertex descent on the implicit Euler energy. Per substep: y = x_t + h v_t + h^2 a; first guess x_t + h v_t + h^2 s a with s = clamp(dot((v_t - v_prev)/h, a/|a|)/|a|, 0, 1). For each iteration and vertex color: f_i = -m_i/h^2 (x_i - y_i) - sum dE_j/dx_i, H_i = m_i/h^2 I + sum d2E_j/dx_i2; Rayleigh damping adds (kd/h) sum d2E_j/dx_i2 to H_i and subtracts that same matrix times (x_i - x_t) from f_i; skip the vertex when |det H_i| <= eps, else x_i += H_i^-1 f_i. Write into a second buffer and copy after each color. Color vertices so that no element has two of the same color. Contacts are penalty energies 1/2 kc d^2 with d = max(0, dot(xb - xa, n)), with n treated as constant. v = (x - x_t)/h after the iterations.

- **Unity:** No built-in VBD. It is a compute shader project of your own: vertex colors, per-color dispatches and a second position buffer.
- **Unreal:** No built-in VBD setting to switch on. Chaos Cloth has its own solver, so VBD means a custom compute path.
- **Godot:** No built-in VBD. SoftBody3D is the built-in option, with simulation_precision as its accuracy setting.

## Traps

Starting each step from y when bodies rest on each other, which begins them inside one another. Reusing an element coloring from a position-based solver, where the vertex coloring is what is needed. Accelerating colliding vertices with Chebyshev, which overshoots. Calling it unconditionally stable and then skipping the tests: the paper reports stability in its experiments without line search, using a single Newton step that does not by itself guarantee lower energy.

## Check the friction sign

The paper writes the collision force on a vertex with a signed multiplier. Taken literally, the sign flips twice between the two sides of a contact, and one side is pushed along its own sliding direction. Use the magnitude of the normal force, check that friction on each side opposes that side's slip relative to the other, and add to H the negative of the force derivative, which must not have negative eigenvalues.

## In VR

A soft object held in a tracked hand has a kinematic boundary that moves fast. Substep the hand motion and test squeezing it between both hands.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Vertex Block Descent](https://graphics.cs.utah.edu/research/projects/vbd/vbd-siggraph2024.pdf) (Anka He Chen, Ziheng Liu, Yin Yang, Cem Yuksel, 2024). The method with damping, contacts, friction, coloring and pseudocode. Start here.
- [Vertex Block Descent project page](https://graphics.cs.utah.edu/research/projects/vbd/) (University of Utah, 2024). Video of the stress tests and large scenes.
- [Augmented Vertex Block Descent](https://graphics.cs.utah.edu/research/projects/avbd/Augmented_VBD-SIGGRAPH25.pdf) (Chris Giles, Elie Diaz, Cem Yuksel, 2025). Hard constraints and high stiffness ratios, the two things plain VBD does badly.
- [AVBD 2D demo](https://github.com/savant117/avbd-demo2d) (Chris Giles, 2025). A small runnable implementation to read next to the paper.
- [XPBD: Position-Based Simulation of Compliant Constrained Dynamics](https://matthias-research.github.io/pages/publications/XPBD.pdf) (Miles Macklin, Matthias Muller, Nuttapong Chentanez, 2016). The method VBD is compared with: constraints and multipliers instead of vertex energies.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Müller, 2019). Why a fixed budget is often better spent on substeps, which VBD also does.
