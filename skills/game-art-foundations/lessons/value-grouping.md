# Value grouping

Value is how light or dark a shape looks. Group background details into a narrow range and reserve a strong light–dark boundary for a landmark. Compare the two scenes in grayscale to check whether the landmark still stands out.

## When to use it

Use a value study when players walk past an important landmark.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Group scenery into dark, middle and light shapes. Give the exit the strongest local contrast and test the scene without color.

- **Unity:** Preview with saturation reduced in a temporary Volume.
- **Unreal:** Set global saturation to zero in a preview Post Process Volume.
- **Godot:** Desaturate a viewport capture with a luminance dot product.

## Symptoms

- Exit blends into scenery
- Players miss the objective

## Mistakes to avoid

Giving every decorative light the same contrast as the goal.

## In VR

Check contrast after headset exposure and tone mapping.

## Shipped games

- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)

## Sources

- [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) (Valve, Value and contrast). Compare large value groups and areas of emphasis.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Chapter 2, Light and Form & Value Grouping). James Gurney's classic demonstration that clear light/dark value masses carry readability before color.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) (Jason Mitchell, Moby Francke, Dhabih Eng, 2007, Section 2, Value & luminance hierarchy). Shows how keeping backgrounds in muted mid-values makes characters and objectives pop immediately.
- [Segregation of Form, Color, Movement, and Depth: Anatomy, Physiology, and Perception](https://doi.org/10.1126/science.3283936) (Margaret Livingstone, David Hubel, 1988, Magnocellular vs parvocellular pathways). Explains why human vision reads depth, motion and figure-ground primarily from luminance contrast rather than hue.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/value-grouping
