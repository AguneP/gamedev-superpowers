## Why CPU draw-call loops starve modern GPUs

In a traditional renderer, the CPU loops over every visible object, tests its bounding box against the camera frustum, binds its vertex buffer and material descriptors, and records a draw call (`vkCmdDrawIndexed` / `DrawIndexedInstanced`).

Look at where the time goes:

- Every draw call costs CPU time to cull, record and submit. That time grows with the number of objects in the scene, not with what ends up on screen.
- At 60 fps a frame lasts 16.7 ms. Say culling and recording take 1 µs per object (an example; measure your own): 10,000 objects cost 10 ms, and 50,000 cost 50 ms, before the GPU has drawn anything.
- Meanwhile the GPU can sit idle, waiting for commands it could easily handle.
- Hardware occlusion queries (`BeginQuery` / `GetQueryObject`) don't save the CPU. Their answer has to travel back from the GPU, so it stalls the pipeline or arrives a few frames late, and props pop in when the camera turns fast.

**GPU-driven rendering** flips the architecture: the CPU uploads scene data once and issues **one** indirect draw command. Compute shaders on the GPU perform frustum culling, occlusion culling, LOD selection, and command generation at full memory bandwidth.

---

## The hardware mental model: megabuffers + two-phase Hi-Z culling

To draw thousands of different meshes from a single `vkCmdDrawIndexedIndirectCount` (or DX12 `ExecuteIndirect`), three pieces must line up:

1. **Unified geometry megabuffers.** Concatenate all static mesh vertices into one giant vertex SSBO and all indices into one giant index buffer. Each mesh is just a 16-byte record: `{indexCount, firstIndex, vertexOffset}`.
2. **Bindless / indexed materials.** Pass `gl_DrawID` (or `firstInstance` / `gl_BaseInstance`) into the vertex and fragment shaders so each draw looks up its own transform matrix and material/texture indices from global descriptor arrays — zero descriptor rebinds between meshes.
3. **Two-phase Hierarchical Z-Buffer (Hi-Z) occlusion.** To avoid 1-frame pop-in without ever reading back to the CPU, render in two passes:

```text
  All N Instances (SSBO)
         │
         ▼
  [Phase 1 Compute Cull] ──► Frustum test + test against PREV-FRAME Hi-Z pyramid
         │                    ├─ Visible now      ──► DrawBuffer_Phase1
         │                    └─ Occluded by prev ──► FalseNegativeList (save for Phase 2)
         ▼
  [Phase 1 Indirect Draw] ──► Draw everything that survived Phase 1 into G-Buffer / Depth
         │
         ▼
  [Build Current Hi-Z]    ──► Downsample Depth buffer into conservative min/max mip chain
         │
         ▼
  [Phase 2 Compute Cull] ──► Re-test ONLY FalseNegativeList against CURRENT Hi-Z
         │                    (catches objects newly revealed by camera motion THIS frame!)
         ▼
  [Phase 2 Indirect Draw] ──► Draw newly disoccluded objects (zero 1-frame pop-in!)
         │
         ▼
  [Rebuild Final Hi-Z]    ──► Saved as next frame's Prev-Frame Hi-Z
```

> [!NOTE] Reverse-Z makes Hi-Z math exact and conservative
> With **Reverse-Z** (near plane = `1.0`, far plane = `0.0`, `GL_GREATER` depth test), every Hi-Z mip takes the **`min()`** of its 2×2 child texels (the *farthest* depth in that screen tile). Use a power-of-two pyramid, because a mip of odd size leaves a row out. An object whose *closest* projected bounding-box depth `maxZ` is strictly less than the Hi-Z texel `hizMinZ` is **100% mathematically guaranteed** to be hidden behind nearer geometry.

---

## Complete GLSL compute culling shader (Frustum + Reverse-Z Hi-Z + Indirect Draw)

This Vulkan GLSL 4.60 compute shader culls instances in parallel, projects bounding spheres to screen space, picks the exact Hi-Z mip level covering the sphere's 2×2 footprint, and atomically appends surviving `VkDrawIndexedIndirectCommand` structs.

```glsl
#version 460
#extension GL_KHR_shader_subgroup_ballot : require

layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;

struct InstanceData {
    vec4 sphereBounds;   // xyz = world center, w = world radius
    uint indexCount;
    uint firstIndex;
    int  vertexOffset;
    uint materialAndLod;
};

struct DrawIndexedIndirectCommand {
    uint indexCount;
    uint instanceCount;
    uint firstIndex;
    int  vertexOffset;
    uint firstInstance;
};

layout(std430, binding = 0) readonly  buffer Instances { InstanceData instances[]; };
layout(std430, binding = 1) writeonly buffer OutDraws  { DrawIndexedIndirectCommand draws[]; };
layout(std430, binding = 2) writeonly buffer OutIds    { uint visibleInstanceIds[]; };
layout(std430, binding = 3) buffer DrawCounter         { uint drawCount; };

layout(binding = 4) uniform sampler2D hizPyramid; // Reverse-Z min-depth mip chain. Point sampling, clamp to edge!

layout(push_constant) uniform CullParams {
    mat4 view;
    vec4 frustumPlanes[6]; // Normalized world-space planes, normals pointing inward
    float P00;             // proj[0][0]
    float P11;             // proj[1][1]
    float zNear;           // Positive near-plane distance (Reverse-Z: depth = zNear / -viewZ)
    uint  instanceCount;
    vec2  hizSize;         // Base mip width, height in pixels
} pc;

// Exact screen-space AABB of a view-space sphere (Mara & McGuire 2013).
// Returns false if sphere intersects the near plane (conservatively mark visible).
bool projectSphereToUV(vec3 c, float r, out vec4 aabbUV) {
    if (-c.z - r < pc.zNear) return false;

    vec2 cx = vec2(c.x, -c.z);
    vec2 vx = vec2(sqrt(max(dot(cx, cx) - r * r, 0.0)), r);
    vec2 minx = mat2(vx.x, vx.y, -vx.y, vx.x) * cx;
    vec2 maxx = mat2(vx.x, -vx.y, vx.y, vx.x) * cx;

    vec2 cy = vec2(c.y, -c.z);
    vec2 vy = vec2(sqrt(max(dot(cy, cy) - r * r, 0.0)), r);
    vec2 miny = mat2(vy.x, vy.y, -vy.y, vy.x) * cy;
    vec2 maxy = mat2(vy.x, -vy.y, vy.y, vy.x) * cy;

    // NDC [-1, 1] -> UV [0, 1]. P11 keeps its sign: negative in the usual Vulkan projection (y down).
    // With a y-up projection and a flipped viewport, use 0.5 - 0.5 * y instead.
    vec2 a = vec2(minx.x / minx.y * pc.P00, miny.x / miny.y * pc.P11);
    vec2 b = vec2(maxx.x / maxx.y * pc.P00, maxy.x / maxy.y * pc.P11);
    aabbUV = clamp(vec4(min(a, b), max(a, b)) * 0.5 + 0.5, 0.0, 1.0);
    return true;
}

void main() {
    uint idx = gl_GlobalInvocationID.x;
    bool visible = (idx < pc.instanceCount);
    InstanceData inst;

    if (visible) {
        inst = instances[idx];
        vec3 centerW = inst.sphereBounds.xyz;
        float radius = inst.sphereBounds.w;

        // 1. Six-plane world-space frustum cull.
        for (int i = 0; i < 6; ++i) {
            if (dot(pc.frustumPlanes[i].xyz, centerW) + pc.frustumPlanes[i].w < -radius) {
                visible = false;
                break;
            }
        }

        // 2. Conservative Reverse-Z Hi-Z occlusion test.
        if (visible) {
            vec3 centerV = (pc.view * vec4(centerW, 1.0)).xyz;
            vec4 uv;
            if (projectSphereToUV(centerV, radius, uv)) {
                vec2 sizePx = (uv.zw - uv.xy) * pc.hizSize;
                float mip = ceil(log2(max(max(sizePx.x, sizePx.y), 1.0)));

                // Sample the 4 corners at the mip where the box spans <= 2x2 texels.
                float d00 = textureLod(hizPyramid, uv.xy, mip).r;
                float d10 = textureLod(hizPyramid, vec2(uv.z, uv.y), mip).r;
                float d01 = textureLod(hizPyramid, vec2(uv.x, uv.w), mip).r;
                float d11 = textureLod(hizPyramid, uv.zw, mip).r;
                float hizFarthest = min(min(d00, d10), min(d01, d11));

                // Closest point on the sphere in Reverse-Z (larger Z = closer to camera).
                float sphereNearestZ = pc.zNear / (-centerV.z - radius);
                if (sphereNearestZ < hizFarthest) {
                    visible = false;
                }
            }
        }
    }

    // 3. Subgroup ballot compaction: 1 global atomic per 32/64 threads instead of 64!
    uvec4 ballot = subgroupBallot(visible);
    uint localCount = subgroupBallotBitCount(ballot);
    uint baseSlot = 0;
    if (subgroupElect() && localCount > 0) {
        baseSlot = atomicAdd(drawCount, localCount);
    }
    baseSlot = subgroupBroadcastFirst(baseSlot);

    if (visible) {
        uint slot = baseSlot + subgroupBallotExclusiveBitCount(ballot);
        visibleInstanceIds[slot] = idx;
        draws[slot] = DrawIndexedIndirectCommand(
            inst.indexCount,
            1u,
            inst.firstIndex,
            inst.vertexOffset,
            slot
        );
    }
}
```

