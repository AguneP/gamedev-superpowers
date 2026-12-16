# Reprojection and missed frames

A VR headset has to show a new image on every refresh, 72 to 120 times a second. When the game misses that deadline, showing the previous image again makes the whole world jump with your head, and that judder is one of the fastest ways to make people sick. Reprojection takes the last finished image and warps it to the newest head pose just before scan-out. Rotation-only warps (timewarp) fix head turns but leave moving objects and positional motion stuttering, and the edges of the warped image have nothing to show. Motion-vector warps (Meta's ASW and AppSW, SteamVR Motion Smoothing, PSVR2 reprojection) also extrapolate moving objects, at the cost of warping artifacts.

## When to use it

Always: every VR title runs on top of the compositor's reprojection. Design for it: keep CPU and GPU under budget, submit depth so positional warps work, and use the platform's deliberate half-rate mode (Application SpaceWarp, PSVR2 60→120 reprojection) when a scene cannot hit full rate.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Treat reprojection as a safety net, not a frame rate: budget every frame to finish under the display refresh (11.1 ms at 90 Hz, 8.3 ms at 120 Hz) with ~1 ms spare, submit the predicted head pose and depth (and motion vectors where the platform supports it) with every frame, and track missed and reprojected frames in your performance capture. If the game cannot hold the rate, drop to a half-rate mode the platform reprojects deliberately (e.g. 60→120 Hz) rather than missing frames at random.

- **Unity:** XR Plug-in Management + OpenXR/Oculus/PS5 XR provider handles pose prediction and submission. Enable depth submission; on Quest use Application SpaceWarp (URP, motion-vector pass) for deliberate half rate. Profile with the OVR Metrics Tool or the PSVR2 performance HUD, not the editor fps.
- **Unreal:** OpenXR plugin submits depth (vr.EnableDepthLayer / XR depth submission) and predicts poses. Quest: enable Application SpaceWarp in the MetaXR plugin. Use `stat unit` / `stat gpu` and the headset's frame-timing tools for missed frames.
- **Godot:** OpenXR handles prediction and submission; enable 'Submit Depth Buffer' in the OpenXR settings. Use the runtime's tools (OVR Metrics, SteamVR frame timing) to see reprojected frames.

## Symptoms

- the world judders when I turn my head
- moving objects stutter in the headset but the PC fps counter looks fine
- black or smeared edges at the side of the view during fast turns
- wobbly, warping edges around hands and moving objects

## Mistakes to avoid

Measuring average fps instead of missed frames per minute. Not submitting depth, which leaves positional reprojection off. Locking UI or the camera to the head without going through the compositor's layers, so it judders differently from the world. Animating at a variable rate that fights the warp.

## In VR

Quest: ATW always on, ASW/AppSW for half rate (36→72, 45→90). PSVR2: 60→120 Hz reprojection is a supported mode; native 90/120 must hold the rate. SteamVR: Motion Smoothing kicks in automatically when frames are missed; the Frame Timing graph shows reprojected frames.

## Shipped games

- **The Lab / Aperture Robot Repair**: Fixed foveated rendering, radial density masking, adaptive quality and reprojection keep a VR app at 90 fps across a range of GPUs. [Advanced VR Rendering Performance](https://www.gdcvault.com/play/1023522/Advanced-VR-)
- **The Lab / SteamVR**: Instanced stereo halves API calls, a stencil hidden-area mesh skips pixels you cannot see, and starting submission 2 ms before vsync ('running start') fills GPU bubbles at 90 Hz. [Advanced VR Rendering](https://www.gdcvault.com/play/1021771/Advanced-VR)

## Sources

- [The Asynchronous Time Warp for Virtual Reality on Consumer Hardware](https://doi.org/10.1145/2993369.2993375) (J.M.P. van Waveren, 2016). The definitive write-up of timewarp: how the compositor re-projects the last frame to the newest head pose, and what it cannot fix.
- [Advanced VR Rendering Performance](https://media.steampowered.com/apps/valve/2016/Alex_Vlachos_Advanced_VR_Rendering_Performance_GDC2016.pdf) (Alex Vlachos (Valve), 2016). Valve's frame-timing model for VR: adaptive quality to avoid missed frames, and reprojection as the fallback.
- [Introducing Application SpaceWarp](https://developers.meta.com/horizon/blog/introducing-application-spacewarp/) (Meta, 2021). Why Quest apps may render at half rate and let the compositor synthesise every other frame from app-supplied motion vectors and depth.
- [Application SpaceWarp (Unity)](https://developers.meta.com/horizon/documentation/unity/unity-asw/) (Meta, 2024). Half-rate rendering with app-supplied motion vectors and depth on Quest: setup, costs and artifacts.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/reprojection
