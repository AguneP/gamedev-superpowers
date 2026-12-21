# Meshlets and mesh shaders

Also called: mesh shader, task shader, amplification shader, meshlet, cone culling, VK_EXT_mesh_shader, DispatchMesh.

Cut meshes into small chunks the GPU can cull and expand like compute work. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mesh-shaders/

## Symptoms

- vertex shading is the bottleneck on dense meshes
- back faces of dense meshes still cost vertex work
- GPU-driven culling is per object and too coarse
- the input assembler limits throughput
- need to generate geometry on the GPU

## Use it when

Use mesh shaders for dense static geometry, GPU-driven renderers and procedural geometry (terrain, hair, particles expanded on the GPU). Keep the classic pipeline for low-poly content, skinned characters where your engine's path is already fast, and any platform that lacks mesh shader support.

## Not when

Skip mesh shaders for low-poly or stylized games, mobile targets without support, and teams without a GPU-driven renderer to plug them into. They do not reduce pixel shading cost, which is the usual bottleneck.

## Targets and checks

Count meshlets tested and culled per test per frame; on a closed mesh roughly a third to half should be cone-culled from any view if meshlets are small. Compare vertex shader invocations (pipeline statistics query) between the classic and mesh path. Profile the task shader pass; it should cost far less than the vertex work it saves. Check the fallback path renders identically. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build meshlets offline with meshoptimizer (meshopt_buildMeshlets, max 64 vertices and 124 triangles, then meshopt_computeMeshletBounds for sphere and normal cone). Store per meshlet: vertex index list, packed 8-bit local triangle indices, bounding sphere, cone apex, axis and cutoff. Task/amplification shader: one thread per meshlet; cull if the sphere is outside the frustum, if it fails the Hi-Z test, or if dot(normalize(center - cameraPos), coneAxis) >= coneCutoff (backfacing cone); compact survivors with a wave/subgroup ballot and dispatch mesh groups for them. Mesh shader: one workgroup per meshlet, 64-128 threads; load and transform vertices, write primitive indices, SetMeshOutputCounts before writes. Fall back to an index-buffer path where mesh shaders are unsupported. Report meshlets tested, culled by each test, and vertices shaded per frame.

- **Unity:** Unity 6 does not expose mesh shaders in its render pipelines. Use GPU instancing and compute culling into Graphics.RenderMeshIndirect, or a native rendering plugin for DX12/Vulkan mesh shaders.
- **Unreal:** Nanite uses mesh shaders for hardware-rasterized clusters where supported (DX12 SM6.6+ and Vulkan with the extension); there is no general mesh shader material path for regular meshes.
- **Godot:** Godot 4.4 does not support mesh shaders. Godot's RenderingDevice compute can cull meshlets and write indirect draw arguments as an alternative.

## Traps

Meshlets that are too big, so the normal cones are wide and almost never cull, or too small, so per-meshlet overhead dominates. Building meshlets in index order instead of by adjacency, which duplicates vertices across meshlets. Writing outputs before calling SetMeshOutputCounts. Shipping without a fallback on hardware or drivers that lack mesh shaders. Expecting a speedup on low-poly scenes that were never vertex-bound.

## In VR

Mesh shaders help VR scenes that are vertex-bound; cull meshlets against the union of both eye frustums, or use multiview with per-view culling in the task shader.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Introduction to Turing Mesh Shaders](https://developer.nvidia.com/blog/introduction-turing-mesh-shaders/) (Christoph Kubisch (NVIDIA), 2018). The introduction of mesh and task shaders: meshlets of up to 64 vertices and 126 primitives, cone culling in the task shader, and why the classic pipeline wastes work.
- [Mesh Shader (DirectX-Specs)](https://microsoft.github.io/DirectX-Specs/d3d/MeshShader.html) (Microsoft, 2020). The DirectX 12 specification: amplification and mesh shader stages, output limits (256 vertices and primitives), payloads and SetMeshOutputCounts.
- [Mesh shaders on AMD RDNA graphics cards](https://gpuopen.com/learn/mesh_shaders/mesh_shaders-index/) (AMD GPUOpen, 2024). How mesh shaders map to RDNA hardware, with measured guidance on meshlet sizes and workgroup sizes.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine, 2025). meshopt_buildMeshlets and meshopt_computeMeshletBounds: the standard open-source meshlet builder and cone computation.
- [Mesh Shading for Vulkan](https://www.khronos.org/blog/mesh-shading-for-vulkan) (Khronos Group, 2022). The cross-vendor VK_EXT_mesh_shader extension and how it differs from the NVIDIA-only version.
- [Advanced API Performance: Mesh Shaders](https://developer.nvidia.com/blog/advanced-api-performance-mesh-shaders/) (NVIDIA, 2021). Short do and don't list for mesh shader performance: meshlet sizes, output counts and when the classic pipeline is faster.

Shipped games:

- **Alan Wake 2**: Meshes are split into small groups of triangles called meshlets, and the GPU skips each group that is hidden. Anything in the scene can hide anything else, with precision down to a single pixel. [How Northlight Makes Alan Wake 2 Shine](https://www.remedygames.com/article/how-northlight-makes-alan-wake-2-shine)
