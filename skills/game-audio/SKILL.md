---
name: game-audio
description: "MUST read before writing or changing game code for: sound, audio, music, SFX, mixing. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before adding or mixing game sound or music, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers distance attenuation, occlusion, voice limits and adaptive music. Also when audio clips, cuts out, turns to mush or is heard through walls."
---

# Audio

Distance, walls, voice budgets and music that follows the game.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Audio attenuation](lessons/audio-attenuation.md) (distance falloff, rolloff, inverse distance, 3D audio, spatial audio, spatial blend) | far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room |
| [Sound occlusion and obstruction](lessons/sound-occlusion.md) (obstruction, audio occlusion, muffled sound behind walls, low pass filter walls, sound through walls, Steam Audio) | you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner |
| [Voice limiting and priority](lessons/voice-limiting.md) (voice management, polyphony, max polyphony, virtual voices, voice stealing, Sound Concurrency) | sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix |
| [Adaptive music](lessons/adaptive-music.md) (dynamic music, interactive music, vertical layering, horizontal resequencing, music stems, music transitions) | combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends |
