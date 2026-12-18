# Topology for deformation

Also called: edge loops, topology, deformation, linear blend skinning, candy-wrapper artifact, range of motion.

Put the edge loops where the mesh bends. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/topology-for-deformation/

## Symptoms

- elbow pinches when bent
- knee collapses
- wrist twists like a candy wrapper
- shoulder loses volume

## Use it when

For every skinned mesh: characters, creatures, cloth parts, hoses and anything that bends with bones. Check it before UVs and texturing, because fixing topology later breaks both.

## Do not use it when

Do not spend loops on rigid parts (armor plates, robot limbs with separate meshes per bone), which should be rigidly bound instead of skinned.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Model joints with at least three edge loops across each hinge (elbow, knee, finger joints) and loops that follow the stretch direction at ball joints (shoulder, hip). Keep vertex density low where nothing bends. Paint smooth weight gradients across the loops. Test in a range-of-motion animation at the extremes (elbow 140°, knee 150°, shoulder raised and twisted) and fix collapses with helper or twist bones, corrective shapes or dual-quaternion skinning, not by adding random loops.

- **Unity:** Import with Skin Weights set to 4 bones (or Unlimited if the platform allows) and test the range of motion in the Animation preview; add twist bones in the rig, not in the engine.
- **Unreal:** Check deformation with a range-of-motion animation in the Skeletal Mesh editor; add corrective shapes driven by Pose Driver or use the engine's twist corrective nodes.
- **Godot:** Preview bends with an AnimationPlayer on the Skeleton3D; Godot uses linear blend skinning, so add twist bones or blend shapes for extreme joints.

## Traps

One loop exactly on the joint, which folds in half. Dense, even loops over the whole limb, which cost triangles and still pinch if weights jump. Weights that switch from one bone to the next across a single edge. Fixing a twist collapse with more loops when it needs a twist bone.

## Check that it worked

Run a range-of-motion clip and, at each extreme pose, measure the thinnest cross-section of each joint against its rest size; flag any below 60%. Review the same poses in the target engine, because DCC preview skinning can differ from the runtime's bone limit.

## In VR

Players look closely at their own hands and forearms in VR; spend loops on wrists and fingers, and test the poses hand tracking produces, which go beyond typical animation ranges.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Pose Space Deformation: A Unified Approach to Shape Interpolation and Skeleton-Driven Deformation](https://doi.org/10.1145/344779.344862) (Lewis, Cordner, Fong, 2000). Shows the collapse and candy-wrapper artifacts of linear blend skinning and corrective shapes that fix them.
- [Skinning with Dual Quaternions](https://doi.org/10.1145/1230100.1230107) (Kavan, Collins, Žára, O'Sullivan, 2007). A skinning method that keeps volume at twisting joints.
- [Skinning](https://docs.blender.org/manual/en/latest/animation/armatures/skinning/index.html) (Blender, manual). Armature deformation, weights and the preserve-volume (dual quaternion) option.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Section 4.4, Vertex Blending). How engines skin vertices and why joints collapse.
