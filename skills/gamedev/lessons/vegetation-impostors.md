# Vegetation impostors

Also called: impostor, octahedral impostor, billboard, billboard LOD, Impostor Baker, tree LOD, imposter.

A tree photographed from 64 directions, drawn as two triangles. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/vegetation-impostors/

## Symptoms

- distant trees look like flat cardboard cutouts
- far trees swim or rotate as the camera moves
- forests cost too many triangles
- visible popping ring where trees switch LOD
- far trees do not match the lighting of near trees

## Use it when

Use impostors for forests, rocks and buildings far from the camera in open worlds, and for any object repeated hundreds of times at distance. Keep full meshes near the player, where parallax and wind animation show. A plain billboard is enough for objects seen only from the side, like distant grass clumps.

## Not when

Do not use impostors for objects near the camera or ones that deform (wind-swept branches up close, destructible props). For a few unique distant landmarks a low-poly LOD mesh is simpler. If memory is tighter than triangle budget, prefer low-poly LODs.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- switch distance and mesh LODs before it: visible popping against triangle count
- view count and angle layout: how the shape jumps as the camera circles
- stored channels: whether impostors take scene lighting like the mesh
- depth per texel: side lighting and intersecting cards
- motion on the impostor: whether the far forest freezes
- alpha coverage and mips: whether crowns thin with distance
- atlas resolution and memory: sharpness

## Shipping bar

What a shipped version does that a first working version leaves out: Trees step through mesh levels before the impostor, which stores albedo, normals and material from views around and above, is pushed into relief by a depth value on a tessellated card so side light and overlapping trees hold up, and keeps a little branch and leaf motion.

Signs of the first-try version, to look for in a render or a run:
- The distant forest is lit differently from the near one or stands perfectly still
- Crowns look like flat cards under a low sun
- Trees cut each other along straight lines
- The shape jumps when circling or a line shows where mesh turns to card

From [Rendering the World of Far Cry 4](https://www.youtube.com/watch?v=rD6KcxcCl_8).

## Targets and checks

Orbit a lone impostor tree 360 degrees and from above: it must keep showing the matching side with no visible jumps between cells. Compare a screenshot of mesh and impostor at the switch distance: silhouette, color and lighting should match. Log triangles and draw calls for the forest with impostors on and off, and the atlas memory per species. Fly through and confirm there is no ring of popping where the switch happens. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Bake each tree species into an octahedral impostor atlas: render the mesh orthographically from N x N directions (N = 8-16) laid out on a hemi-octahedron (or full octahedron if seen from below), each cell storing albedo with alpha and a normal (plus optional depth). At runtime draw far instances as one camera-facing quad (instanced); in the vertex shader map the view direction to the octahedral grid, find the 3 or 4 nearest cells and pass them and their weights; in the fragment shader sample those cells, blend by weight, alpha test (or alpha-to-coverage), and light with the baked normals. Switch from mesh to impostor at a screen-size threshold (for example under 5 percent of screen height) with a dithered crossfade of 0.3-0.5 s or a distance band. Report triangles and texture memory saved.

- **Unity:** SpeedTree assets come with a billboard LOD; for other meshes add a BillboardRenderer as the last LOD in a LOD Group or use an impostor baker asset. Set LOD Group Fade Mode to Cross Fade with dithering to hide the switch.
- **Unreal:** Enable the Impostor Baker plugin, bake an octahedral impostor for each tree, and use it as the last LOD or in a Hierarchical Instanced Static Mesh foliage type. Nanite foliage reduces the need for near and mid LODs, but far impostors still save overdraw.
- **Godot:** Bake views offline (for example with a SubViewport rendering the tree from each direction into an atlas) and draw far trees with a MultiMeshInstance3D using a custom spatial shader. Use visibility_range_begin/end with fade on the mesh and impostor nodes.

## Traps

A single-view billboard for trees seen from above, so they look like cardboard. Nearest-cell lookup without blending, so the tree visibly jumps as you orbit. Baking without normals, so impostors do not respond to the sun and look pasted on. Switching from mesh to impostor at a fixed distance on every tree in the same frame, so a ring of popping follows the player. Mismatched lighting or color between mesh and impostor.

## In VR

Impostors look flat in stereo up close, because both eyes see the same picture; keep the switch distance beyond roughly 30-50 m in VR. Parallax impostors (with baked depth) hold up closer.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors) (Ryan Brucks (Epic Games), 2018). The technique as used in Fortnite: hemi- and full-octahedral layouts, frame blending, depth-based parallax and the Unreal Impostor Baker.
- [True Impostors, GPU Gems 3 chapter 21](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-21-true-impostors) (Eric Risser, 2007). Impostors that ray-march a stored height field per pixel, so a quad shows real parallax: the upper end of impostor quality.
- [Billboard Renderer component reference](https://docs.unity3d.com/Manual/class-BillboardRenderer.html) (Unity Technologies, 2025). Unity's built-in billboard LOD for trees and how it plugs into the LOD Group.
- [Visibility ranges (HLOD)](https://docs.godotengine.org/en/stable/tutorials/3d/visibility_ranges.html) (Godot Engine, 2025). Swapping a mesh for a cheaper stand-in by distance with fade margins, Godot's way of building impostor LOD.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 13 Beyond Polygons (impostors and billboards)). The textbook treatment of billboards, impostors and their error metrics.
- [Rendering the World of Far Cry 4](https://www.youtube.com/watch?v=rD6KcxcCl_8) (Stephen McAuley (Ubisoft Montreal), 2015, From 30:30). A shipped tree impostor: views from around and above, albedo, normals and material so it lights like the mesh, and a tessellated card displaced by the captured depth.

Shipped games:

- **Far Cry 4**: Each tree is captured from eight sides and from above, storing albedo, normals, material and depth. The impostor is a 16×16 grid displaced by that depth, which helps side lighting and blends intersecting trees better. [Rendering the World of Far Cry 4](https://www.youtube.com/watch?v=rD6KcxcCl_8)
