# Cloth as a constraint mesh

Also called: stretch constraints, shear constraints, bending.

Let a banner fold without stretching the weave. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/cloth-simulation/

## Symptoms

- A flag collapses sideways although every horizontal and vertical thread is the right length
- A diagonal pull turns a square patch of cloth into a diamond

## Use it when

Use a mesh when folds across the width of a cape, flag or curtain affect its shape. A narrow cord may only need a chain.

## Not when

Use a bone chain for a narrow ribbon that needs no across-width behavior.

## Targets and checks

Replay the same pull with and without diagonals. Measure relative errors in 3D, separately for edges and diagonals. Check that the pins stay fixed. With the same forcing and pass count, compare the bend across neighboring cells with bending resistance on and off. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Simulate a pinned 3D particle grid at fixed substeps. Project horizontal and vertical rest lengths, add switchable diagonal braces, and control bending separately with two-edge spans or dihedral angles. Keep inverse mass zero at pins. Render depth and face orientation, allow dragging and camera rotation, and report maximum relative edge and diagonal errors in world space. Document any omitted collision handling.

- **Unity:** Compare Cloth constraints with a debug particle grid.
- **Unreal:** Inspect Chaos Cloth stretch and bend settings separately.
- **Godot:** Stream simulated vertices to an ArrayMesh.

## Traps

Measure lengths in the simulated mesh before projection. A diagonal inside one cell cannot control the angle between neighboring cells. Distance constraints alone still let the sheet pass through itself.

## In VR

Limit cloth near hands to reduce collision work.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Cloth Simulation](https://raw.githubusercontent.com/matthias-research/pages/master/tenMinutePhysics/14-cloth.html) (Matthias Müller). Read the actual cloth topology, substep and constraint loops in the browser demo.
- [Ten Minute Physics 14: The secret of cloth simulation (notes and demo)](https://matthias-research.github.io/pages/tenMinutePhysics/14-cloth.pdf) (Matthias Muller, 2022). Compare a distance across a fold with an angle between triangles. The distance changes very little near flat.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Muller, 2019). Compare cloth stretch and frame cost when the same number of XPBD iterations is split across smaller steps.
