# Cornea, iris and catchlights

Also called: eye shader, corneal refraction, iris depth, catchlight.

Keep the reflected window separate from the iris beneath it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/eye-shading/

## Symptoms

- reflected glints follow the iris
- eyes look flat from the side

## Not when

Use a painted eye for small characters when gaze and lighting stay fixed.

## Targets and checks

Freeze gaze, sweep the lamp and check that the glint moves without shifting the pupil. Repeat from grazing views. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Intersect the outer eye, compute reflection from its normal, refract the view ray into a recessed iris plane and reject invalid intersections. Keep the sharp reflected component out of skin diffusion.

- **Unity:** Separate corneal smoothness from the iris mask in HDRP.
- **Unreal:** Check the eye material against the geometry and iris depth it expects.
- **Godot:** Use separate normal inputs for the outer highlight and iris lookup in a spatial shader.

## Traps

A second transparent shell can double the highlight if the underlying eye also reflects the same interface. At grazing angles a nearly parallel ray may miss the iris. Fall back to the surrounding eye surface instead of stretching its last texel.

## In VR

Intersect the iris from each eye position independently.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [High-Quality Capture of Eyes](https://studios.disneyresearch.com/2014/11/19/high-quality-capture-of-eyes/) (Disney Research, 2014). See how the iris and the transparent cornea have different geometry.
- [Digital Humans](https://dev.epicgames.com/documentation/en-us/unreal-engine/digital-humans?application_version=4.27) (Epic Games). Inspect eye geometry, corneal refraction and skin shading together.
- [Specular Reflection and Transmission](https://pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission) (Pharr, Jakob and Humphreys). Implement refraction and Fresnel reflection at an interface.
