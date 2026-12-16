# Sprite sheet animation

It is a flipbook on a single page. All the drawings of a run cycle sit in a grid in one image, and the game shows one cell at a time. Two drawings a second look like two drawings. At twelve a second the same ones look like running. The speed has to come from a clock. In the demo, change the screen's refresh rate: the top runner, which flips on every few frames drawn, speeds up, and the bottom one does not.

## When to use it

Use it for 2D characters, effects and animated icons. Pixel art usually looks best at 8 to 12 drawings a second, and smoke or fire at 24 or more. Use a skeleton when a character has many outfits or must aim in any direction, since every change would mean redrawing everything.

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

## In VR

Sprite characters look like cardboard in stereo. Flipbooks still work well for distant VFX (fire, smoke, explosions) on particles.

## Sources

- [What is a sprite sheet?](https://www.codeandweb.com/what-is-a-sprite-sheet) (CodeAndWeb, 2024). Short visual explanation of sheets vs atlases, trimming and why sheets save memory and draw calls.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001). Timing on ones and twos (24 vs 12 drawings per second): why 8–12 fps sprite animation still reads as smooth.
- [Unity Manual — Sprite Editor: slicing](https://docs.unity3d.com/Manual/sprite/sprite-editor/use-editor.html) (Unity, 2024). Grid and automatic slicing with pivot settings.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001, Walks, Runs & Frame Timing). Classic breakdown of contact, down, passing and up poses that make 8-frame sprite cycles read with weight.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/sprite-sheet-animation
