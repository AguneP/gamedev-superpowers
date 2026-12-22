# Quake II: from surface cache to GPU lightmaps

Also called: Quake II, lightmap atlas, multitexture, glTexSubImage2D, texture chains, dynamic lightmap.

Stop baking wall and light into one picture; let the card multiply two. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/quake2-hardware-lightmaps/

## Symptoms

- Frame rate drops when a light flickers
- A muzzle flash stalls the frame
- A glow stays on the wall after the light is gone
- Too many draw calls in a baked level
- Seams or bleeding between lightmapped walls

## Use it when

Keep surface color and baked light as separate textures whenever the hardware can sample both in one pass. It saves memory and lets one tiling texture serve many differently lit walls.

## Not when

Do not rebuild lightmaps on the CPU in a current engine when a real-time light in the shader gives the effect. The technique answers hardware that could only combine textures.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Lightmap texel size: memory, upload cost and shadow sharpness
- Atlas size: fewer binds against larger partial updates
- Draw sorting: state changes per frame
- Number of animated light styles: patches rebuilt each frame
- Real-time lights in the shader instead of rebuilt maps
- Padding: bleeding between patches

## Targets and checks

Compare the one-pass result with a two-pass multiply pixel by pixel. Switch a light off and on and check the patch returns exactly. Fire many lights at once and watch upload bytes and frame time.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Draw baked surfaces as albedo sampled with the tiling UVs times lightmap sampled with a second, unique UV set, in one pass. At load, pack the lightmap patches into atlases with a skyline allocator and padding, and sort draws by atlas and then by albedo. For lights that change, keep the baked layers in CPU memory, rebuild only the patches whose light value differs from the cached one or that a moving light touches, and upload just those rectangles. Update switched lights in place; send per-frame lights to a separate scratch atlas so the baked patch stays intact, and start a new batch when it fills. Count uploaded bytes and draws per frame.

- **Unity:** Bake with the Lightmapper on objects marked Contribute GI; keep moving lights real time and leave the baked textures alone.
- **Unreal:** Set lights to Static for baked lightmaps and use Movable lights for effects. Do not rewrite baked lightmaps at run time.
- **Godot:** Bake with LightmapGI and add OmniLight3D nodes for moving effects.

## In VR

Baked lightmaps suit headsets well. Check that lightmap texel size does not shimmer when the head moves close to a wall.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [gl_rsurf.c](https://github.com/id-Software/Quake-2/blob/master/ref_gl/gl_rsurf.c) (id Software, 1997, GL_RenderLightmappedPoly, R_BlendLightmaps and LM_AllocBlock). Both draw paths, the atlas packer and how changed lightmaps are uploaded.
- [gl_light.c](https://github.com/id-Software/Quake-2/blob/master/ref_gl/gl_light.c) (id Software, 1997, R_BuildLightMap and R_AddDynamicLights). The CPU work that remains for moving and animated lights.
- [Quake 2 Source Code Review: OpenGL renderer](https://fabiensanglard.net/quake2/quake2_opengl_renderer.php) (Fabien Sanglard, Lightmap management). Pictures of the atlases and the difference from the software renderer.
- [r_surf.c](https://github.com/id-Software/Quake-2/blob/master/ref_soft/r_surf.c) (id Software, 1997, D_CacheSurface). The surface cache that the software renderer kept.
- [Quake II](https://en.wikipedia.org/wiki/Quake_II) (Wikipedia contributors, Release and technology). Release date and native OpenGL support.
