# Pixels a headset never shows

Also called: hidden area mesh, visibility mask, occlusion mesh, stencil mask, radial density masking, adaptive quality, dynamic resolution, GPU timer.

Mask what the lenses hide, thin out what they blur, and lower quality before a frame is late. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/vr-stereo-tricks/

## Symptoms

- VR game drops frames when the player leans into something
- VR frame time varies a lot between scenes and headsets
- VR GPU bound on pixel shading
- Text gets blurry when dynamic resolution kicks in

## Use it when

Turn on the hidden-area mesh in every VR game. Add adaptive quality when content or players can change the load. Try radial density masking when the pixel shader is the bottleneck and the platform offers no foveation.

## Not when

Do not mask the spectator view or a recording with the same mesh. Do not switch off shadows or specular highlights on the fly to save time, which players see at once. Do not let the interface render at the scaled resolution if the platform offers a separate layer for it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Hidden-area mask: pixels outside the lens
- Resolution scale: every shaded pixel, and text sharpness
- MSAA level: edge quality and memory
- Density mask or foveation: shading at the edge of view
- Shader and lighting cost: what none of these reduce per pixel
- Draw calls and CPU time: a CPU-bound frame gets nothing from fewer pixels

## Shipping bar

What a shipped version does that a first working version leaves out: The hidden-area mesh is drawn, quality follows measured GPU time with headroom left for the runtime, and reprojection is only the safety net.

Signs of the first-try version, to look for in a render or a run:
- Corners of the eye texture are fully shaded in a capture
- One fixed resolution for every GPU
- Quality that climbs and falls every other frame
- Frame rate held by reprojection during ordinary play

Measured cost: Vlachos reported 17% fewer shaded pixels from the stencil mesh at 1512 x 1680 per eye, 5 to 15% saved by density masking in Aperture Robot Repair, and a 90% high threshold leaving about 1 ms of each 90 Hz frame idle for other processes.

From [Advanced VR Rendering Performance (slides)](https://cdn.cloudflare.steamstatic.com/apps/valve/2016/Alex_Vlachos_Advanced_VR_Rendering_Performance_GDC2016.pdf).

## Targets and checks

Show the mask in a debug color and compare shaded pixel counts with it on and off. Drive a synthetic load up and down and plot the level against GPU time: it should fall within a frame or two of a spike, climb slowly and not oscillate at a steady load. Read the smallest in-game text at the lowest level. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

1) Hidden area: take the mesh from the runtime (xrGetVisibilityMaskKHR or the engine's occlusion mesh option), draw it first for each eye to stencil or near depth, and make full-screen passes respect it or use the same mesh. 2) Adaptive quality: a table of levels, each a pair of MSAA and resolution scale, with a default in the middle and a floor where text is still readable. Read GPU frame time from the XR runtime. Above 90% of the frame interval, drop two levels; above 85% with a linear extrapolation over 90%, drop two; below 70% for three frames, raise one; wait two frames after any change. Change the viewport inside a target allocated at the largest size, never reallocate during play. 3) Only if pixel shading still dominates and no foveation is available, mask 2 x 2 blocks in a checker pattern outside a radius and reconstruct. Log level, GPU time and missed frames.

- **Unity:** XRSettings.useOcclusionMesh is on by default; keep it. Scale with XRSettings.renderViewportScale or eyeTextureResolutionScale; renderViewportScale does not support deferred rendering.
- **Unreal:** Turn on Instanced Stereo, and use image-based variable rate shading with vr.VRS.HMDFixedFoveationLevel where the hardware supports it.
- **Godot:** Add an OpenXRVisibilityMask node under the XR camera, and use the xr/openxr/foveation_level and foveation_dynamic project settings where supported.

## Traps

Testing on one headset and assuming its mask and resolution. Letting a full-screen pass ignore the stencil and shade the corners anyway. Timing only the game's own draws and missing the runtime's distortion and overlays. Relying on reprojection to hold the frame rate.

## In VR

This lesson is VR only. Check every step in the headset: a wrong mask shows as black edges when the eye moves, and a ladder that changes too often shows as pulsing sharpness.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Advanced VR Rendering (slides)](https://cdn.cloudflare.steamstatic.com/apps/valve/2015/Alex_Vlachos_Advanced_VR_Rendering_GDC2015.pdf) (Alex Vlachos, 2015, Stencil mesh slides). The hidden-area mesh with pixel counts before and after.
- [Advanced VR Rendering Performance (slides)](https://cdn.cloudflare.steamstatic.com/apps/valve/2016/Alex_Vlachos_Advanced_VR_Rendering_Performance_GDC2016.pdf) (Alex Vlachos, 2016, Radial density masking and adaptive quality). The mask pattern, the quality ladder and the rules that move along it.
- [IVRSystem::GetHiddenAreaMesh](https://github.com/ValveSoftware/openvr/wiki/IVRSystem::GetHiddenAreaMesh) (Valve, Description). How the runtime hands the mesh to a game and where to draw it.
- [The OpenXR Specification: XR_KHR_visibility_mask](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html) (Khronos, XR_KHR_visibility_mask). The portable way to ask for the mask and to hear that it changed.
- [XRSettings.useOcclusionMesh](https://docs.unity3d.com/ScriptReference/XR.XRSettings-useOcclusionMesh.html) (Unity, Description). The switch in Unity and why some effects need it off.
- [OpenXRVisibilityMask](https://docs.godotengine.org/en/stable/classes/class_openxrvisibilitymask.html) (Godot Engine contributors, Description). The same mask as a node in Godot.
- [XR Performance Features in Unreal Engine](https://docs.unrealengine.com/5.0/en-US/xr-performance-features-in-unreal-engine/) (Epic Games, Variable rate shading and instanced stereo). Unreal's fixed foveation settings and their limits.

Shipped games:

- **The Lab / Aperture Robot Repair**: Fixed foveated rendering, radial density masking, adaptive quality and reprojection keep a VR app at 90 fps across a range of GPUs. [Advanced VR Rendering Performance](https://www.gdcvault.com/play/1023522/Advanced-VR-)
- **The Lab / SteamVR**: Instanced stereo halves API calls, a stencil hidden-area mesh skips pixels you cannot see, and starting submission 2 ms before vsync ('running start') fills GPU bubbles at 90 Hz. [Advanced VR Rendering](https://www.gdcvault.com/play/1021771/Advanced-VR)
