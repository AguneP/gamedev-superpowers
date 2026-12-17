# Fitts's law and aim assist

Also called: Fitts law, Fitt's law, target size, aim assist, aim snapping, hit area, touch target size, button size, bullet magnetism, sticky aim, UI hit target, infinite screen edges.

Fitts's law says the time to hit a target grows with the distance to it and shrinks with its size: movement time = a + b · log2(distance / width + 1). Doubling a button's size or halving its distance saves the same time. In menus this means important buttons should be large and near where the cursor or thumb already is, and screen edges and corners count as huge targets for a mouse because the pointer stops there. In aiming, the same law explains why small, distant enemies on a gamepad are so hard. Aim assist effectively makes targets bigger (bullet magnetism, larger hitboxes) or the cursor slower near them (friction, stickiness), and good assist does this without the player noticing.

**Read first** [Fitts' Law as a Research and Design Tool in Human-Computer Interaction](https://doi.org/10.1207/s15327051hci0701_3) by I. Scott MacKenzie. The Shannon formulation MT = a + b·log2(D/W + 1) used in HCI today, with worked examples for pointing devices.

## When to use it

Menus, HUD buttons, inventory grids, radial menus, touch controls, cursor-based UI on controllers, and aiming with sticks or motion controls. Also useful for estimating how hard a target is to hit when balancing.

## When not to use it

Don't tune for Fitts's law where there is no pointer: pure keyboard or gamepad focus navigation depends on neighbor order, not distance. Don't add aim assist to mouse play or to competitive and cross-play modes without asking, because it changes fairness. Turn-based games with big buttons usually need nothing. Enlarging an enemy's hit area changes difficulty, so check that it still looks fair.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Size interactive UI targets to at least 9 mm physical / 44 pt on touch and 2° of visual angle on TV/VR, place the most-used actions nearest the default cursor or thumb position, and for controller aiming apply aim friction (reduce look sensitivity to ~40-60% inside a cone of 1.5× target angular radius) plus mild magnetism only on the current target, tuned per input device and scaled down for mouse.

- **Unity:** UI Toolkit/uGUI: enlarge hit areas with padding or a transparent Image raycast target; for aim assist, adjust the Input System processor or Cinemachine input gain near targets.
- **Unreal:** UMG buttons with padding and minimum desired size; aim assist by scaling look input in the PlayerController's input processing when a target is inside a cone.
- **Godot:** Control nodes with custom_minimum_size and larger focus/click rects; scale look input in _unhandled_input based on angle to the nearest target.

## Symptoms

- players overshoot menu items with the stick
- misclicks on small UI buttons
- controller players cannot hit distant enemies
- aim assist feels like the game is playing itself
- mouse players complain about aim assist

## Mistakes to avoid

Tiny close buttons next to big destructive ones. Making the target bigger visually but not its hit area. Aim assist that snaps to targets behind the one the player meant. Same assist strength for mouse and gamepad. Measuring difficulty by pixel size without accounting for screen distance or FOV.

## Check that it worked

Write a test that walks the UI tree and prints every interactive control whose hit rectangle is under 44 pt (touch) or 2 degrees of visual angle (TV and VR); the list should be empty. Add a debug overlay that draws the real hit rectangles. For aim assist, run a scripted gamepad aimer with noise at the same targets with assist on and off: expect a modest gain (about 10-25% more hits, not near 100%) and no change for mouse.

## In VR

Pointing with a hand ray amplifies hand jitter with distance, so targets must be measured in visual angle, not pixels; keep UI within arm's reach and use direct touch for small items.

## Shipped games

- **Half-Life: Alyx**: The gravity gloves add a lock-on step between selecting and pulling, each stage with its own sound, so the player and the game always agree on which object is coming. [VR Design Unpacked: The Incredible Details of 'Half-Life: Alyx'](https://www.roadtovr.com/these-details-make-half-life-alyx-unlike-any-other-vr-game-inside-xr-design/)

## Sources

- [Fitts' Law as a Research and Design Tool in Human-Computer Interaction](https://doi.org/10.1207/s15327051hci0701_3) (I. Scott MacKenzie, 1992). The Shannon formulation MT = a + b·log2(D/W + 1) used in HCI today, with worked examples for pointing devices.
- [The information capacity of the human motor system in controlling the amplitude of movement](https://doi.org/10.1037/h0055392) (Paul M. Fitts, 1954). The original experiments: movement time grows with the log of distance over target width.
- [Towards a standard for pointing device evaluation, perspectives on 27 years of Fitts' law research in HCI](https://doi.org/10.1016/j.ijhcs.2004.09.001) (R. William Soukoreff, I. Scott MacKenzie, 2004). How to measure throughput properly (effective width, ISO 9241-9) if you want to compare input devices or aim settings.
- [The effectiveness (or lack thereof) of aim-assist techniques in first-person shooter games](https://doi.org/10.1145/2556288.2557308) (Rodrigo Vicencio-Moreira, Regan L. Mandryk, Carl Gutwin, Scott Bateman, 2014). Compares target gravity, sticky targets, bullet magnetism and others: which ones help weak players without being obvious.
- [Signal-dependent noise determines motor planning](https://doi.org/10.1038/29528) (Christopher M. Harris, Daniel M. Wolpert, 1998). Motor noise grows with the size of the command, which predicts smooth velocity profiles and Fitts' speed-accuracy trade-off.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/fitts-law

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
