# Forward, deferred and clustered shading

Also called: forward rendering, deferred rendering, Forward+, clustered forward, tiled deferred, G-buffer, many lights, visibility buffer, light culling, MegaLights, tiled shading, light limit per object.

Forward shading lights each object as it is drawn: the pixel shader loops over the lights that affect it. It is simple, handles transparency and MSAA, but cost grows with objects times lights, so engines cap lights per object (often 4-8). Deferred shading first writes surface data (albedo, normal, roughness, depth) into a G-buffer, then lights each screen pixel once per light that covers it. Lighting cost no longer depends on scene complexity, but the G-buffer is heavy: 4-5 render targets at about 20 bytes per pixel is roughly 40 MB written and read every frame at 1080p, MSAA is awkward, and transparent objects still need a forward pass. Tiled and clustered shading fix the many-lights problem for both: the screen is split into tiles (and clusters add depth slices), a compute pass builds a short list of lights per cell, and each pixel only loops over its cell's list. Clustered forward (Forward+) is the common modern default because it keeps forward's flexibility with deferred-like scaling to hundreds of lights.

**Read first** [Clustered Deferred and Forward Shading](https://doi.org/10.2312/EGGH/HPG12/087-096) by Ola Olsson, Markus Billeter, Ulf Assarsson. The paper that introduced clustered shading: 3D clusters in view space, light lists per cluster, and why it scales better than 2D tiles when depth varies.

## When to use it

Forward for small scenes, VR and mobile, where MSAA and bandwidth matter more than light count. Deferred when you need many lights and screen-space effects that read the G-buffer (SSAO, SSR, decals) on desktop or console. Clustered/tiled forward when you want many lights and transparency or MSAA together; it is the default in Unity URP Forward+ and Godot Forward+.

## When not to use it

Don't change the rendering path (forward, deferred, clustered) unless a profile shows light count or G-buffer bandwidth as the cost; switching can break custom shaders, MSAA and transparency. With fewer than about 8 dynamic lights, or on mobile and standalone VR, plain forward is usually right. Don't write your own clustered renderer inside Unity, Unreal or Godot; use the engine's Forward+ or deferred path.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use clustered forward shading: split the view frustum into a grid (e.g. 16x9 screen tiles x 24 exponential depth slices), run a compute pass each frame that tests every visible light's bounding sphere against each cluster and writes a compact light-index list, then in the pixel shader find the cluster from screen position and view depth and loop only over its lights. Give every light a finite range so culling works, keep a per-cluster cap (e.g. 64) and show a heatmap debug view of lights per cluster.

- **Unity:** URP: choose Forward, Forward+ or Deferred on the Universal Renderer asset; Forward+ removes the per-object light cap. HDRP is tiled/clustered with deferred or forward lit materials. Check light counts with the Rendering Debugger.
- **Unreal:** Deferred by default with tiled/clustered light culling; the Forward Shading project setting exists mainly for VR and MSAA. Use the Light Complexity view mode to see overlap.
- **Godot:** Forward+ is clustered forward; Mobile is a simpler forward renderer with per-object light limits; Compatibility targets old GPUs and WebGL. Lights per cluster are visible in the Cluster debug draw modes.

## Symptoms

- frame time jumps when a few more point lights are added
- lights pop on and off as objects move between them
- objects only receive the 4-8 nearest lights
- MSAA does not work with the deferred path
- high GPU bandwidth even with simple materials

## Mistakes to avoid

Lights with infinite range, which land in every cluster and defeat culling. Linear depth slices, which waste clusters far away and starve the near range. Using deferred on a bandwidth-limited GPU (mobile, standalone VR) and losing more to G-buffer traffic than you save. Forgetting that transparent objects in a deferred renderer need their own forward lighting path. Measuring with few lights and then shipping a level with 200.

## Check that it worked

Measure frame time at 10, 50, 200 and 500 dynamic lights from the same camera position on the target GPU: clustered cost should grow slowly, plain forward roughly linearly. Turn on the engine's light-count debug view and check that the maximum lights per cluster stays under the cap (for example 64) and that no light has an unbounded range. Compare screenshots of the old and new path with the same lights; they should match except for the known differences.

## Variants

Shading architectures decide when geometry, materials and lights meet — trading transparency and MSAA support against scaling to hundreds of dynamic lights.

- **Classic Forward** (1990s →): Shade each mesh triangle directly against active lights as it rasterises. Cost: O(pixels × lights) + overdraw. Good: trivial transparency, full MSAA, arbitrary per-material BRDFs. Watch out: light count per draw is tightly capped; occluded pixels waste shading.
- **Deferred Shading** (2004 →): First write albedo, normal, roughness and depth to a G-buffer; then shade screen pixels once per light volume. Cost: high bandwidth, O(lit pixels). Good: decouples geometry from light count; scales cleanly to many lights. Watch out: transparent surfaces need a separate forward pass; heavy G-buffer bandwidth; poor MSAA.
- **Forward+ (Tiled Forward)** (2012, AMD): Z-prepass, compute-cull lights into 2D screen tiles, then run a forward pass looping only over each tile's list. Cost: low overdraw, scales to ~1000 lights. Good: keeps MSAA, custom materials and transparency while handling many lights. Watch out: depth discontinuities inside a tile inflate its light list.
- **Clustered Shading** (2012 → (DOOM 2016)): Extend screen tiles into 3D frustum clusters sliced exponentially by depth, binning lights, decals and probes. Cost: fast & predictable. Good: tight light lists even across silhouettes; works for opaque and transparent surfaces. Watch out: cluster assignment compute pass and 3D index table management.
- **Visibility Buffer** (2013 → (UE5 Nanite)): Rasterise only triangle ID + instance ID into a tiny buffer, then reconstruct attributes and shade in compute. Cost: minimal raster bandwidth. Good: eliminates quad overshading on micro-triangles and shrinks G-buffer memory dramatically. Watch out: requires bindless mesh/material buffers and manual derivative math.

## In VR

VR usually favors forward (or clustered forward): MSAA is the cheapest clean anti-aliasing for stereo, and tile-based mobile GPUs on standalone headsets pay heavily for G-buffer bandwidth. Keep dynamic light counts low and ranges short; at 90 Hz the whole frame is 11.1 ms for two eyes.

## Shipped games

- **DOOM (1993)**: To hit 35 Hz on a 386, DOOM uses 16.16 fixed-point integers and lookup tables (finesine, tantoangle) in place of floating point and trig calls. It fakes lighting by picking a darker palette row (COLORMAP) with distance, and draws monsters as one of 8 sprite angles. [DOOM Open Source Release](https://github.com/id-Software/DOOM)
- **Half-Life 2 (2004)**: HL2 bakes radiosity lighting into three lightmaps, one per basis direction, so normal-mapped surfaces still react to the baked light. Moving characters get light from an 'ambient cube' (six colors) sampled from the baked lighting, so they match the room. [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf)
- **DOOM (2016)**: A clustered forward renderer applies decals and lights per cluster from one atlas, lights particles into a separate atlas at lower rate, and uses dynamic resolution to hold 60 fps on consoles. [The Devil is in the Details: idTech 666](https://advances.realtimerendering.com/s2016/Siggraph2016_idTech6.pdf)
- **Half-Life 2**: Radiosity normal mapping stores baked light in three basis directions so normal maps still respond to bounced light, and ambient cubes light moving characters to match. [Shading in Valve's Source Engine](https://advances.realtimerendering.com/s2006/Chapter7-Shading_in_Valve%27s_Source_Engine.pdf)
- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)

## Sources

- [Clustered Deferred and Forward Shading](https://doi.org/10.2312/EGGH/HPG12/087-096) (Ola Olsson, Markus Billeter, Ulf Assarsson, 2012). The paper that introduced clustered shading: 3D clusters in view space, light lists per cluster, and why it scales better than 2D tiles when depth varies.
- [Comprehensible rendering of 3-D shapes](https://doi.org/10.1145/97880.97901) (Takafumi Saito, Tokiichiro Takahashi, 1990). Origin of the G-buffer: storing per-pixel geometric attributes and shading them in a later pass.
- [The devil is in the details: idTech 666](https://advances.realtimerendering.com/s2016/index.html) (Tiago Sousa, Jean Geffroy, 2016). Production use of clustered forward shading in DOOM (2016): lights, decals and probes binned into one cluster structure at 60 fps.
- [Real-time many-light management and shadows with clustered shading](https://doi.org/10.1145/2776880.2792712) (Ola Olsson, Emil Persson, Markus Billeter, 2015). Course notes covering tiled vs clustered culling in practice, plus how to give hundreds of lights shadows.
- [Forward and Forward+ rendering paths in URP](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/rendering/forward-plus-rendering-path.html) (Unity Technologies, 2024). How URP's per-object light limit in Forward differs from clustered Forward+, and when to pick each.
- [Overview of renderers](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html) (Godot Engine contributors, 2024). Compares Godot's Forward+ (clustered), Mobile and Compatibility renderers and which lighting features each supports.
- [DOOM source: r_main.c — light tables](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_main.c) (id Software, 1997). scalelight and zlight pick a darker COLORMAP row the farther a wall or floor is, giving DOOM's distance fog-like light diminishing.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) (Michael Abrash, 1997, Ch. 68: Quake's Lighting Model). Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/lighting-models

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
