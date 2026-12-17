# Height maps

Also called: heightmap, terrain heightmap, displacement mapping, parallax occlusion mapping, POM, parallax mapping, tessellation, Landscape, Terrain3D, relief mapping, height field, BumpOffset.

A height map is a grayscale image where each pixel stores how high the surface is. Games use it two ways. For terrain, a grid mesh is pushed up by the height at every vertex, which gives hills and valleys from a single texture, cheap collision and easy LOD by sampling the grid more coarsely far away. For surface detail, the height is used per pixel: parallax mapping shifts the texture lookup along the view direction, and parallax occlusion mapping (POM) ray-marches through the height so bricks and cobbles hide each other at grazing angles. Precision matters: an 8-bit map has only 256 steps, which shows up as terraces on large terrain, so terrain uses 16-bit maps.

**Read first** [Parallax Mapping](https://learnopengl.com/Advanced-Lighting/Parallax-Mapping) by Joey de Vries. Builds up from simple parallax to steep parallax and parallax occlusion mapping with working shader code and the artifacts of each.

## When to use it

Terrain and large outdoor ground; displacement on rocks, walls and floors seen up close or at grazing angles; any time an artist wants to paint shape instead of modeling it. Skip POM on surfaces seen head-on or from far away, where a normal map looks the same for a fraction of the cost.

## When not to use it

Don't use parallax or POM on surfaces seen head-on or from far away, or when shader cost is tight (mobile, VR): a normal map looks the same and costs far less. Don't use a height-field terrain for caves, overhangs or tunnels; model those as separate meshes or use voxels. Never use an 8-bit height map for terrain. For a small, hand-built level an authored mesh may be simpler than a height field, and tessellation or displacement should wait until you know the engine version's support is stable on your target platforms.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Store terrain heights as 16-bit (R16 or RAW) at a power-of-two-plus-one resolution, build the mesh from a grid with distance-based LOD and skirts or stitching between levels, compute normals from the height differences (central differences or Sobel) rather than from the triangles, and use the same height data for collision. For surface detail use a normal map first, add POM only on hero surfaces with a sample count that grows at grazing angles, and clamp its depth.

- **Unity:** Terrain component + TerrainData (heightmapResolution, SetHeights/GetHeights, Import Raw); URP/HDRP Lit Height Map (parallax; HDRP Pixel/Vertex Displacement).
- **Unreal:** Landscape (import 16-bit PNG/RAW heightmap, Landscape LOD); material BumpOffset and ParallaxOcclusionMapping nodes; Nanite tessellation displacement in UE 5.3+.
- **Godot:** HeightMapShape3D for terrain collision; StandardMaterial3D Height (heightmap_enabled, heightmap_deep_parallax); terrain meshes via a vertex shader or an addon such as Terrain3D.

## Symptoms

- terrain looks like stair steps or terraces up close
- lighting on terrain is flat or faceted along the triangle grid
- bricks and cobbles look painted on at grazing angles
- parallax surfaces swim or flatten when seen edge-on
- terrain uses too much memory or too many triangles in the distance

## Mistakes to avoid

Using an 8-bit height map for terrain, which gives visible stair steps. Taking normals from the triangle mesh instead of the height field, so lighting shows the grid. Cracks between LOD levels. A fixed POM sample count, which either costs too much head-on or swims at grazing angles. Forgetting that POM does not change the silhouette or the collision.

## Check that it worked

Import a 16-bit map holding a smooth ramp and count the distinct height values in the resulting terrain: far more than 256 means the data is not 8-bit, and visible terraces mean it is. Sample height at the same world positions from the render mesh and from the collider and assert they differ by less than about 1 cm. For POM, take screenshots at 90°, 45° and 10° view angles with it on and off, watch for swimming, and read the GPU cost at the worst angle. Fly over the terrain and look for cracks at LOD borders.

## Variants

A height map can fake depth in the pixel shader, displace real geometry, or drive a whole terrain. Each step up costs more but holds up at more angles.

- **Normal map from height** (1978 → (bump mapping)): Turn height differences into normals and only change the lighting; the surface stays flat. Cost: lowest. Good: cheap, works everywhere. Watch out: no parallax: silhouettes and grazing angles give it away.
- **Parallax mapping** (2001): Shift the texture lookup once along the view direction by the height at that pixel. Cost: low. Good: one extra texture read, convincing at steep viewing angles. Watch out: swims and smears at grazing angles; no self-occlusion.
- **Parallax occlusion mapping (POM)** (2006, ATI): Ray-march through layers of the height field until the ray dips under the surface; bumps hide each other, and a second march gives soft self-shadows. Cost: medium (scales with steps). Good: self-occlusion and shadows from a flat quad. Watch out: flat silhouettes; stair-stepping with too few steps; costly at high step counts.
- **Relief mapping** (2005): Linear search to find the first step under the surface, then a binary search to refine the hit. Cost: medium. Good: sharper intersections than plain layer stepping. Watch out: linear search can still skip thin features.
- **Cone step mapping** (2007): Precompute, per texel, the widest empty cone above it; the ray can jump that far safely in one step. Cost: low–medium per pixel, plus an offline bake. Good: far fewer steps for the same quality. Watch out: needs a preprocessing pass and an extra texture channel.
- **Tessellation / displacement** (2009 → (Direct3D 11)): Subdivide the mesh on the GPU and move the new vertices by the height: real geometry with real silhouettes. Cost: high triangle counts. Good: correct silhouettes, shadows and collisions can match. Watch out: small triangles are inefficient on GPUs; needs careful LOD.
- **Terrain height fields** (2004 → (geometry clipmaps)): A grid mesh displaced by a 16-bit height map, with rings of detail around the camera streamed and refined as it moves. Cost: scales with view distance. Good: huge worlds from compact data; cheap collision against the same grid. Watch out: no caves or overhangs without extra meshes; 8-bit maps terrace.

## In VR

Parallax and POM look flat in stereo up close because both eyes see the same fake offset, so use real displaced geometry for anything within arm's reach. Keep POM for distant or grazing surfaces only, since per-pixel ray marching at VR resolutions costs a lot.

## Shipped games

- **Horizon Zero Dawn**: Artist-authored placement rules evaluated on the GPU around the player generate dense, deterministic vegetation and props from streamed 2D maps. [GPU-Based Run-Time Procedural Placement in 'Horizon: Zero Dawn'](https://www.gdcvault.com/play/1024120/GPU-Based-Run-Time-Procedural)

## Sources

- [Parallax Mapping](https://learnopengl.com/Advanced-Lighting/Parallax-Mapping) (Joey de Vries, 2015). Builds up from simple parallax to steep parallax and parallax occlusion mapping with working shader code and the artifacts of each.
- [Dynamic parallax occlusion mapping with approximate soft shadows](https://doi.org/10.1145/1111411.1111423) (Natalya Tatarchuk, 2006). The standard POM technique: ray-march the height field per pixel, add self-shadowing, and pick the sample count from the view angle.
- [Real-time relief mapping on arbitrary polygonal surfaces](https://doi.org/10.1145/1053427.1053453) (Fábio Policarpo, Manuel M. Oliveira, João L. D. Comba, 2005). Linear-then-binary search through a height map: the base that most relief and POM shaders still use.
- [Relaxed Cone Stepping for Relief Mapping](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-18-relaxed-cone-stepping-relief-mapping) (Fábio Policarpo, Manuel M. Oliveira, 2007, Chapter 18). Precomputes cone maps so the height-field ray march takes far fewer steps without missing thin features.
- [Terrain Rendering in 'Far Cry 5'](https://gdcvault.com/play/1025480/Terrain-Rendering-in-Far-Cry) (Jeremy Moore (Ubisoft), 2018). A shipped GPU pipeline for height-field terrain: quadtree LOD, culling, stitching, and procedural cliffs and displacement.
- [Terrain in Battlefield 3: A modern, complete and scalable system](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/gdc12-terrain-in-battlefield3.pdf) (Mattias Widmark (DICE), 2012). Height-map hierarchies, streaming, in-game editing and procedural virtual texturing for big Frostbite terrains.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/height-maps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
