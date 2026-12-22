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

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of layers and the scroll factor of each
- Contrast, saturation and detail by depth
- Vertical parallax and where layers end
- Pixel snapping of each layer
- Repetition length of each tiled layer
- Overdraw cost of full-screen transparent layers

## Shipping bar

What a shipped version does that a first working version leaves out: Shovel Knight scrolls 5 to 6 background layers on average, more than an NES could without tricks, and the team found it made the play layer easier to read. It draws at a virtual 400x240 with every art pixel 4.5 pixels wide at 1080p, and keeps a large boss against black or very dark background.

Signs of the first-try version, to look for in a render or a run:
- One flat background, or layers that all move at nearly the same speed
- Background detail and contrast compete with the player and hazards
- A large boss is lost against a busy backdrop
- Layers drift between pixels of different sizes from the sprites

From [Breaking the NES for Shovel Knight](https://www.gamedeveloper.com/design/breaking-the-nes-for-shovel-knight).

## Targets and checks

Move the camera a known distance (for example 1,000 px) in a test and assert each layer moved distance × its factor; print the offsets. Scroll past the wrap point of every strip by ten times its width and screenshot the wrap points to check there is no gap. Run at 30 and 144 fps with a smoothed camera follow, and check the layer offsets use this frame's camera position (no one-frame lag). Test a 21:9 window to make sure enough copies are drawn to cover the width. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Give each depth plane a factor and place its repeating strip at -cameraX * factor in screen space, using this frame's final camera position. Starting values: sky 0.1, clouds 0.2 to 0.3, hills 0.5, forest 0.7, ground and everything the player touches 1.0, foreground 1.2 or more. Use a smaller factor or none for vertical movement, so the horizon stays put. Wrap by the drawn width and draw enough copies to cover the widest window.

- **Unity:** Update background offsets in LateUpdate after the camera moves.
- **Unreal:** Move background planes from the camera displacement or offset UVs in a material.
- **Godot:** Assign one Parallax2D per depth plane and set scroll_scale and repeat_size, plus repeat_times when the camera zooms out or the window is wide.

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
- [Breaking the NES for Shovel Knight](https://www.gamedeveloper.com/design/breaking-the-nes-for-shovel-knight) (David D'Angelo (Yacht Club Games), 2014). A shipped game's choice of 5 to 6 background layers, made partly to keep the play layer readable.

Shipped games:

- **Shovel Knight**: Break the rule on purpose: an average of five to six background layers. The depth made the gameplay layer easier to read and gave the 3DS version's stereoscopic screen more to show. [Breaking the NES for Shovel Knight](https://www.gamedeveloper.com/design/breaking-the-nes-for-shovel-knight)
