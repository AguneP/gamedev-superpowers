# Texel density

Also called: texel density, pixels per meter, px/m, texture budget, checker texture.

The same number of texture pixels per meter on every surface. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/texel-density/

## Symptoms

- one prop sharp, the next one blurry
- texture memory over budget
- checker squares differ in size

## Use it when

On every 3D project with more than a handful of textured assets, from the first prop. It matters most where props sit next to each other (interiors, kitbashed environments) and on memory-tight platforms.

## Not when

Do not force one density on stylized art with painted textures meant to look soft, or on hero assets the camera frames in close-ups; give those a documented exception instead.

## Targets and checks

Run a script over every mesh in a level that computes px/m from UV area and world area and lists those outside ±25% of the target. In the game camera, assign a checker material and screenshot common viewpoints: squares on neighboring props should match in size within a factor of about 1.5. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Choose a target texel density per asset class (for example 512 px/m for props near the player, 256 px/m for large or distant surfaces) based on camera distance and screen resolution. Scale UV islands to the target and choose each texture's size as the power of two that the UV area needs at that density. Validate with a checker material in the game camera and with a script that reports px/m per mesh and flags outliers beyond ±25%.

- **Unity:** In URP and HDRP open Window > Analysis > Rendering Debugger and set Rendering > Mipmap Streaming > Debug View to Mip Ratio, which colors surfaces by the pixel density of their textures. Check the UVs themselves with a checker material on all renderers in a debug scene, and sizes in the Memory Profiler.
- **Unreal:** View Mode > Optimization Viewmodes > Required Texture Resolution compares the loaded texture with what the screen needs. Nanite meshes are not colored in this view (bug UE-98067), so use a checker material for them.
- **Godot:** Assign a checker StandardMaterial3D with UV1 triplanar off to all meshes in a debug override and compare square sizes from the game camera.

## Traps

Giving every prop the same texture size regardless of how big it is. Scaling a mesh in the level after UVs were made, which silently changes its density. Spending density on surfaces the player never sees up close (rooftops, undersides). Measuring density but ignoring mip levels, which decide what is actually sampled at gameplay distance.

## In VR

Headsets show surfaces close up at high pixel density per degree, so near-field objects (hands, tools, cockpit) need higher density than the rest; save it on distant surfaces.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Texels Per Meter](https://cryengine.com/docs/static/engines/cryengine-5/categories/23756816/pages/52199429) (Crytek, CRYENGINE 5 docs). A studio target for texel density and how it was applied across assets.
- [Texel Density](https://learn.foundry.com/modo/content/help/pages/uving/texel_density.html) (Foundry (Modo), docs). Measuring and setting pixels per unit on UV islands.
- [UVs](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) (Blender, manual). UV layout tools used to scale islands to a target density.
- [UDIMs](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/workflows/udims.html) (Blender, manual). How large assets spread one density across several texture tiles.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 6, Texturing). Texture sampling and mipmapping, which decide what density actually reaches the screen.
