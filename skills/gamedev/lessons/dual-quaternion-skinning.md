# Dual quaternion skinning

Also called: DQS, dual quaternion blending, antipodal correction, candy wrapper effect, forearm twist, twist bones, volume loss, Twist Correction, BoneTwistDisperser3D, Deformer Graph.

Keep a twisting sleeve from pinching shut. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/dual-quaternion-skinning/

## Symptoms

- sleeve or wrist pinches shut when the hand twists
- forearm collapses even with twist bones
- elbow or knee swells after switching to dual quaternion skinning
- sleeve snaps to the other side when it twists past 180 degrees
- mesh shifts sideways after writing dual quaternion skinning

## Use it when

Use it for sleeves, forearms and shoulders that twist a long way, when you own the skinning shader. Try twist bones first: they spread the turn over two or three helper bones, and every engine can skin them. Stay with ordinary blending for bones that scale, for small or distant characters, and where a swollen elbow would show more than a thin wrist.

## Not when

Do not write a custom skinner for a rig without twist bones: add them first, because they work with the engine's own skinning cache, batching and tools. Keep the matrix path for bones that scale or shear, since a dual quaternion holds only rotation and translation. Where only the elbow or knee looks wrong, use a corrective shape: dual quaternions make a bend swell.

## Targets and checks

At the bind pose every vertex must match the mesh within 1e-5 of its size. With one bone, the result must equal the matrix path within 1e-5. Flip both halves of one bone's dual quaternion: no vertex may move. Twist two bones by 180 degrees and measure the ring halfway between them: at least 99% of its radius must remain, against about 0% with linear skinning. Sweep the twist from 0 to 175 degrees and assert no vertex jumps between steps. Bend the elbow by 90 degrees and log how far its outer side sits from the joint in both versions. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

First confirm that the fault is a twist: bend and twist the joint separately, and add one or two twist bones if the rig has none. If the sleeve still pinches, convert each skin matrix to a unit dual quaternion (real = rotation, dual = 0.5 * translation * rotation). Per vertex, take the heaviest influence as reference, flip both halves of any influence whose real part has a negative dot product with it, add them by weight, divide both by the length of the real part, then rotate the position and normal and add the translation. Upload 8 floats per bone instead of 12. Keep a matrix path for bones with scale, and a per-vertex mask that blends back to linear skinning where elbows and knees bulge. Show both versions side by side with the twist angle.

- **Unity:** SkinnedMeshRenderer has no dual quaternion mode. Try the Twist Correction constraint of the Animation Rigging package first. For the real thing, skin in your own compute or vertex shader from the bone transforms and the mesh's bone weights, and compare it with a CPU version.
- **Unreal:** The Skeletal Mesh has no dual quaternion option, and the Deformer Graphs that ship with the engine use linear blend skinning. Add twist bones in the skeleton first. For the real thing, copy DG_LinearBlendSkin and replace its skinning kernel in the Deformer Graph editor.
- **Godot:** Skeleton3D has no dual quaternion mode. BoneTwistDisperser3D spreads the twist of an end bone over its parents; its page warns that a twist past 180 degrees flips. For the real thing, send the bone transforms to your own shader on an unskinned mesh.

## Traps

Ordinary dual quaternions encode rigid motion. Nonuniform scale needs another path. If the blended length drops close to zero, the sign step is missing or the weights are all zero. Two bones twisted more than 180 degrees apart make the sleeve snap to the other side, because the shortest way round has changed, so spread a large twist over helper bones.

## In VR

Profile skinning cost under stereo rendering.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Skinning with dual quaternions](https://users.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.html) (Ladislav Kavan, Steven Collins, Jiri Zara, Carol O'Sullivan, 2007). The paper behind dual quaternion skinning. The page has the free PDF and a video that shows the candy-wrapper collapse of linear blend skinning next to the fix.
- [Skinning: Real-time Shape Deformation (SIGGRAPH 2014 course)](https://skinning.org/) (Alec Jacobson, Zhigang Deng, Ladislav Kavan, J.P. Lewis, 2014). Free course notes and slides that cover every family in the table: linear blend, dual quaternion, automatic weights, example-based correctives and skinning decomposition.
- [Real-time skeletal skinning with optimized centers of rotation](https://doi.org/10.1145/2897824.2925959) (Binh Huy Le, Jessica K. Hodgins, 2016). A fix for the candy wrapper that keeps the weights and the shader nearly unchanged, with a precomputed center of rotation for each vertex. Useful when dual quaternion bulging bothers you.

Shipped games:

- **Spellsouls: Duel of Legends**: Nordeus baked bone transforms into textures. Interpolating two matrix samples took six texture reads per bone influence. Dual quaternions fit into two textures and let the hardware filter samples recorded at 15 frames per second. [Shading of 'Spellsouls': Achieving AAA Quality on Mobile](https://media.gdcvault.com/gdc2018/presentations/Stetic-Kozic_Srdja_Shading%20of%20Spellsouls.pdf)
