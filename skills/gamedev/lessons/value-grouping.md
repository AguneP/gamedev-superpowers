# Value grouping

Also called: value structure, grayscale test, squint test, tonal values, visual hierarchy, focal point, landmark contrast, value study, notan, luminance contrast, desaturate to check contrast.

Make the exit easy to spot even in grayscale. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/value-grouping/

## Symptoms

- Exit blends into scenery
- Players miss the objective

## Use it when

Use a value study when players walk past an important landmark.

## Not when

Don't force a narrow value range onto scenes that depend on colour, or onto styles where many bright lights are the look (neon, high-key). If the player needs several equally important cues (loot, enemies, exits), one strong contrast area is not enough; give some of them colour or motion instead. Don't use value grouping to patch a cluttered composition that needs fewer objects.

## Targets and checks

Take a screenshot, convert it to luminance, and shrink it to about 64 px wide. The landmark should still be the one area with the strongest local contrast. Measure the luminance contrast at the landmark's edge against the typical contrast of the background, and aim for at least double. Repeat at day, night and the lowest brightness setting, and with a colour-blindness filter on.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Group scenery into dark, middle and light shapes. Give the exit the strongest local contrast and test the scene without color.

- **Unity:** Preview with saturation reduced in a temporary Volume.
- **Unreal:** Set global saturation to zero in a preview Post Process Volume.
- **Godot:** Desaturate a viewport capture with a luminance dot product.

## Traps

Giving every decorative light the same contrast as the goal.

## In VR

Check contrast after headset exposure and tone mapping.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) (Valve, Value and contrast). Compare large value groups and areas of emphasis.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Chapter 2, Light and Form & Value Grouping). James Gurney's classic demonstration that clear light/dark value masses carry readability before color.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) (Jason Mitchell, Moby Francke, Dhabih Eng, 2007, Section 2, Value & luminance hierarchy). Shows how keeping backgrounds in muted mid-values makes characters and objectives pop immediately.
- [Segregation of Form, Color, Movement, and Depth: Anatomy, Physiology, and Perception](https://doi.org/10.1126/science.3283936) (Margaret Livingstone, David Hubel, 1988, Magnocellular vs parvocellular pathways). Explains why human vision reads depth, motion and figure-ground primarily from luminance contrast rather than hue.

Shipped games:

- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)
