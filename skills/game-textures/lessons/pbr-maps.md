# PBR maps

Also called: PBR, physically based rendering, metallic roughness, metallic smoothness, ORM texture, roughness map, metallic map, albedo, base color map, mask map, specular glossiness, metalness workflow.

Older games painted shine and shadow into the picture, and it looked wrong as soon as the lamp moved. A PBR material stores facts in their place. One image holds the color with no lighting in it. One says how rough each spot is, from polished to chalky. One says whether it is metal. The renderer combines those with the light that is actually there, so the same paint works at noon and in a cave.

**Read first** [Real Shading in Unreal Engine 4](https://cdn2.unrealengine.com/Resources/files/2013SiggraphPresentationsNotes-26915738.pdf) by Brian Karis (Epic Games). The metallic/roughness model most engines adopted, including the split-sum image-based lighting approximation.

## When to use it

Use it when materials must look right under changing light, and when several artists need to agree on what a value means. Flat, cartoon or pixel styles can skip it. Even then, separating color from shading is a useful habit.

## When not to use it

Do not build a full set of maps for flat, cartoon, pixel or unlit styles, or for small and distant props where one roughness value and a base color are enough. On mobile and web, pack grayscale maps into channels to save memory. Do not paint partial metalness except at transitions. If a metal looks black, the scene has nothing to reflect (add a probe or environment map); changing the maps will not fix it.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Make a base color map with no shadows or highlights, a roughness map, a metalness map with hardly any values between 0 and 1, and a normal map. Mark the base color as sRGB and the rest as linear data. Store the grayscale maps together, one per color channel. Always give the scene something to reflect, from an environment map or a probe.

- **Unity:** URP/HDRP Lit use SMOOTHNESS (1 − roughness), usually in the metallic map's alpha (URP) or the Mask Map's alpha (HDRP: R metallic, G AO, B detail mask, A smoothness).
- **Unreal:** Roughness directly; pack ORM (R AO, G roughness, B metallic) with sRGB off.
- **Godot:** StandardMaterial3D with ORM texture (R occlusion, G roughness, B metallic).

## Symptoms

- metal looks like plastic
- materials look different under each light
- baked shadows in textures

## Mistakes to avoid

Painting rust at half metal; rust is not metal, so it is 0 next to bare steel at 1. Using very dark base colors, when even coal reflects about 4%. Judging metal in a scene with nothing around it, where it looks black. Feeding a smoothness map into a roughness slot, which swaps shiny and dull. Giving a surface one roughness value everywhere, so it looks like plastic.

## Check that it worked

Assert import flags: base color sRGB on, roughness, metalness and AO sRGB off. Check the metalness histogram: over 95% of pixels at 0.05 or below, or 0.95 or above. Check base color has no pixel below about 30 or above about 240 in sRGB. Render the material on a sphere under three lights (noon, indoor, night probe) and take screenshots; none should look broken. Invert the roughness map once and confirm shiny and dull swap, to prove which convention the engine uses.

## In VR

Specular aliasing (sparkling highlights on bumpy shiny surfaces) is very visible in VR. Use geometric specular anti-aliasing (HDRP and URP have options) or raise roughness slightly at distance.

## Shipped games

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)

## Sources

- [Real Shading in Unreal Engine 4](https://cdn2.unrealengine.com/Resources/files/2013SiggraphPresentationsNotes-26915738.pdf) (Brian Karis (Epic Games), 2013). The metallic/roughness model most engines adopted, including the split-sum image-based lighting approximation.
- [Physically-Based Shading at Disney](https://media.disneyanimation.com/uploads/production/publication_asset/48/asset/s2012_pbs_disney_brdf_notes_v3.pdf) (Brent Burley, 2012). Where the artist-friendly base color/metallic/roughness parameterisation comes from.
- [Moving Frostbite to Physically Based Rendering 3.0](https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf) (Sébastien Lagarde, Charles de Rousiers, 2014). The production side: valid albedo ranges, units for lights, and validation tools for artists.
- [A Reflectance Model for Computer Graphics](https://doi.org/10.1145/357290.357293) (Robert L. Cook, Kenneth E. Torrance, 1982). The microfacet specular model underneath every modern PBR shader.
- [LearnOpenGL — PBR Theory](https://learnopengl.com/PBR/Theory) (Joey de Vries, 2017). Approachable walkthrough of the BRDF terms with code.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/pbr-maps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
