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

## Not when

Do not add cancel windows that let every attack chain into every other; that removes commitment. Do not use frame counts at a variable frame rate.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Startup (wind-up): time from the press to the first active frame. It makes the hit readable and gives it weight; at zero the hit lands on the press.
- Active window and hitbox size: how long and how wide the attack can connect.
- Recovery: how long the attacker is committed and open afterwards.
- Cancel rules: which actions can interrupt which phase (dodge, dash, jump, next hit, being hit).
- Input buffer: presses made during recovery that fire when a window opens.
- Contact response: target recoil or stagger, knockback, hit flash, impact sound, camera, and a contact pause on heavy hits.
- Enemy telegraph: the pose and time before an enemy's active frames, which decides whether the player can react.

## Shipping bar

What a shipped version does that a first working version leaves out: Dark Souls 3 enemy attacks open with a pose that telegraphs the attack and an attack signal, both before the hitbox turns on. In fast attacks the hitbox is active for only 2 to 4 frames and is several times the size of the weapon model, so a hit is not missed between frames.

Signs of the first-try version, to look for in a render or a run:
- The hit lands on the frame the attack starts, with nothing to read beforehand
- The hitbox stays on for the whole animation
- Fast swings pass through targets between frames because the hitbox is the size of the weapon

From [Anatomy of an Enemy Attack in Dark Souls 3](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3).

## Targets and checks

Log phase start and end times for each attack and compare them with the tuning data at 30, 60 and 144 fps. Measure the time from the press to the first active frame and from the last active frame to regained control. Test that a dodge pressed during recovery fires exactly when the cancel window opens, and that the hitbox is off outside the active frames (debug-draw it). For every action that could interrupt an attack before the change, press it in each phase and assert the result matches the cancel table. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Model each attack as data: startup, active and recovery durations in seconds (or frames at a fixed rate), hitbox shape per active frame, and a list of cancel windows (time range plus allowed follow-ups such as dodge, next combo hit or block). Give every attack a startup the animation can show, even a short one, and enable the hitbox only during active frames. Size and time the hitbox for the simulation rate: a fast swing with a weapon-sized hitbox misses targets between steps. For every other action the character has (move, jump, dodge, dash, block, being hit), decide whether it can interrupt each phase, record that in the attack data, and keep every cancel that worked before the change. Run attacks as a state machine on the fixed simulation step. Buffer inputs pressed in recovery and execute them at the first frame a cancel window allows. Log each attack's phases for tuning.

- **Unity:** Drive phases from code on a fixed step, not from Animator state exit times; use Animation Events only for cosmetic cues. Enable hitbox colliders from the phase state.
- **Unreal:** Use Anim Notify States for active and cancel windows on montages, but keep authoritative timing in the ability (GAS) so it does not depend on frame rate; montages can be interrupted with Montage_Stop or a section jump.
- **Godot:** Use an AnimationPlayer with method tracks for cosmetic cues and a state machine in _physics_process for phases; enable the hitbox Area2D or Area3D only in the active state.

## Traps

Running phase timers on animation events that can be skipped at low frame rates. Letting the hitbox stay on for the whole swing animation. Making every attack cancel into dodge from frame one, which removes all risk. Dropping inputs pressed during recovery instead of buffering them for the cancel window. Adding effects at contact while the attack still hits on the frame of the press, so there is no wind-up for them to pay off. Adding a phase without deciding what dash, jump or taking damage do during it, which breaks cancels that worked before.

## In VR

Physical VR melee has no startup set by the game: the player's arm is the wind-up. Use these phases for enemy attacks (telegraph and recovery windows) and for abilities, not for the player's own swing.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [SF Seminar, Hour 9: The Basics of Attacking – Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) (Capcom (Shadaloo C.R.I.), 2019). Capcom's own explanation of startup, active and recovery frames and how they decide which attacks are safe.
- [Master of the Katana: Melee Combat in Ghost of Tsushima](https://gdcvault.com/play/1027019/Master-of-the-Katana-Melee) (Chris Zimmerman (Sucker Punch), 2021). Sucker Punch on building Ghost of Tsushima's melee: commitment, enemy attack timing, and making hard fights readable.
- [Anatomy of an Enemy Attack in Dark Souls 3](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) (Jerry Zhang, 2022). Breaks a Dark Souls 3 enemy attack into anticipation, attack and recovery phases and explains how each gives the player a choice.
- [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37402.37407) (John Lasseter, 1987). Anticipation, follow-through and timing from traditional animation; the wind-up and recovery phases are these principles applied to combat.

Shipped games:

- **Ghost of Tsushima**: An enemy's opening attack winds up long enough to react, and follow-ups can be faster because the player is anticipating. One enemy may start winding up while another finishes, as long as the hits land at separate times. [Master of the Katana: Melee Combat in 'Ghost of Tsushima'](https://www.youtube.com/watch?v=1ih5BxnJu2I)
