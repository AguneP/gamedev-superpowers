# Motion blur

Also called: motion blur, velocity buffer, motion vectors, shutter angle, per-object motion blur, camera motion blur, TileMax, NeighborMax, reconstruction filter.

Smear each pixel along its motion, past the object's own edge. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/motion-blur/

## Symptoms

- motion blur stops at the edge of moving objects
- the whole screen smears for one frame after a camera cut
- characters blur when they walk on the spot
- spinning wheels look like strobing spokes
- the weapon or HUD is blurred

## Use it when

Use camera and object motion blur in games running at 30 fps or below and in racing games, where speed must read on screen. Use per-object blur for fast spinning things (wheels, rotors, sword swings). Lower it or turn it off at 120 fps and above, where the display already shows smooth motion, and in competitive shooters.

## Not when

Turn it off by default at high frame rates and in competitive games, and always provide an off switch: a sizeable share of players dislike it. Do not use it to cover a frame rate problem; it does not reduce input latency.

## Targets and checks

Spin an object in front of a static background and check the blur extends past its silhouette onto the background. Walk a character on the spot and check the body does not blur while the limbs do. Cut the camera and check no frame shows a full-screen smear. Read the velocity buffer in a capture: a static scene must be zero everywhere. Time TileMax, NeighborMax and reconstruction; at 1080p the total should stay under about 1 ms on console-class hardware. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write per-pixel screen velocity (current minus previous projected position, in pixels) for all opaque geometry, using last frame's view-projection and last frame's object transforms; skinned and animated objects need their previous positions too. Scale velocity by shutter angle / 360. TileMax pass: max-magnitude velocity per K x K tile (K = max blur radius, 16-20 px at 1080p). NeighborMax pass: max over the 3 x 3 tile neighborhood. Reconstruction: if NeighborMax is under 0.5 px output the color unchanged; otherwise take 15-25 jittered samples along NeighborMax, weighting each with McGuire's cone/cylinder terms and a soft depth comparison (foreground over background). Clamp blur length to K. Run before bloom and tone mapping, after TAA. Exclude first-person weapons and the UI. Expose shutter angle, max length and an off switch.

- **Unity:** URP Motion Blur override: Mode Camera Only or Camera and Objects (needs motion vectors), Quality, Intensity, Clamp. HDRP Motion Blur: Intensity, Maximum Velocity, Sample Count, and per-camera Camera Rotation/Camera Velocity clamps. Skinned meshes need Skinned Motion Vectors enabled.
- **Unreal:** Post Process Volume > Image Effects > Motion Blur: Amount (0.5 = 180 degree shutter), Max, Per Object Scale, Target FPS. Velocity is written by the base or velocity pass; `r.MotionBlurQuality` sets sample count. Mark weapons with 'Render in Depth Pass' and exclude them via a separate pass or by forcing zero velocity.
- **Godot:** No built-in motion blur in Godot 4.4; implement it as a CompositorEffect reading the motion vector buffer (available when TAA or FSR2 is on, or via the Compositor's needs_motion_vectors).

## Traps

Blurring along each pixel's own velocity only, so moving objects never smear over the background. Computing velocity from the camera only, so animated characters stay sharp. Forgetting previous-frame skinning, so the whole character blurs from the root motion alone. Blurring the first-person weapon and HUD. No cap on length, so a camera cut produces a full-screen smear for one frame: reset previous matrices on cuts.

## In VR

Never use camera motion blur in VR: the head moves the camera, and blur that does not match head motion causes nausea. Per-object blur on very fast props is acceptable but rarely worth the cost.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [A Reconstruction Filter for Plausible Motion Blur](https://casual-effects.com/research/McGuire2012Blur/index.html) (Morgan McGuire, Padraic Hennessy, Michael Bukowski, Brian Osman, 2012). The TileMax and NeighborMax passes and the cone, cylinder and depth weights that let blur spread past an object's silhouette. Paper, code and video.
- [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare) (Jorge Jimenez (Activision), 2014). The Call of Duty refinement of McGuire's filter: better tile dilation, mirrored sampling and how to keep it under a millisecond on console.
- [Motion Blur as a Post-Processing Effect, GPU Gems 3 chapter 27](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-27-motion-blur-post-processing-effect) (Gilberto Rosado (Rainbow Studios), 2007). Camera-only motion blur reconstructed from the depth buffer and the previous view-projection matrix: the simplest version, and where it breaks.
- [Motion Blur in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-blur-in-unreal-engine) (Epic Games, 2025). Amount (shutter fraction), Max and Per Object Scale, and the velocity pass that skinned meshes must write.
- [Motion Blur Volume Override reference for URP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/Post-Processing-Motion-Blur.html) (Unity Technologies, 2025). Camera-only and camera-and-objects modes, quality, intensity and clamp in URP.

Shipped games:

- **Call of Duty: Advanced Warfare**: Each effect got its own small slice of the frame. On Xbox One, bloom cost 0.35 ms, motion blur 0.52 ms while running, and depth of field 1.27 ms in a portrait shot. Bloom used a 13-tap downsample and a 9-tap upsample, one mip level at a time, so it stopped pulsing. [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare)
