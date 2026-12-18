---
name: game-audio
description: "Game audio: attenuation, occlusion, voice limiting, mixing and adaptive music. Use when adding or fixing sound effects or music, or when audio clips, crackles, cuts out, turns to mush in big fights or comes through walls, before changing the DSP buffer. Use it for small changes too: the lessons list starting values and engine traps."
---

# Audio

Distance, walls, voice budgets and music that follows the game.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Audio attenuation](lessons/audio-attenuation.md) (distance falloff, rolloff, inverse distance, 3D audio, spatial audio, spatial blend) | far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room |
| [Sound occlusion and obstruction](lessons/sound-occlusion.md) (obstruction, audio occlusion, muffled sound behind walls, low pass filter walls, sound through walls, Steam Audio) | you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner |
| [Voice limiting and priority](lessons/voice-limiting.md) (voice management, polyphony, max polyphony, virtual voices, voice stealing, Sound Concurrency) | sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix |
| [Adaptive music](lessons/adaptive-music.md) (dynamic music, interactive music, vertical layering, horizontal resequencing, music stems, music transitions) | combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends |
