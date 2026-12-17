# Sprite sheet animation

Also called: flipbook, frame animation, AnimatedSprite2D, SpriteFrames, Paper2D Flipbook, SubUV, Texture Sheet Animation, animation frames, cell animation, sprite animation, hframes vframes, run cycle.

It is a flipbook on a single page. All the drawings of a run cycle sit in a grid in one image, and the game shows one cell at a time. Two drawings a second look like two drawings. At twelve a second the same ones look like running. The speed has to come from a clock. In the demo, change the screen's refresh rate: the top runner, which flips on every few frames drawn, speeds up, and the bottom one does not.

**Read first** [What is a sprite sheet?](https://www.codeandweb.com/what-is-a-sprite-sheet) by CodeAndWeb. Short visual explanation of sheets vs atlases, trimming and why sheets save memory and draw calls.

## When to use it

Use it for 2D characters, effects and animated icons. Pixel art usually looks best at 8 to 12 drawings a second, and smoke or fire at 24 or more. Use a skeleton when a character has many outfits or must aim in any direction, since every change would mean redrawing everything.

## When not to use it

Do not use flipbook frames for a character with many outfits or one that must aim in any direction; a 2D skeleton avoids redrawing every combination. Do not write your own animator when the engine has one (AnimatedSprite2D, Animator, Paper2D flipbook): use it and check that its speed comes from a clock. Do not give pixel art 24 or more drawings per second; 8 to 12 usually looks better. It does not apply to 3D characters.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Keep the elapsed time and compute the cell as floor(time * rate) modulo the number of cells. Turn that into a column and a row, and draw that rectangle. Start at 12 drawings per second for a character. Store the rate, the loop setting and any events, such as a footstep, with the animation and not in code.

- **Unity:** Slice in the Sprite Editor, build an AnimationClip (or a 2D Animation flipbook); in VFX/particles use Texture Sheet Animation.
- **Unreal:** Paper2D Flipbooks; for particles, Niagara SubUV with SubImage Index.
- **Godot:** AnimatedSprite2D + SpriteFrames, or Sprite2D hframes/vframes with frame driven by AnimationPlayer.

## Symptoms

- animation speed changes with frame rate
- wrong frame shown at sheet edges
- frames bleed into each other

## Mistakes to avoid

Advancing one cell per frame drawn. Not resetting the time when the animation changes, so an attack starts in the middle. Placing the character differently in each cell, which makes them jitter; line up the feet. Leaving no gap between cells, so a hand from the next drawing appears. Firing a footstep by checking for an exact cell that a slow frame can skip.

## Check that it worked

Log the cell index against time at simulated refresh rates of 30, 60 and 144 Hz for 2 s and assert the cell at time t is floor(t * rate) modulo the cell count at every rate. Assert one loop takes cells / rate seconds within one frame. Switch animation and assert it starts at cell 0. Inject a 100 ms hitch and assert a footstep event still fires exactly once per loop. Overlay all cells in one screenshot and check the feet stay within 1 px of each other and no neighbour pixels leak in at 1.5x scale.

## In VR

Sprite characters look like cardboard in stereo. Flipbooks still work well for distant VFX (fire, smoke, explosions) on particles.

## Sources

- [What is a sprite sheet?](https://www.codeandweb.com/what-is-a-sprite-sheet) (CodeAndWeb, 2024). Short visual explanation of sheets vs atlases, trimming and why sheets save memory and draw calls.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001). Timing on ones and twos (24 vs 12 drawings per second): why 8–12 fps sprite animation still reads as smooth.
- [Unity Manual — Sprite Editor: slicing](https://docs.unity3d.com/Manual/sprite/sprite-editor/use-editor.html) (Unity, 2024). Grid and automatic slicing with pivot settings.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001, Walks, Runs & Frame Timing). Classic breakdown of contact, down, passing and up poses that make 8-frame sprite cycles read with weight.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/sprite-sheet-animation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
