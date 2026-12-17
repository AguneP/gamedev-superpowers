# Hit stop

Also called: hitstop, hit pause, hit freeze, impact frames, freeze frames, hitlag, hit lag, frame freeze, juice, game feel, CustomTimeDilation, weighty hits.

A fast sword passes through its target in two or three frames, and players barely see the two touch. Hit stop holds both characters still at the moment of contact, for a little under a tenth of a second. That pause reads as weight. Sparks, sound and the interface keep going, so the game looks like it hit something and not like it stuttered. In the demo both swings are identical, and only the bottom one stops.

**Read first** [Masahiro Sakurai on Creating Games — Hitstop (and the follow-up on hit stop techniques)](https://www.youtube.com/@sora_sakurai_en) by Masahiro Sakurai. The Smash Bros. director explains why the freeze exists, how its length scales with damage, and the extra tricks layered on it (target shake, smear frames).

## When to use it

Use it for melee hits, parries, heavy landings and finishing blows. Keep it very short, or leave it out, for rapid-fire weapons and for anything that hits many targets at once. In an online game, freeze only the visuals unless the simulation agrees on the pause.

## When not to use it

Don't add hit stop to rapid-fire weapons, to attacks that hit many targets at once, or to ranged shooters where every shot would stutter. In an online game freeze only the visuals unless both sides agree on the pause, or the simulations drift apart. If a hit feels weak, check sound, flash and knockback before adding a freeze. Never freeze anything the player holds in VR.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

When a hit connects, hold both fighters for 50 to 120 ms, longer for heavier attacks. Store the remaining pause on each character and count it down with real time. Keep reading input and buffering it during the pause. Leave particles, audio, camera and UI running, and let the target tremble by a pixel or two.

- **Unity:** Prefer per-object freeze (Animator.speed = 0, cache and zero Rigidbody velocity) over Time.timeScale. If you use timeScale, drive the stop timer with Time.unscaledDeltaTime.
- **Unreal:** Set CustomTimeDilation on the attacker and victim actors (≈0.01) and restore it with a real-time timer. Global time dilation also slows Niagara and UI animations.
- **Godot:** AnimationPlayer.speed_scale = 0 on both fighters. Engine.time_scale is global, so time the stop with a SceneTreeTimer created with ignore_time_scale = true.

## Symptoms

- hits feel weightless
- players can't tell whether an attack connected
- combat feels floaty

## Mistakes to avoid

Setting the global time scale to zero, then waiting on a timer that is frozen too. Restarting the pause on every frame the blade overlaps, which locks both fighters in place. Giving a light jab and a hammer the same pause, so neither one feels heavy. Dropping the button the player pressed during the freeze, which breaks combos.

## Check that it worked

Log the real duration of each freeze in milliseconds: light hits 50-70 ms, heavy hits 100-120 ms, and a hard cap around 150 ms even when hits overlap. Run it at 30, 60 and 144 fps and assert the duration is the same within one frame. Assert that a button pressed during the freeze is performed right after it, and that particles, audio and UI still advance during it. Capture frames around contact with the freeze on and off and compare.

## In VR

Never freeze anything the player is holding or the head: tracked hands can't stop, and a frozen weapon slips out of the hand. Slow or freeze the VICTIM (and its ragdoll), add a short controller haptic pulse and an audio transient.

## Sources

- [Masahiro Sakurai on Creating Games — Hitstop (and the follow-up on hit stop techniques)](https://www.youtube.com/@sora_sakurai_en) (Masahiro Sakurai, 2022). The Smash Bros. director explains why the freeze exists, how its length scales with damage, and the extra tricks layered on it (target shake, smear frames).
- [Juice It or Lose It](https://www.youtube.com/watch?v=Fy0aCDmgnxg) (Martin Jonasson, Petri Purho, 2012). Live demo adding hit pause, shake and particles one by one to a Breakout clone, so you see each effect's contribution.
- [Secrets of Game Feel and Juice](https://www.youtube.com/watch?v=216_5nu4aVQ) (Mark Brown (Game Maker's Toolkit), 2015). Short, well-chosen examples of freeze frames and related feedback in shipped games.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Polish metrics chapter (effects that sell impacts)). Frames hit stop as 'polish' that changes perceived physicality without changing the simulation.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/hit-stop

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
