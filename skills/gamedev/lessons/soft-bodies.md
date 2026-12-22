# Soft bodies and volume

Also called: volume preservation, signed area, tetrahedral mesh.

Keep a squashed blob from losing its insides. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/soft-bodies/

## Symptoms

- my jelly collapses flat and does not come back
- A blob’s total area is correct but a few triangles flip under the pointer
- A jelly character loses volume under compression
- the soft body turns inside out after a hard hit

## Not when

For a squash that only has to look good, scale the model or use a shape key: wider when it gets shorter. A soft body earns its cost when the player pushes it from any side.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Area or volume constraint: it keeps the insides, and nothing else in the solver does
- Substeps: the way to survive a hard hit without flipping cells
- Edge compliance: it sets how wobbly the body feels
- Mesh: long thin cells flip first, so keep them even
- Speed limit on the drag or the hit: one huge move flips cells whatever the constraints say

## Targets and checks

Press the body down to 70% of its height and hold it. Log the total area divided by the rest area, with the area constraints on and off: on must stay close to 1, off must fall clearly below it. Release it: the area must return to 1 and no cell may have a signed area of 0 or less. Repeat with a sudden pull on one corner and count inverted cells on every frame, not only at the end. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

2D: triangulate the shape, with one distance constraint per edge and one area constraint per triangle. For corners a, b, c in counterclockwise order, C = signedArea - restArea. The gradients are (b.y - c.y, c.x - b.x) / 2 for a, (c.y - a.y, a.x - c.x) / 2 for b and (a.y - b.y, b.x - a.x) / 2 for c. Then s = C / (sum of w * |gradient|^2 + compliance / h^2), and each corner moves by -s * w * gradient. In 3D use tetrahedra and signed volume. Start at 60 Hz with 10 substeps of one pass, compliance 0 for area and a small positive value for the edges. Limit how far the pointer or a hit can move a particle in one substep. Mark every cell whose signed area is 0 or less. Draw a finer mesh that follows the simulated one.

- **Unity:** There is no built-in soft body. Run the solver in FixedUpdate and write the vertices to a Mesh marked with MarkDynamic. For a character's belly or a slime, bones on springs are often enough.
- **Unreal:** Chaos Flesh simulates a tetrahedral mesh at low resolution and moves the render mesh with it. It was built mainly for muscles, and heavy results can be cached. For one squishy prop, bones on springs or a material that offsets the vertices cost far less.
- **Godot:** SoftBody3D with pressure_coefficient above 0 on a closed mesh keeps its volume like a balloon. Raise simulation_precision (5) if it sags, and use Jolt, which Godot recommends for soft bodies. For cells that must not invert, write a solver.

## Traps

A single global area can conceal a locally inverted cell. Check each triangle’s winding or each tetrahedron’s signed volume as well.

## In VR

Use a low-resolution proxy for handheld deformables.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Unbreakable Soft Body Simulation with XPBD](https://matthias-research.github.io/pages/tenMinutePhysics/10-softBodies.pdf) (Matthias Müller). Follow a tetrahedron’s volume constraint and the relation between simulation and display meshes.
- [Jolt SoftBodyMotionProperties.cpp](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/SoftBody/SoftBodyMotionProperties.cpp) (Jolt Physics). Inspect the order of soft-body integration, constraints and collisions.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [A Survey on Position Based Dynamics, 2017](https://matthias-research.github.io/pages/publications/PBDTutorial2017-CourseNotes.pdf) (Jan Bender, Matthias Müller, Miles Macklin, 2017). Compare bending, stretching, volume and compliance formulations.
