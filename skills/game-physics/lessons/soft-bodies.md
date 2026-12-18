# Soft bodies and volume

Also called: volume preservation, signed area, tetrahedral mesh.

Keep a squashed blob from losing its insides. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/soft-bodies/

## Symptoms

- A blob’s total area is correct but a few triangles flip under the pointer
- A jelly character loses volume under compression

## Do not use it when

Avoid a full volumetric mesh for a purely cosmetic single squash pose.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Triangulate a deformable patch. Combine edge distances with signed area constraints using inverse-mass-weighted gradients. Flag inverted cells and bound substeps.

- **Unity:** Update a dynamic Mesh from the particle positions.
- **Unreal:** Drive display vertices from a lower-resolution simulation mesh.
- **Godot:** Compare a SoftBody3D surface with a custom volumetric solver.

## Traps

A single global area can conceal a locally inverted cell. Check each triangle’s winding or each tetrahedron’s signed volume as well.

## Check that it worked

Compress the mesh by a fixed amount. Compare area loss with constraints enabled and disabled and count inverted triangles.

## In VR

Use a low-resolution proxy for handheld deformables.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Unbreakable Soft Body Simulation with XPBD](https://matthias-research.github.io/pages/tenMinutePhysics/10-softBodies.pdf) (Matthias Müller). Follow a tetrahedron’s volume constraint and the relation between simulation and display meshes.
- [Jolt SoftBodyMotionProperties.cpp](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/SoftBody/SoftBodyMotionProperties.cpp) (Jolt Physics). Inspect the order of soft-body integration, constraints and collisions.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). Derive position projections and velocity reconstruction from the original workshop paper.
- [A Survey on Position Based Dynamics, 2017](https://matthias-research.github.io/pages/publications/PBDTutorial2017-CourseNotes.pdf) (Jan Bender, Matthias Müller, Miles Macklin, 2017). Compare bending, stretching, volume and compliance formulations.
