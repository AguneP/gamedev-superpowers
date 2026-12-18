# Area lights and light shapes

Also called: area light, Rect Light, rectangle light, Rectangular Area Light, tube light, capsule light, disc light, sphere light, AreaLight3D, Source Radius, Source Length, representative point, LTC, linearly transformed cosines, polygonal lights, soft box, IES profile, IES light, photometric light, light cookie, gobo, light function, emissive mesh light, emissive lighting.

Real lights have size, so highlights and shadows should too. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/area-lights/

## Symptoms

- highlights on glossy surfaces are tiny dots or missing
- metal and plastic look fake under point lights
- a window or tube light should reflect as a rectangle or a line
- a bigger light changes the brightness of the whole room
- emissive mesh glows but lights nothing around it

## Use it when

Use sphere and tube lights for bulbs, lamps, neon and fluorescent tubes: they are cheap enough for dozens in view. Use rectangle lights (LTC) for windows, TVs, softboxes and signs, where the shape of the highlight is part of the look; budget them as hero lights, not hundreds. Use IES profiles for real fixtures, such as a downlight or a street lamp, where the angular pattern matters, and cookies, gobos or light functions for patterns such as window blinds, foliage shadows or a flickering fire. Do not use real-time area lights on mobile or standalone VR: bake them into lightmaps, or fake them with a spot light plus a cookie and a soft source radius. Do not expect real-time area light shadows to be exact: LTC and the representative point give no shadows at all, and engines approximate them as a point light or with a shadow map; use baked light for soft large shadows. For a flat or toon look the shape of a highlight is art-directed anyway, so a point light and a painted highlight are enough.

## Do not use it when

Do not use real-time area lights where a baked light, an emissive mesh in a lightmap bake or a soft point light would look the same: mobile, standalone VR, stylized games and static interiors. Do not reach for LTC when you only need a nicer highlight: a sphere light with the representative point is a few instructions and covers lamps and bulbs. If the problem is soft shadows rather than highlight shape, change the shadow technique (PCSS, ray-traced or baked shadows), not the light shape.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Add sphere, tube and rectangle lights next to point and spot. Sphere: closest point on the sphere to the reflection ray, c = L + centerToRay x saturate(radius / |centerToRay|); widen roughness a' = saturate(a + radius / (2 x dist)); multiply specular by (a / a')^2. Tube: closest point on the segment, multiply by a / a'. Rectangle: fetch a 3x3 matrix from a 64x64 table by (roughness, sqrt(1 - NoV)), transform the corners, clip to the horizon, sum the edge integrals; diffuse uses the identity matrix. Keep inverse-square falloff and set intensity in lumens so resizing does not change brightness. Debug view: draw each light's shape and its representative point.

- **Unity:** HDRP: Light > Shape > Area with Rectangle (Size X and Y), Tube (Length, realtime only) or Disc (Radius, baked only); intensity in lumen, nits or EV100; IES Profile and Cookie on Rectangle; Display Emissive Mesh for Rectangle and Tube makes a mesh that matches the light. HDRP's real-time area lighting builds on LTC (the ltc_code repository credits Unity's linear-light work). URP has Area lights (Rectangle or Disc) as baked-only: Mode is set to Baked automatically and light cookies are not supported for them, so use point or spot lights with cookies for real-time and bake the rest. URP Light Cookie: 2D texture for Directional and Spot, cubemap for Point.
- **Unreal:** Rect Light: Source Width and Height (default 64), Barn Door Angle (default 88, no effect) and Length, Source Texture, Attenuation Radius, always inverse-squared falloff. Point and Spot lights have Source Radius, Soft Source Radius and Source Length for specular shape and soft shadows; there is no separate tube light actor, so use Source Length on a point light. IES: Light Profiles > IES Texture on Point, Spot and Rect lights with Use IES Intensity and IES Intensity Scale; the page prefers IES over a light function because it costs little. Light Function Material (material domain Light Function) works on Directional, Point, Spot and Rect lights with Light Function Scale, Fade Distance and Disabled Brightness; it needs Movable or Stationary lights. Emissive: Use Emissive for Static Lighting for baked light, and under Lumen small emissive meshes are culled from the Lumen Scene, so only screen traces see them; the Lumen Technical Details page points to the Emissive Light Source setting in the Details panel as the fix.
- **Godot:** AreaLight3D arrived in Godot 4.7 and is in 4.8: a rectangle with area_size (meters), area_range, area_attenuation (2.0 is inverse square), area_normalize_energy (true by default, so a larger area is dimmer), an optional area_texture that shows up in reflections, and PCSS soft shadows driven by light_size (0 turns them off). It is the most expensive light: in Forward+ one visible area light adds a cost to every rendered object, and in Compatibility it casts no shadows and cannot be textured. OmniLight3D and SpotLight3D have light_size for soft shadows and light_projector for cookies. Before 4.7, use emissive materials plus VoxelGI, SDFGI or LightmapGI.

