# Parallax layers

As a camera travels right, nearby objects slide left quickly while distant mountains barely move. Multiply camera travel by a separate factor for each layer. A factor of zero pins a layer to the screen and one follows the world.

## When to use it

Use for side-scrolling backgrounds with distinct depth planes.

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

## In VR

For nearby scenery use real depth so both eyes and head movement agree.

## Sources

- [2D parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) (Godot contributors, Scroll scale and repeat size). Connect relative motion with seamless repetition.
- [Motion Parallax as an Independent Cue for Depth Perception](https://doi.org/10.1068/p080125) (Brian Rogers, Maureen Graham, 1979, Experiments 1 & 2). Classic vision study proving relative layer velocity alone generates a strong perception of 3D depth.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Atmospheric Perspective). Shows how combining slower motion with reduced contrast and cooler haze separates far parallax planes.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/parallax-layers
