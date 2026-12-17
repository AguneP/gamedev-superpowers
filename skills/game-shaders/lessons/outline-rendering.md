# Outlines

Also called: inverted hull, outline shader, edge detection, Sobel, jump flood, JFA, object outline, selection outline, stencil outline, CustomDepth stencil, post process outline, toon outline.

An outline separates a shape from its background and gives a comic or ink look. There are four common ways to draw one, and each fails differently. The inverted hull draws the mesh twice: the second copy is pushed out along its normals and drawn with front faces culled, so only a thin shell of back faces peeks out around the silhouette. It is cheap and works per object, but the width changes with distance unless you scale it, hard edges tear because duplicated corner vertices move in different directions, and there are no inner lines. Screen-space edge detection renders depth and normals to textures and runs a Sobel or Roberts cross filter: a big change in depth marks a silhouette, a big change in normal marks a crease. It catches every edge in one pass, but it makes false lines on surfaces seen at a grazing angle and on normal-mapped detail. Stencil or ID outlines draw chosen objects into a mask and find the edge of the mask, which suits selection highlights and per-object colors. For very wide, even lines, the jump flood algorithm spreads nearest-edge coordinates in about log2(width) passes, so width costs almost nothing. Guilty Gear Xrd uses an inverted hull with width and depth painted into vertex colors, plus inner lines from textures.

**Read first** [Guilty Gear Toon Line Control Techniques [ENG ver.]](https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng) by Arc System Works. The studio's own slides on its outline technique: an inverted hull along vertex normals, width from the vertex-color alpha, camera-distance scaling with a field-of-view correction, and hiding lines per vertex. It is a 2025 deck, not the 2015 GDC talk.

## When to use it

Use an inverted hull for characters and props in a toon or comic style when you control the mesh: it is one extra draw call per object and gives a clean silhouette. Use screen-space edge detection when you want lines for every object, creases and intersections without touching the meshes, such as a stylized world or a sketch look. Use a stencil or custom-depth mask for selection, hover and enemy highlights. Use jump flood when the line must be wide (more than about 4 pixels) and even. Do not outline a realistic PBR scene with a full-screen edge filter: it outlines every texture detail and lighting change. If you need a few outlines, mask them. For pixel-art 3D, do the edge detection at the low internal resolution so lines are exactly one pixel wide.

## When not to use it

Do not run a full-screen Sobel on a realistic scene unless you want every texture detail and lighting edge drawn. Do not use jump flood for a 1 to 3 pixel line; an inverted hull or a Roberts cross is cheaper. If you only need to highlight a selected object, mask it and outline the mask instead of filtering depth and normals everywhere. If a hull has gaps on hard edges, fix the normals, not the width.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Implement an outline system with two modes. Mode A, inverted hull: a second pass with front faces culled, vertices pushed along a smoothed outline normal (stored in a UV or vertex color) by width * distance to camera * tan(fov / 2), width read from the vertex-color alpha (default 0.5, 0 means no line), flat line color. Mode B, screen space: render linear depth and view normals, run a 3x3 Roberts cross on each, threshold depth with a bias that grows with the angle between the surface and the view, and normals at 0.4. Debug views: edge mask only, depth edge only, normal edge only, and pixel width at three distances.

- **Unity:** URP (Unity 6): for an inverted hull, add a Render Objects Renderer Feature or a second material whose pass uses Cull Front and expands vertices along normals. For screen space, create a Fullscreen Shader Graph and run it with the Full Screen Pass Renderer Feature (Injection Point Before Rendering Post Processing, Requirements Depth and Normal; use the Scene Depth node and the URP Sample Buffer node). HDRP: a Fullscreen Custom Pass in a Custom Pass Volume reads depth and normals. The Scene Depth node needs the depth texture enabled in the URP Asset.
- **Unreal:** Project Settings > Rendering > Custom Depth-Stencil Pass: Enabled with Stencil. On each actor turn on Render CustomDepth Pass and set a CustomDepth Stencil Value (0 to 255). In a Post Process Material, read SceneTexture:CustomDepth and CustomStencil, offset the UV in four to eight directions and compare to draw an edge; set the Blendable Location to match where you want the line relative to tone mapping (the available locations differ between 5.x versions). For a full-scene edge filter, read SceneDepth and Normal the same way.
- **Godot:** Inverted hull: BaseMaterial3D Grow enabled with a Grow Amount on a material whose Cull Mode is Front, set as the next_pass of the base material. From 4.5, stencil outlines: stencil_mode Outline with stencil_color and stencil_outline_thickness on a next_pass material (needs smooth-shaded connected faces). Screen space: a QuadMesh with a spatial shader sampling hint_depth_texture and, in Forward+, hint_normal_roughness_texture (see the advanced post-processing tutorial; write POSITION = vec4(VERTEX.xy, 1.0, 1.0) in 4.3 and later). A CompositorEffect can run the same filter as compute.

## Symptoms

- i want an ink outline around my 3d characters
- inverted hull outline has gaps at hard edges
- screen-space outline draws lines across the floor at grazing angles
- outline width changes with camera distance
- i need a thick selection outline that stays the same width

## Mistakes to avoid

Taking hull normals from the shading normals, so a cube with hard edges tears apart; bake smoothed normals to a UV or vertex color. A hull width in world units, so lines vanish in the distance and grow up close; scale by distance and field of view. A fixed depth threshold on every surface, which draws lines across floors seen at a grazing angle; raise it with the view angle. Edge detection on a normal buffer with normal maps baked in, giving noisy lines. A wide Sobel kernel for thick lines, which is expensive and uneven. Thin one-pixel lines that crawl without MSAA or temporal anti-aliasing.

