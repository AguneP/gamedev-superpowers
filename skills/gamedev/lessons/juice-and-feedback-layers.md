# Juice and feedback layers

Also called: juice, juiciness, game juice, feedback, screenshake, polish, hit feedback, Juice It or Lose It.

Same rules, eight layers of answer. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/juice-and-feedback-layers/

## Symptoms

- hits feel weak even though the damage numbers are right
- the game feels like a spreadsheet
- the screen is so busy that players miss bullets

## Use it when

Use it selectively for the actions players repeat most when your aesthetic calls for lively arcade responsiveness. Restrained, tactical, horror, puzzle, and simulation games often feel stronger with minimal or diegetic feedback—too much bounce, flash, and shake hides readability and clashes with the tone.

## Not when

Do not use juice to cover slow, imprecise controls or weak animation; fix control and pose readability first. Skip heavy arcade juice in restrained, tactical, horror, or simulation games where extra bounce and flash clash with tone or hide gameplay telegraphs.

## Targets and checks

Record the same 10-second action clip with each layer off and on. Confirm all layers trigger in the same frame as the hit (frame step the capture). With every layer on, check that a new player can still spot every enemy projectile. Provide and test a reduced-motion setting. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Give every player action an answer on several channels in the same frame: visual on the actor (flash, squash), on the target (knockback, hit flash), in the world (particles, decals), on the camera (small shake or kick) and in audio. Put each layer behind its own toggle and intensity value. Keep the hit target, projectiles and enemy telegraphs readable with all layers on; cap total shake and flash per second. Add an accessibility setting that reduces flashing and shake.

- **Unity:** Group feedback on one component per action (or use a package like Feel by More Mountains) so each layer can be toggled; drive shake with Cinemachine Impulse.
- **Unreal:** Use Gameplay Cues (GAS) or a per-weapon feedback data asset: Niagara system, camera shake class, sound cue and force feedback effect, each optional.
- **Godot:** Put each layer on a child node (GPUParticles2D, AudioStreamPlayer, an AnimationPlayer for flash) and trigger them from one signal on hit.

## Traps

Adding juice to a game whose control is still slow, which makes it look busy and still feel bad. Shaking the screen on every bullet until the player cannot aim. Playing the same sound sample at the same pitch on every hit. Flashing the whole screen white without an option to turn it off, which is an epilepsy and comfort risk.

## In VR

Replace screen shake and full-screen flashes with controller haptics, spatial audio and effects on the object itself; moving the player's view without head motion causes discomfort.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Juice It or Lose It](https://www.gdcvault.com/play/1016487/Juice-It-or-Lose) (Martin Jonasson, Petri Purho, 2012). Builds a breakout clone from flat to juicy one effect at a time, which is exactly the layering this lesson's demo does.
- [The Art of Screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U) (Jan Willem Nijman (Vlambeer), 2013). Nijman adds around thirty small tricks to a shooter live, from bigger bullets to permanence and camera kick, and shows the effect of each.
- [Juicy Game Design: Understanding the Impact of Visual Embellishments on Player Experience](https://doi.org/10.1145/3311350.3347171) (Kieran Hicks, Kathrin Gerling, Patrick Dickinson, Vero Vanden Abeele, 2019). A controlled study of how levels of visual juiciness change player experience in the same game.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Polish chapter (effects that sell impacts)). Explains polish as the layer that emphasizes interactions without changing the simulation.
