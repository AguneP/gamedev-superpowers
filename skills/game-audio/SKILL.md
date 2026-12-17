---
name: game-audio
description: "Use when adding or mixing game sound: distance attenuation, occlusion, voice limits and adaptive music. Also when audio is muddy, cut off or heard through walls."
---

# Audio

Distance, walls, voice budgets and music that follows the game.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Audio attenuation](lessons/audio-attenuation.md) (distance falloff, rolloff, inverse distance, 3D audio, spatial audio, spatial blend) | far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room |
| [Sound occlusion and obstruction](lessons/sound-occlusion.md) (obstruction, audio occlusion, muffled sound behind walls, low pass filter walls, sound through walls, Steam Audio) | you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner |
| [Voice limiting and priority](lessons/voice-limiting.md) (voice management, polyphony, max polyphony, virtual voices, voice stealing, Sound Concurrency) | sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix |
| [Adaptive music](lessons/adaptive-music.md) (dynamic music, interactive music, vertical layering, horizontal resequencing, music stems, music transitions) | combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends |
