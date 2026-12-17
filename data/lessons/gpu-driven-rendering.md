## Why CPU draw-call loops starve modern GPUs

In a traditional renderer, the CPU loops over every visible object, tests its bounding box against the camera frustum, binds its vertex buffer and material descriptors, and records a draw call (`vkCmdDrawIndexed` / `DrawIndexedInstanced`).

Look at the frame-budget math on a modern desktop PC targeting `60 fps` (`16.67 ms`) or `120 fps` (`8.33 ms`):

- Recording one indexed draw call + state validation on DX12/Vulkan still costs **`1.5–4.0 µs`** of CPU time (and `10–30 µs` on DX11/OpenGL).
- A dense open-world city or forest easily contains **`15,000–50,000` renderable instances**.
- Submitting `15,000` individual draws burns **`22–60 ms` on the CPU render thread** before the GPU even finishes frame `N`. Meanwhile, a 30 TFLOPS GPU capable of rasterizing `5+ billion triangles/sec` sits 70% idle waiting for command buffers.
- Worse, traditional CPU hardware occlusion queries (`BeginQuery` / `GetQueryObject`) require a GPU→CPU readback that stalls the pipeline or lags **2–3 frames behind**, causing walls and props to visibly pop in during fast camera turns.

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
> With **Reverse-Z** (near plane = `1.0`, far plane = `0.0`, `GL_GREATER` depth test), every Hi-Z mip takes the **`min()`** of its 2×2 child texels (the *farthest* depth in that screen tile). An object whose *closest* projected bounding-box depth `maxZ` is strictly less than the Hi-Z texel `hizMinZ` is **100% mathematically guaranteed** to be hidden behind nearer geometry.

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

layout(binding = 4) uniform sampler2D hizPyramid; // Reverse-Z min-depth mip chain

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

    // NDC [-1, 1] -> UV [0, 1]
    vec4 ndc = vec4(
        minx.x / minx.y * pc.P00,
        miny.x / miny.y * pc.P11,
        maxx.x / maxx.y * pc.P00,
        maxy.x / maxy.y * pc.P11
    );
    aabbUV = clamp(ndc * 0.5 + 0.5, 0.0, 1.0);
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

## Real hardware numbers: where the speedup comes from

Packing `InstanceData` to **`32 bytes`** (half a 64-byte cache line) makes culling purely bandwidth-bound and absurdly fast:

| Scene scale | CPU draw loop (DX12/Vulkan) | GPU compute cull + 1 indirect draw | GPU cull VRAM traffic |
| --- | --- | --- | --- |
| `500` draws | `~0.8 ms` CPU | `~0.03 ms` GPU (barrier overhead dominates) | `16 KB` |
| `10,000` draws | `~18–35 ms` CPU | `~0.06 ms` GPU + `0.02 ms` CPU | `320 KB` |
| `100,000` draws | Unplayable (`>150 ms`) | `~0.20 ms` GPU + `0.02 ms` CPU | `3.2 MB` (~8 µs at 400 GB/s) |

Notice the **subgroup compaction** trick at the bottom of the shader: without `subgroupBallot`, `100,000` surviving threads hammering a single `atomicAdd(drawCount, 1)` serialize inside the GPU's L2 atomic unit and can triple cull time. Performing one `atomicAdd` per wave/subgroup cuts global atomic contention by **`32×–64×`**.

Scaling even further (Unreal Nanite, Alan Wake 2, Mesh Shaders): split large meshes into **meshlets** (typically `64` vertices and `64–126` triangles each) and run the exact same frustum + cone-backface + Hi-Z cull per meshlet so a single 200,000-triangle statue occluded behind a pillar drops 98% of its triangles before the vertex shader ever runs.

---

## Common failure modes and when NOT to use GPU-driven rendering

- **Single-phase Hi-Z without re-testing false negatives:** Using only the previous frame's depth buffer causes obvious 1-frame black holes whenever the camera strafes past a wall corner or cuts to a new shot. Always either implement two-phase culling or force-skip Hi-Z on camera cuts (`dot(prevForward, curForward) < 0.9` or teleport).
- **Testing the sphere center depth instead of the nearest point (`-centerV.z - radius`):** Large objects behind a thin pillar appear farther than the pillar at their center while sticking out in front of it, causing premature culling.
- **Material/PSO fragmentation:** `DrawIndexedIndirectCount` executes **one** Pipeline State Object per indirect call. If `10,000` objects use `400` distinct shaders/blend states, you are right back to `400` buckets unless you unify opaque geometry behind an uber-material or a **Visibility Buffer** (write `triangleID + instanceID` in one PSO, then shade materials in fullscreen compute).
- **Forgetting memory barriers between compute and indirect draw:** Reading `OutDraws` and `DrawCounter` in the graphics queue without a `COMPUTE_SHADER → DRAW_INDIRECT` pipeline barrier produces corrupted geometry, zero draws, or random GPU hangs.
- **When NOT to use GPU-driven rendering:** If your game has `< 500` draw calls (most 2D games, stylized indie games, small indoor arenas), a simple CPU frustum cull + instancing is simpler, easier to debug in RenderDoc, and avoids Hi-Z synchronization bubbles. Likewise, skip it on legacy targets (WebGL2 / OpenGL ES 3.0) that lack compute shaders and `DrawIndirectCount`.
