# Hitbox and hurtbox

Also called: hit box, hurt box, fighting game collision boxes, attack collider, damage collider, weapon collider, melee hit detection, active frames, frame data, hitbox layers, swing hit detection, multi-hit prevention.

The shape that hurts people and the shape that can be hurt are different things. A hitbox follows the fist or the blade and exists only for the few frames when the attack is dangerous. A hurtbox covers the body and is almost always there. Damage happens when an active hitbox touches someone else's hurtbox. Keeping them apart lets you make a sword a little generous and a dodge a little forgiving without touching the artwork.

**Read first** [SF Seminar, Hour 7: The Basics of Boxes](https://web.archive.org/web/20240531142536/https://game.capcom.com/cfn/sfv/column/131422?lang=en) by Capcom (Shadaloo C.R.I.). The Street Fighter team defines hurtboxes, hitboxes and collision (push) boxes and how they interact each frame. Archived copy, because the live site blocks automated access.

## When to use it

Use separate shapes in fighting games, melee combat and shooters with weak spots. A puzzle game or a simple shoot 'em up can use one shape per object. For the player, a hurtbox smaller than the sprite feels fair, and for attacks a hitbox slightly larger does.

## When not to use it

Don't build startup, active and recovery frame data for a game where damage comes from projectiles or touch only, such as a shoot 'em up or a puzzle game; one collider per object is enough there. Don't give every enemy in a crowd per-limb hurtboxes unless the game has weak spots; one capsule is cheaper and easier to tune. In physics-driven VR melee, gate damage on impact speed instead of animation frames.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give each attack three phases counted in frames: startup, active and recovery. Enable the hitbox only while active. Test it against hurtboxes on the other team. Remember who was hit in this swing and skip them until the next one starts. Use a separate shape to keep bodies from overlapping.

- **Unity:** Trigger colliders on a 'Hitbox' layer, enabled by animation events; keep a HashSet of victims per swing. Physics.OverlapCapsuleNonAlloc each active frame avoids missed triggers.
- **Unreal:** AnimNotifyState for active frames; inside it sweep between weapon sockets from last to current frame (SweepMultiByChannel) and track hit actors per swing.
- **Godot:** Area2D/Area3D hitbox with monitoring toggled from AnimationPlayer; Hurtbox Area with monitorable; check `area_entered`.

## Symptoms

- attacks hit during wind-up or recovery
- one swing hits the same enemy many times
- hits register on sprite overlap that looks wrong

## Mistakes to avoid

Using the sprite's rectangle, with its empty corners and its long scarf. Clearing the list of victims every frame, so one swing hits three times. Leaving the hitbox on when the attack is interrupted. Building all of this with no way to draw the boxes on screen, when that view is how you will find every other bug.

## Check that it worked

Add a debug toggle that draws all hitboxes and hurtboxes, and keep it. Then write a test that swings at a dummy 100 times and asserts exactly one hit per target per swing, and that damage is only dealt on frames inside the active window (for example frames startup+1 to startup+active). Interrupt a swing on every frame of its animation and assert the hitbox is off by the next frame. Log the frame of each hit so you can compare the real active window with the design.

## In VR

Physics-driven melee (as in Blade & Sorcery) replaces active frames with velocity: the weapon is always 'out', and damage depends on impact speed and the part that hit. Gate hits by minimum relative velocity and by a per-target cooldown instead of animation frames.

## Shipped games

- **Celeste / TowerFall**: Splitting the world into Solids and Actors that move pixel by pixel keeps platformer collision tight and stops objects passing through walls. [Celeste & TowerFall Physics](https://maddymakesgames.com/articles/celeste_and_towerfall_physics)

## Sources

- [SF Seminar, Hour 7: The Basics of Boxes](https://web.archive.org/web/20240531142536/https://game.capcom.com/cfn/sfv/column/131422?lang=en) (Capcom (Shadaloo C.R.I.), 2019). The Street Fighter team defines hurtboxes, hitboxes and collision (push) boxes and how they interact each frame. Archived copy, because the live site blocks automated access.
- [SF Seminar, Hour 9: The Basics of Attacking — Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) (Capcom (Shadaloo C.R.I.), 2019). How an attack is built from startup, active and recovery frames, which decide when a hitbox exists. From the Street Fighter team.
- [Masahiro Sakurai on Creating Games (channel)](https://www.youtube.com/@sora_sakurai_en) (Masahiro Sakurai, 2023). Episodes on hit detection shape and generosity in action games.
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) (Christer Ericson, 2004, Ch. 4 Bounding Volumes). Choosing capsule vs box vs sphere for hurtboxes and how to test them cheaply.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/hitbox-hurtbox

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
