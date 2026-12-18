# Cameras and projection

Also called: FOV, orthographic camera, perspective projection, frustum.

Keep tiles the same size or make the road narrow into the distance. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-projection/

## Symptoms

- map tiles shrink in the distance
- matching vertical field of view across cameras

## Do not use it when

Use the existing projection for HUD elements anchored to a visible actor.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Render the same transforms with perspective and orthographic cameras. Expose vertical FOV and orthographic span independently. Preserve aspect ratio on resize.

- **Unity:** Set Camera.fieldOfView or twice orthographicSize for the vertical span.
- **Unreal:** Check CameraComponent projection mode and the FOV axis before matching shots.
- **Godot:** Check Camera3D.keep_aspect when matching fov and size.

## Traps

Walking closer changes the relative size of the two sentries. Zooming from a fixed spot changes their framing together. A matching foreground size can hide a very different background.

## Check that it worked

Measure two equal upright targets at twice the view depth. Expect half the perspective height and equal orthographic heights.

## In VR

Keep headset projections supplied by the runtime. Test lens changes on a monitor.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Projective Camera Models](https://pbr-book.org/4ed/Cameras_and_Film/Projective_Camera_Models) (Pharr, Jakob and Humphreys). Compare the origins and directions of camera rays for both projections.
- [Camera3D](https://docs.godotengine.org/en/stable/classes/class_camera3d.html) (Godot contributors). Try the projection modes and inspect which axis keeps its field of view.
- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
