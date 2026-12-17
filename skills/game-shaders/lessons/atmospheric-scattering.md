# Sky and atmospheric scattering

Also called: Rayleigh scattering, Mie scattering, Physically Based Sky, SkyAtmosphere, procedural sky, sky shader, sunset colors, Bruneton, Hillaire, aerial perspective, PhysicalSkyMaterial, blue sky simulation.

The sky is lit air. Sunlight enters the atmosphere and some of it is bounced sideways by air molecules before it reaches you. That is Rayleigh scattering, and it is far stronger for short wavelengths (roughly one over wavelength to the fourth power), so blue is scattered about four to six times more than red. You see that scattered blue from every direction, so the sky is blue. At sunset the sunlight crosses much more air before reaching you, most of the blue has been scattered out of the beam, and what is left is orange and red. Larger particles such as haze and dust cause Mie scattering, which barely depends on color and is strongly forward-facing, giving the white glow around the sun. Air thins out exponentially with height, with a scale height of about 8 km for the molecules and 1.2 km for the haze. To render it, march along each view ray, ask how much sunlight survives to each sample, scatter it toward the eye, and add it up. That nested march is too slow every pixel, so engines precompute small lookup textures. Bruneton (2008) stores multiple scattering in large 4D tables; Hillaire (2020) uses four small textures that cost about 0.3 ms on a PC GPU and let you change the atmosphere at runtime.

