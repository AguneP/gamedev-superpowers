# Silhouette readability

Fill a character with one dark color. The outline and the holes between limbs now carry the whole pose. A bent arm against a jacket disappears. Move the elbow out and the wedge of sky tells you where the arm goes.

## When to use it

Block in a character or a new animation before spending time on costume details.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Compare the same key pose as a solid shape at gameplay size and at thumbnail size. Keep a visible gap between the hand and the torso at the smallest size.

- **Unity:** Preview a solid SpriteRenderer silhouette with an unlit replacement material.
- **Unreal:** Use an unlit constant-color material in a test level.
- **Godot:** Use a CanvasItem shader that preserves alpha and replaces RGB.

## Symptoms

- Character pose is hard to read
- Arms disappear against the body

## Mistakes to avoid

Checking only the front view. A clear gap can close from an overhead camera.

## In VR

Check the pose from both eyes at typical encounter distance.

## Shipped games

- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)

## Sources

- [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) (Valve, Silhouette). See how large shapes distinguish characters at game scale.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) (Jason Mitchell, Moby Francke, Dhabih Eng, 2007, Section 2, Art direction & silhouette readability). How Valve designed every class silhouette to read instantly across the map before color or detail.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Chapter 3, Staging). Disney's classic rule of staging actions in clear silhouette so the eye reads intent in a fraction of a second.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001, Poses & Silhouettes). Practical breakdowns showing how pulling limbs clear of the torso turns muddy poses into readable action.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/silhouette-readability
