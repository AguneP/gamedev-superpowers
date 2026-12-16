# Squash and stretch

Animators have used this since the 1930s. A falling ball gets longer along its path, flattens when it lands and springs back. The important rule is that it keeps its size: if it gets 30% taller it must get narrower to match, or it looks like it is inflating. Both robots in the demo make the same jump. The top one is a rigid picture and the bottom one feels alive.

## When to use it

Use it on characters, balls, slimes, pickups and buttons. Use small amounts, around 5%, on realistic characters. Leave it off anything meant to feel hard, such as metal crates or stone, because the stiffness is the message there.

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

## In VR

Avoid deforming objects the player holds: it breaks the match between hand and object. On enemies and props it works, but keep it subtle since stereo makes the deformation obvious.

## Sources

- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Principle 1: Squash and Stretch). Where the principle comes from: volume is preserved while the shape deforms with speed and impact.
- [Principles of Traditional Animation Applied to 3D Computer Animation](https://doi.org/10.1145/37402.37407) (John Lasseter, 1987). Shows how the 12 principles carry over to computer animation, with Luxo Jr. examples.
- [Juice It or Lose It](https://www.youtube.com/watch?v=Fy0aCDmgnxg) (Martin Jonasson, Petri Purho, 2012). Squash and stretch applied procedurally to game objects with tweens.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001). Practical timing and spacing for bounces and impacts.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/squash-and-stretch
