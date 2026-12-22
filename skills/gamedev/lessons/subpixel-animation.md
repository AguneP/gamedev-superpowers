# Sub-pixel animation

Also called: sub-pixel animation, pixel snapping, anti-aliasing, pixel perfect camera.

Move less than one pixel by changing colors instead of positions. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/subpixel-animation/

## Symptoms

- slow sprite motion hops
- pixel art shimmers while camera moves
- idle animation looks jerky

## Use it when

For idle breathing, floating objects, slow mechanical parts and parallax that must move slower than one pixel per frame at the native resolution. Skip it for fast motion, where a 1-pixel step per frame is already smooth.

## Not when

Do not use sub-pixel tricks on fast motion or high-resolution art, where they cost colors and time for no visible gain. Do not use them where the background behind the edge changes; keep the motion inside the sprite there (a chest, a wheel, a wave against its own colors).

## Targets and checks

Record the sprite at native resolution over one second and count how many frames the edge pixels change; it should be several times the whole-pixel moves. Scan each frame and assert every blend color appears only on pixels adjacent to the shape's edge. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For slow motions under about 1 px per frame on low-resolution art, animate edge colors instead of positions: compute coverage of the moving edge per pixel and map it to a ramp of N blend colors between shape and background (N = 1–3). Keep sprite and camera positions on whole pixels at the art's resolution (pixel-perfect camera), and keep sub-pixel motion inside the sprite frames. Verify that no blend color appears outside edge pixels.

- **Unity:** Use URP's Pixel Perfect Camera with Grid Snapping = Upscale Render Texture so positions snap to the art grid; author sub-pixel motion inside the sprite frames.
- **Unreal:** Snap Paper2D sprite and camera positions to the art pixel size in code each tick before rendering; keep texture filtering Nearest.
- **Godot:** Enable Snap 2D Transforms to Pixel in the project's rendering settings (not together with Snap 2D Vertices to Pixel, which makes motion less smooth), and use a viewport at the art's native resolution.

## Traps

Rendering the whole sprite at fractional positions with bilinear filtering, which blurs it instead of shifting an edge. Using blend colors that are not in the palette. Blending against a background the sprite will not always be in front of. Letting the camera sit at fractional pixel positions, which shimmers every edge at once.

## In VR

Pixel art shown on panels in VR is resampled by the lens distortion anyway; author sub-pixel motion in the art and let the panel filter it.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Game Development: Pixel Art Sub-Pixel Animation](https://tinywarriorgames.com/2019/01/04/game-development-pixel-art-sub-pixel-animation/) (Tiny Warrior Games, 2019). Shows the same small motion with and without in-between pixels, step by step.
- [Pixel Perfect Camera component reference for URP](https://docs.unity3d.com/Manual/urp/2d-pixelperfect-ref.html) (Unity, manual). Why positions must snap to the art grid, and how the camera does it.
- [Pixelblog catalogue](https://www.slynyrd.com/pixelblog-catalogue) (Raymond Schlitter (Slynyrd), ongoing). Tutorials on pixel-art animation, including anti-aliasing and small-scale motion.
- [Pixel Art Tutorials](https://lospec.com/pixel-art-tutorials) (Lospec, ongoing). Collected tutorials on anti-aliasing and sub-pixel animation.
- [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) (Godot Engine, stable). Pixel snapping and native-resolution viewports for pixel art.
