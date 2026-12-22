# Area lights with linearly transformed cosines

Also called: linearly transformed cosines, LTC, polygonal light, rect light, horizon clipping, vector form factor, irradiance.

Move the rectangle into a space where the integral has an exact answer. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/ltc-area-lights/

## Symptoms

- rectangle lights leave dark patches on surfaces right next to them
- bright area lights show rings or banding on smooth floors
- highlight from a rect light has the wrong shape at grazing angles
- area lights cast no shadows and objects look detached
- a custom rect light does not match the brightness of point lights

## Use it when

Use it when the shape of the highlight is part of the look: windows, screens, softboxes and signs on glossy floors and paint. Check what your engine already does before writing it, because a rect light there may be this technique already. Skip it when the lights are small on screen or the surfaces are rough, where a sphere or tube approximation looks close enough for less. It gives no shadows and no light from an emissive mesh of any shape: a shadow needs its own method, and a polygon with many edges costs more per edge.

## Not when

Don't write your own when the engine's rect light already does this. Don't use it as a shadow solution or for emissive meshes of arbitrary shape. Don't use it for many tiny lights where a punctual or sphere light reads the same. Don't refit the tables until the reference pair renders correctly.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Table lookup and parameterization: a mismatched table and shader gives a wrong lobe shape at some roughness or angle.
- Horizon handling: full clipping is exact and branchy, the sphere proxy is cheaper and approximate.
- Edge integral precision: the acos fit decides whether bright highlights ring.
- Light count, size and range: cost scales with lit pixels times lights, so culling and range matter as much as the shader.
- Shadows: a separate method with its own cost and softness, often the larger part of the frame time.

## Shipping bar

What a shipped version does that a first working version leaves out: Hill and Heitz's production version uses a rational fit of theta over sin(theta) instead of acos, stores the five matrix and norm terms without dividing through, and replaces polygon clipping with a horizon-clipped sphere approximation looked up from the vector form factor.

Signs of the first-try version, to look for in a render or a run:
- Rings or blobby highlights when the light intensity is raised
- Darkening next to the light where the horizon is not clipped

Measured cost: 0.9 ms for diffuse plus specular on a PS4 at 1080p, as reported in the 2016 course.

From [Real-Time Area Lighting: a Journey from Research to Production](https://advances.realtimerendering.com/s2016/s2016_ltc_rnd.pdf).

## Targets and checks

Compare against a brute-force reference that importance samples the same BRDF over the light, at roughness 0.1, 0.5 and 1 and at near-grazing view. Put the light partly below the floor's horizon and check there is no dark band or pop as it rotates through. Raise intensity tenfold on a roughness 0.05 floor and look for rings. Confirm a one-sided light contributes nothing from behind. Record the GPU time of the light pass with 1 and with N rect lights filling the screen. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

First find out whether the engine's rect light already uses LTC (Godot's AreaLight3D does, in the RD renderers). If it does, use it and stop. Otherwise take the reference tables and shader from selfshadow/ltc_code as a matched pair: two 64 x 64 half-float textures looked up with (roughness, sqrt(1 - NdotV)) and a half-texel bias. Per pixel: build a tangent frame from N and V, transform the four corners (relative to the shaded point) by Minv for specular and by identity for diffuse, clip the quad to the upper hemisphere or use the clipless approximation (vector form factor plus the sphere-clipping table), sum the edge integrals with the rational fit of theta / sin(theta) from the reference, then scale specular by f0 * t2.x + (1 - f0) * t2.y. Handle one-sided lights by the sign of the facing test. Window the light by a finite range so it can be culled, and give it a shadow method of its own.

- **Unity:** HDRP has real-time Rectangle and Tube area lights, with shadows for Rectangle only. URP rectangle area lights are baked only, so a real-time one there is a custom feature.
- **Unreal:** Rect Light computes diffuse and specular across the full rectangle when Stationary or Movable, and takes a Source Texture. Its soft shadows depend on the shadow method: ray traced shadows sample the whole rectangle, and MegaLights lowers the cost of many of them.
- **Godot:** AreaLight3D is an LTC rect light (see ltc_evaluate in scene_forward_lights_inc.glsl), with area_texture for textured panels and PCSS shadows drawn from the center of the light. Mobile and Compatibility support is limited: Compatibility casts no area shadows.

## Traps

Dividing the whole matrix by one of its own entries to save a channel without checking the table afterwards: Hill and Heitz divided by the bottom-right value, the stored terms stopped varying smoothly, and bright highlights broke up. Using the standard acos for the edge term, which rings under intense light on smooth surfaces. Skipping the horizon clip, which darkens surfaces close to the light. Expecting the lookup to cover Fresnel by itself, since the fit is normalized and the norm and Fresnel come from a second table. Mixing tables from one code base with the lookup of another: the reference code stores and indexes them differently from the paper.

## In VR

The cost is per lit pixel and both eyes pay it. Keep a small number of rect lights with tight ranges, bake the rest, and measure in stereo on the headset. Use the reference precision fit, since rings in a bright highlight show clearly in a headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Real-Time Polygonal-Light Shading with Linearly Transformed Cosines](https://eheitzresearch.wordpress.com/415-2/) (Eric Heitz, Jonathan Dupuy, Stephen Hill, David Neubelt, 2016). The idea itself: transform a clamped cosine to approximate the BRDF, and integrate over the inverse-transformed polygon.
- [Real-Time Area Lighting: a Journey from Research to Production](https://advances.realtimerendering.com/s2016/s2016_ltc_rnd.pdf) (Stephen Hill, Eric Heitz, 2016). What broke on the way to production: acos precision, table storage, horizon clipping and textured lights, with a PS4 cost.
- [ltc_code: LTC reference implementation and WebGL demos](https://github.com/selfshadow/ltc_code) (Eric Heitz, Jonathan Dupuy, Stephen Hill, David Neubelt). Fitting code, tables and shaders. Its tables are parameterized and stored differently from the paper.
- [LTC Fresnel Approximation](https://blog.selfshadow.com/publications/s2016-advances/s2016_ltc_fresnel.pdf) (Stephen Hill, 2016). Why the norm and a second Fresnel term are stored beside the matrix.
- [Geometric Derivation of the Irradiance of Polygonal Lights](https://hal.science/hal-01458129) (Eric Heitz, 2017). Why summing one term per edge gives the irradiance of a polygon.
- [AreaLight3D](https://docs.godotengine.org/en/stable/classes/class_arealight3d.html) (Godot Engine contributors, 2026). Size, texture, range and shadow settings of Godot's rect light and its renderer limits.
- [Godot area light shader (scene_forward_lights_inc.glsl)](https://raw.githubusercontent.com/godotengine/godot/master/servers/rendering/renderer_rd/shaders/scene_forward_lights_inc.glsl) (Godot Engine contributors, 2026). A shipping engine's LTC diffuse, specular and textured light evaluation.
- [Rectangular Area Lights in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/rectangular-area-lights-in-unreal-engine) (Epic Games, 2026). Rect Light properties, mobility costs and how shadows are computed.
