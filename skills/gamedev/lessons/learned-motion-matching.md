# Learned motion matching

Also called: learned projector, stepper, decompressor.

Replace a growing search table with fitted functions. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/learned-motion-matching/

## Symptoms

- A learned controller looks accurate for one frame but slides after several seconds
- Predicted feet drift on turns outside the training set

## Not when

Keep a searchable database when exact source-frame provenance or frequent data edits matter.

## Targets and checks

Replay identical speed sweeps in and beyond the training range. Log worst tip error and sustained phase drift over 100 steps. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Train a small projector, stepper and pose decoder from recorded features. Hold out sequences. Compare runtime bytes, rollout error and planted-foot drift against lookup.

- **Unity:** Compare decoded transforms with a reference playable.
- **Unreal:** Use Pose Search as the baseline and profile inference separately.
- **Godot:** Apply decoded local poses to an isolated Skeleton3D.

## Traps

A low average one-step error can hide drift over a long rollout. Test repeated steps, abrupt reversals and requests outside training coverage.

## In VR

Test rapid tracked direction changes outside the recorded range.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Learned Motion Matching](https://theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf) (Daniel Holden, Oussama Kanoun, Maksym Perepichka, Tiberiu Popa, 2020). Follow the training objectives for projection, stepping and decompression.
- [Motion-Matching (Learned Motion Matching example)](https://github.com/orangeduck/Motion-Matching) (Daniel Holden, 2021). A small C++ and raylib implementation you can read in an afternoon: the 27-value feature vector, feature weights, bounding-box search acceleration, 0.1 s search timer and inertialization are all in controller.cpp and database.h.
- [Motion Matching and The Road to Next-Gen Animation](https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road) (Simon Clavet (Ubisoft Montreal), 2016). The talk that introduced motion matching to games: the For Honor team's declarative approach, capturing 5 to 10 minutes of running and finding the frame that matches the current pose and the future plan. Free to watch on GDC Vault.
- [Far Cry 6 – How AI Helped Animate Yara’s Hero](https://www.ubisoft.com/en-us/game/far-cry/far-cry-6/news-updates/27176jslYNMPt7vBfCaRQ1/far-cry-6-how-ai-helped-animate-yaras-hero) (Ubisoft interviewing Olivier Pomarez and Raphael Saint-Pierre, 2022). Compare the cost of the motion database in Far Cry 6 with the learned alternative Ubisoft was researching. The developers explicitly separate the prototype from the shipped game.
