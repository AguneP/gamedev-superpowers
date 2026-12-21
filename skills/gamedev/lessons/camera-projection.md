# Cameras and projection

Also called: FOV, orthographic camera, perspective projection, frustum.

Keep tiles the same size or make the road narrow into the distance. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-projection/

## Symptoms

- map tiles shrink in the distance
- matching vertical field of view across cameras

## Not when

Use the existing projection for HUD elements anchored to a visible actor.

## Targets and checks

Measure two equal upright targets at twice the view depth. Expect half the perspective height and equal orthographic heights. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Render the same transforms with perspective and orthographic cameras. Expose vertical FOV and orthographic span independently. Preserve aspect ratio on resize.

- **Unity:** Set Camera.fieldOfView or twice orthographicSize for the vertical span.
- **Unreal:** Check CameraComponent projection mode and the FOV axis before matching shots.
- **Godot:** Check Camera3D.keep_aspect when matching fov and size.

## Traps

Walking closer changes the relative size of the two sentries. Zooming from a fixed spot changes their framing together. A matching foreground size can hide a very different background.

## In VR

Keep headset projections supplied by the runtime. Test lens changes on a monitor.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Projective Camera Models](https://pbr-book.org/4ed/Cameras_and_Film/Projective_Camera_Models) (Pharr, Jakob and Humphreys). Compare the origins and directions of camera rays for both projections.
- [Camera3D](https://docs.godotengine.org/en/stable/classes/class_camera3d.html) (Godot contributors). Try the projection modes and inspect which axis keeps its field of view.
- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