---

## Measured numbers: where the speedup comes from

Ubisoft published timings for a stress scene (SIGGRAPH 2015): 250,000 separate moving objects and 1 GB of mesh data on an Xbox One at 1080p.

| Step | First phase | Second phase |
| --- | --- | --- |
| Object culling and LOD | 0.28 ms | 0.26 ms |
| Cluster culling | 0.09 ms | 0.04 ms |
| Draw (G-buffer) | 1.60 ms | under 0.01 ms |
| Depth pyramid | 0.06 ms | |
| **GPU in total** | **2.3 ms** | |
| **CPU in total** | **0.2 ms** on one core | |

The CPU row is the point: a quarter of a million objects for 0.2 ms. In Assassin's Creed Unity itself, the same talk reports 1 to 2 orders of magnitude fewer draw calls, but less than 10% off the GPU's geometry work.

Culling itself is mostly reading memory. At **32 bytes** per instance, 100,000 instances are 3.2 MB per pass, so keep `InstanceData` small.

The **subgroup compaction** at the bottom of the shader matters too. Without `subgroupBallot`, every surviving thread does its own `atomicAdd` on the same counter, and they queue up. With it, each wave of 32 or 64 threads does one.

To go further, split large meshes into **meshlets** (typically 64 vertices and up to 126 triangles each) and run the same frustum and Hi-Z tests per meshlet, plus a cone test for backfaces. A detailed statue half behind a pillar then loses most of its hidden triangles before a vertex shader runs. Unreal's Nanite works on clusters of 128 triangles in the same spirit.

---

## Common failure modes and when NOT to use GPU-driven rendering

- **Single-phase Hi-Z without re-testing false negatives:** Using only the previous frame's depth buffer causes obvious 1-frame black holes whenever the camera strafes past a wall corner or cuts to a new shot. Always either implement two-phase culling or force-skip Hi-Z on camera cuts (`dot(prevForward, curForward) < 0.9` or teleport).
- **Testing the sphere center depth instead of the nearest point (`-centerV.z - radius`):** Large objects behind a thin pillar appear farther than the pillar at their center while sticking out in front of it, causing premature culling.
- **Material/PSO fragmentation:** `DrawIndexedIndirectCount` executes **one** Pipeline State Object per indirect call. If `10,000` objects use `400` distinct shaders/blend states, you are right back to `400` buckets unless you unify opaque geometry behind an uber-material or a **Visibility Buffer** (write `triangleID + instanceID` in one PSO, then shade materials in fullscreen compute).
- **Forgetting memory barriers between compute and indirect draw:** Reading `OutDraws` and `DrawCounter` in the graphics queue without a `COMPUTE_SHADER → DRAW_INDIRECT` pipeline barrier produces corrupted geometry, zero draws, or random GPU hangs.
- **When NOT to use GPU-driven rendering:** If your game has up to a few thousand objects (most 2D games, stylized indie games, small indoor arenas), a simple CPU frustum cull + instancing is simpler, easier to debug in RenderDoc, and avoids Hi-Z synchronization bubbles. Likewise, skip it on legacy targets (WebGL2 / OpenGL ES 3.0) that lack compute shaders and `DrawIndirectCount`.