## Check that it worked

Show the edge mask alone (white lines on black) and compare it with the shaded view. Measure line width in pixels at 1, 5 and 20 meters: with distance scaling it should stay within about 1 pixel of the target. Place a cube with hard edges and check the hull has no gaps; place a large floor viewed at about 85 degrees and confirm there are zero false edge pixels on it. For jump flood, log the pass count (about log2 of the width in pixels) and time the effect with a GPU timer at 1080p; it should stay under about 1 ms. Render with the effect on and off and diff the screenshots to confirm only the edge pixels change.

## Variants

Four ways to draw an outline, from cheapest to most flexible.

- **Inverted hull** (1999): Draw back faces of a slightly enlarged copy in the line color. Cost: One extra draw per object.. Good: Cheap, clean silhouette, stereo friendly, artist-controllable width.. Watch out: Gaps at hard edges, no inner lines, width varies with distance..
- **Edge detection on depth and normals** (1990): Render depth and normals, then mark pixels where neighbors differ a lot. Cost: One full-screen pass with 4 to 9 texture reads per buffer.. Good: Every edge and crease, no mesh work, works for the whole world.. Watch out: Grazing-angle false lines, noisy with normal maps, width in pixels only..
- **Jump flood outlines** (2020): Flood the nearest edge position across the screen in about log2(width) passes and draw a line by distance. Cost: 5 to 10 full-screen passes at any width.. Good: Even, very wide lines and glows at constant cost.. Watch out: Needs an object mask; more passes and memory than a hull..
- **Hull with painted controls** (2014): Inverted hull whose width and depth push come from vertex colors, with inner lines from UVs and textures. Cost: Hull cost plus authoring time.. Good: Hand-drawn quality lines with per-vertex control.. Watch out: Every character needs painted data..

## In VR

Screen-space outlines must be computed per eye with that eye's depth, and thin one-pixel lines shimmer in a headset unless you use MSAA or a thicker, fixed-angle width. Inverted hulls render correctly in stereo. Wide jump flood outlines cost extra passes per eye; keep them for selection highlights on a few objects.

## Sources

- [Guilty Gear Toon Line Control Techniques [ENG ver.]](https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng) (Arc System Works, 2025). The studio's own slides on its outline technique: an inverted hull along vertex normals, width from the vertex-color alpha, camera-distance scaling with a field-of-view correction, and hiding lines per vertex. It is a 2025 deck, not the 2015 GDC talk.
- [The Quest for Very Wide Outlines (An Exploration of GPU Silhouette Rendering)](https://bgolus.medium.com/the-quest-for-very-wide-outlines-ba82ed442cd9) (Ben Golus, 2020). Compares inverted hull, mask searching and blur approaches and arrives at jump flood for wide, even outlines in Unity. Medium blocks some fetchers, so open it in a browser.
- [JumpFloodOutline shader (gist)](https://gist.github.com/bgolus/a18c1a3fc9af2d73cc19169a809eb195) (Ben Golus, 2020). The shader and stencil passes behind the article: a seed pass, the log2(width) flood passes and the final distance-based line.
- [Jump flooding in GPU with applications to Voronoi diagram and distance transform](https://doi.org/10.1145/1111411.1111431) (Guodong Rong, Tiow-Seng Tan, 2006). The original jump flooding algorithm: propagate nearest-seed positions with steps of N/2, N/4 ... 1, so the cost depends on the log of the width.
- [Comprehensible rendering of 3-D shapes](https://doi.org/10.1145/97879.97901) (Takafumi Saito, Tokiichiro Takahashi, 1990). The origin of rendering depth and normals into buffers (G-buffers) and detecting edges from them, the basis of every screen-space outline.
- [Image precision silhouette edges](https://doi.org/10.1145/300523.300539) (Ramesh Raskar, Michael Cohen, 1999). Silhouette lines by drawing back faces offset toward the viewer, the idea behind the inverted-hull outline, with the cases where it fails.
- [Outline Shader](https://roystan.net/articles/outline-shader/) (Roystan, 2018). A Unity post-process outline built on a Roberts cross over depth and over normals, with a threshold that adapts to the view angle to avoid grazing-angle artifacts. Built-in pipeline era but the math carries over.
- [Full Screen Pass Renderer Feature reference for URP](https://docs.unity.com/en-us/engine/6000.0/manual/post-processing-and-full-screen-effects/urp/custom-post-processing/renderer-feature-full-screen-pass) (Unity Technologies, 2025). Pass Material, Injection Point and the Requirements options (Depth, Normal, Color) that give a full-screen shader the buffers an edge filter needs.
- [Post Process Materials in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/post-process-materials-in-unreal-engine) (Epic Games, 2025). SceneTexture inputs, Blendable Location, and CustomDepth and CustomDepth Stencil, the building blocks for stencil and edge-detection outlines.
- [BaseMaterial3D](https://docs.godotengine.org/en/stable/classes/class_basematerial3d.html) (Godot Engine contributors, 2025). Grow and Grow Amount for the inverted-hull outline, and the 4.5 stencil properties (stencil_mode Outline, stencil_outline_thickness, stencil_color) with their limits.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/outline-rendering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