## Traps

Lowering roughness to fake a bigger highlight on a point light, which couples the material to one lighting setup and breaks in the next scene; give the light a size instead. Skipping the energy normalization in the representative point method, so a bigger sphere or tube is much brighter than a small one with the same lumens. Forgetting to clip a rectangle to the horizon, which makes pixels near the light go dark or flicker; also forgetting that an area light behind the surface or one-sided lights facing away must contribute nothing. Treating an emissive mesh as a light and wondering why nothing around it is lit: without GI, a screen-space effect or a lightmap bake it only changes its own pixels. Applying an IES profile to a large mesh or area light; the profile was measured for a point source and the pattern will be wrong. Expecting real-time area lights to cast exact shadows, and putting dozens of rectangle lights in a Forward+ scene: in Godot, one visible area light adds a cost to every object on screen.

## Shapes, profiles, cookies and emissive meshes

Point and spot lights are punctual: only a position, a direction and cone angles. Sphere, tube (capsule), disk and rectangle lights have size. Frostbite converts every area light to luminance (nits) for shading: a sphere of radius 15 cm that emits 1500 lm has a luminance of about 1688 nits. Set the intensity of an area light in lumens if you want the room to keep its brightness when the light grows (highlights then get bigger and dimmer), or in nits if you want a screen or a lit panel to keep its surface brightness (the room gets brighter as it grows). An IES profile stores candela per angle for a real fixture, measured as if the lamp were a tiny point, so apply it to point and spot lights only. A cookie or light function multiplies the light by a texture or material. An emissive mesh looks bright but, by itself, lights nothing: it needs global illumination or a real light placed with it. Frostbite documents that its emissive surfaces produce only color and bloom, not light, and added a tool to place matching area lights; Godot says emission does not affect nearby objects unless baked or screen-space indirect lighting is enabled.

## Variants

From a dot to a shape: how real-time engines handle lights that have size, from cheapest to most accurate.

- **Point and spot (punctual)** (classic): A single position; intensity from the inverse-square law plus cone angles for spots. Cost: very low. Good: cheap, stable, the base of every renderer. Watch out: highlight the size of a pixel and hard shadow edges; materials look like plastic.
- **Representative point (sphere and tube)** (2013): Move the light to the point of the shape nearest the reflection ray and divide out the added energy. Cost: low. Good: keeps the BRDF unchanged, bulbs and tubes with real highlight shapes, cheap enough for many lights. Watch out: only simple shapes; highlights are approximate; no shadows.
- **Linearly Transformed Cosines (polygons)** (2016): Fit the BRDF with a transformed cosine from a lookup table, transform the polygon by the inverse and integrate analytically. Cost: medium (about 0.9 ms on a PS4 at 1080p for diffuse plus specular). Good: noise-free, accurate for rectangles and polygons, also handles textured lights. Watch out: no shadows; needs lookup tables and horizon clipping; GGX only.
- **LTC lines and disks** (2017): Extend the same fit to line segments and disks, with a closed form for the line. Cost: low to medium. Good: proper tube and disk lights without sampling. Watch out: still no shadows.
- **Baked area light or emissive mesh in GI** (offline): Let the lightmapper or GI system treat bright surfaces as light sources and store the result. Cost: free at runtime. Good: exact soft shadows and bounce light, any shape. Watch out: static: cannot move or change brightness at runtime without a dynamic GI system.

