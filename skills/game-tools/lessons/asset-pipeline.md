# Asset pipelines and baking

Also called: asset cooking, cook, asset import, texture compression, Derived Data Cache, DDC, Asset Database, AssetPostprocessor, block compression, BCn, ASTC, import settings.

The file an artist saves is almost never the file the game loads. A layered image becomes a block-compressed texture, a modelling scene becomes a mesh whose vertices are reordered for the GPU, a level becomes lightmaps, probes and a navigation mesh. The steps that do this make up the asset pipeline: import (read the source), cook or bake (do the expensive work), and package (store the result where the game can load it fast). Baking exists because of a simple trade: work that is far too slow for a 16 ms frame is fine at 16 minutes on a build machine, so you ship the answer, a lookup table or a texture, instead of the computation. Two rules keep a pipeline usable. First, rebuild only what changed: hash everything a step reads (source bytes, import settings, tool version, the hashes of its dependencies) and reuse the stored output when the hash matches, so a build with no changes takes seconds. Second, keep builds deterministic: the same inputs give the same output bytes on every machine, so caches can be shared and a changed output means something. The cost is waiting. Artists feel the pipeline on every edit, so its speed is part of the game's quality.

**Read first** [Asset Systems and Scalability](https://guide.handmadehero.org/hmcon/2016/03/) by Chris Butcher (Bungie), with Casey Muratori. A Destiny engine lead explains why a development format and a retail format are separate, and how Bungie reconciled fast iteration with fast loading. The indexed episode guide lets you jump to the part you need.

## When to use it

Use it as soon as the file you ship differs from the file an artist edits, or when a task (texture compression, atlas packing, lightmaps, navigation meshes, shader variants) takes longer at load time than you can afford. Do not write your own when the project is small and the engine's importer already caches results: then the engine is your pipeline and a custom one is a second thing to maintain. Do not bake what is cheap to compute at load, or what changes while playing (dynamic lights, generated levels); keep those at runtime.

## When not to use it

Do not build a custom pipeline for a small project whose engine already imports and caches assets: use the engine's importer, a texture-size budget and a .gitignore for generated files. Do not bake what is cheap at load or what changes during play, such as dynamic lights or generated levels. Do not add a shared content-addressed cache or distributed builds until a no-change rebuild is measurably slow, and check first whether the slow step is the one you were about to bake.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a small asset pipeline: sources/ to build/. Each asset type has an importer with a version number. For every output compute key = hash(source bytes + import settings + importer version + hashes of its dependencies) and store the result in a cache folder under that key; if the key exists, skip the work. Keep a dependency graph so editing one texture rebuilds that texture and the atlas that packs it, not the whole world. Write outputs deterministically: sorted lists, no timestamps, fixed seeds. Add an --explain flag that prints why each asset rebuilt, and log wall time and rebuilt count at the end. Start with textures and one baked table, and add lightmap or navmesh bakes only when their cost shows up in the profiler.

- **Unity:** Sources live in Assets/ and the Asset Database imports them into the Library/ folder, which is a cache you can delete. The Texture Importer sets compression per platform (BCn formats on desktop, ASTC on mobile) and the model importer has mesh compression and optimization options. Bakes: Progressive Lightmapper, Adaptive Probe Volumes (URP/HDRP), and NavMesh Surface from the AI Navigation package. Unity Accelerator shares imports across a team, and Unity 6 builds players incrementally from a build graph. Commit the .meta files; changing an import setting reimports every asset that uses it.
- **Unreal:** Cooking converts content to a platform's formats (Package Project, Project Launcher or the cook commandlet); iterative cooks (-iterate) reuse packages that did not change. The Derived Data Cache stores shader, texture and mesh data keyed by content, is disposable, and is shared through Zen Storage Server or Cloud DDC; cooked builds do not use it. Primary Asset rules and labels split content into chunks and .pak files. Bakes are under Build: lighting (Lightmass or GPU Lightmass), navigation and reflection captures. A fresh machine has a cold DDC and a slow first open, so seed it from a shared cache.
- **Godot:** Files under res:// are imported automatically: an .import file next to the source (commit it) and results in res://.godot/imported/, redone when the source's MD5 changes. The Import dock sets compression, and VRAM compression for desktop (S3TC/BPTC) and mobile (ETC2/ASTC) is enabled in Project Settings under Rendering > Textures. Bakes: LightmapGI, VoxelGI, occluder baking and NavigationRegion3D.bake_navigation_mesh(). Load imported assets with ResourceLoader, not FileAccess, or the exported game breaks; add a .gdignore file to folders that should not be imported.

## Symptoms

- every small art change triggers a long rebuild
- build time keeps growing as assets are added
- the same commit builds to different files on two machines
- lightmap or navmesh bakes take hours so nobody rebakes
- a texture looks right in the editor but is huge or wrong in the build

## Mistakes to avoid

Comparing modification times instead of content hashes, so a branch switch or a re-saved identical file rebuilds everything. Leaving the importer version or the import settings out of the key, so an updated tool keeps serving stale outputs. Writing timestamps, absolute paths or unordered maps into outputs, so two machines produce different bytes and shared caches never hit. Making one giant step (one 'bake the world' task) so any edit rebuilds all of it. Baking lighting or navigation that depends on dynamic objects, then showing wrong shadows or blocked paths in play. Treating the cache as the source of truth, so deleting it breaks the build; the cache must always be safe to delete.

## Check that it worked

Run the build twice with no changes and assert that the second run rebuilds 0 assets and finishes in under about 5 seconds (log the rebuilt count and wall time). Touch one source texture and assert that only that texture and the atlases that include it rebuild. Build the same commit in two clean folders and compare the output hashes; they must be identical. Run --explain after a change and check that it names the changed input.

## In VR

Standalone headsets need ASTC textures, smaller meshes and baked lighting, while PC VR can take BCn and more detail. Keep one set of sources and let the pipeline write per-platform outputs instead of keeping two art sets. Bake as much lighting as you can, because the 8 to 14 ms frame budget leaves little room for dynamic light.

## Sources

- [Asset Systems and Scalability](https://guide.handmadehero.org/hmcon/2016/03/) (Chris Butcher (Bungie), with Casey Muratori, 2016). A Destiny engine lead explains why a development format and a retail format are separate, and how Bungie reconciled fast iteration with fast loading. The indexed episode guide lets you jump to the part you need.
- [Tools Tutorial Day: Bungie's Asset Pipeline: 'Destiny 2' and Beyond](https://gdcvault.com/play/1025285/Tools-Tutorial-Day-Bungie-s) (Bungie, 2018). A dependency-graph pipeline used for local iteration by hundreds of creators and for shipping builds and patches. The GDC Vault page has the overview; the recording may need a Vault membership.
- [Accelerating player builds with an incremental build pipeline](https://unity.com/blog/engine-platform/accelerating-player-builds-with-incremental-build-pipeline) (Jonas Echterhoff (Unity), 2022). How Unity turned a list of build steps into a graph of inputs and outputs so a second build with no changes is close to instant.
- [Using Derived Data Cache in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-derived-data-cache-in-unreal-engine) (Epic Games, 2026). Epic's disposable, shareable cache of compiled shaders, compressed textures and other derived data, and how a team shares it over a network.
- [Cooking Content and Creating Chunks in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/cooking-content-and-creating-chunks-in-unreal-engine) (Epic Games, 2026). What cooking does to a project and how Primary Asset rules split cooked content into .pak chunks for DLC and patches.
- [Import process](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/import_process.html) (Godot Engine contributors, 2026). A small, readable pipeline: source next to an .import file, outputs in a hidden folder, and automatic reimport when the source's checksum changes.
- [Managing assets with the Asset Database](https://docs.unity3d.com/6000.0/Documentation/Manual/AssetDatabase.html) (Unity Technologies, 2026). How Unity keeps source assets and their imported counterparts in sync, and what a refresh does.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine, 2026). The library many pipelines use as a mesh step: indexing, vertex cache and overdraw ordering, quantization and simplification. The README gives the order the passes should run in.
- [Understanding BCn Texture Compression Formats](https://www.reedbeta.com/blog/understanding-bcn-texture-compression-formats/) (Nathan Reed, 2012). What BC1 to BC7 store and which one to pick for color, normals and masks, the most common texture step in a pipeline.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Section 1.7 Tools and the Asset Pipeline; Ch. 7 Resources and the File System). The asset conditioning pipeline in a shipped engine, and how the runtime resource manager consumes what it produces.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/asset-pipeline

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
