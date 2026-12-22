# Flashing and photosensitivity

Also called: photosensitivity, photosensitive epilepsy, seizure, flashing, strobe, three flashes, red flash, reduce flashing, IRIS.

Which flashes can hurt someone, how to count them and how to take them out. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/photosensitivity/

## Symptoms

- the screen flashes a lot
- the lightning effect is too intense
- someone had a seizure or felt unwell playing
- do I need a photosensitivity warning
- explosions strobe the whole screen
- add a reduce flashing option

## Use it when

In every game, and again whenever explosions, lightning, hit flashes, strobes, fast cuts, teleport effects or high-contrast striped art are added. Cutscenes, menus and trailers count.

## Not when

Do not say a game is seizure safe. Do not use Trace PEAT on a game, since its terms prohibit gaming use. Do not rely on a warning or an opt-in setting in place of fixing the effect. Do not name an option "epilepsy safe": name it for what it does, such as screen flashes.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- frequency: flashes in any one second
- area: how much of the view changes at once
- luminance contrast: how big each jump is
- red saturation: a stricter case of its own
- stacking: effects that add up only in busy moments
- patterns: high-contrast stripes, still or moving
- duration: a long run of flashes that each pass
- viewing distance: how much of the eye the screen fills
- default setting: what protects a player who never opens the menu

## Shipping bar

What a shipped version does that a first working version leaves out: Flashes measured from captured video instead of judged by eye: luminance flashes, red flashes and harmful spatial patterns, a run of 2 to 3 flashes a second over 5 seconds flagged too, and the results written to a report.

Signs of the first-try version, to look for in a render or a run:
- An effect was only judged by looking at it
- A warning screen is the only measure
- Each effect has its own limiter and nothing counts them together

From [IRIS: EA's photosensitivity analysis tool](https://github.com/electronicarts/IRIS).

## Targets and checks

Capture the worst scenes at a fixed frame rate and full size. Run them through EA IRIS, or compute relative luminance per frame (0.2126R + 0.7152G + 0.0722B on linear values), mark opposing changes of 0.1 or more where the darker state is below 0.80, and count flashes and flashing area in every one-second window, plus transitions to or from saturated red. Check striped patterns by eye and tool. Report a pass as lower risk, never as safe for everyone.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Find every source of sudden brightness or color change: hit and damage flashes, explosions, lightning, muzzle flashes, blinking UI, transitions, cutscenes, moving stripes. Send large and full-screen flashes through one limiter that counts all sources together, allows no more than three flashes in any one-second window, lowers their luminance change and keeps them off saturated red. Make the default pass, then add a reduce flashing option. Capture the worst moments and analyze the frames. Report what was tested, against which standard, and say that passing is not a medical guarantee. Prefer one peak that fades over several flickers, and keep a minimum time between full-screen flashes.

- **Unity:** Record the worst scenes with the Unity Recorder package as video or an image sequence. Put the limiter where the overlay or post-processing weight is set, and count flashes in real time so that slow motion and hit stop do not change the result.
- **Unreal:** Render cinematics with Movie Render Pipeline and capture gameplay as video. Check what auto exposure does after a bright effect, since the recovery is a brightness change too.
- **Godot:** Movie Maker mode, or --write-movie with --fixed-fps, renders at a fixed frame rate, so the frames you analyze do not depend on the speed of your machine.

## Traps

Treating the warning screen as the fix. Checking one effect alone and then letting ten fire together. A reduce flashing option that is off by default, behind a menu that flashes. Testing in a small window when players run full screen. Taking the area rule from one standard and the count from another. Reaching for the free PEAT analyzer: its owner prohibits using it for games. Flashing at the frame rate, as a damage blink on every other frame does.

## In VR

The image covers most of the view, so assume a flash is large: an area exemption worked out for a monitor at a distance does not carry over. Remove the flash or lower its contrast.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [XBOX Accessibility Guideline 118: Photosensitivity](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-118-photosensitivity) (Microsoft). Luminance, red and pattern failures written for games, and what to change for each.
- [Understanding Success Criterion 2.3.1: Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) (W3C Web Accessibility Initiative). The exact definitions of a general flash and a red flash, and how area is worked out from the visual field.
- [Recommendation ITU-R BT.1702-3](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1702-3-202311-I!!PDF-E.pdf) (International Telecommunication Union, 2023). The broadcast recommendation, including patterns and the note that risk cannot be removed for the most susceptible viewers.
- [IRIS: EA's photosensitivity analysis tool](https://github.com/electronicarts/IRIS) (Electronic Arts). Open source analyzer for video. Its default rules are in the readme, with a warning that it certifies nothing.
- [EA open sources photosensitivity tool and adds more patents to pledge](https://caniplaythat.com/2023/12/04/ea-open-sources-photosensitivity-tool-and-adds-more-patents-to-pledge/) (Can I Play That?, 2023). The release of the analyzer, what it is for and why a warning screen is not enough.
- [Photosensitive epilepsy](https://www.epilepsy.org.uk/info/seizure-triggers/photosensitive-epilepsy) (Epilepsy Action). What the condition is, who it affects and which flash rates are most often a trigger.
- [Photosensitivity and Seizures](https://www.epilepsy.com/what-is-epilepsy/seizure-triggers/photosensitivity) (Epilepsy Foundation). The same from a second organization, including why people may not know they are at risk.
- [Photosensitive Epilepsy Analysis Tool (PEAT)](https://trace.umd.edu/peat/) (Trace Research and Development Center). Read this before using it: it is free for web and software work and prohibited for games.
- [Avoid flickering images and repetitive patterns](https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/) (Game Accessibility Guidelines). What happened in 1997 with a television cartoon, the triggers to avoid in games, and why no mode should be called safe.
