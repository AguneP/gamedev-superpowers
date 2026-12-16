---
name: game-audio
description: "Use when adding or mixing game sound: distance attenuation, occlusion, voice limits and adaptive music. Also when audio is muddy, cut off or heard through walls."
---

# Audio

Distance, walls, voice budgets and music that follows the game.

Find the closest match below and read that lesson. Each one has an implementation spec with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

| Lesson | Read it when |
| --- | --- |
| [Audio attenuation](lessons/audio-attenuation.md) | far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room |
| [Sound occlusion and obstruction](lessons/sound-occlusion.md) | you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner |
| [Voice limiting and priority](lessons/voice-limiting.md) | sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix |
| [Adaptive music](lessons/adaptive-music.md) | combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends |
