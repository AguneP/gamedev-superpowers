# Invincibility frames

Also called: i-frames, iframes, mercy invincibility, invulnerability, invuln frames, damage immunity, post-hit invincibility, dodge roll i-frames, grace period after hit, blinking sprite, knockback invincibility, SetCanBeDamaged.

Touch a spike for a sixth of a second and the game checks the collision ten times. If every check takes health, one mistake costs the whole bar. Invincibility frames end that: the first hit counts, then the character ignores damage for a moment and has time to move away. The blinking sprite tells the player they are safe. Dodge rolls use the same idea, with the safe window placed at the start of the roll.

**Read first** [Masahiro Sakurai on Creating Games (channel)](https://www.youtube.com/@sora_sakurai_en) by Masahiro Sakurai. Several episodes on invincibility, dodge frames and fairness in action games.

## When to use it

Use it for players in action games and for anything that can stand inside a hazard. Give most enemies no timer, or quick weapons will feel weak; remember which targets each swing already hit instead. Shorten the window on harder settings.

## When not to use it

Don't give enemies a shared invincibility timer from every hit, since a weak hit then blocks a strong one; track what each swing already hit instead. Don't use it for continuous damage such as lava or poison, where a damage tick rate is the right tool. In games with one-hit deaths or no health there is nothing to protect.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

When damage is accepted, start a timer of 0.5 to 1 s and reject new damage while it runs. Blink or tint the character for exactly that long, and push them away from the source so they are clear when it ends. For a dodge, set the safe window in the animation data. Pits and scripted deaths ignore the timer.

- **Unity:** Store `invulnerableUntil = Time.time + duration` and early-out in your damage handler; blink by toggling Renderer.enabled on unscaled time.
- **Unreal:** AActor::SetCanBeDamaged(false) plus a timer, or a Gameplay Tag (State.Invulnerable) blocking GameplayEffects in GAS.
- **Godot:** A Timer node; disable the Hurtbox Area's `monitorable` or ignore damage while it runs.

## Symptoms

- player dies instantly from overlapping hits
- damage ticks every frame while touching an enemy

## Mistakes to avoid

Stopping the blink before the protection ends, or after it. The player trusts what they see, so both must use one timer. Leaving the character inside the hazard when the window closes, which makes a slow version of the same bug. Giving an enemy one shared timer, so a weak hit blocks a strong one. Flashing the whole screen at high contrast, which can trigger seizures.

## Check that it worked

Stand the player in a spike for 3 seconds and assert the number of accepted hits equals ceil(3 / window), for example 6 at 0.5 s, and not one per frame; repeat at 30 and 144 fps and get the same count. Log the timestamps of accepted damage. Assert that the blink ends within one frame of the protection ending because both use one timer, that pits still kill during the window, and that the knockback leaves the player outside the hazard when it ends.

## In VR

Fast full-screen or full-body blinking near the face is uncomfortable and a photosensitivity risk in a headset. Prefer a color tint on the hands, a soft vignette and a haptic cue.

## Sources

- [Mercy Invincibility (trope page, with game history)](https://tvtropes.org/pmwiki/pmwiki.php/Main/MercyInvincibility) (TV Tropes, 2024). Catalog of how classic games implement post-hit invulnerability, its typical lengths and its visual language (blinking, knockback).
- [Masahiro Sakurai on Creating Games (channel)](https://www.youtube.com/@sora_sakurai_en) (Masahiro Sakurai, 2023). Several episodes on invincibility, dodge frames and fairness in action games.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Polish metrics chapter). Blinking and knockback as feedback that communicates the state change.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/invincibility-frames

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
