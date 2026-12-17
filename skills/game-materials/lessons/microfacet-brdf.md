# Microfacet BRDF: GGX, Fresnel and energy

Also called: GGX, Trowbridge-Reitz, Cook-Torrance, Smith G, Schlick Fresnel, F0, NDF, specular BRDF, multiple scattering, multiscatter, energy compensation, white furnace test, specular anti-aliasing, geometric specular AA, Normal Curvature To Roughness, screen space roughness limiter.

Up close, every surface is a field of tiny mirrors. A microfacet BRDF describes that field with statistics. Light reaches your eye only from the mirrors that happen to face halfway between the light and the camera, so the shape of a highlight is the spread of mirror directions: the normal distribution D, almost always GGX (also called Trowbridge-Reitz), whose long soft tail matches real highlights. Some mirrors hide behind their neighbors or sit in their shadow, and the Smith term G removes them. Each visible mirror reflects by Fresnel F: about 4 percent for plastic, glass and wood seen head-on, 50 to 100 percent and tinted for metals, and close to 100 percent at grazing angles. Artists author roughness, and the shader squares it (alpha = roughness squared) so the slider feels even. Three things separate a textbook shader from a shipped one. The model counts a single bounce, so rough metal loses light: Kulla and Conty measure close to 60 percent missing for a fully rough, fully reflective surface, and a second lobe scaled by (1/E - 1) gives it back. Very glossy surfaces sparkle when normals vary inside one pixel, so you widen roughness there. And F0 is 0.04 for non-metals unless you have a measurement.