**Read first** [A Scalable and Production Ready Sky and Atmosphere Rendering Technique](https://sebh.github.io/publications/egsr2020.pdf) by Sébastien Hillaire. The method behind Unreal's SkyAtmosphere. Table 1 gives Earth coefficients, and the four lookup textures (transmittance, multiple scattering, sky view, aerial perspective) show how it stays near 0.3 ms on a PC GPU.

## When to use it

Use it when the time of day changes, the player can see the horizon at dawn or dusk, or the camera can leave the ground (space, mountains, flight), because a hand-painted sky cannot follow the sun. It also gives you aerial perspective: distant mountains fade into a believable blue haze for free. Do not use it for a fixed time of day, a stylized look, or a mobile game with a still sky: a painted skybox, an HDRI or a color gradient keyed to sun height is cheaper and easier to art direct. Whatever you choose, light the world from the same sun color and sky light, or the sky and the scene will not match. If you need clouds, treat them as a separate system that the atmosphere lights.

## When not to use it

Do not build a physical atmosphere for a game with a fixed time of day, a stylized palette, or a ceiling the player never looks past; paint or bake a sky and match the light color to it. Do not run a nested per-pixel march at full resolution every frame; precompute transmittance and a sky-view texture. If you only need a sunset mood, key a few colors to sun elevation first and see whether that is already enough.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write a sky shader with single scattering. Use Earth values: ground radius 6360 km, atmosphere top 6460 km, Rayleigh scattering (5.802, 13.558, 33.1) per Mm, Mie scattering 3.996 per Mm and extinction 4.44 per Mm, scale heights 8 km and 1.2 km, Mie g = 0.8. For each view ray intersect the atmosphere sphere, march 16 samples, and from each sample march 8 toward the sun for optical depth. Use the Rayleigh phase 3/(16 pi) (1 + cos^2) and a Cornette-Shanks or Henyey-Greenstein phase for Mie. Output HDR sun-lit radiance, then tone map. Add a debug slider for sun elevation and a print of the zenith and horizon colors. Next step: bake the light march into a 256x64 transmittance texture.

- **Unity:** HDRP: set Visual Environment > Sky Type to Physically Based Sky, then tune the Physically Based Sky volume override (Air Density R/G/B, Air Tint, Air Maximum Altitude, Aerosol Density, Aerosol Anisotropy, Ozone Density Dimmer and the ozone layer height and width). URP in Unity 6 has no physically based sky; use the Skybox/Procedural material (Atmosphere Thickness, Sun Size, Sky Tint, Exposure) in Lighting > Environment, or a custom skybox shader. Rotate the main Directional Light to move the sun.
- **Unreal:** Add a SkyAtmosphere actor and check Atmosphere Sun Light on the Directional Light (Atmosphere Sun Light Index 0 is the sun, 1 the moon). Tune Ground Radius and Atmosphere Height (in km), Rayleigh and Mie Exponential Distribution, Mie Anisotropy (0.8 is Earth-like), Multi Scattering Factor, Ground Albedo and Aerial Perspective View Distance Scale. Add a Sky Light with Real Time Capture so ambient light follows the sky. For Exponential Height Fog to blend with the sky, enable Support Sky Atmosphere Affecting Height Fog in project settings. Cvars: r.SkyAtmosphere.FastSkyLUT and r.SkyAtmosphere.SampleCountMax.
- **Godot:** Set the WorldEnvironment's Environment background to Sky, give it a Sky resource, and use PhysicalSkyMaterial (rayleigh_coefficient, rayleigh_color, mie_coefficient, mie_eccentricity, turbidity, sun_disk_scale, energy_multiplier) for an Earth-like sky, or ProceduralSkyMaterial (sky_top_color, sky_horizon_color, sun_angle_max, sun_curve) for a simple art-directable gradient. Both follow the DirectionalLight3D direction for the sun. Environment fog_aerial_perspective blends fog toward the sky color for distant haze. Godot has no multiple-scattering or planet-scale atmosphere built in; write a sky shader for that.

## Symptoms

- the sky looks flat or painted and does not change with the time of day
- sunsets look wrong or never turn red
- distant mountains do not fade into haze
- the sky is the wrong color near the horizon
- i want a planet seen from space with a glowing atmosphere

## Mistakes to avoid

Mixing units, such as a planet radius in km with scattering coefficients per meter, which gives a white or black sky. Marching only from the camera to the ground and forgetting that rays can leave the atmosphere, which cuts off the horizon. Too few samples near the horizon, where the path through the air is longest, giving banding or a hard line. Skipping tone mapping and exposure: the sky is HDR, with the sun thousands of times brighter than the blue around it. Ignoring ozone, which keeps twilight blue instead of gray. Lighting the scene with a different sun color than the sky shows.

## Check that it worked

Render the sky at sun elevations of 90, 30, 10, 0 and -6 degrees and log the zenith and horizon colors: at noon the zenith should have blue greater than green greater than red; near 0 degrees the horizon toward the sun should be orange or red and the zenith darker. For Earth coefficients, the sun-to-ground transmittance at the zenith without ozone should be near (0.95, 0.89, 0.76). Render a gray ramp from zenith to horizon and look for banding. Time the sky and any lookup-texture updates with a GPU timer; on a desktop GPU the sky should cost well under 0.5 ms.

## Variants

Sky renderers differ in how much of the scattering they solve at runtime and how much they store in textures, oldest first.

- **Single scattering** (1993): March each view ray, attenuate sunlight to each sample with the optical depth, and scatter once toward the eye. Cost: Slow per pixel unless optical depth is tabulated.. Good: Simple, gives blue sky, red sunsets and aerial perspective.. Watch out: No multiple scattering, so shadowed air and deep twilight look too dark..
- **Precomputed scattering tables** (2008): Precompute single and multiple scattering into 2D and 4D textures; at runtime one or two lookups give the sky color. Cost: Cheap per frame; the precompute is slow and fixes the atmosphere.. Good: Correct twilight, multiple scattering, aerial perspective from any altitude.. Watch out: Changing the atmosphere means re-running a heavy precompute..
- **Small runtime lookup textures** (2020): Rebuild four small textures every frame: transmittance, an isotropic multiple-scattering approximation, a sky-view lat-long texture and an aerial-perspective volume. Cost: About 0.3 ms on a PC GPU in the paper.. Good: Parameters can change at runtime, scales from mobile to high end, works from ground to space.. Watch out: Multiple scattering is an approximation; the sky-view texture needs care near the horizon..
- **Aerial perspective volume** (2020): A small camera-aligned 3D texture holds in-scattered light and transmittance (32 × 32 screen cells and 32 depth slices over 32 km by default). Opaque objects and particles read it by depth instead of marching the atmosphere. Cost: tiny; one low-resolution volume per frame and a single lookup per pixel. Good: distant objects get the right haze color and fade, from the same atmosphere as the sky. Watch out: coarse depth slices and a fixed range; local fog and light-shaft scattering are not part of it.

## In VR

Compute the lookup textures once per frame from the head position and sample them from both eyes; the sky is far away, so there is little stereo difference. On standalone headsets a baked sky cubemap or a gradient keyed to sun height is usually the right choice. Avoid banding in the sky by dithering, because VR lenses magnify smooth gradients.

## Sources

- [A Scalable and Production Ready Sky and Atmosphere Rendering Technique](https://sebh.github.io/publications/egsr2020.pdf) (Sébastien Hillaire, 2020). The method behind Unreal's SkyAtmosphere. Table 1 gives Earth coefficients, and the four lookup textures (transmittance, multiple scattering, sky view, aerial perspective) show how it stays near 0.3 ms on a PC GPU.
- [UnrealEngineSkyAtmosphere](https://github.com/sebh/UnrealEngineSkyAtmosphere) (Sébastien Hillaire, 2020). A small DirectX 11 project with the shaders from the paper, so you can read the working code and compare it with Bruneton's method and a path tracer.
- [Precomputed Atmospheric Scattering](https://doi.org/10.1111/j.1467-8659.2008.01245.x) (Eric Bruneton, Fabrice Neyret, 2008). Precomputes single and multiple scattering into lookup tables, giving correct twilight, aerial perspective and Earth shadows from any viewpoint. The basis of most engine skies for a decade.
- [Precomputed Atmospheric Scattering: a New Implementation](https://ebruneton.github.io/precomputed_atmospheric_scattering/) (Eric Bruneton, 2017). Clean reference code and a WebGL demo of the 2008 method with ozone added. The constants file shows real scale heights and texture sizes.
- [Display of the Earth taking into account atmospheric scattering](https://doi.org/10.1145/166117.166140) (Tomoyuki Nishita, Takao Sirai, Katsumi Tadamura, Eihachiro Nakamae, 1993). The first graphics paper to compute sky color from single scattering through a layered atmosphere. Everything after it is a faster or more accurate version of this idea.
- [Coding Adventure: Atmosphere](https://www.youtube.com/watch?v=DxfEbulyFcY) (Sebastian Lague, 2020). A 22-minute build of an atmosphere shader for a planet, showing the idea of optical depth and why precomputing it into a texture helps. Good before reading the papers.
- [Simulating the Colors of the Sky](https://www.scratchapixel.com/lessons/procedural-generation-virtual-worlds/simulating-sky/simulating-colors-of-the-sky.html) (Scratchapixel, 2022). A step-by-step tutorial with C++ code for Nishita-style single scattering: Rayleigh, Mie, optical depth, aerial perspective and light shafts. Note that its constants differ slightly from Hillaire's.
- [Why Is the Sky Blue?](https://www.nesdis.noaa.gov/about/k-12-education/atmosphere/why-the-sky-blue) (NOAA NESDIS, 2025). A short, reliable explanation of why blue scatters more and why long paths at sunset leave red. Use it to check your own explanation of what the shader should do.
- [Sky Atmosphere component](https://dev.epicgames.com/documentation/en-us/unreal-engine/sky-atmosphere-component-in-unreal-engine) (Epic Games, 2025). Every artist-facing parameter of the engine implementation, with Earth-like values, and how it combines with height fog and clouds.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/atmospheric-scattering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
