# Sky and atmospheric scattering

Also called: Rayleigh scattering, Mie scattering, Physically Based Sky, SkyAtmosphere, procedural sky, sky shader, sunset colors, Bruneton, Hillaire, aerial perspective, PhysicalSkyMaterial, blue sky simulation.

A sky that turns blue at noon and red at dusk because it is simulated. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/atmospheric-scattering/

## Symptoms

- the sky looks flat or painted and does not change with the time of day
- sunsets look wrong or never turn red
- distant mountains do not fade into haze
- the sky is the wrong color near the horizon
- i want a planet seen from space with a glowing atmosphere

## Use it when

Use it when the time of day changes, the player can see the horizon at dawn or dusk, or the camera can leave the ground (space, mountains, flight), because a hand-painted sky cannot follow the sun. It also gives you aerial perspective: distant mountains fade into a believable blue haze for free. Do not use it for a fixed time of day, a stylized look, or a mobile game with a still sky: a painted skybox, an HDRI or a color gradient keyed to sun height is cheaper and easier to art direct. Whatever you choose, light the world from the same sun color and sky light, or the sky and the scene will not match. If you need clouds, treat them as a separate system that the atmosphere lights.

## Not when

Do not build a physical atmosphere for a game with a fixed time of day, a stylized palette, or a ceiling the player never looks past; paint or bake a sky and match the light color to it. Do not run a nested per-pixel march at full resolution every frame; precompute transmittance and a sky-view texture. If you only need a sunset mood, key a few colors to sun elevation first and see whether that is already enough.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Rayleigh, Mie and ozone coefficients and scale heights: sky color and haze
- multiple scattering: brightness of thick atmosphere and the horizon
- step counts and LUT resolutions: banding against cost
- sun transmittance on scene lights: whether geometry matches the sky at sunset
- aerial perspective range and resolution: depth of distant geometry
- exposure and tone mapping: whether the sun-facing sky clips

## Shipping bar

What a shipped version does that a first working version leaves out: Small lookup tables for transmittance, multiple scattering, the sky view and aerial perspective replace per-pixel ray marching, include multiple scattering, update as the sun moves, and apply the same atmosphere to distant geometry as to the sky.

Signs of the first-try version, to look for in a render or a run:
- Distant mountains keep their full contrast against a hazy sky
- The sky goes too dark in a dense atmosphere or near the horizon at sunset
- Bands show near the horizon
- The sky changes with the time of day while the light on geometry does not

Measured cost: 0.31 ms at 1280x720 on an NVIDIA 1080 with all tables updated; about 1 ms for the sky in Fortnite on an iPhone 6s.

