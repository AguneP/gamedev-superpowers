# Normal map

Also called: normal mapping, bump mapping, tangent space, DirectX vs OpenGL normal, green channel flip, Flip Green Channel, bump map, fake surface detail, tangent space normal, normal map compression, lighting detail on flat surfaces.

Each pixel of this bluish picture is a small arrow, not a color. Lighting uses the arrow in place of the real surface direction, so a flat wall catches light as if it had mortar lines and chipped edges. Move the lamp and the bumps react. It is only shading: look at the edge of the wall in the demo's side view and it is still a straight line.

**Read first** [MikkTSpace](http://www.mikktspace.com/) by Morten S. Mikkelsen. Defines MikkTSpace, the tangent basis Blender, Substance, Unity and Unreal agree on, with the reference implementation. Baker and renderer must match or seams appear on mirrored UVs.

## When to use it

Use it for brick, fabric, skin, scratches and panel lines, and to put the detail of a sculpt with millions of triangles on a game model with a few thousand. Use real geometry when the shape shows against the sky, or when the player gets very close at a low angle.

## When not to use it

Do not use a normal map for detail that shows in the silhouette against the sky, or for surfaces the player sees very close at a low angle; use real geometry there. Skip it on flat, unlit or pixel-art styles, on 2D sprites without dynamic lights, and on tiny or distant props where the detail is below a pixel. If the lighting looks wrong after adding one, check the import (linear, normal map type) and the green channel direction before repainting the map.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use a tangent-space normal map for detail smaller than a few centimeters. Import it as data, not as an sRGB color. Convert each pixel from 0 to 1 into -1 to 1, normalize it, and rotate it by the surface's tangent, bitangent and normal. Check which way green points, since OpenGL and DirectX disagree.

- **Unity:** Texture Type = Normal map (sets linear and the right packing). Unity expects OpenGL-style (Y+, green up).
- **Unreal:** Compression = Normalmap. Unreal expects DirectX-style (Y−); tick 'Flip Green Channel' for Y+ maps.
- **Godot:** Imports as normal map automatically when used in normal_texture; expects OpenGL-style (Y+).

## Symptoms

- bumps look inverted
- seams visible on mirrored UVs
- lighting looks wrong after baking

## Mistakes to avoid

Loading it as a color texture, which bends every arrow and leaves strange, soft light. Seeing dents where there should be bumps and repainting the map; flip the green channel. Adding so much strength that the surface looks like wet plastic. Baking with one tangent method and rendering with another, which shows seams. Rotating the UVs of a finished map, when the arrows do not turn with it.

## Check that it worked

Print the import settings and assert texture type Normal map, sRGB off. Render with a flat normal map (128, 128, 255) and compare to no map; the images should match. Move a light in a circle, take four screenshots, and check that bumps are lit on the side facing the lamp; dents where bumps should be mean the green channel is flipped. Check the seams of the model with the real UVs for hard edges. Compare texture memory against your budget.

## In VR

Normal maps look flat up close in stereo because the parallax is missing. Use real geometry or parallax occlusion for big depth on things the player can approach; keep normal maps for fine detail.

## Shipped games

- **Half-Life 2 (2004)**: HL2 bakes radiosity lighting into three lightmaps, one per basis direction, so normal-mapped surfaces still react to the baked light. Moving characters get light from an 'ambient cube' (six colors) sampled from the baked lighting, so they match the room. [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf)
- **Half-Life 2**: Radiosity normal mapping stores baked light in three basis directions so normal maps still respond to bounced light, and ambient cubes light moving characters to match. [Shading in Valve's Source Engine](https://advances.realtimerendering.com/s2006/Chapter7-Shading_in_Valve%27s_Source_Engine.pdf)

## Sources

- [MikkTSpace](http://www.mikktspace.com/) (Morten S. Mikkelsen, 2011). Defines MikkTSpace, the tangent basis Blender, Substance, Unity and Unreal agree on, with the reference implementation. Baker and renderer must match or seams appear on mirrored UVs.
- [Simulation of Wrinkled Surfaces](https://doi.org/10.1145/965139.507101) (James F. Blinn, 1978). Bump mapping: perturbing the normal to fake detail without geometry.
- [Appearance-Preserving Simplification](https://doi.org/10.1145/280814.280832) (Jonathan Cohen, Marc Olano, Dinesh Manocha, 1998). Baking a high-poly model's normals into a map for a low-poly mesh, the workflow every game uses.
- [Simulation of Wrinkled Surfaces Revisited](https://scholar.google.com/scholar?q=%22Simulation+of+Wrinkled+Surfaces+Revisited%22+Mikkelsen) (Morten S. Mikkelsen, 2008). The thesis behind MikkTSpace (the original university link is offline; this searches for a current copy). Baker and renderer must use the same tangent basis or seams appear.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) (Jason L. Mitchell, Gary McTaggart, Chris Green, 2006). Radiosity normal mapping (baked light stored in three basis directions so normal maps still respond to it), the ambient cube for characters, HDR and color correction.
- [Half-Life 2 / Valve Source Shading](https://cdn.fastly.steamstatic.com/apps/valve/2004/GDC2004_Half-Life2_Shading.pdf) (Gary McTaggart, 2004). The original slides for radiosity normal mapping, the lighting equation for models, shader permutations and water reflection/refraction.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, §7.5 Tangent Space; §7.6 Bump Mapping). Building the tangent frame and using it to apply normal maps.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/normal-map

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
