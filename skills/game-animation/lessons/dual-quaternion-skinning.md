# Dual quaternion skinning

Also called: DQS, antipodal correction, dual quaternion blending.

Keep a twisting sleeve from pinching shut. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/dual-quaternion-skinning/

## Symptoms

- Negating a joint quaternion moves the sleeve sideways after blending
- A sleeve pinches shut under a half turn

## Do not use it when

Keep a matrix path for scaled or sheared bones.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Convert rigid skin transforms to dual quaternions. Align signs, blend both halves, normalize and recover translation. Compare transformed mesh rings with linear skinning.

- **Unity:** Compare a CPU reference mesh with a custom skinning shader.
- **Unreal:** Check custom deformations against the reference pose.
- **Godot:** Use a custom mesh or shader for the comparison.

## Traps

Ordinary dual quaternions encode rigid motion. Nonuniform scale needs another path. A near-zero real norm also needs a safe fallback.

## Check that it worked

Flip both signs on one bone and assert unchanged corrected vertices. Measure middle-ring radius at 180 degrees and inspect bent joints.

## In VR

Profile skinning cost under stereo rendering.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Skinning with dual quaternions](https://users.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.html) (Ladislav Kavan, Steven Collins, Jiri Zara, Carol O'Sullivan, 2007). The paper behind dual quaternion skinning. The page has the free PDF and a video that shows the candy-wrapper collapse of linear blend skinning next to the fix.
- [Skinning: Real-time Shape Deformation (SIGGRAPH 2014 course)](https://skinning.org/) (Alec Jacobson, Zhigang Deng, Ladislav Kavan, J.P. Lewis, 2014). Free course notes and slides that cover every family in the table: linear blend, dual quaternion, automatic weights, example-based correctives and skinning decomposition.
- [Real-time skeletal skinning with optimized centers of rotation](https://doi.org/10.1145/2897824.2925959) (Binh Huy Le, Jessica K. Hodgins, 2016). A fix for the candy wrapper that keeps the weights and the shader nearly unchanged, with a precomputed center of rotation for each vertex. Useful when dual quaternion bulging bothers you.

Shipped games:

- **Spellsouls: Duel of Legends**: Nordeus baked bone transforms into textures. Interpolating two matrix samples took six texture reads per bone influence. Dual quaternions fit into two textures and let the hardware filter samples recorded at 15 frames per second. [Shading of 'Spellsouls': Achieving AAA Quality on Mobile](https://media.gdcvault.com/gdc2018/presentations/Stetic-Kozic_Srdja_Shading%20of%20Spellsouls.pdf)
