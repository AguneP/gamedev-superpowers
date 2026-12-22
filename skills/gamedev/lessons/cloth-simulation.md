# Cloth as a constraint mesh

Also called: stretch constraints, shear constraints, bending.

Let a banner fold without stretching the weave. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/cloth-simulation/

## Symptoms

- my cape or flag stretches like rubber
- A flag collapses sideways although every horizontal and vertical thread is the right length
- A diagonal pull turns a square patch of cloth into a diamond
- cloth goes through the character's legs

## Use it when

Use a mesh when folds across the width of a cape, flag or curtain affect its shape. A narrow cord may only need a chain.

## Not when

Use a bone chain for a narrow ribbon that needs no across-width behavior.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Substeps: the first thing to raise when cloth looks like rubber
- Diagonals: they stop a square from leaning, and do nothing for folds
- Bending: it sets how large the folds are
- Mesh density: more points fold finer but stretch more with the same passes
- Tethers or a maximum distance from the pins: a cheap cap on stretch
- Colliders: cloth usually goes through legs because the capsules are missing or too thin

## Targets and checks

Replay the same pull with and without diagonals. Measure relative errors in 3D, separately for edges and diagonals. Under its own weight, the longest edge should stay within 5% of its rest length. Check that the pins stay fixed. With the same forcing and pass count, compare the bend across neighboring cells with bending resistance on and off. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Simulate a pinned 3D particle grid at 60 Hz with 15 substeps of one pass each. Project horizontal and vertical rest lengths, add switchable diagonal braces, and control bending separately with two-edge spans or dihedral angles. With XPBD, start with compliance 0 for the edges and tune only the bending compliance. Keep inverse mass zero at pins. Render depth and face orientation, allow dragging and camera rotation, and report maximum relative edge and diagonal errors in world space. Collide the particles with a few capsules or spheres after the constraints. Document any omitted collision handling, such as cloth against itself.

- **Unity:** The Cloth component works with a Skinned Mesh Renderer: Stretching Stiffness, Bending Stiffness, Use Tethers against extra stretch, and Solver Frequency. Paint Max Distance in the Edit cloth constraints tool. It only touches the capsules and spheres you list on it.
- **Unreal:** Chaos Cloth, painted on the Skeletal Mesh or built in the Panel Cloth Editor. Edge Stiffness limits stretch and Bending Stiffness limits folds. If it looks like rubber, raise Iteration Count, then Subdivision Count, which adds substeps. The Max Distance mask pins the cloth where it is 0.
- **Godot:** SoftBody3D on a mesh with enough vertices: linear_stiffness, simulation_precision (5) and pinned points, set in Attachments or with set_point_pinned. Use Jolt, which Godot recommends for it. For your own solver, update an ArrayMesh from the particles.

## Traps

Measure lengths in the simulated mesh before projection. A diagonal inside one cell cannot control the angle between neighboring cells. Distance constraints alone still let the sheet pass through itself.

## In VR

Limit cloth near hands to reduce collision work.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Cloth Simulation (live demo)](https://matthias-research.github.io/pages/tenMinutePhysics/14-cloth.html) (Matthias Müller). Drag a sheet around in the browser, then view the page source: the mesh, the substeps and both constraints are in one short file.
- [Ten Minute Physics 14: The secret of cloth simulation (notes and demo)](https://matthias-research.github.io/pages/tenMinutePhysics/14-cloth.pdf) (Matthias Muller, 2022). Compare a distance across a fold with an angle between triangles. The distance changes very little near flat.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Muller, 2019). Compare cloth stretch and frame cost when the same number of XPBD iterations is split across smaller steps.
