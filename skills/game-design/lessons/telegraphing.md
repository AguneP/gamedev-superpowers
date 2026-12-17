# Telegraphing attacks

Also called: wind-up, attack telegraph, anticipation, enemy tells, boss tells, fair attacks, reaction time, ground marker, AOE indicator, attack warning, Anim Notify State, attack tokens.

A telegraph is the warning before an attack: a wind-up pose, a glow, a sound, a ground marker. It makes damage feel fair, because a hit the player could have avoided is a lesson, while one they could not see is a cheat. Reacting takes time: a quarter of a second just to respond to a simple light, more when the player must choose which way to dodge. So the gap between the first clear warning and the damage frame has to be longer than that, and longer still for new players, crowds of enemies or attacks from off-screen. Strong telegraphs differ from everything else in one basic feature (color, a sudden pause, a distinct sound) so they stand out without searching. Difficulty can then come from shorter windows, feints and overlapping attacks, not from hidden information.

**Read first** [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37402.37407) by John Lasseter. Anticipation, staging, squash-and-stretch and timing, explained for 3D; anticipation is the animator's word for a telegraph.

## When to use it

Melee and ranged enemy attacks, boss patterns, environmental hazards (falling rocks, lasers), and any player-avoidable damage. Less needed for chip damage the player cannot avoid by design.

## When not to use it

Don't lengthen wind-ups for attacks that are meant to be unavoidable or are only chip damage, or in games where raw reflex is the skill, such as bullet hells; show projectile positions clearly instead. In a fighting game the frame data is the design, so don't add 400 ms to fast moves. Before changing timings, check that the complaint is not really a hitbox out of sync with the animation or an attacker that is off screen.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give every damaging attack an anticipation phase of at least 400 ms (250 ms for fast jabs on hard difficulty, 600+ ms for big hits and off-screen attackers) with a held key pose, one pre-attentive cue (a color flash, a sound sting or a ground decal) that starts on the first anticipation frame, and a damage window that begins only after it; drive the timings from data per attack, and scale anticipation by difficulty rather than enemy damage alone.

- **Unity:** Put anticipation/active/recovery phases in Animation Events or Timeline signal tracks; drive hitbox enable from the same events so retiming the clip keeps them in sync.
- **Unreal:** Anim Notify States for the anticipation and active windows; Gameplay Cues for the flash and sound; Gameplay Ability System tags to limit simultaneous attackers.
- **Godot:** AnimationPlayer method-call and property tracks toggle the hitbox and tell effects on exact frames; an attack-token autoload limits concurrent attackers.

## Symptoms

- players say they got hit by nothing
- deaths cluster on one enemy type
- players mash dodge constantly instead of reacting
- hard mode feels unfair rather than hard
- players cannot tell which enemy is about to attack

## Mistakes to avoid

Wind-ups shorter than reaction time (under ~250 ms) for avoidable attacks. Tells that are the same color or sound as normal idle animation. Several enemies attacking at once with no attack-token limit. Telegraph and hitbox out of sync after animation retiming. Off-screen attacks with no audio cue.

## Check that it worked

Write a test that loops over all attack data and fails if the time from the first tell frame to the first damage frame is under the minimum (400 ms by default, 250 ms for fast jabs on hard) or if the hitbox turns on before the anticipation ends. Log that gap in milliseconds per attack in a real run, at 30, 60 and 144 fps. In playtests, count how many players are hit by each attack on their third encounter; flag any attack that still hits more than 70%.

## In VR

Attacks can come from any direction and the player's body is the hitbox, so add spatial audio tells and peripheral cues for attacks outside the view, and give longer wind-ups because physical dodges are slower than a button.

## Shipped games

- **DOOM (2016)**: Dropping regenerating health and cover, and making health and ammo come from enemies, pushes players toward danger instead of away from it. [Embracing Push Forward Combat in 'DOOM'](https://gdcvault.com/play/1024940/Embracing-Push-Forward-Combat-in)

## Sources

- [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37402.37407) (John Lasseter, 1987). Anticipation, staging, squash-and-stretch and timing, explained for 3D; anticipation is the animator's word for a telegraph.
- [A feature-integration theory of attention](https://doi.org/10.1016/0010-0285(80)90005-5) (Anne M. Treisman, Garry Gelade, 1980). Single features (color, motion, orientation) pop out in parallel; combinations need serial attention. This is why a tell should differ in one strong feature.
- [Factors influencing the latency of simple reaction time](https://doi.org/10.3389/fnhum.2015.00131) (David L. Woods, John M. Wyma, E. William Yund, Timothy J. Herron, Bruce Reed, 2015). Calibrated reaction-time test on 1,469 adults: mean visual simple RT of 213 ms after correcting for hardware delay, slower with age.
- [Attention and Visual Memory in Visualization and Computer Graphics](https://doi.org/10.1109/TVCG.2011.127) (Christopher G. Healey, James T. Enns, 2012). Survey of pre-attentive features and change blindness, with practical rules for what the eye notices in a busy scene.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 28 Beyond the Kung-Fu Circle: A Flexible System for Managing NPC Attacks). Limiting how many enemies attack at once so each attack can be read and answered.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/telegraphing

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