## Check that it worked

Render a glossy sphere (roughness 0.1) and a mirror floor under a sphere light with radius 0.05 m, 0.5 m and 2 m at constant lumens: the highlight must grow in size while its peak gets dimmer, and the diffuse brightness of the room must stay within 5 percent. With nits as the unit the diffuse brightness must grow with the area. Compare a rectangle light against 4096 uniformly sampled points on the same rectangle for roughness 0.1, 0.3 and 0.7: the average per-pixel error should be a few percent for LTC. Check horizon behavior by sliding the light below the shading plane: the pixel value must fall smoothly to 0 with no flicker. In a debug view, draw the representative point for each pixel and confirm it stays on the light's surface.

## In VR

Rectangle lights cost a lot per pixel and you render twice, so on standalone headsets bake them into lightmaps. On PC VR keep to a few hero area lights, and prefer sphere or tube lights with the representative point. Specular highlights from bright lights alias and shimmer in a headset; wide area lights and roughness above 0.1 calm them down.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Real-Time Polygonal-Light Shading with Linearly Transformed Cosines](https://eheitzresearch.wordpress.com/415-2/) (Eric Heitz, Jonathan Dupuy, Stephen Hill, David Neubelt, 2016). The paper behind real-time rectangle lights: fit a GGX lobe with a transformed cosine, apply the inverse transform to the polygon and integrate a clamped cosine analytically. Slides, supplemental material and a WebGL demo are linked from the page.
- [Real Shading in Unreal Engine 4](https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf) (Brian Karis (Epic Games), 2013). The Area Lights section lists the requirements for a good method, shows why widening the specular lobe fails for GGX, and derives the representative point method with its energy normalization for sphere and tube lights. Also the windowed inverse-square falloff.
- [Real-Time Area Lighting: a Journey from Research to Production](https://blog.selfshadow.com/publications/s2016-advances/) (Stephen Hill, Eric Heitz, 2016). What went wrong between the paper and a shipped renderer: numerical stability of the lookup tables, horizon clipping, a cheaper clipped form factor, textured lights and the cost (about 0.9 ms on a PS4 at 1080p).
- [Real-Time Line- and Disk-Light Shading](https://blog.selfshadow.com/publications/s2017-shading-course/) (Eric Heitz, Stephen Hill, 2017). Extends LTC to line (tube) and disk lights; slides and code are linked from the course page.
- [ltc_code: LTC reference implementation and WebGL demos](https://github.com/selfshadow/ltc_code) (Stephen Hill, Eric Heitz, 2017). The fitting code and the WebGL quad, line and disk demos. The quad shader shows the whole runtime: a 64x64 lookup by roughness and sqrt(1 - NoV), two textures, horizon clipping and edge integrals.
- [Moving Frostbite to Physically Based Rendering 3.0](https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf) (Sebastien Lagarde, Charles de Rousiers (EA Frostbite), 2014). Section 4.7 on area light units (lumens versus nits), 4.5 on photometric (IES) lights and 4.8 on emissive surfaces, with the sphere, disk, tube and rectangle conversion formulas.
- [Light component reference (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/reference-light-component.html) (Unity Technologies, 2025). The Rectangle, Tube and Disc shapes (Tube realtime only, Disc baked only), area light units, IES Profile, Cookie and the Display Emissive Mesh option.
- [Rectangular Area Lights in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/rectangular-area-lights-in-unreal-engine) (Epic Games, 2026). Source Width and Height, Barn Door Angle and Length, Source Texture, and the rule that intensity is averaged over the surface, so a larger light needs more of it.
- [Using IES Light Profiles in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-ies-light-profiles-in-unreal-engine) (Epic Games, 2026). How to assign an IES texture, Use IES Intensity versus the light's own Intensity, and which light types accept a profile.
- [3D lights and shadows](https://docs.godotengine.org/en/stable/tutorials/3d/lights_and_shadows.html) (Godot Engine contributors, 2026). The AreaLight3D node added in Godot 4.7: size, energy normalization, textured area lights, renderer limits and a candid list of its approximations.
