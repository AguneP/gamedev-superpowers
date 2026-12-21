# Position-based dynamics and XPBD

Also called: PBD, XPBD, compliance, Lagrange multiplier.

Give a distance constraint a measurable softness. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/position-based-dynamics/

## Symptoms

- An isolated XPBD spring still stiffens on every extra pass
- A rope gets stiffer when physics frequency doubles

## Not when

Use a simple rigid link if no compliance is wanted and one joint already handles it.

## Targets and checks

Compare equilibrium stretch against load times compliance at 30, 60 and 120 Hz. Verify pinned particles never move. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Predict positions and solve distance constraints with scaled compliance and one accumulated multiplier per edge per substep. Reconstruct velocities from corrected positions.

- **Unity:** Run a custom particle buffer in fixed substeps.
- **Unreal:** Solve an isolated particle chain before updating visual components.
- **Godot:** Advance particles in _physics_process and redraw afterward.

## Traps

Resetting the multiplier on every pass makes repeated projections artificially stiff. Clear it once at the start of each substep in the basic algorithm.

## In VR

Substep fast hand motion before projecting attached particles.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [XPBD: Position-Based Simulation of Compliant Constrained Dynamics](https://matthias-research.github.io/pages/publications/XPBD.pdf) (Miles Macklin, Matthias Muller, Nuttapong Chentanez, 2016). Inspect how compliance and the accumulated multiplier set the response of an isolated constraint.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Muller, 2019). Shows that n substeps with one iteration each beat one step with n iterations at the same cost, with cloth and rigid body figures you can compare at a glance.
- [A Survey on Position Based Dynamics, 2017](https://matthias-research.github.io/pages/publications/PBDTutorial2017-CourseNotes.pdf) (Jan Bender, Matthias Müller, Miles Macklin, 2017). Compare bending, stretching, volume and compliance formulations.
