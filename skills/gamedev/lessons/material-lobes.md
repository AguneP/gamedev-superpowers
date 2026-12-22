# Clear coat, sheen, anisotropy and thin film

Also called: clear coat, clearcoat, lacquer, car paint, coat, sheen, fuzz, cloth shading, velvet, Charlie, Ashikhmin, anisotropy, anisotropic GGX, brushed metal, flow map, iridescence, thin film, goniochromatic, layered materials, albedo scaling, Substrate, Standard Surface, OpenPBR, KHR_materials_clearcoat, KHR_materials_sheen, KHR_materials_anisotropy, KHR_materials_iridescence.

Extra specular lobes for car paint, velvet, brushed metal and soap bubbles. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/material-lobes/

## Symptoms

- car paint looks like flat colored plastic with no depth
- velvet or cloth looks like hard plastic with no glow at the edges
- brushed metal highlight is a round dot instead of a streak
- need a soap bubble, oil slick or beetle shell color shift with angle
- adding a coat or sheen layer makes the material brighter than the original

## Use it when

Add a lobe only when the material really has that layer. Clear coat fits car paint, lacquered wood, carbon fiber and varnished props. Sheen fits velvet, felt, peach fuzz and dusty or fuzzy objects. Anisotropy fits brushed metal, CDs and records, and silk or satin. Iridescence fits soap bubbles, oil on water, beetle shells and heat-tinted metal. Each lobe costs ALU, lookups and often G-buffer space, so enable them per material through a variant or a flag, never globally. Do not add a clear coat just to look wet: a lower roughness and a darker albedo read the same for far less. Do not use anisotropy as real hair; use a strand model such as Marschner-based shading. Do not use sheen for hard fabrics such as leather, which the standard lobe already handles. For stylized iridescence, a color ramp indexed by N dot V is cheaper and easier to art-direct than a physical film.

## Not when

Do not add a lobe because the material name sounds like it needs one. If the surface shows one highlight and no second reflection, rim glow, stretched streak or color shift, plain GGX is right. A wet look is usually a roughness drop and a darker albedo, not a coat. Hair needs a strand model, not anisotropy on a card. On low-end targets, replace sheen and iridescence with a ramp indexed by N dot V, and keep clear coat to hero materials.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Reflections in the scene: a coat with nothing sharp to reflect looks like flat plastic.
- Scaling of the base under each added lobe: the result is brighter than the original without it.
- Normal used by the coat: with the base’s bumps in it, varnish looks like rough paint.
- Tangent direction: a streak that points the wrong way or breaks at a seam.
- Roughness and base color: a wet look usually needs only these.

## Shipping bar

What a shipped version does that a first working version leaves out: Fabric gets its own specular model fitted to cloth, with a lobe that peaks toward grazing angles and environment probes filtered to match it, anisotropic surfaces get a stretched GGX with its own direction, and both are separate choices beside the default material instead of tweaks to its roughness.

Signs of the first-try version, to look for in a render or a run:
- Velvet and wool look like matte plastic with no rim light
- A fabric matches under lamps and changes character under ambient light alone
- Brushed metal shows a round highlight

