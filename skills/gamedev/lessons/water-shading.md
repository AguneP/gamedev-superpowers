# Water shading: depth, refraction, foam and caustics

Also called: Single Layer Water, SingleLayerWater shading model, refraction, depth fade, Scene Depth node, Scene Color node, opaque texture, grab pass, shore foam, water caustics, underwater post process, Fresnel water.

Tint by how much water the light crossed, bend what lies behind, and let the shoreline decide where the foam goes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/water-shading/

## Symptoms

- water looks like a flat blue transparent plane
- no color change with water depth
- objects in front of the water get distorted by the refraction
- shoreline has a hard edge with no foam
- i want caustics on the pool floor

## Use it when

Use it for water you can see into: ponds, shores, rivers, shallow bays, pools. The depth read is what makes the shoreline fade, the bed tint and the foam hug the rocks. Do not read scene depth and color for deep open ocean seen from a distance, where nothing below is visible: a color from view angle, sun and a wave-peak mask is enough, and it is how Sea of Thieves blended its deep and sub-surface colors. On mobile and standalone VR skip the color copy and refraction: a depth-faded alpha, or a gradient baked into vertex colors, gives the shore without a full-screen copy. For murky water (swamp, lava, mud) use an opaque material with no refraction at all.

## Not when

Do not read the scene color and depth for deep ocean seen from far away, for opaque murky water, or for stylized water that is meant to be flat: a depth-fade alpha or a color gradient gives the shoreline for the price of one texture fetch. Skip refraction first when you must cut cost, since it needs a color copy of the whole frame; keep the depth tint, which is nearly free. Use the engine's own water (HDRP Water, Unreal Single Layer Water) rather than rebuilding it, unless you need a look it cannot do.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- absorption and scattering coefficients: the color and how fast depth hides the bed
- Fresnel and reflection source: what the surface mirrors at grazing angles
- normal detail near and far: ripple scale, repetition and distant sparkle
- roughness filtering by normal variance: specular aliasing
- refraction offset and its foreground mask: bending without smearing objects above water
- foam sources and animation: shore, obstacles and splashes
- flow direction: whether the surface moves the way the water would

## Shipping bar

What a shipped version does that a first working version leaves out: Ripples come from layered noise with fewer layers in the distance instead of one repeating painted normal map, rivers follow baked flow maps, specular is filtered by normal variance, artists set scattering coefficients and turbidity instead of picking a color, and foam from two phase-offset samples gathers at shores, rocks and splashes.

Signs of the first-try version, to look for in a render or a run:
- A tiling normal pattern is visible from above
- The distance sparkles and crawls
- Rocks and shorelines have no foam, or foam that pulses in place
- A river's ripples ignore its bends

