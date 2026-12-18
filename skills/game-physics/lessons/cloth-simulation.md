# Cloth as a constraint mesh

Also called: stretch constraints, shear constraints, bending.

Stop a square weave collapsing into diamonds. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/cloth-simulation/

## Symptoms

- A flag collapses sideways although every horizontal and vertical thread is the right length
- A diagonal pull turns a square patch of cloth into a diamond

## Do not use it when

Use a bone chain for a narrow ribbon that needs no across-width behavior.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Build a pinned particle grid with structural and optional diagonal distances. Solve projections at fixed substeps. Track maximum relative edge and diagonal error.

- **Unity:** Compare Cloth constraints with a debug particle grid.
- **Unreal:** Inspect Chaos Cloth stretch and bend settings separately.
- **Godot:** Stream simulated vertices to an ArrayMesh.

## Traps

Diagonal distances constrain in-plane shear. They do not set the fold angle across a shared edge. Test bending separately in 3D.

## Check that it worked

Pull the same corner with shear disabled and enabled. Compare diagonal distortion and verify every pinned point stays fixed.

## In VR

Limit cloth near hands to reduce collision work.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Cloth Simulation](https://raw.githubusercontent.com/matthias-research/pages/master/tenMinutePhysics/14-cloth.html) (Matthias Müller). Read the actual cloth topology, substep and constraint loops in the browser demo.
- [Ten Minute Physics 14: The secret of cloth simulation (notes and demo)](https://matthias-research.github.io/pages/tenMinutePhysics/14-cloth.pdf) (Matthias Muller, 2022). The notes and live demo (14-cloth.html): cloth barely stretches, so use zero-compliance XPBD edge constraints, leave bending as the one parameter, and build it in about 150 lines.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Muller, 2019). Shows that n substeps with one iteration each beat one step with n iterations at the same cost, with cloth and rigid body figures you can compare at a glance.
