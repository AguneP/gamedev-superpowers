# Squash and stretch

Also called: stretch animation, 12 principles of animation, jump squash, elasticity, cartoon animation, volume preservation, jelly scale, bouncy animation, impact deformation, animation principles, morph target squash.

Animators have used this since the 1930s. A falling ball gets longer along its path, flattens when it lands and springs back. The important rule is that it keeps its size: if it gets 30% taller it must get narrower to match, or it looks like it is inflating. Both robots in the demo make the same jump. The top one is a rigid picture and the bottom one feels alive.

**Read first** [Principles of Traditional Animation Applied to 3D Computer Animation](https://doi.org/10.1145/37402.37407) by John Lasseter. Shows how the 12 principles carry over to computer animation, with Luxo Jr. examples.

## When to use it

Use it on characters, balls, slimes, pickups and buttons. Use small amounts, around 5%, on realistic characters. Leave it off anything meant to feel hard, such as metal crates or stone, because the stiffness is the message there.

## When not to use it

Don't use it on things meant to feel hard (metal, stone), on realistic characters beyond about 5%, or on objects the player holds in VR. In pixel art with integer scaling, non-integer scales blur and shimmer, so use hand-drawn frames or smear frames. Don't scale the collider to get the effect.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Scale the artwork, never the collider. Stretch along the direction of travel up to 1.3 at top speed, flatten it to 0.7 at touchdown and recover over about 0.15 s. In 2D, give the other axis one divided by the stretch. In 3D, give the other two axes one divided by its square root. Put the pivot at the feet.

- **Unity:** Scale a child visual (pivot at the feet), never the collider root. Keep x·y·z ≈ 1 to preserve volume.
- **Unreal:** Scale a visual-only component, or use a squash bone/morph target; World Position Offset in the material for cheap squash.
- **Godot:** Tween the `scale` of a visual child node; Sprite2D offset so the pivot is at the feet.

## Symptoms

- landings feel stiff
- fast objects look static
- characters feel rigid

## Mistakes to avoid

Scaling the object that holds the collider, so the character falls through the floor or gets stuck in it. Leaving the pivot in the center, which lifts the feet off the ground on every squash. Starting the squash a few frames after contact, when the eye expects it at once. Stretching the face and the text along with the body.

## Check that it worked

Assert that volume is preserved at every frame of the animation: x*y within 0.98-1.02 in 2D, x*y*z in 3D. Assert the collider bounds are identical before and after the squash, that the feet stay on the ground (foot y equals ground y +/- 0.5 px at maximum squash), and that the scale returns to 1 within about 0.15 s. Take screenshots at the maximum stretch and squash and compare with the effect off.

## In VR

Avoid deforming objects the player holds: it breaks the match between hand and object. On enemies and props it works, but keep it subtle since stereo makes the deformation obvious.

## Sources

- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Principle 1: Squash and Stretch). Where the principle comes from: volume is preserved while the shape deforms with speed and impact.
- [Principles of Traditional Animation Applied to 3D Computer Animation](https://doi.org/10.1145/37402.37407) (John Lasseter, 1987). Shows how the 12 principles carry over to computer animation, with Luxo Jr. examples.
- [Juice It or Lose It](https://www.youtube.com/watch?v=Fy0aCDmgnxg) (Martin Jonasson, Petri Purho, 2012). Squash and stretch applied procedurally to game objects with tweens.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001). Practical timing and spacing for bounces and impacts.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/squash-and-stretch

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