From [A Scalable and Production Ready Sky and Atmosphere Rendering Technique](https://sebh.github.io/publications/egsr2020.pdf).

## Targets and checks

Render the sky at sun elevations of 90, 30, 10, 0 and -6 degrees and log the zenith and horizon colors: at noon the zenith should have blue greater than green greater than red; near 0 degrees the horizon toward the sun should be orange or red and the zenith darker. For Earth coefficients, the sun-to-ground transmittance at the zenith without ozone should be near (0.95, 0.89, 0.76). Render a gray ramp from zenith to horizon and look for banding. Time the sky and any lookup-texture updates with a GPU timer; on a desktop GPU the sky should cost well under 0.5 ms. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a sky shader with single scattering. Use Earth values: ground radius 6360 km, atmosphere top 6460 km, Rayleigh scattering (5.802, 13.558, 33.1) per Mm, Mie scattering 3.996 per Mm and extinction 4.44 per Mm, scale heights 8 km and 1.2 km, Mie g = 0.8. For each view ray intersect the atmosphere sphere, stop at the ground sphere if the ray hits it, march 16 samples, and from each sample march 8 toward the sun for optical depth; if that ray hits the ground, the sample gets no sun. Use the Rayleigh phase 3/(16 pi) (1 + cos^2) and a Cornette-Shanks or Henyey-Greenstein phase for Mie. Output HDR sun-lit radiance, then tone map. Add a debug slider for sun elevation and a print of the zenith and horizon colors. Next step: bake the light march into a 256x64 transmittance texture.

- **Unity:** HDRP: set Visual Environment > Sky Type to Physically Based Sky, then tune the Physically Based Sky volume override (Air Density R/G/B, Air Tint, Air Maximum Altitude, Aerosol Density, Aerosol Anisotropy, Ozone Density Dimmer and the ozone layer height and width). URP in Unity 6 has no physically based sky; use the Skybox/Procedural material (Atmosphere Thickness, Sun Size, Sky Tint, Exposure) in Lighting > Environment, or a custom skybox shader. Rotate the main Directional Light to move the sun.
- **Unreal:** Add a SkyAtmosphere actor and check Atmosphere Sun Light on the Directional Light (Atmosphere Sun Light Index 0 is the sun, 1 the moon). Tune Ground Radius and Atmosphere Height (in km), Rayleigh and Mie Exponential Distribution, Mie Anisotropy (0.8 is Earth-like), Multi Scattering Factor, Ground Albedo and Aerial Perspective View Distance Scale. Add a Sky Light with Real Time Capture so ambient light follows the sky. For Exponential Height Fog to blend with the sky, enable Support Sky Atmosphere Affecting Height Fog in project settings. Cvars: r.SkyAtmosphere.FastSkyLUT and r.SkyAtmosphere.SampleCountMax.
- **Godot:** Set the WorldEnvironment's Environment background to Sky, give it a Sky resource, and use PhysicalSkyMaterial (rayleigh_coefficient, rayleigh_color, mie_coefficient, mie_eccentricity, turbidity, sun_disk_scale, energy_multiplier) for an Earth-like sky, or ProceduralSkyMaterial (sky_top_color, sky_horizon_color, sun_angle_max, sun_curve) for a simple art-directable gradient. Both follow the DirectionalLight3D direction for the sun. Environment fog_aerial_perspective blends fog toward the sky color for distant haze. Godot has no multiple-scattering or planet-scale atmosphere built in; write a sky shader for that.

## Traps

Mixing units, such as a planet radius in km with scattering coefficients per meter, which gives a white or black sky. Marching only from the camera to the ground and forgetting that rays can leave the atmosphere, which cuts off the horizon. Too few samples near the horizon, where the path through the air is longest, giving banding or a hard line. Skipping tone mapping and exposure: the sky is HDR, with the sun thousands of times brighter than the blue around it. Ignoring ozone, which keeps twilight blue instead of gray. Lighting the scene with a different sun color than the sky shows.

## Variants

Sky renderers differ in how much of the scattering they solve at runtime and how much they store in textures, oldest first.

- **Single scattering** (1993): March each view ray, attenuate sunlight to each sample with the optical depth, and scatter once toward the eye. Cost: Slow per pixel unless optical depth is tabulated.. Good: Simple, gives blue sky, red sunsets and aerial perspective.. Watch out: No multiple scattering, so shadowed air and deep twilight look too dark..
- **Precomputed scattering tables** (2008): Precompute single and multiple scattering into 2D and 4D textures; at runtime one or two lookups give the sky color. Cost: Cheap per frame; the precompute is slow and fixes the atmosphere.. Good: Correct twilight, multiple scattering, aerial perspective from any altitude.. Watch out: Changing the atmosphere means re-running a heavy precompute..
- **Small runtime lookup textures** (2020): Rebuild four small textures every frame: transmittance, an isotropic multiple-scattering approximation, a sky-view lat-long texture and an aerial-perspective volume. Cost: About 0.3 ms on a PC GPU in the paper.. Good: Parameters can change at runtime, scales from mobile to high end, works from ground to space.. Watch out: Multiple scattering is an approximation; the sky-view texture needs care near the horizon..
- **Aerial perspective volume** (2020): A small camera-aligned 3D texture holds in-scattered light and transmittance (32 × 32 screen cells and 32 depth slices over 32 km by default). Opaque objects and particles read it by depth instead of marching the atmosphere. Cost: tiny; one low-resolution volume per frame and a single lookup per pixel. Good: distant objects get the right haze color and fade, from the same atmosphere as the sky. Watch out: coarse depth slices and a fixed range; local fog and light-shaft scattering are not part of it.

## In VR

Compute the lookup textures once per frame from the head position and sample them from both eyes; the sky is far away, so there is little stereo difference. On standalone headsets a baked sky cubemap or a gradient keyed to sun height is usually the right choice. Avoid banding in the sky by dithering, because VR lenses magnify smooth gradients.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [A Scalable and Production Ready Sky and Atmosphere Rendering Technique](https://sebh.github.io/publications/egsr2020.pdf) (Sébastien Hillaire, 2020). The method behind Unreal's SkyAtmosphere. Table 1 gives Earth coefficients, and the four lookup textures (transmittance, multiple scattering, sky view, aerial perspective) show how it stays near 0.3 ms on a PC GPU.
- [UnrealEngineSkyAtmosphere](https://github.com/sebh/UnrealEngineSkyAtmosphere) (Sébastien Hillaire, 2020). A small DirectX 11 project with the shaders from the paper, so you can read the working code and compare it with Bruneton's method and a path tracer.
- [Precomputed Atmospheric Scattering](https://doi.org/10.1111/j.1467-8659.2008.01245.x) (Eric Bruneton, Fabrice Neyret, 2008). Precomputes single and multiple scattering into lookup tables, giving correct twilight, aerial perspective and Earth shadows from any viewpoint. The basis of most engine skies for a decade.
- [Precomputed Atmospheric Scattering: a New Implementation](https://ebruneton.github.io/precomputed_atmospheric_scattering/) (Eric Bruneton, 2017). Clean reference code and a WebGL demo of the 2008 method with ozone added. The constants file shows real scale heights and texture sizes.
- [Display of the Earth taking into account atmospheric scattering](https://doi.org/10.1145/166117.166140) (Tomoyuki Nishita, Takao Sirai, Katsumi Tadamura, Eihachiro Nakamae, 1993). The first graphics paper to compute sky color from single scattering through a layered atmosphere. Everything after it is a faster or more accurate version of this idea.
- [Coding Adventure: Atmosphere](https://www.youtube.com/watch?v=DxfEbulyFcY) (Sebastian Lague, 2020). A 22-minute build of an atmosphere shader for a planet, showing the idea of optical depth and why precomputing it into a texture helps. Good before reading the papers.
- [Simulating the Colors of the Sky](https://www.scratchapixel.com/lessons/procedural-generation-virtual-worlds/simulating-sky/simulating-colors-of-the-sky.html) (Scratchapixel, 2022). A step-by-step tutorial with C++ code for Nishita-style single scattering: Rayleigh, Mie, optical depth, aerial perspective and light shafts. Note that its constants differ slightly from Hillaire's.
- [Why Is the Sky Blue?](https://www.nesdis.noaa.gov/about/k-12-education/atmosphere/why-the-sky-blue) (NOAA NESDIS, 2025). A short, reliable explanation of why blue scatters more and why long paths at sunset leave red. Use it to check your own explanation of what the shader should do.
- [Sky Atmosphere component](https://dev.epicgames.com/documentation/en-us/unreal-engine/sky-atmosphere-component-in-unreal-engine) (Epic Games, 2025). Every artist-facing parameter of the engine implementation, with Earth-like values, and how it combines with height fog and clouds.

Shipped games:

- **Red Dead Redemption 2**: Sky scattering uses precomputed lookup tables with support for the earth's shadow, updated over several frames. Along each ray it is applied once, at a depth weighted by transmittance, and a separate visibility term keeps the light shafts. [Creating the Atmospheric World of Red Dead Redemption 2](https://advances.realtimerendering.com/s2019/slides_public_release.pptx)
