# Coordinate spaces

Also called: model matrix, local to world, view matrix, socket transform.

Follow one point from a moving hand to a screen marker. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/coordinate-spaces/

## Symptoms

- attached effects drift on turns
- a socket moves twice with its parent

## Not when

Keep an effect parented locally if no world query needs the position.

## Targets and checks

Rotate the parent 90°, move it 2 m, then move only the camera. Log socket error in world units. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Transform the local socket point once through its parent. Apply the inverse camera transform before projection. Keep direction vectors free of translation. Test after animation updates.

- **Unity:** Compare TransformPoint with TransformDirection on the hand transform.
- **Unreal:** Read the socket transform in the requested space before attaching effects.
- **Godot:** Use Node3D.to_global for a point and Basis for a direction.

## Traps

A rigged hand can move relative to the body. Use the animated bone or socket transform. For a point on deforming cloth, several bones may contribute through skinning.

## In VR

Share one world anchor and project it per eye.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
- [Transformations](https://pbr-book.org/4ed/Geometry_and_Transformations/Transformations) (Pharr, Jakob and Humphreys). Check inverse transforms and the distinction between points and vectors.
- [Transform3D](https://docs.godotengine.org/en/stable/classes/class_transform3d.html) (Godot contributors). Compare composing in local and parent coordinates.
