# Silhouette readability

Also called: silhouette test, character silhouette, readable shapes, shape language, readability at small size, thumbnail test, black fill test, pose clarity, visual readability, negative space pose.

Can you recognize a pose with all the detail removed?. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/silhouette-readability/

## Symptoms

- Character pose is hard to read
- Arms disappear against the body

## Use it when

Block in a character or a new animation before spending time on costume details.

## Not when

Don't spend a silhouette pass on characters that are always seen small, from one angle, or that are told apart by colour (top-down crowds, background NPCs). Don't force it on a style that relies on interior detail or colour on purpose, such as 16 px pixel art or flat-colour icons. Treat the check as a gate for heroes, enemies and pickups the player must identify fast, not a reason to redraw every asset. If a shape fails at gameplay size, fix the pose or outline rather than adding rim lights or outlines to rescue it.

## Targets and checks

Fill the sprite or model with one flat colour and render it at gameplay size, then at 64 px and 32 px tall, from every camera angle the game uses (side, three-quarter, overhead). Measure the narrowest gap between hand and torso at the smallest size: it should be at least 2 px, and you should repeat the measurement from overhead. Put all enemy types in one image and compute the overlap (intersection over union) between each pair of masks; below about 0.7 means they can be told apart. Ask someone to name each shape from the 32 px image.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Compare the same key pose as a solid shape at gameplay size and at thumbnail size. Keep a visible gap between the hand and the torso at the smallest size.

- **Unity:** Preview a solid SpriteRenderer silhouette with an unlit replacement material.
- **Unreal:** Use an unlit constant-color material in a test level.
- **Godot:** Use a CanvasItem shader that preserves alpha and replaces RGB.

## Traps

Checking only the front view. A clear gap can close from an overhead camera.

## In VR

Check the pose from both eyes at typical encounter distance.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) (Valve, Silhouette). See how large shapes distinguish characters at game scale.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) (Jason Mitchell, Moby Francke, Dhabih Eng, 2007, Section 2, Art direction & silhouette readability). How Valve designed every class silhouette to read instantly across the map before color or detail.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Chapter 3, Staging). Disney's classic rule of staging actions in clear silhouette so the eye reads intent in a fraction of a second.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) (Richard Williams, 2001, Poses & Silhouettes). Practical breakdowns showing how pulling limbs clear of the torso turns muddy poses into readable action.
- [Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) (Riot Games, dev blog). Silhouettes as the first test of champion readability in a fast game.

Shipped games:

- **Team Fortress 2**: Valve kept environments in low-contrast desaturated mid-values and gave all nine classes distinct silhouettes and rim lighting so players identify threats instantly at any distance. [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666)
