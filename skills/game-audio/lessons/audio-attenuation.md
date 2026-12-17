# Audio attenuation

Also called: distance falloff, rolloff, inverse distance, 3D audio, spatial audio, spatial blend, Sound Attenuation, min max distance, HRTF, AudioStreamPlayer3D, inverse square law, 6 dB per doubling.

Sound gets quieter with distance: in open air every doubling of the distance costs about 6 dB, which is an inverse-distance curve, not a straight line. Engines model it with a minimum distance, inside which the sound stays at full volume, a rolloff curve, and a maximum distance where it is culled. A linear curve keeps far sounds too loud and then cuts them off abruptly. Distance also removes high frequencies, so a low-pass filter that closes with distance (and behind walls) makes far sounds read as far. Spatialisation then pans the sound, or applies HRTFs in VR, so the player can point at it.

**Read first** [Steam Audio Unity integration](https://valvesoftware.github.io/steam-audio/doc/unity/index.html) by Valve. Physically based distance attenuation, air absorption and occlusion in a cross-engine spatialiser.

## When to use it

For every 3D sound. UI, music and the player's own voice-over stay 2D.

## When not to use it

Keep UI, music, narration and the player's own voice 2D; do not give them distance curves. Do not build custom curves and raycast occlusion for a small 2D game, where a pan and a distance volume are enough, or when the engine default already sounds right. Occlusion raycasts cost per sound: do them only for audible sounds and at 5 to 10 Hz, not every frame for every voice.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use inverse-distance (logarithmic) rolloff with a per-sound minimum distance matching its size (1 m footsteps, 5–10 m explosions) and a max distance where it is culled, add a distance-driven low-pass (from ~20 kHz near to ~2–5 kHz at max distance) and an occlusion low-pass when geometry blocks the line to the listener, use HRTF spatialisation in VR, and limit voices with priority by audibility.

- **Unity:** AudioSource: Volume Rolloff = Logarithmic, Min/Max Distance, Spatial Blend = 1; AudioLowPassFilter driven by distance or occlusion; Steam Audio / Meta XR Audio for HRTF.
- **Unreal:** Sound Attenuation assets (Natural Sound falloff, Attenuation Shape, Focus, Low Pass by distance, Occlusion); MetaSounds for custom curves.
- **Godot:** AudioStreamPlayer3D: attenuation_model = Inverse Distance, unit_size, max_distance, attenuation_filter_cutoff_hz (distance low-pass).

## Symptoms

- far sounds are too loud then cut off suddenly
- cannot tell how far away an enemy is by sound
- sounds behind walls sound like they are in the room
- too many sounds play at once and the mix turns to mush

## Mistakes to avoid

Linear rolloff for everything. One min/max distance for all sounds. Attaching the listener to the camera in third person, so sounds pan around the camera instead of the character. No voice limit, so 50 quiet sounds eat the mix. Occlusion done with a hard mute.

## Check that it worked

Play a constant tone from a source, record the listener bus level at 1, 2, 4 and 8 m, and assert roughly -6 dB per doubling beyond the minimum distance (within 1.5 dB), full volume inside it and silence at the maximum distance. Check that high-frequency content falls with distance. Put a wall in the way and assert the level falls (for example 6 dB or more) with high frequencies reduced but not muted. Spawn 100 sounds and assert active voices stay at or below your limit with the loudest kept. In third person, rotate the camera only and assert the panning does not change.

## In VR

Use HRTF spatialisation (Meta XR Audio, Steam Audio, PS5 Tempest 3D audio); put the listener on the head, and make close sounds near-field so a whisper at the ear sounds close.

## Shipped games

- **The Last of Us**: Obstruction and occlusion, a mix that changes with game state, and protected dialogue kept the soundscape both realistic and readable. [Aural Immersion: Audio Technology in The Last of Us](https://www.gdcvault.com/play/1020444/Aural-Immersion-Audio-Technology-in)
- **Hitman (2016)**: Routing sound through a graph of rooms and openings lets the player hear events from the right direction across big sandbox levels. [Sound Propagation in Hitman](https://www.gdcvault.com/play/1022774/Sound-Propagation-in-Hitman)

## Sources

- [Steam Audio Unity integration](https://valvesoftware.github.io/steam-audio/doc/unity/index.html) (Valve, 2024). Physically based distance attenuation, air absorption and occlusion in a cross-engine spatialiser.
- [Sound Attenuation](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-attenuation-in-unreal-engine) (Epic Games, 2024). Attenuation shapes, falloff functions, low-pass by distance and occlusion settings.
- [Audio Source (3D Sound Settings)](https://docs.unity3d.com/Manual/class-AudioSource.html) (Unity, 2024). Logarithmic vs linear rolloff, min/max distance and spread.
- [The CIPIC HRTF Database](https://doi.org/10.1109/ASPAA.2001.969552) (V. Ralph Algazi, Richard O. Duda, Dennis M. Thompson, Carlos Avendano, 2001). The measured head-related transfer functions behind many spatialisers, and why HRTFs vary per listener.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/audio-attenuation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