**Read first** [Physically Based Rendering in Filament](https://google.github.io/filament/Filament.md.html) by Romain Guy, Mathias Agopian (Google). The best single page on the whole model: GGX, height-correlated Smith, Schlick, the roughness remap, the F0 and reflectance mapping, the white furnace test and multi-scatter compensation, all with copyable GLSL. Read sections on the specular BRDF and energy loss first.

## When to use it

Use it for every opaque lit surface in a physically based pipeline: it is the specular half of what PBR maps feed. GGX for D, Smith for G and Schlick for F is the safe default; Unreal Engine 4 and Filament both ship it and differ mainly in the visibility term. Add the energy-compensation lobe when rough metals look darker than polished ones in a white furnace test, and add specular anti-aliasing when glossy, normal-mapped or curved surfaces sparkle and TAA is not enough. Do not use it for cloth, hair, skin, glass or thin films, which need other lobes (see the lobes lesson). Skip it for stylized or unlit looks, where a ramp or a drawn highlight is the better tool, and skip the compensation on non-metals: with F0 = 0.04 it adds at most about 6 percent, hidden under diffuse.

## When not to use it

Do not reach for this in toon, pixel or flat-shaded looks where highlights are drawn rather than computed; a ramp or a hard highlight is cheaper and easier to art-direct. Do not add multi-scatter compensation to every material by reflex: for dielectrics it adds about 6 percent at most and costs a lookup, so enable it for metals and rough specular only. Do not add specular AA when the game already runs TAA and has no glossy normal-mapped surfaces. Do not use this model for cloth, hair or skin.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write one shared shading include with D_GGX, a height-correlated Smith visibility V and Schlick Fresnel. Inputs: baseColor, metallic, perceptualRoughness, reflectance (default 0.5). Use alpha = r*r, with r clamped to at least 0.045 (0.089 in half precision). f0 = lerp(0.16 * reflectance^2, baseColor, metallic); diffuse = baseColor * (1 - metallic). Bake a 32x32 table of the specular albedo E over (NoV, r) once, and multiply the specular lobe by 1 + f0 * (1/E - 1). Add specular AA: kernel = 2 * 0.159 * fwidth(h.xy / |h.z|)^2, clamped to 0.18, added to alpha^2. Debug views: a row of white-furnace spheres (roughness 0 to 1) and a toggle that shows D, V and F separately.

- **Unity:** HDRP and URP Lit use Smoothness, which is 1 minus perceptual roughness, so invert a roughness map. HDRP Mask Map packs R metallic, G occlusion, B detail mask, A smoothness. The Metallic workflow fixes dielectric F0 near 4 percent; HDRP's Specular Color Material Type sets it directly. HDRP Lit has Surface Options > Geometric Specular AA with Screen Space Variance (0 to 1) and Threshold; the docs list no defaults, so read them in the Inspector. I found no equivalent switch in the URP Lit reference. The docs do not say whether multi-scatter compensation is on, so run the white furnace test below.
- **Unreal:** Default Lit takes Base Color, Metallic, Specular (default 0.5, about 4 percent reflectivity; leave it unless you are doing gems) and Roughness (0 mirror, 1 matte). The Material details panel has Normal Curvature To Roughness (normal_curvature_to_roughness in the Python API), a flag that changes roughness from screen-space normal changes; I found no page describing the exact filter, so compare with and without it. Substrate (Beta in the 5.9 docs; on by default in new projects since 5.7) drops Metallic and Specular for Diffuse Albedo, F0, F90 and Roughness on the Slab node, with dielectric F0 around 0.02 to 0.06 and conductors above 0.5. Substrate has a helper node that converts Base Color, Specular and Metallic.
- **Godot:** StandardMaterial3D: roughness (default 1.0), metallic, and metallic_specular (default 0.5), which scales dielectric specular strength. Specular Mode defaults to SchlickGGX, Diffuse Mode to Burley. Specular AA lives in Project Settings > Rendering > Anti Aliasing > Screen Space Roughness Limiter: enabled by default, amount 0.25, limit 0.18, Forward+ and Mobile only, and the docs say TAA reduces specular aliasing more than the limiter does.

## Symptoms

- rough metal looks dark and muddy next to polished metal
- specular highlights sparkle or crawl on glossy normal-mapped surfaces
- the highlight on a very smooth surface is a single hot pixel or vanishes
- the roughness slider does nothing for half its range and then jumps
- metal and plastic look like the same material

## Mistakes to avoid

Squaring roughness twice, or not at all: the slider then does nothing below 0.3 and everything above it, or the reverse. Alpha is roughness squared, once, in one place. Treating metals like dielectrics: an F0 of 0.04 plus a full diffuse term turns steel into gray plastic, while a metal takes its F0 from base color and has no diffuse. Letting roughness reach zero on punctual lights, so D collapses to one hot pixel or overflows in half precision; clamp perceptual roughness to 0.045 in fp32 or 0.089 in fp16. Using Burley's remap of roughness inside G on image-based lighting; Karis states that remap is for analytic lights only and that applying it to IBL makes glancing angles much too dark. Never running a white furnace test, so the energy loss ships unseen and artists compensate by raising base color on rough metals, which then breaks under any other light. Over-filtering for specular AA: half-vector derivatives are large at grazing angles even on a flat floor, so an unclamped kernel blurs the whole ground; keep the 0.18 clamp and judge on flat ground, not only on bumpy rock.

## Check that it worked

Run three checks. White furnace: render spheres with base color 1, metallic 1 and roughness 0, 0.25, 0.5, 0.75 and 1 in a uniform white environment with tone mapping off, and print each sphere's mean; with compensation every mean should be within 3 percent of 1.0, and without it the roughness 1 sphere should read well below 1 (Kulla and Conty report close to 60 percent missing). Normalization: integrate D(h) * cos(theta_h) over the hemisphere numerically for alpha 0.1, 0.5 and 1; each should come out within 1 percent of 1. Sparkle: rotate a roughness 0.15 sphere with a high-frequency normal map for 120 frames and record the per-pixel standard deviation of highlight luminance; specular AA should cut it by at least half while the mean highlight brightness moves less than 10 percent (starting thresholds).

## Variants

Ways to stop specular sparkle, oldest first. They fix different causes, so they stack.

- **Roughness clamp** (ad hoc): Never let roughness go below a floor, so a highlight cannot shrink below about a pixel. Cost: Free.. Good: Removes the divide-by-zero and the one-pixel hot spot on point lights.. Watch out: Does nothing for normal-map variance and caps how mirror-like a surface can look..
- **Toksvig** (2004): In a mip of a normal map the averaged normal gets shorter where the normals disagree; use that shortening to lower the specular power. Cost: One extra lookup or a baked gloss map.. Good: Cheap, and it fixes sparkle that comes from normal maps.. Watch out: Only sees normal maps, not geometry; written for Blinn-Phong power, so the mapping to GGX needs care..
- **Kaplanyan et al. NDF filtering** (2016): Treat the pixel footprint as a Gaussian in slope space, estimate it from screen-space derivatives of the half vector, and convolve it with the NDF. Cost: A few derivatives and some ALU per pixel.. Good: Handles geometry and normals together, is temporally stable, and works with deferred shading.. Watch out: Derivative estimates break at grazing angles and near edges, and over-blur without a clamp..
- **Projected-space filtering** (2019-2021): Filter in projected half-vector space instead of slope space, which keeps the kernel stable near silhouettes and at grazing angles; the practical version is a few lines. Cost: About the same as Kaplanyan 2016, with less code.. Good: Far fewer rim artifacts; simple clamped kernel (variance 1/(2 pi), clamp 0.18).. Watch out: Still an estimate; the paper notes the non-axis-aligned version can flicker in animation..
- **Temporal AA** (any): Jitter the camera and average many shaded frames, so sparkle averages out over time. Cost: A full-screen pass, history buffers and motion vectors.. Good: Also cleans up edges and other shader aliasing, and works on any BRDF.. Watch out: Ghosting and softness, and a single frame can still sparkle; Godot's docs say it beats the roughness limiter..

## In VR

Sparkle that differs between the two eyes is very noticeable and tiring, so keep specular AA on and the light roughness clamp in place. MSAA does not help: Godot's docs state it has no effect on shader-induced aliasing.

## Sources

- [Physically Based Rendering in Filament](https://google.github.io/filament/Filament.md.html) (Romain Guy, Mathias Agopian (Google), 2018). The best single page on the whole model: GGX, height-correlated Smith, Schlick, the roughness remap, the F0 and reflectance mapping, the white furnace test and multi-scatter compensation, all with copyable GLSL. Read sections on the specular BRDF and energy loss first.
- [Microfacet Models for Refraction through Rough Surfaces](https://www.graphics.cornell.edu/~bjw/microfacetbsdf.pdf) (Bruce Walter, Stephen Marschner, Hongsong Li, Kenneth Torrance, 2007). The paper that brought GGX to graphics. Read it for the plain review of microfacet theory and the argument for GGX's long tail over Beckmann.
- [Physically-Based Shading at Disney](https://blog.selfshadow.com/publications/s2012-shading-course/burley/s2012_pbs_disney_brdf_notes_v3.pdf) (Brent Burley (Walt Disney Animation Studios), 2012). Source of alpha = roughness squared (a more even slider and better interpolation), the specular parameter that maps 0 to 1 onto F0 0 to 0.08, and the artist-first parameter set.
- [Real Shading in Unreal Engine 4](https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf) (Brian Karis (Epic Games), 2013). A shipped game's decisions one by one: GGX, Schlick-Smith with k = alpha/2, Schlick Fresnel with a Spherical Gaussian power, and the warning that the roughness remap for G is for analytic lights only.
- [Understanding the Masking-Shadowing Function in Microfacet-Based BRDFs](https://jcgt.org/published/0003/02/03/) (Eric Heitz, 2014). Why the height-correlated Smith G is the right partner for GGX and why G1(l) * G1(v) over-darkens. The paper also shows where multiple scattering is lost.
- [Background: Physics and Math of Shading](https://blog.selfshadow.com/publications/s2013-shading-course/hoffman/s2013_pbs_physics_math_notes.pdf) (Naty Hoffman, 2013). The clearest explanation of what Fresnel, microfacets and the BRDF terms mean physically, written for people who will implement them. Read it before the papers.
- [Revisiting Physically Based Shading at Imageworks](https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_slides_v2.pdf) (Christopher Kulla, Alejandro Conty (Sony Pictures Imageworks), 2017). Shows the white furnace loss (close to 60 percent at roughness 1) and the (1 - E) energy-compensation lobe built from a precomputed albedo table. The speaker notes carry the reasoning.
- [Practical multiple scattering compensation for microfacet models](https://blog.selfshadow.com/publications/turquin/ms_comp_final.pdf) (Emmanuel Turquin (Industrial Light & Magic), 2019). The cheapest compensation: scale the single-scatter lobe by 1 + F0 * (1/E - 1). Compares it with Kulla-Conty and Heitz's stochastic reference, with furnace tests.
- [Stable Geometric Specular Antialiasing with Projected-Space NDF Filtering](https://jcgt.org/published/0010/02/02/) (Yusuke Tokuyoshi, Anton S. Kaplanyan, 2021). A complete HLSL listing for roughness filtering from half-vector derivatives, with the constants (variance 1/(2 pi), clamp 0.18) and the grazing-angle failure of earlier versions.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 9 Physically Based Shading). Fresnel, microfacet theory, multiple scattering and the BRDF models in one consistent notation, with the engineering trade-offs.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/microfacet-brdf

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
