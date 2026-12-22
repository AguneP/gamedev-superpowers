# Flashing and photosensitivity

Also called: photosensitivity, photosensitive epilepsy, strobe, flashing lights, flash frequency, Harding test, red flash, seizure, screen flash, accessibility.

Which flashes can hurt someone, and how to count them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/photosensitivity/

## Symptoms

- the screen flashes too much
- a player reported a headache or a seizure
- explosions strobe the whole screen
- the damage blink flickers every frame
- the game fails a photosensitivity test

## Use it when

Check every game, even one with no intended strobe: explosions, muzzle flashes, lightning, damage flashes, glitch effects, fast cuts and scrolling stripes all count, and several small effects can add up when they overlap. Test recordings of the busiest fights and all videos. A warning screen does not replace the check, because many people do not know they are at risk.

## Not when

Do not label an option "epilepsy safe", do not rely on a warning screen, and do not test only isolated effects.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Frequency: how many flashes fit in a second
- Area: how much of the view changes at once
- Brightness change: whether it counts as a flash at all
- Color: saturated red has a lower limit
- Fade shape: one peak and a decay reads as strong without repeating
- Overlap of effects: many small flashes add up
- Player setting: lets sensitive players remove what is left

## Targets and checks

Record the busiest minute of gameplay at the shipping frame rate. For each region of the frame, count pairs of opposing luminance changes of at least 10% whose darker side is below 0.8, in every one-second window. Report the highest count together with the share of the screen it covered, and run the same video through a dedicated analyzer. More than three a second over about 20% of the screen fails. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Route every full-screen or large flash through one function that limits it: a single peak followed by a fade, a minimum interval so that no more than three can occur in any second, and an intensity setting that reaches zero. Cap overlapping effects by their total added brightness. Avoid saturated red flashes and large high-contrast stripes. Then record the busiest gameplay and run a flash analysis on the video.

- **Unity:** Drive flashes from one component that owns the full-screen Volume weight or overlay alpha and enforces the interval. Record test footage with the Unity Recorder.
- **Unreal:** Send camera fades, post-process pulses and full-screen widgets through one subsystem that enforces the interval and the setting. Record test footage of gameplay or render sequences with Movie Render Queue.
- **Godot:** Use one autoload that owns a ColorRect on a CanvasLayer and enforces the interval. Record test footage with Movie Maker mode.

## Traps

Testing one effect alone, when ten of them overlap in a real fight. Flashing at the frame rate, as an every-other-frame damage blink does. Offering a switch and leaving the dangerous version on by default. Forgetting that a flash that is small on a TV fills the view in a headset. Promising that a mode is safe.

## In VR

Treat every flash as full-screen, because the display covers the whole view. Keep large flashes out and fade instead.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Xbox Accessibility Guideline 118: Photosensitivity](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/118) (Microsoft). The limits the demo uses for brightness, red, area and stripes, and how to fix each failure.
- [Understanding Success Criterion 2.3.1: Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) (W3C). Where the three-flash limit comes from, how area is measured by viewing angle, and what changes in HDR.
- [Avoid flickering images and repetitive patterns](https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/) (Game Accessibility Guidelines). What happened in 1997 with a television cartoon, the triggers to avoid in games, and why no mode should be called safe.
- [IRIS: photosensitivity analysis](https://github.com/electronicarts/IRIS) (Electronic Arts). An open source analyzer that finds flashes and patterns in recorded video.
- [Photosensitive Epilepsy Analysis Tool (PEAT)](https://trace.umd.edu/peat/) (Trace RERC). A free analyzer built for web and software content, with its terms of use.
