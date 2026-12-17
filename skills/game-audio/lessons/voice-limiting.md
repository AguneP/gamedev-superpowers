# Voice limiting and priority

Also called: voice management, polyphony, max polyphony, virtual voices, voice stealing, Sound Concurrency, audio ducking, sidechain ducking, too many sounds at once, audio mud, audio channel limit, FMOD virtual voices.

Hardware and middleware can only mix a limited number of sounds at once, and long before that limit the mix turns to mud. Voice management decides which sounds actually play. Each sound gets a priority and a per-event instance limit (no more than three of the same gunshot), and when the budget is full the quietest or least important voice is stolen or made virtual: it keeps its position and time but uses no mixer channel, and comes back if it becomes important again. A newer idea is loudness-based mixing: DICE's HDR audio in Battlefield picks a loudness window so the loudest sounds of the moment set what is audible, and quieter ones drop out until the battle calms down.

**Read first** [Core API Managing Resources: Virtual Voice System](https://www.fmod.com/docs/2.03/api/managing-resources-in-the-core-api.html#virtual-voice-system) by Firelight Technologies. Real vs virtual channels, audibility calculation, priority, vol0 virtualization and what happens when channels get stolen.

## When to use it

Any game that can trigger many sounds at once: shooters, RTS, hordes, physics-heavy scenes, particle hits. Even small games need instance limits on footsteps, impacts and UI clicks.

## When not to use it

Don't build a voice manager for a small game that never plays more than a dozen sounds at once; the engine's default limits are enough. Per-event instance limits on a few repeated sounds (footsteps, impacts, UI clicks) fix most problems, so add those first. In Godot there is no global virtual voice system, so keep it to max_polyphony and a small pool of players rather than a new system. Never let the limiter steal dialogue or the player's own feedback sounds.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give every event a priority, a max instance count with a steal mode (oldest, quietest or furthest), and a minimum audible distance; cap total real voices per platform (e.g. 32 to 64), let the middleware virtualise inaudible voices instead of stopping them, and keep dialogue and player feedback in a protected high-priority bus. Duck music and ambience under dialogue with a side-chain. Profile voice counts in the worst battle, not in a quiet test scene.

- **Unity:** AudioSource.priority (0 = highest, 256 = lowest); Project Settings > Audio: Max Virtual Voices / Max Real Voices; AudioMixer Duck Volume effect and snapshots for ducking.
- **Unreal:** Sound Concurrency assets (Max Count, Resolution Rule, Volume Scale) on sounds/attenuation; Max Channels in Audio project settings; Virtualization Mode on Sound Wave/Cue; Submix and Sound Class Mix for ducking.
- **Godot:** AudioStreamPlayer/3D max_polyphony per player; Compressor bus effect with sidechain for ducking; no built-in global virtual voice system, so pool and cull players yourself.

## Symptoms

- sounds randomly drop out in big fights
- an important line of dialogue gets cut by footsteps
- a wall of identical gunshot or impact sounds clips the mix
- audio crackles or distorts when many enemies die or explode at once
- audio CPU spikes when many emitters are in range
- looping sounds restart from the beginning when you return to them

## Before raising the DSP buffer

When sound crackles or distorts during a big wave or explosion, inspect the gameplay callers and audio manager before touching DSP buffer settings. Raising the DSP buffer adds latency and only helps audio-thread underruns. If a single event kills dozens of enemies in one frame and each triggers a full-volume copy of the same clip, the summed copies clip past full scale and overrun the real voice cap. Fix that first with a per-clip instance cap, a short cooldown or a combined sound (optionally scaling volume or pitch), and leave the DSP buffer alone unless profiling shows underruns.

## Mistakes to avoid

No instance limits, so twenty overlapping footsteps phase and clip. Stopping voices instead of virtualising them, so loops restart from the beginning when you return. Stealing the player's own feedback sounds. Ranking by priority only and ignoring distance. Testing voice counts in a quiet scene.

## Check that it worked

Log real and virtual voice counts every frame in the worst scene (a big fight, an explosion, a physics pile-up) and check the peak stays under your cap (for example 32 to 64 real voices). Spawn 100 copies of one sound and confirm no more than its instance limit play, using the steal mode you chose. Check a looping ambience that went virtual resumes at the right position, not from the start. In a stress test with 200 simultaneous sounds, confirm dialogue and the player's weapon sound are never stolen.

## In VR

Each spatialized (HRTF) voice costs much more CPU than a plain stereo one, so set a much lower real-voice cap on Quest (often 16–32 spatialized). Keep the player's own hands, weapon and voice chat at top priority, since those dropping out is the most noticeable.

## Shipped games

- **The Last of Us**: Obstruction and occlusion, a mix that changes with game state, and protected dialogue kept the soundscape both realistic and readable. [Aural Immersion: Audio Technology in The Last of Us](https://www.gdcvault.com/play/1020444/Aural-Immersion-Audio-Technology-in)

## Sources

- [Core API Managing Resources: Virtual Voice System](https://www.fmod.com/docs/2.03/api/managing-resources-in-the-core-api.html#virtual-voice-system) (Firelight Technologies, 2024). Real vs virtual channels, audibility calculation, priority, vol0 virtualization and what happens when channels get stolen.
- [Managing priority](https://www.audiokinetic.com/en/library/edge/?source=Help&id=managing_priority) (Audiokinetic, 2024). Playback limits, priority with distance offset, and virtual voice behaviors (continue, resume, play from elapsed time).
- [Sound Concurrency Reference Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-concurrency-reference-guide) (Epic Games, 2024). Per-group voice caps and resolution rules (stop oldest, quietest, lowest priority, prevent new) plus volume scaling as a group fills.
- [How High Dynamic Range Audio Makes Battlefield: Bad Company Go BOOM](https://www.slideshare.net/slideshow/how-high-dynamic-range-audio-makes-battlefield-bad-company-go-boom-1292018/1292018) (DICE (Frostbite), 2009). HDR audio: a moving loudness window decides which sounds are heard and culls the quiet ones, so mixing and voice culling happen in one system.
- [Understanding HDR](https://www.audiokinetic.com/en/library/edge/?source=Help&id=understanding_hdr) (Audiokinetic, 2024). How middleware implements the HDR idea: loud sounds push the window up and quiet ones drop below it and can go virtual.
- [How Distance Has Shaped the Sound of Our Games](https://gdcvault.com/play/1027544/How-Distance-Has-Shaped-the) (Matthew Florianz (Frontier Developments), 2021). Managing huge numbers of emitters in management games like Planet Zoo, where thousands of things could make sound at once.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) (Guy Somberg (ed.), 2016, Virtual Voices & Priority Stealing). How real audio engines rank, virtualise and steal voices cleanly under heavy combat.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/voice-limiting

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
