# Single-pass stereo

Also called: single pass instanced, multiview, instanced stereo, OVR_multiview, mobile multiview, stereo instancing, multi-pass stereo, stereo rendering mode, double draw calls VR, SPI, UNITY_VERTEX_OUTPUT_STEREO, render both eyes.

A VR frame has two views, one per eye, and drawing the scene twice doubles every draw call and every state change on the CPU. Single-pass stereo draws both eyes at once: each draw is issued once with two instances (or through a multiview extension), and the vertex shader picks the left or right eye matrix and render-target slice for each. The CPU cost of a frame becomes about the same as a flat game, which is why it is the default on Quest and PSVR2. Shaders and post effects must be written to support it, or they render into one eye only.

**Read first** [Single Pass Instanced rendering](https://docs.unity3d.com/Manual/SinglePassInstancing.html) by Unity. How Unity draws both eyes with one instanced call, and the shader macros custom shaders need.

## When to use it

In every VR title. Multi-pass is a fallback for old hardware or for debugging a shader that is broken in one eye.

## When not to use it

Do not leave multi-pass on as the answer to one-eye shader bugs: switch to it only to confirm the bug is a missing stereo macro, then fix the shader. Do not enable single-pass on hardware or APIs that do not support it. It only cuts CPU and draw cost, so check the CPU render time before switching modes to chase a GPU problem. Do not judge draw calls in the flat editor view; measure in the headset.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use single-pass instanced (multiview) stereo, make every custom shader stereo-aware (use the engine's stereo macros for eye index and matrices), render post-processing into texture arrays per eye, and check every custom effect in both eyes in the headset or with the stereo preview.

- **Unity:** XR Plug-in Management → Stereo Rendering Mode = Single Pass Instanced (Multiview on Android). Custom shaders need UNITY_VERTEX_INPUT_INSTANCE_ID / UNITY_VERTEX_OUTPUT_STEREO and the setup macros; use TEXTURE2D_X for screen textures.
- **Unreal:** Project Settings → Rendering → VR: Instanced Stereo (PC/console) and Mobile Multi-View (Quest). Custom HLSL uses ResolvedView / the stereo view index.
- **Godot:** Multiview is used automatically with OpenXR (Vulkan); custom shaders use VIEW_INDEX and the per-view matrices.

## Symptoms

- CPU render thread doubles in VR
- a custom shader only shows in one eye
- post effect is offset or missing in the right eye
- draw calls twice as high as the flat build

## Mistakes to avoid

A custom shader without the stereo macros: it renders in one eye only or at the wrong depth in the other. Screen-space effects that sample the whole texture instead of their eye's slice. Comparing draw calls in the editor's flat view and assuming the headset matches.

## Check that it worked

Print the active stereo rendering mode at startup (assert Single Pass Instanced or Multiview) and log draw calls and CPU render-thread ms per frame in the headset, then compare with multi-pass on the same scene; expect roughly half the draw calls. Capture both eyes for every custom shader and post effect and assert each eye shows the effect. Put a marker that only the right eye should show in a screen-space effect and check it appears in the right eye and not the left.

## In VR

Quest: Multiview is the default and required for performance. PSVR2: single-pass/instanced stereo through the PS5 XR provider. PC VR: single pass instanced in Unity, Instanced Stereo in Unreal.

## Shipped games

- **The Lab / SteamVR**: Instanced stereo halves API calls, a stencil hidden-area mesh skips pixels you cannot see, and starting submission 2 ms before vsync ('running start') fills GPU bubbles at 90 Hz. [Advanced VR Rendering](https://www.gdcvault.com/play/1021771/Advanced-VR)

## Sources

- [Single Pass Instanced rendering](https://docs.unity3d.com/Manual/SinglePassInstancing.html) (Unity, 2024). How Unity draws both eyes with one instanced call, and the shader macros custom shaders need.
- [OVR_multiview extension](https://registry.khronos.org/OpenGL/extensions/OVR/OVR_multiview.txt) (Khronos Group, 2016). The multiview extension used by mobile VR: one draw renders to several array layers with a per-view matrix.
- [Advanced VR Rendering](https://media.steampowered.com/apps/valve/2015/Alex_Vlachos_Advanced_VR_Rendering_GDC2015.pdf) (Alex Vlachos (Valve), 2015). Instanced stereo rendering and other VR-specific rendering costs, as shipped in Valve's renderer.
- [Turing Multi-View Rendering in VRWorks](https://developer.nvidia.com/blog/turing-multi-view-rendering-vrworks/) (Swaroop Bhonde (NVIDIA), 2018). How one draw renders several views (up to four) with per-view positions; covers canted and wide-FOV headsets.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/single-pass-stereo

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
