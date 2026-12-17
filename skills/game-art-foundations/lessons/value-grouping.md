# Value grouping

Also called: value structure, grayscale test, squint test, tonal values, visual hierarchy, focal point, landmark contrast, value study, notan, luminance contrast, desaturate to check contrast.

Value is how light or dark a shape looks. Group background details into a narrow range and reserve a strong light–dark boundary for a landmark. Compare the two scenes in grayscale to check whether the landmark still stands out.

**Read first** [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) by Valve. Compare large value groups and areas of emphasis.

## When to use it

Use a value study when players walk past an important landmark.

## When not to use it

Don't force a narrow value range onto scenes that depend on colour, or onto styles where many bright lights are the look (neon, high-key). If the player needs several equally important cues (loot, enemies, exits), one strong contrast area is not enough; give some of them colour or motion instead. Don't use value grouping to patch a cluttered composition that needs fewer objects.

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

## Check that it worked

Take a screenshot, convert it to luminance, and shrink it to about 64 px wide. The landmark should still be the one area with the strongest local contrast. Measure the luminance contrast at the landmark's edge against the typical contrast of the background, and aim for at least double. Repeat at day, night and the lowest brightness setting, and with a colour-blindness filter on.

## In VR

Check contrast after headset exposure and tone mapping.

## Shipped games

- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)

## Sources

- [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) (Valve, Value and contrast). Compare large value groups and areas of emphasis.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Chapter 2, Light and Form & Value Grouping). James Gurney's classic demonstration that clear light/dark value masses carry readability before color.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) (Jason Mitchell, Moby Francke, Dhabih Eng, 2007, Section 2, Value & luminance hierarchy). Shows how keeping backgrounds in muted mid-values makes characters and objectives pop immediately.
- [Segregation of Form, Color, Movement, and Depth: Anatomy, Physiology, and Perception](https://doi.org/10.1126/science.3283936) (Margaret Livingstone, David Hubel, 1988, Magnocellular vs parvocellular pathways). Explains why human vision reads depth, motion and figure-ground primarily from luminance contrast rather than hue.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/value-grouping

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
