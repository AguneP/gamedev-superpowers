# PBR maps

Also called: PBR, physically based rendering, metallic roughness, metallic smoothness, ORM texture, roughness map, metallic map, albedo, base color map, mask map, specular glossiness, metalness workflow.

Describe the material, and let light do the rest. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/pbr-maps/

## Symptoms

- metal looks like plastic
- materials look different under each light
- baked shadows in textures

## Use it when

Use it when materials must look right under changing light, and when several artists need to agree on what a value means. Flat, cartoon or pixel styles can skip it. Even then, separating color from shading is a useful habit.

## Not when

Do not build a full set of maps for flat, cartoon, pixel or unlit styles, or for small and distant props where one roughness value and a base color are enough. On mobile and web, pack grayscale maps into channels to save memory. Do not paint partial metalness except at transitions. If a metal looks black, the scene has nothing to reflect (add a probe or environment map); changing the maps will not fix it.

## Targets and checks

Assert import flags: base color sRGB on, roughness, metalness and AO sRGB off. Check the metalness histogram: over 95% of pixels at 0.05 or below, or 0.95 or above. Check base color has no pixel below about 30 or above about 240 in sRGB. Render the material on a sphere under three lights (noon, indoor, night probe) and take screenshots; none should look broken. Invert the roughness map once and confirm shiny and dull swap, to prove which convention the engine uses. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Make a base color map with no shadows or highlights, a roughness map, a metalness map with hardly any values between 0 and 1, and a normal map. Mark the base color as sRGB and the rest as linear data. Store the grayscale maps together, one per color channel. Always give the scene something to reflect, from an environment map or a probe.

- **Unity:** URP/HDRP Lit use SMOOTHNESS (1 − roughness), usually in the metallic map's alpha (URP) or the Mask Map's alpha (HDRP: R metallic, G AO, B detail mask, A smoothness).
- **Unreal:** Roughness directly; pack ORM (R AO, G roughness, B metallic) with sRGB off.
- **Godot:** StandardMaterial3D with ORM texture (R occlusion, G roughness, B metallic).

## Traps

Painting rust at half metal; rust is not metal, so it is 0 next to bare steel at 1. Using very dark base colors, when even coal reflects about 4%. Judging metal in a scene with nothing around it, where it looks black. Feeding a smoothness map into a roughness slot, which swaps shiny and dull. Giving a surface one roughness value everywhere, so it looks like plastic.

## In VR

Specular aliasing (sparkling highlights on bumpy shiny surfaces) is very visible in VR. Use geometric specular anti-aliasing (HDRP and URP have options) or raise roughness slightly at distance.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Real Shading in Unreal Engine 4](https://cdn2.unrealengine.com/Resources/files/2013SiggraphPresentationsNotes-26915738.pdf) (Brian Karis (Epic Games), 2013). The metallic/roughness model most engines adopted, including the split-sum image-based lighting approximation.
- [Background: Physics and Math of Shading](https://blog.selfshadow.com/publications/s2013-shading-course/hoffman/s2013_pbs_physics_math_notes.pdf) (Naty Hoffman, 2013). The clearest explanation of what Fresnel, microfacets and the BRDF terms mean physically, written for people who will implement them. Read it before the papers.
- [Physically-Based Shading at Disney](https://media.disneyanimation.com/uploads/production/publication_asset/48/asset/s2012_pbs_disney_brdf_notes_v3.pdf) (Brent Burley, 2012). Where the artist-friendly base color/metallic/roughness parameterisation comes from.
- [Moving Frostbite to Physically Based Rendering 3.0](https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf) (Sébastien Lagarde, Charles de Rousiers, 2014). The production side: valid albedo ranges, units for lights, and validation tools for artists.
- [A Reflectance Model for Computer Graphics](https://doi.org/10.1145/357290.357293) (Robert L. Cook, Kenneth E. Torrance, 1982). The microfacet specular model underneath every modern PBR shader.

Shipped games:

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)
