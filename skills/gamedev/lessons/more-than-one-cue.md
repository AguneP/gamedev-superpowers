# More than color, more than sound

Also called: redundant coding, redundant cues, colorblind, color vision deficiency, deuteranopia, protanopia, tritanopia, colorblind mode, visual sound cue, accessibility.

Give every important message a second way in. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/more-than-one-cue/

## Symptoms

- colorblind players confuse the teams
- players cannot tell the good item from the bad one
- players with the sound off never see the attack coming
- the puzzle depends on telling two colors apart
- players do not notice low health

## Use it when

For anything that changes what the player should do: team, danger, item type, puzzle state, low health, an attack from outside the view. Start with the shape or the text and let color speed it up. Where there is no time to read a symbol, as in fast online matches, also let players choose the colors. A change of the whole screen's palette is a last resort, because it alters colors that were never a problem.

## Not when

Do not ship a full-screen color filter as the only fix, and do not treat a simulation as a replacement for testing with colorblind players.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Shape or symbol: meaning that survives without color
- Brightness difference: separates colors for almost everyone
- Player-chosen colors: helps when there is no time for a symbol
- Position and motion: draws the eye without color
- Sound and haptics: reach the player who is looking elsewhere
- Fewer color-coded things: less to tell apart

## Targets and checks

Capture the key moments and view them in grayscale and through a deuteranopia filter: each important item must still be named correctly from the picture. Play the same moments with the sound off and with rumble off. Report every message that disappears in any of the runs. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

List every piece of information the player needs in order to act and the channel that carries it: color, shape, text, motion, sound or haptics. Give each at least two channels that fail separately, with one that is not color and one that is not sound. Separate paired colors by brightness as well as hue. Let players change the colors of teams, enemies and the crosshair. Add an on-screen indicator with direction for important off-screen sounds.

- **Unity:** Keep cue colors in one ScriptableObject that a setting can swap, and pair each with a sprite. Check scenes through a color vision simulation in a full-screen pass.
- **Unreal:** Keep cue colors in a data asset or material parameter collection. The editor can preview the interface with deuteranope, protanope and tritanope simulation.
- **Godot:** Keep cue colors in one resource and pair each with an icon. Simulate color vision with a full-screen shader on a CanvasLayer while testing.

## Traps

Swapping red and green for red and orange and calling it done. Relying on a simulation filter as proof: it finds problems, and players find the rest. Adding a symbol so small that it is only a smudge in motion. Giving a sound cue a visual twin that is off by default and never mentioned.

## In VR

Haptics in the matching hand are a strong second channel, but some players turn them off, so do not let them be the only backup.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Xbox Accessibility Guideline 103: Additional channels for visual and audio cues](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) (Microsoft). Color alone should never carry information. Shows how shipped games add symbols, text, sound and haptics.
- [Ensure no essential information is conveyed by a fixed colour alone](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/) (Game Accessibility Guidelines). How common red and green confusion is, why free color choice beats presets, and why whole-screen filters are a blunt tool.
- [Ensure no essential information is conveyed by sounds alone](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-sounds-alone/) (Game Accessibility Guidelines). The same rule for sound, with the mute test.
- [A Physiologically-based Model for Simulation of Color Vision Deficiency](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html) (Gustavo M. Machado, Manuel M. Oliveira, Leandro A. F. Fernandes, 2009). The simulation the demo runs, with its matrices for each type and strength.
- [Understanding Success Criterion 1.4.1: Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) (W3C). The same principle for interfaces, with worked examples.