From [Crafting a Next-Gen Material Pipeline for The Order: 1886](https://blog.selfshadow.com/publications/s2013-shading-course/rad/s2013_pbs_rad_notes.pdf).

## Targets and checks

Per-layer furnace test: with base albedo 1 and a uniform white environment, print the maximum pixel value for coat strength 0, 0.5 and 1, then the same for sheen color 0, 0.5 and 1; no value may exceed 1.0 (plus 0.02), and strength 0 must match the bare material to within 1/255. Anisotropy: set strength 0 and require identical output to the isotropic path; set it to 1 on a flat quad under a point light and measure the highlight's extent along the tangent and the bitangent, which should differ by a factor above 3 at roughness 0.3. Iridescence: render a sphere with film thickness 400 nm, IOR 1.3, and print the hue at N dot V 1.0, 0.6 and 0.2; at least two of the three should differ by 30 degrees or more (starting thresholds). Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Keep the base material and add one lobe at a time behind a material flag. Clear coat: a second GGX lobe with F0 0.04 (IOR 1.5), its own roughness (start at 0.1, never below 0.045) and the smooth surface normal. Multiply everything under it by (1 − F(NoL)) × (1 − F(NoV)), then add the coat lobe with F(VoH). Sheen: a Charlie lobe, with the base scaled by 1 − max(sheenColor) × E(NoV, sheenRoughness) from a baked table. Start its roughness near 0.5, because near 0 it collapses to a thin ring. Brushed metal: alpha along the tangent = lerp(alpha, 1, strength²), alpha across it unchanged, with the matching anisotropic visibility term and a tangent frame that is continuous across UV seams. Thin film: IOR 1.3 and 100 to 400 nm of thickness to start (the glTF defaults), evaluated with the Belcour-Barla code or a thickness-by-angle table, never at three single wavelengths. Check a lossless white furnace and isolate each lobe. Record shader and storage cost with each lobe off and on.

- **Unity:** HDRP Lit: Surface Options > Material Type is Standard, Anisotropy, Iridescence, Subsurface Scattering, Translucent or Specular Color. Coat Mask (0 to 1, default 0) is the only documented clear coat input, so check the Inspector before promising a separate coat roughness. Anisotropy has an Anisotropy slider, Anisotropy Map and Tangent Map; Iridescence has Iridescence Mask and a Layer Thickness map (the value 1 is 3 micrometers) with a remap range. For cloth, HDRP has Fabric Shader Graphs and presets (HDRP > Fabric > Cotton/Wool for diffuse fabrics with a Fuzz Map, Silk for anisotropic ones). URP: Lit has none of these; Complex Lit adds a Clear Coat checkbox with Mask and Smoothness only. For sheen, anisotropy or iridescence in URP, write a Shader Graph.
- **Unreal:** Legacy shading models: Clear Coat adds Clear Coat and Clear Coat Roughness inputs (plus an optional second bottom normal); Cloth adds Fuzz Color and a Cloth mask; Anisotropy and Tangent inputs (anisotropy range -1 to 1) are on the material root. No built-in iridescence in the legacy path. Substrate (on by default in new projects since 5.7) replaces these with a Slab BSDF: Anisotropy, Fuzz Roughness, Fuzz Amount, Fuzz Color, Second Roughness and weight, F0 and F90; a Substrate Thin-Film node computes F0 and F90 from film parameters; Vertical Layer stacks a coat over a base; Simple Clear Coat is the quick legacy-style node. Substrate Add is not energy plausible, so avoid it for physical layers.
- **Godot:** BaseMaterial3D / StandardMaterial3D has Clearcoat (clearcoat_enabled, clearcoat 1.0 and clearcoat_roughness 0.5 once on; the docs call it a smaller specular blob added on top), Anisotropy (anisotropy_enabled, strength, flowmap; aligned to tangent space and best with flowmaps) and Rim (rim_enabled, rim, rim_tint) for fuzzy fabrics that scatters light and responds to lights, unlike an emission rim. There is no sheen BRDF or iridescence in the material; write a ShaderMaterial for them.

## Traps

Adding lobes without scaling the base: the coated surface comes out brighter than the bare one and fails a white furnace test above 1. Forgetting that a coat changes the base's F0: light entering through a 1.5 coat sees a smaller index step, so the base specular should be recomputed (Filament does) or it looks too strong under the coat. Anisotropy without a stable tangent frame: a rotated basis can turn the highlight across a UV seam. A sign reversal alone leaves a symmetric GGX axis unchanged. glTF requires a defined tangent space and recommends explicit normals and tangents; also remember the direction is the way the highlight stretches, with the grooves running perpendicular to it. Sheen with no albedo scaling, or at roughness near 0: it adds energy on white cloth and collapses into a thin bright ring. Evaluating thin-film interference at three wavelengths for R, G and B, which aliases into wrong colors and banding; use the Belcour-Barla treatment or a lookup. Leaving every layer on in every shader variant, which multiplies permutations and, in Unreal's Substrate, pushes materials past the per-pixel storage budget (80 bytes by default) and forces simplification.

## Variants

Ways to combine a coat with the layer under it, simplest first.

- **Add the lobes** (any): Sum the base and the coat lobes with no scaling. Cost: Free.. Good: Trivial, and a fine art-directed choice when only the look matters.. Watch out: Creates energy: the coated surface is brighter than the bare one. Unreal's docs call this operator not physically plausible..
- **Albedo scaling** (2001 onward): Scale the base by (1 - E_coat), the directional reflectance of the coat, usually from a small lookup. Cost: A lookup or a closed-form Fresnel per lobe.. Good: Energy conserving and passes the furnace test; used by Standard Surface, glTF and OpenPBR.. Watch out: Ignores light bouncing between coat and base and absorption inside the coat..
- **Albedo scaling with a corrected base** (2018): As above, and recompute the base's F0 through the coat's IOR of 1.5 so the interface under the coat is not too reflective. Cost: A few extra ALU for the F0 remap.. Good: Matches how a coated dielectric darkens and loses contrast.. Watch out: Leaves out the roughening of the base seen through the coat, which Filament notes it skips..
- **Slabs and layer operators (Substrate)** (2022-): Describe matter as slabs, stack them with Vertical Layer, mix them with Horizontal Blend, and let the renderer evaluate the closures. Cost: Memory per pixel (80 bytes by default) and extra closures per material.. Good: Arbitrary stacks such as varnish over colored paint over metal, with energy conservation built in.. Watch out: Can cost more than a fixed shading model, and complex stacks can be simplified at runtime..

## In VR

View-dependent lobes (sheen, iridescence, coat Fresnel) differ per eye, which adds a convincing depth cue. High-frequency anisotropy or flow maps crawl as the head moves, so keep them smooth. On standalone headsets every layer is extra fetches and registers; bake sheen or iridescence into a view-angle ramp instead.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Production Friendly Microfacet Sheen BRDF](https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_sheen.pdf) (Alejandro Conty Estevez, Christopher Kulla (Sony Pictures Imageworks), 2017). The exponentiated-sinusoid distribution (Charlie), a fitted shadowing term, albedo-scaling layering, and one non-physical tweak for a softer terminator. Four pages.
- [Revisiting Physically Based Shading at Imageworks](https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_slides_v2.pdf) (Christopher Kulla, Alejandro Conty (Sony Pictures Imageworks), 2017). Shows the white furnace loss (close to 60 percent at roughness 1) and the (1 - E) energy-compensation lobe built from a precomputed albedo table. The speaker notes carry the reasoning.
- [Physically Based Rendering in Filament](https://google.github.io/filament/Filament.md.html) (Romain Guy, Mathias Agopian (Google), 2018). Read the clear coat, anisotropic and cloth model sections of the main document: Kelemen visibility, the 0.04 coat with the base scaled by (1 - Fc), the base F0 recomputed through the coat's IOR of 1.5, Burley's anisotropic NDF, and the bent reflection vector for image-based lighting.
- [OpenPBR Surface specification](https://academysoftwarefoundation.github.io/OpenPBR/) (Academy Software Foundation (Autodesk, Adobe and partners), 2024). The formal vocabulary for layers: slabs stacked vertically and mixed horizontally, with coat, fuzz and thin film. States the albedo-scaling formula f = f_coat + (1 - E_coat) * f_base and says plainly what it ignores (inter-reflection, absorption in the coat).
- [KHR_materials_clearcoat](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_clearcoat) (Khronos Group, 2020). A small, implementable spec: coat F0 0.04, Fresnel from the coat normal's N dot V, the base weighted by one minus that, with both factors defaulting to 0 and an optional coat normal.
- [KHR_materials_sheen](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_sheen) (Khronos Group, 2019). The Charlie distribution and visibility terms in code, the albedo-scaling formula with its lookup E(x), the cheaper N dot V only variant, and the rule that clear coat layers above sheen.
- [KHR_materials_anisotropy](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_anisotropy) (Khronos Group, 2023). Strength and rotation parameters, a direction texture (red and green) with strength in blue, the rule alpha_t = mix(alpha, 1, strength squared), and when tangents can be generated from a normal-mapped mesh.
- [KHR_materials_iridescence](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_iridescence) (Khronos Group, 2022). Thin-film parameters with usable defaults (film IOR 1.3, thickness 100 to 400 nm), how a thickness map drives them, and how the base is weighted to stay energy conserving.
- [A Practical Extension to Microfacet Theory for the Modeling of Varying Iridescence](https://belcour.github.io/blog/research/publication/2017/05/01/brdf-thin-film.html) (Laurent Belcour, Pascal Barla, 2017). How to anti-alias thin-film interference so an RGB renderer can show it, and how to plug it into microfacet Fresnel. The project page links the paper, code and slides.
- [Overview of Substrate Materials in Unreal Engine](https://dev.epicgames.com/documentation/unreal-engine/overview-of-substrate-materials-in-unreal-engine) (Epic Games, 2025). Unreal's layering model: Slab BSDF with fuzz, anisotropy and second roughness, Vertical Layer for coats, Horizontal Blend for mixes, the Thin-Film helper, and the warning that Substrate Add is not energy plausible.
- [Crafting a Next-Gen Material Pipeline for The Order: 1886](https://blog.selfshadow.com/publications/s2013-shading-course/rad/s2013_pbs_rad_notes.pdf) (David Neubelt and Matt Pettineo, 2013). A shipped game's cloth and anisotropic models beside its default material, with the reasons cloth needed its own.

Shipped games:

- **The Order: 1886**: Alongside GGX, the game has a cloth BRDF based on Ashikhmin's velvet distribution, with a soft broad lobe and fuzz toward the rim, and separate models for surfaces such as skin, hair and anisotropic materials. [Crafting a Next-Gen Material Pipeline for The Order: 1886](https://blog.selfshadow.com/publications/s2013-shading-course/rad/s2013_pbs_rad_notes.pdf)
