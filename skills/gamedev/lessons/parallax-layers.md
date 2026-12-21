# Parallax layers

Also called: parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion, multi-layer scrolling, parallax background, infinite scrolling background, camera-relative scrolling.

Create depth by scrolling distant scenery more slowly. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/parallax-layers/

## Symptoms

- Background looks flat
- Scrolling backdrop jumps at the seam

## Use it when

Use for side-scrolling backgrounds with distinct depth planes.

## Not when

Don't add parallax to a game with a fixed single screen, or to a 3D game with a perspective camera, where real depth already makes distant things move less. Keep it to about three to five layers: each full-screen layer adds overdraw, which matters on mobile and the web. Skip it where the background has to line up with gameplay, such as platforms or collision drawn in the art.

## Targets and checks

Move the camera a known distance (for example 1,000 px) in a test and assert each layer moved distance × its factor; print the offsets. Scroll past the wrap point of every strip by ten times its width and screenshot the wrap points to check there is no gap. Run at 30 and 144 fps with a smoothed camera follow, and check the layer offsets use this frame's camera position (no one-frame lag). Test a 21:9 window to make sure enough copies are drawn to cover the width. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Position each repeating strip at −cameraX × factor in screen space. Wrap by its drawn width and draw enough neighboring copies to cover the viewport.

- **Unity:** Update background offsets in LateUpdate after the camera moves.
- **Unreal:** Move background planes from the camera displacement or offset UVs in a material.
- **Godot:** Assign one Parallax2D per depth plane and set scroll_scale and repeat_size.

## Traps

Applying camera motion twice by moving both the parent and the child by the full offset.

## In VR

For nearby scenery use real depth so both eyes and head movement agree.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [2D parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) (Godot contributors, Scroll scale and repeat size). Connect relative motion with seamless repetition.
- [Motion Parallax as an Independent Cue for Depth Perception](https://doi.org/10.1068/p080125) (Brian Rogers, Maureen Graham, 1979, Experiments 1 & 2). Classic vision study proving relative layer velocity alone generates a strong perception of 3D depth.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Atmospheric Perspective). Shows how combining slower motion with reduced contrast and cooler haze separates far parallax planes.
- [Parallax2D](https://docs.godotengine.org/en/stable/classes/class_parallax2d.html) (Godot Engine, stable). Scroll scale, repeat size and how parallax layers follow the camera.