From [Water Rendering in Far Cry 5](https://www.youtube.com/watch?v=4oDtGnQNCx4).

## Targets and checks

Add a debug view of thickness in meters. Submerge a 1 m cube so its top is 0.5 m below the surface: the top face should print 0.5 ± 0.05 when looking straight down. Place a pole in front of the water, turn the depth fix off and on, and count the pole-colored pixels outside its silhouette in a screenshot: with the fix on that count should be 0. Print Fresnel at 0° (0.02 ± 0.005) and at 85° (above 0.5). With absorb = (0.4, 0.08, 0.03), the red channel of the transmitted color at 5 m should be under 15 percent of its surface value and blue above 85 percent. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a water fragment shader that reads scene color and scene depth. thickness = (linear scene depth at the refracted UV - linear surface depth) / view-ray z. Refracted UV = screen UV + normal.xy × 0.05 / surface depth; if the scene depth there is smaller than the surface depth, fall back to the plain UV. T = exp(-absorb × thickness) with absorb = (0.4, 0.08, 0.03) per meter; below = sceneColor × T + deepColor × (1 - T). Fresnel F = 0.02 + 0.98 × (1 - N·V)^5; color = lerp(below, reflection, F). Foam = saturate(1 - thickness / 0.4) × noise. Caustics: a scrolling texture multiplied by sun and by exp(-0.15 × depth below the surface). Debug views: thickness, T, F, refraction offset, foreground mask.

- **Unity:** HDRP: the Water System already does depth absorption, refraction, scattering, foam and caustics. Appearance > Refraction (Absorption Distance, Maximum Distance), Scattering colors, Caustics (Simulation Band, Virtual Plane Distance, Caustics Resolution), Foam, and Underwater (Volume Bounds, or Volume Depth for an ocean). It treats water as a refractive transparent object in the Default queue, so it does not show correctly behind another refractive transparent, and Transparent Depth Prepass on a transparent object makes the water behind it disappear. URP: in Shader Graph set Surface Type Transparent, enable Depth Texture and Opaque Texture in the URP asset, and use Scene Depth (Eye mode gives meters) and Scene Color. If the URP depth texture is off, Scene Depth returns 0.5.
- **Unreal:** Use the Single Layer Water shading model: Blend Mode Opaque or Masked, Shading Model SingleLayerWater, and the Single Layer Water Material node inputs Scattering Coefficients, Absorption Coefficients, PhaseG and Color Scale Behind Water. It runs in its own pass after the base pass and deferred lighting, reads the lit scene color and depth below the surface for refraction, and adds SSR and reflection captures. An optional downsample of scene color and depth makes refraction cheaper and a little blurry. On mobile and low-end desktop it falls back to a plain translucent material with no volume integration or SSR. The Water plugin's content folder includes a caustics example.
- **Godot:** Spatial shader with uniform sampler2D hint_screen_texture and hint_depth_texture (Godot 4). The depth is not linear: rebuild the position with INV_PROJECTION_MATRIX as in the docs and take the difference to the surface. Transparent materials do not write depth and are sorted by the mesh instance's position, so a big water plane sorts badly against other transparent objects; adjust sorting_offset or sorting_use_aabb_center on the mesh instance. Foam and caustics are plain shader code. Check the docs for the depth range of the Compatibility renderer before reusing a Forward+ shader.

## Traps

Reading depth and color in the wrong place. In URP the Scene Depth node returns 0.5 if the depth texture is off and may not work on an Opaque surface; the Scene Color node samples the opaque texture, a copy made before transparents, so the water cannot see other transparents behind it. Make the water a Transparent material and turn both textures on. Letting the refracted lookup land on a foreground object, so the player's legs or a boat hull are smeared across the water; compare the scene depth at the offset UV with the surface depth and fall back to the straight UV. Foam from depth difference that is thin on steep walls, because the camera-space depth difference shrinks as the surface gets vertical; Roystan's toon water scales the threshold with the surface normal. Measuring thickness along the camera axis instead of along the ray, so the water tints less at the screen edges; divide by the view ray's forward component. Transparency sorting: water does not write depth, so particles, glass and other refractive materials drawn near it can pop or vanish (HDRP water behind a refractive object with a depth prepass disappears). Put water in its own queue and avoid stacking refractive materials. Caustics painted on everything: mask them to surfaces under the water line, fade them with depth, and take the sun shadow into account.

## Variants

Ways to make a water surface see-through, cheapest first.

- **Alpha-blended surface** (classic): Draw the water as a semi-transparent tinted surface. Cost: One transparent draw.. Good: Works on any hardware.. Watch out: The same tint at every depth; no refraction; the shoreline is a hard line..
- **Depth-tinted blend** (classic): Read the scene depth, subtract the surface depth, and fade and tint by thickness as if it were fog. Cost: One depth read; needs the depth texture.. Good: Shores fade, deep water darkens, foam can follow the same value.. Watch out: Nothing bends; sorting traps with other transparents..
- **Opaque-texture refraction** (classic): Also read a copy of the opaque scene color at a UV offset by the wave normal, with a foreground depth check. Cost: A color copy of the frame plus one fetch.. Good: A convincing bent view of the bed and the shore.. Watch out: Cannot see other transparents behind the water; needs the depth check..
- **Single-layer water pass** (2019): Render water as an opaque material in its own pass after lighting, with scattering and absorption from the depth and lit color below. Cost: An extra pass; optional downsampled color and depth for refraction.. Good: Physically based absorption and scattering, SSR and shadows on the water.. Watch out: One layer only; mobile uses a simpler fallback..
- **Underwater volume** (2022): Draw the view from below as a full-screen effect: an analytic absorption formula, or the volumetric fog buffer when it is on. Cost: A full-screen pass while the camera is under water.. Good: A seamless waterline; light shafts below the surface when volumetric fog is on.. Watch out: Needs volume bounds for finite water; some custom-mesh limits..

## In VR

Planar reflections and a full-resolution scene color copy are costly per eye, so many VR titles use a depth-faded alpha and a reflection probe or sky color instead. Screen-space refraction offsets break stereo comfort when they disagree between eyes at the screen edge, so fade the offset out toward the border. Keep foam and caustic patterns in world space so both eyes agree.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Looking Through Water (Flow, part 4)](https://catlikecoding.com/unity/tutorials/flow/looking-through-water/) (Jasper Flick (Catlike Coding), 2018). The whole chain in Unity: making the surface transparent, sampling the depth texture, subtracting the surface depth, underwater fog, fake refraction, and the foreground check that stops objects in front of the water from being refracted.
- [Rendering Water Caustics (GPU Gems, ch. 2)](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-2-rendering-water-caustics) (Juan Guardado and Daniel Sánchez-Crespo, 2004). An aesthetics-first caustics method: shoot a ray from each point of a fine mesh up to the wave, refract it with Snell's law (index 1.33), and use its angle to the sun as the brightness. Cheap, convincing, not physically exact.
- [WebGL Water](https://madebyevan.com/webgl-water/) (Evan Wallace, 2011). A small demo with a heightfield water simulation, raytraced reflection and refraction and real-time caustics. Its linked write-up explains the light-space mesh method; the page itself is the working reference.
- [Unity Toon Water Shader Tutorial](https://roystan.net/articles/toon-water/) (Erik Roystan Ross, 2019). Depth-based color, shoreline foam from the depth difference, and the fix for foam that is too thin on steep or vertical surfaces using the normals buffer. The art style is toon, the technique is general.
- [Single Layer Water Shading Model in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/single-layer-water-shading-model-in-unreal-engine) (Epic Games, 2025). A production water pass: scattering, absorption, PhaseG and Color Scale Behind Water, refraction by reading lit scene color and depth after the base pass, downsampled refraction reads, and the mobile fallback.
- [Capabilities of the water system (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/water-capabilities-of-the-water-system.html) (Unity Technologies, 2025). What HDRP water supports and where it breaks: refraction, foam, caustics and underwater view, plus the transparency traps (no correct display behind another refractive object, MSAA and TAA caveats).
- [Customize caustics in the water system (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/water-caustics-in-the-water-system.html) (Unity Technologies, 2025). Caustics from a chosen simulation band, Virtual Plane Distance, Caustics Resolution, a decal projector for caustics above water, and how a shorter Absorption Distance makes them fade.
- [Scene Depth node (Shader Graph)](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Scene-Depth-Node.html) (Unity Technologies, 2025). Linear 01, Raw and Eye sampling modes, and the URP rule that the depth texture must be enabled or the node returns 0.5.
- [Scene Color node (Shader Graph)](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Scene-Color-Node.html) (Unity Technologies, 2025). In URP the node reads the opaque texture, a copy of the color buffer before transparents; the surface must be Transparent or in a queue after the opaques.
- [Screen-reading shaders (Godot 4)](https://docs.godotengine.org/en/stable/tutorials/shaders/screen-reading_shaders.html) (Godot Engine contributors, 2025). hint_screen_texture and hint_depth_texture, how to rebuild the position below a pixel with INV_PROJECTION_MATRIX, and why the depth texture is not linear.
- [Water Rendering in Far Cry 5](https://www.youtube.com/watch?v=4oDtGnQNCx4) (Branislav Grujic (Ubisoft Toronto), Cristian Cutocheras (AMD), 2018, From 21:00 for foam, depth and scattering). An open world's water end to end: flow maps baked offline around shorelines and rocks, scattering coefficients and turbidity in place of a picked color, and lighting in one compute pass.

Shipped games:

- **Far Cry 5**: Artists pick a water type defined by RGB scattering coefficients and turbidity instead of a color. The water writes depth and is lit in screen space. A signed distance field places foam around shores and rocks, and flow maps baked offline move it. [Water Rendering in 'Far Cry 5'](https://www.youtube.com/watch?v=4oDtGnQNCx4)
