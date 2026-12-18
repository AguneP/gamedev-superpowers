# Attack phases and cancel windows

Also called: startup frames, active frames, recovery frames, frame data, animation cancel, cancel window, wind-up, anticipation, commitment, combo window, Anim Notify State.

Wind-up, active frames, recovery, and when you may bail out. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/attack-phases-and-cancel-windows/

## Symptoms

- attacks feel sluggish or unresponsive
- players can spam an attack with no risk
- enemies hit you before you can react
- a dodge pressed during an attack is ignored

## Use it when

Use it for any melee or ability system where actions take time: brawlers, action RPGs, fighting games, shooters with melee or reload animations. Use short startup and generous cancels for heroic, fast games; long recovery and few cancels for deliberate games where commitment is the point.

## Do not use it when

Do not add cancel windows that let every attack chain into every other; that removes commitment. Do not use frame counts at a variable frame rate.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Model each attack as data: startup, active and recovery durations in seconds (or frames at a fixed rate), hitbox shape per active frame, and a list of cancel windows (time range plus allowed follow-ups such as dodge, next combo hit or block). Run attacks as a state machine on the fixed simulation step. Enable the hitbox only during active frames. Buffer inputs pressed in recovery and execute them at the first frame a cancel window allows. Log each attack's phases for tuning.

- **Unity:** Drive phases from code on a fixed step, not from Animator state exit times; use Animation Events only for cosmetic cues. Enable hitbox colliders from the phase state.
- **Unreal:** Use Anim Notify States for active and cancel windows on montages, but keep authoritative timing in the ability (GAS) so it does not depend on frame rate; montages can be interrupted with Montage_Stop or a section jump.
- **Godot:** Use an AnimationPlayer with method tracks for cosmetic cues and a state machine in _physics_process for phases; enable the hitbox Area2D or Area3D only in the active state.

## Traps

Running phase timers on animation events that can be skipped at low frame rates. Letting the hitbox stay on for the whole swing animation. Making every attack cancel into dodge from frame one, which removes all risk. Dropping inputs pressed during recovery instead of buffering them for the cancel window.

## Check that it worked

Log phase start and end times for each attack and compare them with the tuning data at 30, 60 and 144 fps. Test that a dodge pressed during recovery fires exactly when the cancel window opens, and that the hitbox is off outside the active frames (debug-draw it).

## In VR

Physical VR melee has no startup set by the game: the player's arm is the wind-up. Use these phases for enemy attacks (telegraph and recovery windows) and for abilities, not for the player's own swing.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [SF Seminar, Hour 9: The Basics of Attacking – Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) (Capcom (Shadaloo C.R.I.), 2019). Capcom's own explanation of startup, active and recovery frames and how they decide which attacks are safe.
- [Master of the Katana: Melee Combat in Ghost of Tsushima](https://gdcvault.com/play/1027019/Master-of-the-Katana-Melee) (Chris Zimmerman (Sucker Punch), 2021). Sucker Punch on building Ghost of Tsushima's melee: commitment, enemy attack timing, and making hard fights readable.
- [Anatomy of an Enemy Attack in Dark Souls 3](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) (Jerry Zhang, 2022). Breaks a Dark Souls 3 enemy attack into anticipation, attack and recovery phases and explains how each gives the player a choice.
- [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37402.37407) (John Lasseter, 1987). Anticipation, follow-through and timing from traditional animation; the wind-up and recovery phases are these principles applied to combat.
