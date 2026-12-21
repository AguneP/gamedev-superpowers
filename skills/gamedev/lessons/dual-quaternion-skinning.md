# Dual quaternion skinning

Also called: DQS, antipodal correction, dual quaternion blending.

Keep a twisting sleeve from pinching shut. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/dual-quaternion-skinning/

## Symptoms

- Negating a joint quaternion moves the sleeve sideways after blending
- A sleeve pinches shut under a half turn

## Not when

Keep a matrix path for scaled or sheared bones.

## Targets and checks

Flip both signs on one bone and assert unchanged corrected vertices. Measure middle-ring radius at 180 degrees and inspect bent joints. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Convert rigid skin transforms to dual quaternions. Align signs, blend both halves, normalize and recover translation. Compare transformed mesh rings with linear skinning.

- **Unity:** Compare a CPU reference mesh with a custom skinning shader.
- **Unreal:** Check custom deformations against the reference pose.
- **Godot:** Use a custom mesh or shader for the comparison.

## Traps

Ordinary dual quaternions encode rigid motion. Nonuniform scale needs another path. A near-zero real norm also needs a safe fallback.

## In VR

Profile skinning cost under stereo rendering.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Skinning with dual quaternions](https://users.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.html) (Ladislav Kavan, Steven Collins, Jiri Zara, Carol O'Sullivan, 2007). The paper behind dual quaternion skinning. The page has the free PDF and a video that shows the candy-wrapper collapse of linear blend skinning next to the fix.
- [Skinning: Real-time Shape Deformation (SIGGRAPH 2014 course)](https://skinning.org/) (Alec Jacobson, Zhigang Deng, Ladislav Kavan, J.P. Lewis, 2014). Free course notes and slides that cover every family in the table: linear blend, dual quaternion, automatic weights, example-based correctives and skinning decomposition.
- [Real-time skeletal skinning with optimized centers of rotation](https://doi.org/10.1145/2897824.2925959) (Binh Huy Le, Jessica K. Hodgins, 2016). A fix for the candy wrapper that keeps the weights and the shader nearly unchanged, with a precomputed center of rotation for each vertex. Useful when dual quaternion bulging bothers you.

Shipped games:

- **Spellsouls: Duel of Legends**: Nordeus baked bone transforms into textures. Interpolating two matrix samples took six texture reads per bone influence. Dual quaternions fit into two textures and let the hardware filter samples recorded at 15 frames per second. [Shading of 'Spellsouls': Achieving AAA Quality on Mobile](https://media.gdcvault.com/gdc2018/presentations/Stetic-Kozic_Srdja_Shading%20of%20Spellsouls.pdf)
