---
name: game-audio
description: "MUST read before adding or fixing game sound, SFX, audio mixing or music. Check voice limits, attenuation, occlusion and buffers when audio clips, cuts out, turns to mush or comes through walls. Use even for simple requests."
---

# Audio

Distance, walls, voice budgets and music that follows the game.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Audio attenuation](lessons/audio-attenuation.md) (distance falloff, rolloff, inverse distance, 3D audio, spatial audio, spatial blend) | far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room |
| [Sound occlusion and obstruction](lessons/sound-occlusion.md) (obstruction, audio occlusion, muffled sound behind walls, low pass filter walls, sound through walls, Steam Audio) | you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner |
| [Voice limiting and priority](lessons/voice-limiting.md) (voice management, polyphony, max polyphony, virtual voices, voice stealing, Sound Concurrency) | sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix |
| [Adaptive music](lessons/adaptive-music.md) (dynamic music, interactive music, vertical layering, horizontal resequencing, music stems, music transitions) | combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends |
