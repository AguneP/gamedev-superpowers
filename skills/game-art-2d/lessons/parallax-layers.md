# Parallax layers

Also called: parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion, multi-layer scrolling, parallax background, infinite scrolling background, camera-relative scrolling.

As a camera travels right, nearby objects slide left quickly while distant mountains barely move. Multiply camera travel by a separate factor for each layer. A factor of zero pins a layer to the screen and one follows the world.

**Read first** [2D parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) by Godot contributors. Connect relative motion with seamless repetition.

## When to use it

Use for side-scrolling backgrounds with distinct depth planes.

## When not to use it

Don't add parallax to a game with a fixed single screen, or to a 3D game with a perspective camera, where real depth already makes distant things move less. Keep it to about three to five layers: each full-screen layer adds overdraw, which matters on mobile and the web. Skip it where the background has to line up with gameplay, such as platforms or collision drawn in the art.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Position each repeating strip at −cameraX × factor in screen space. Wrap by its drawn width and draw enough neighboring copies to cover the viewport.

- **Unity:** Update background offsets in LateUpdate after the camera moves.
- **Unreal:** Move background planes from the camera displacement or offset UVs in a material.
- **Godot:** Assign one Parallax2D per depth plane and set scroll_scale and repeat_size.

## Symptoms

- Background looks flat
- Scrolling backdrop jumps at the seam

## Mistakes to avoid

Applying camera motion twice by moving both the parent and the child by the full offset.

## Check that it worked

Move the camera a known distance (for example 1,000 px) in a test and assert each layer moved distance × its factor; print the offsets. Scroll past the wrap point of every strip by ten times its width and screenshot the wrap points to check there is no gap. Run at 30 and 144 fps with a smoothed camera follow, and check the layer offsets use this frame's camera position (no one-frame lag). Test a 21:9 window to make sure enough copies are drawn to cover the width.

## In VR

For nearby scenery use real depth so both eyes and head movement agree.

## Sources

- [2D parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) (Godot contributors, Scroll scale and repeat size). Connect relative motion with seamless repetition.
- [Motion Parallax as an Independent Cue for Depth Perception](https://doi.org/10.1068/p080125) (Brian Rogers, Maureen Graham, 1979, Experiments 1 & 2). Classic vision study proving relative layer velocity alone generates a strong perception of 3D depth.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Atmospheric Perspective). Shows how combining slower motion with reduced contrast and cooler haze separates far parallax planes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/parallax-layers

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
