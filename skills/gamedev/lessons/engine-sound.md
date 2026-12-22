# Engine sound

Also called: engine sound, rpm loop, crossfade, granular synthesis, firing frequency, exhaust note, pitch shift, REV, engine load, tachometer, spectrogram.

Rev an engine and hear why one loop turns into a toy. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/engine-sound/

## Symptoms

- engine sounds like a toy
- engine sounds like a vacuum cleaner
- engine sound clicks
- engine pitch jumps in steps
- engine sound does not react to the gas
- all cars sound the same

## Use it when

Use layered loops or grains for the car the player drives, because they will hear it for hours. For other cars, two or three loops with pitch are enough, and far traffic can share a road noise. For a toy or cartoon car, one pitched loop may be the right joke.

## Not when

Do not build a granular engine for cars that only pass by. Do not add distortion to make an engine feel strong before the off-throttle layer exists. Do not ship recordings of a real car without the rights to them.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of loops and the gap between them: how toy-like the revs sound
- Load layer: whether the engine answers the foot
- Firing order and small differences between cylinders: character at idle
- Exhaust resonances: size of the car
- Tire, wind and road layers: sense of speed
- Gear changes: the drop in revs and the gap in the pull
- Mix: the engine must leave room for tires, since they announce a slide

## Shipping bar

What a shipped version does that a first working version leaves out: Each car is a set of well over one hundred sound files, layered and crossfaded by physics inputs in Project CARS. Forza drives its audio from rpm, throttle, engine load, torque, boost pressure, clutch, gear and many more values from the simulation.

Signs of the first-try version, to look for in a render or a run:
- One loop pitched from idle to redline
- Lifting off the gas changes only the volume
- The note follows the speed and does not drop on a gear change

From [Vehicle Engine Design: Project CARS, Forza Motorsport 5 and REV](https://designingsound.org/2014/08/11/vehicle-engine-design-project-cars-forza-motorsport-5-and-rev/).

## Targets and checks

Record a slow rev from idle to redline and look at its spectrogram: the firing line must rise at rpm/60*cylinders/2 while the bright bands of the exhaust stay level. No jump in loudness over 2 dB where two loops cross. Hold each engine speed for 10 s and listen for clicks and beating. At the same rpm, on and off the throttle must be clearly different with closed eyes. Count voices with 20 cars in view.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Drive the engine sound from two smoothed inputs, rpm and load, both read from the drivetrain and never from speed or from the button. Prepare loops at 5 to 8 engine speeds, on and off the throttle, cut on full engine cycles. Pick the two loops around the current rpm, set playbackRate = rpm / loopRpm on both, fade them with equal power on a logarithmic scale, and fade on and off the throttle by load. Smooth parameters over 15 to 30 ms. Add separate layers for intake, exhaust, tires by slip, wind by speed and gear changes. For grains, analyze one slow sweep into cycle start points, play two cycles at a time from a random pick near the wanted rpm and overlap them by half. Limit full engines to the player's car and give the rest a cheap version.

- **Unity:** Use one AudioSource per loop with loop on, and set pitch = rpm / loopRpm and volume each frame. Start all of them with PlayScheduled at the same dspTime so they stay in step. For grains or synthesis, write samples in OnAudioFilterRead. FMOD and Wwise do the blending with an rpm and a load parameter.
- **Unreal:** Build a MetaSound with Float inputs for RPM and Load. Use Wave Player nodes in loop mode with Pitch Shift in semitones, 12*log2(rpm/loopRpm), and equal-power crossfades. Set the inputs from the vehicle movement component's engine rotation speed on a smoothed value.
- **Godot:** Use one AudioStreamPlayer3D per loop with pitch_scale = rpm / loop_rpm and volume_db from the fade, with loops switched on in the import. AudioStreamGenerator lets you push grains or synthesized samples, at the cost of script time.

## Traps

Stretching one loop over the whole range. Fading by rpm alone, so lifting off the gas changes nothing. Loops that do not start and end on a full engine cycle, which click on every pass. A straight crossfade, which dips in the middle. Setting the pitch once per frame without smoothing, which sounds like stairs. Taking rpm from the speed and forgetting the gear, so the note never drops on a change. Starting the loops of two layers at random points, so they beat against each other.

## Variants

Ways to play an engine at any speed.

- **One pitched loop** (early games, small games): Play one recording faster or slower. Cost: 1 voice. Good: One file.. Watch out: The pipe's resonances move with the note, so it sounds small when it revs..
- **Crossfaded loops** (most racing games in 2014): Several loops at fixed speeds, on and off the throttle, faded by rpm and load. Cost: 4 voices playing at once, many files. Good: Runs everywhere and gives the designer control.. Watch out: Recording and cutting takes long, and wide gaps sound synthetic..
- **Grains from a sweep** (REV, 2013): Cut one slow rev into single piston firings and play the ones near the wanted speed. Cost: a few short voices and a list of cut points. Good: Real cycles at every speed from few recordings.. Watch out: Can sound synthetic when it holds one speed; it needs careful cutting..
- **Synthesis** (small downloads): Make the bangs and the resonances in code. Cost: processor time, no files. Good: Any engine from a handful of numbers.. Watch out: Hard to make it sound like one real car..

## In VR

Place the engine, the exhaust and the tires as separate sources around the driver, and close the sound in when the windows are shut. The player's head moves inside the car, so a single source in the center sounds wrong.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Vehicle Engine Design: Project CARS, Forza Motorsport 5 and REV](https://designingsound.org/2014/08/11/vehicle-engine-design-project-cars-forza-motorsport-5-and-rev/) (Designing Sound, 2014). The people behind two big racing games and one tool describe loops against grains, and disagree with each other in useful ways.
- [Case Study: The Sounds of Racer](https://web.dev/case-studies/racer-sound) (Plan8 (web.dev), 2013). Three sound files instead of dozens: what a small web game kept and what it gave up, with the reasons.
- [Evaluation of Car Engine Sound Design Methods in Video Games](https://www.diva-portal.org/smash/get/diva2:1557027/FULLTEXT01.pdf) (Harald af Malmborg, 2021). A listening test of loops against grains. Grains were judged more realistic (p = 0.041); how well the engine answered the player showed no clear difference (p = 0.26).
