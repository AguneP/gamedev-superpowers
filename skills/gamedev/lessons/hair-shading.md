# Hair and fiber scattering

Also called: Marschner, R TT TRT, hair cards, fiber scattering.

Follow the two highlights that travel across a lock of hair. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hair-shading/

## Symptoms

- hair looks like plastic
- strand highlights flip on mirrored cards

## Not when

Use a simpler anisotropic highlight on distant clumps.

## Targets and checks

Rotate a white key through front and back views. Compare the hue and peak angle of each isolated path. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build consistent root-to-tip tangents. Isolate R, TT and TRT in reference views. Test shifted longitudinal lobes and absorption against a fiber reference under a moving light. Profile transparent overdraw separately.

- **Unity:** Check root-to-tip direction on HDRP Hair materials.
- **Unreal:** Inspect Tangent and Scatter in the Hair shading model.
- **Godot:** Supply an oriented tangent attribute to a custom hair-card shader.

## Traps

A mirrored card can reverse the tangent and swap the highlight shifts. Draw tangent directions before compensating with a painted bright stripe. At distance, filter the strand response as many fibers collapse into a pixel.

## In VR

Test coverage stability and overdraw separately for each eye.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Light Scattering from Human Hair Fibers](https://www.cs.cornell.edu/~srm/publications/SG03-hair-abstract.html) (Marschner et al., 2003). Compare measured highlights with the paths through a fiber.
- [Scattering from Hair](https://pbr-book.org/4ed/Reflection_Models/Scattering_from_Hair) (Pharr, Jakob and Humphreys). Trace reflection, refraction and internal bounces in code.
- [Digital Humans](https://dev.epicgames.com/documentation/en-us/unreal-engine/digital-humans?application_version=4.27) (Epic Games). Inspect eye geometry, corneal refraction and skin shading together.
