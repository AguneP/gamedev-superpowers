# Camera look-ahead and forward focus

Also called: look-ahead, camera lead, forward focus, platform snap, camera window, Scroll Back, Lookahead Time, Position Composer, Framing Transposer, camera lag.

Show the player what is coming, not where they have been. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-look-ahead/

## Symptoms

- players run into enemies they could not see coming
- the camera bounces on every jump
- quick turns make the view swing and feel seasick
- half the screen shows where the player has already been

## Use it when

Use look-ahead in side-scrollers and top-down games where the player moves fast in one direction and threats come from the front. Use a plain deadzone in slow, exploration-heavy games. Use platform snap in platformers with frequent jumps. Combine with manual camera control or level-placed camera zones where the level needs a specific frame.

## Not when

Do not use velocity-based look-ahead in games with frequent direction changes, such as fighting or tight platforming; use a deadzone. Do not apply vertical look-ahead when falls are short and frequent.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Offset distance, set by how far ahead a threat must be seen at run speed
- What picks the side: facing, velocity, aim or a held direction
- Threshold before the side switches
- Speed of the switch, alone or tied to the player's speed
- Vertical rule, separate from the horizontal one
- Level limits and regions, which cut the offset short
- Smoothing, which adds lag on top of the offset

## Shipping bar

What a shipped version does that a first working version leaves out: Shipped games keep the forward offset from flipping on every turn. Super Mario World holds its current anchor while the player heads back, until Mario crosses a set threshold. Cave Story slides the focus from one side to the other and faster the faster the player walks. Bonanza Bros. moves the focus at about twice the walk speed and only while the character moves. Jazz Jackrabbit 2 moves it with the held direction and returns when the button is released.

Signs of the first-try version, to look for in a render or a run:
- The camera swings across the screen each time the player taps the other way
- The view jumps to the other side in a frame or two after a turn
- The focus keeps sliding while the character stands still
- Running at full speed, the character sits at center or ahead of it, with less view in front than behind

From [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gdcvault.com/play/1022243/Scroll-Back-The-Theory-and).

## Targets and checks

Log the screen distance ahead of the player in the facing direction and check it stays above 60% of the screen while running at full speed. A camera locked on the player gives 50%, so a lower limit would pass without any look-ahead. Record the camera y during a series of jumps on flat ground and check it does not move. Run at 30, 60 and 144 fps and compare camera paths. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Compute the camera target as player position plus a forward offset of 25-35% of the screen width in the facing direction. Switch the offset side only after the player moves a threshold (for example 70 px or 0.3 s) in the new direction. Smooth the camera toward the target with an exponential filter of 0.15-0.3 s (frame-rate independent: k = 1 - exp(-dt/tau)). Move vertically only when the player lands on a new height, or when they leave a vertical window. Draw the target, window and thresholds in a debug overlay.

- **Unity:** Cinemachine Position Composer (Framing Transposer in version 2) has Lookahead Time, Lookahead Smoothing, Lookahead Ignore Y, Dead Zone and Hard Limits. Lookahead predicts from the target's motion, so it swings on quick turns; for a lead that waits for a committed turn, move the Screen Position yourself. Use a Cinemachine Confiner 2D for level bounds.
- **Unreal:** Spring arm lag (bEnableCameraLag, CameraLagSpeed) smooths but does not lead; add the forward offset yourself in the camera manager or a custom camera component.
- **Godot:** Camera2D has drag margins (deadzone), position smoothing and limits; add the forward offset by moving the camera node, or the node it follows. Do not use Camera2D.offset for it: the offset view can go past the limits.

## Traps

Leading by raw velocity, so every tiny correction swings the screen. Smoothing with a fixed lerp factor per frame, which changes the camera feel with the frame rate. Following the character's y every frame, so every jump shakes the horizon. Forgetting level bounds, so the lead shows empty space past the end of the level.

## In VR

Never move the VR camera on its own: look-ahead and smoothing apply only to third-person spectator views or a miniature world in front of the player.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gdcvault.com/play/1022243/Scroll-Back-The-Theory-and) (Itay Keren (Untame), 2015). The talk that catalogs side-scroller camera techniques: position locking, camera windows, platform snapping, forward focus, dual forward focus and more.
- [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers) (Itay Keren, 2015). The illustrated written version of the talk, with an animated example of each technique from shipped games.
- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) (Squirrel Eiserloh, 2016). The math for smoothing, trauma-based shake and framing several targets, with frame-rate independent filters.

Shipped games:

- **Tiny Thor**: The horizontal zone lets small moves pass, and it shifts with facing and speed to show more ahead. Vertically the camera waits for the player to land, unless a high jump or long fall crosses one of two panic lines. [Camera Logic in a 2D Platformer](https://www.gamedeveloper.com/design/camera-logic-in-a-2d-platformer)
