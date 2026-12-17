# Rain, snow and wet weather

Also called: rain system, rain particles, wetness, wet surfaces, puddles, rain ripples, lens droplets, camera rain, snow accumulation, weather manager, dynamic weather, lightning.

Weather is not an effect. It is a state, a few numbers (rain intensity, wetness, snow cover, wind) that many small systems read. Rain particles live only in a box that follows the camera, because rain 50 m away is invisible and costs the same as rain you see. A top-down depth map of the nearby world answers the question "is this point under a roof?" for the rain, the splashes and the droplets on the lens alike. Splashes are spawned at random positions read from that map, not by colliding every drop. Wetness is a second number that rises when rain starts and falls slowly after it stops; it darkens the diffuse color and raises the gloss, and puddles and ripples appear only where the water level passes a painted threshold. Snow works the same way, with accumulation read from the up-facing normal. Lightning is a short, very bright directional light. In Dontnod's Remember Me, the rain depth map, splashes, rain streaks and lens droplets together cost about 2.7 ms on PS3 and Xbox 360, and a table of light, moderate and heavy rain tied the parameters of every effect to one rain type, so designers and QA could reason about it.

**Read first** [Water drop 2a – Dynamic rain and its effects](https://seblagarde.wordpress.com/2012/12/27/water-drop-2a-dynamic-rain-and-its-effects/) by Sébastien Lagarde (Dontnod). The weather-system article: top-down depth map for splashes and roof occlusion, the four-layer cylinder for rain streaks, camera lens droplets, the rain-intensity glossary, with costs on PS3 and Xbox 360 and pseudo-code.

## When to use it

Use it for any outdoor game where rain or snow is part of the mood: third-person adventures, driving games, open worlds. Do not build the full stack when the camera is fixed or far away: a screen overlay or one animated texture on a cylinder around the camera, which Lagarde measured at a constant cost whatever the rain strength, may be all you need, and in a top-down or 2D game a few 2D particles and a color tint do the job. Do not author a wet and a dry version of every asset: Far Cry 6 made wetness a tech-art feature that works by default on all assets. And do not simulate fluids for ripples; a tiled ripple texture with a few layers looks right.

## When not to use it

Do not build a dynamic weather system for a game that has one fixed weather: bake the wet look into the materials and use a single looping particle effect. Do not run a physics ray for every drop, and do not make every asset wet-aware by hand. If the camera is far from the ground, a scrolling rain texture on a camera-attached cylinder is cheaper and nearly as good. Keep the water simulation out of the first version: ripples from a tiled texture are enough.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add a WeatherState (rainIntensity 0-1, wetness 0-1, snowCover 0-1, windDir), updated per frame and published as global shader parameters. Wetness rises about 0.1 per second in rain and falls about 0.02 per second after. Rain: one GPU particle emitter in a 30 x 20 x 30 m box that follows the camera, streak quads 0.02 x 0.5 m, 8 m/s, count 3000 * rainIntensity. Roof test: a 256 x 256 top-down depth map of 20 x 20 m near the camera; kill a particle if the map surface is above it. Splashes: each frame sample N random cells of that map and spawn a splash sprite. Shading: diffuse *= lerp(1, 0.3, wet); gloss = min(gloss * lerp(1, 2.5, wet), 1). Debug view: depth map, wetness curve, live particle count.

- **Unity:** VFX Graph for rain and snow: a Spawn context in a box that follows the camera, GPU particles with the Collide with Depth Buffer block against a top-down camera for splashes and roof tests (the camera must be enabled). Shader Graph ships a Production Ready weather sample with Rain, Rain Floor, Rain Props, Rain Rocks, Wet and Snow sub graphs; its drips and drops are world-space projected, so use them on static objects only. Publish _Wetness and _Rain with Shader.SetGlobalFloat from one WeatherState script. HDRP and URP both work; the lens-droplet sub graphs target a post-process.
- **Unreal:** Niagara for particles: a GPU emitter attached to the camera, with the Collision module on Depth Buffer (cheap, screen-only) or the experimental GPU ray traces (DirectX 12, hardware RT, falls back to global distance fields). A SceneCapture2D looking down (scene depth) gives the roof mask for materials. Publish wetness, rain and snow through a Material Parameter Collection and sample it in the master material, where wetness lowers base color and raises smoothness. For regional weather, use a manager Blueprint with presets and a forecast, as in the Far Cry 6 write-up.
- **Godot:** GPUParticles3D in a box that follows the camera, with GPUParticlesCollisionHeightField3D (Resolution 256 to 4096, update mode when moved or always) as the floor and roof collider. Set ParticleProcessMaterial.collision_mode to Hide On Contact and add a sub-emitter at collision (SUB_EMITTER_AT_COLLISION) for the splash. The heightfield cannot represent overhangs, so interiors need a separate mask, for example volumes that stop the emitter. Set GPUParticles3D.visibility_aabb to cover the box, and drive wetness with global shader parameters (RenderingServer.global_shader_parameter_set) that every material reads.

## Symptoms

- rain falls through the roof or inside buildings
- rain looks like flat gray lines
- the world does not look wet when it rains
- puddles have no ripples or the ripples look fake
- rain particles are too expensive

## Mistakes to avoid

Spawning rain across the whole map instead of a box around the camera, so cost grows with the world. Skipping the roof test, so rain and snow fall through ceilings, or testing with a physics ray for every drop; one top-down depth map is cheaper and is also what you need for lens droplets and snow. Switching wetness on and off with the rain, instead of letting it rise and dry slowly with puddles lagging behind (Lagarde's table fills puddles slower than it wets the ground). Showing ripples on dry ground and on walls: ripples need enough water, and vertical faces should be masked by a painted weight or the normal. Making rain a flat gray: drops are brighter than a dark background and nearly invisible against a bright one, and a texture can hide drops but never add more than it contains, so author it for maximum intensity. Triggering lightning as one flash with no change in shadows; light the world from the strike direction for a few frames.

## Check that it worked

Stand under a roof and print the live rain particle count, the splash count and the lens-droplet spawn count: all three must be 0 while the same values outside are non-zero. Log wetness through a 60-second storm followed by 120 s of clear: it should rise smoothly to near 1.0 and fall back below 0.1 without a step, with puddles draining after the surface dries. Compare GPU time with rain at intensity 0 and at 1 on your lowest target and keep the difference under your budget (start at 1 ms). Capture the top-down depth map to confirm it follows the camera and covers the area around the player.

## Variants

Ways to draw falling rain, from the cheapest to the most physical.

- **Scrolling streak texture on a cone or cylinder** (2000s): Several layers of a pre-blurred raindrop texture on a mesh attached to the camera, scaled and scrolled at different speeds. Cost: Constant, whatever the rain strength (about 1.7 ms on PS3 in Remember Me).. Good: Predictable cost, no particles to manage.. Watch out: Little depth, tiling, and it needs a depth test to hide drops behind objects..
- **Full-screen rain post-process** (2005): A screen quad with layered projective textures at different depths, as in the ToyShop demo. Cost: One full-screen pass.. Good: Simple to add as a post effect.. Watch out: Falls apart when the camera looks down, because drops fall parallel to the ground..
- **Camera-box GPU particles** (2010s): Stretched quads in a box that follows the camera, wind-driven, with depth-buffer or heightfield collision for splashes. Cost: Scales with intensity: more rain means more particles.. Good: Real depth and parallax, reacts to wind.. Watch out: Needs a roof test and a particle budget..
- **Full weather state machine** (2022): Presets, a forecast per region and one manager that drives clouds, fog, rain, wetness and lightning together. Cost: Mostly production and tuning; each effect is cheap on its own.. Good: Weather transitions that make sense across the whole look of the game.. Watch out: Many interlocking systems to polish together..

## In VR

Lens droplets and screen-space rain are wrong in a headset: there is no lens. Keep rain as world particles near the player, skip camera-droplet post effects, and prefer fewer, larger streaks. Rain at the edge of vision is easily noticed in peripheral flicker, so keep the particle box small and fade it out smoothly.

## Sources

- [Water drop 2a – Dynamic rain and its effects](https://seblagarde.wordpress.com/2012/12/27/water-drop-2a-dynamic-rain-and-its-effects/) (Sébastien Lagarde (Dontnod), 2012). The weather-system article: top-down depth map for splashes and roof occlusion, the four-layer cylinder for rain streaks, camera lens droplets, the rain-intensity glossary, with costs on PS3 and Xbox 360 and pseudo-code.
- [Water drop 2b – Dynamic rain and its effects](https://seblagarde.wordpress.com/2013/01/03/water-drop-2b-dynamic-rain-and-its-effects/) (Sébastien Lagarde (Dontnod), 2013). Wet level, puddles from vertex-color paint and heightmaps, flood levels, procedural ripples that need enough water, rain fog, and the table that ties light, moderate and heavy rain to every parameter.
- [Water drop 1 – Observe rainy world](https://seblagarde.wordpress.com/2012/12/10/observe-rainy-world/) (Sébastien Lagarde (Dontnod), 2012). Photos and observations of what rain actually does to a city, which is the checklist for what your system must show.
- [Artist-Directable Real-Time Rain Rendering in City Environments](https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf) (Natalya Tatarchuk (ATI), 2006). The ToyShop demo: particle rain and image-space rain, splashes, puddles, wet reflections, misty glow, and lightning lightmaps prerendered from several directions. Lagarde's posts build on it.
- [Simulating Tropical Weather in Far Cry 6](https://www.ubisoft.com/en-us/company/how-we-make-games/technologies/articles/simulating-tropical-weather-in-far-cry-6) (Colin Weick, Emily Zhou (Ubisoft), 2022). The production side: weather presets, an hourly forecast per region, a weather manager with overrides, static wetness masked by a wetness shadow map, dynamic wetness by ray casts, puddles as terrain decals, and fixing clouds, fog and lighting together.
- [Weather (Shader Graph Production Ready sample)](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Shader-Graph-Sample-Production-Ready-Weather.html) (Unity Technologies, 2026). Ready-made rain and snow sub graphs: puddles, rain ripples, drips, drops, a Wet sub graph that darkens and smooths by permeability, a Snow sub graph, and the performance trade-offs of each.
- [GPUParticlesCollisionHeightField3D](https://docs.godotengine.org/en/stable/classes/class_gpuparticlescollisionheightfield3d.html) (Godot Engine contributors, 2026). A real-time heightmap collider that follows the camera, designed for rain and snow, with its limit stated: it cannot represent overhangs such as interiors.
- [Collide with Depth Buffer Block (VFX Graph)](https://docs.unity3d.com/Packages/com.unity.visualeffectgraph@17.0/manual/Block-CollideWithDepthBuffer.html) (Unity Technologies, 2026). Particles collide with a camera's depth buffer, which Unity recommends for fast particles such as sparks or rain drops where precision matters less.
- [GPU Raytracing Collisions in Niagara](https://dev.epicgames.com/documentation/en-us/unreal-engine/gpu-raytracing-collisions-in-niagara-for-unreal-engine) (Epic Games, 2026). Explains why the older depth-buffer collision is cheap but inaccurate (particles vanish when they leave the screen) and the experimental ray-traced option with a fallback to global distance fields.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/weather-effects

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
