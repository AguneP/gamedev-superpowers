# Coordinate spaces

Also called: model matrix, local to world, view matrix, socket transform.

Follow one point from a moving hand to a screen marker. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/coordinate-spaces/

## Symptoms

- attached effects drift on turns
- a socket moves twice with its parent

## Do not use it when

Keep an effect parented locally if no world query needs the position.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Transform the local socket point once through its parent. Apply the inverse camera transform before projection. Keep direction vectors free of translation. Test after animation updates.

- **Unity:** Compare TransformPoint with TransformDirection on the hand transform.
- **Unreal:** Read the socket transform in the requested space before attaching effects.
- **Godot:** Use Node3D.to_global for a point and Basis for a direction.

## Traps

A rigged hand can move relative to the body. Use the animated bone or socket transform. For a point on deforming cloth, several bones may contribute through skinning.

## Check that it worked

Rotate the parent 90°, move it 2 m, then move only the camera. Log socket error in world units.

## In VR

Share one world anchor and project it per eye.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
- [Transformations](https://pbr-book.org/4ed/Geometry_and_Transformations/Transformations) (Pharr, Jakob and Humphreys). Check inverse transforms and the distinction between points and vectors.
- [Transform3D](https://docs.godotengine.org/en/stable/classes/class_transform3d.html) (Godot contributors). Compare composing in local and parent coordinates.
