# Camera deadzone

Also called: dead zone, soft zone, Cinemachine, Framing Transposer, Position Composer, camera follow, camera lag, drag margins, camera smoothing, 2D camera follow, look-ahead, platformer camera.

Let the player move before the camera does. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-deadzone/

## Symptoms

- camera jitters with every small movement
- the background shakes when the player nudges left and right

## Use it when

Use it in side-scrollers and top-down games where the player makes many small moves. Skip it when the player needs to see as far as possible in the direction they face, as in a fast runner; there, push the view ahead of the player instead.

## Not when

Don't use a dead zone in fast runners or any game that needs to look ahead; push the view ahead of the player instead. Don't use it for third-person orbit cameras in 3D (use a spring arm or lag) or for VR cameras. If the picture jitters because the camera updates before the player moves in the frame, fix the update order first.

## Targets and checks

Turn smoothing and look-ahead off for the first two tests. Move the player randomly by 3 px inside the zone for 120 frames and assert the camera position never changes. Walk the player past each edge and assert the player's screen position stays within 1 px of that edge. Run a scripted walk to every corner of the level and assert, on every frame, that the camera rectangle is inside the level bounds. Repeat at 30 and 144 fps and compare the camera paths. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Give the camera a rectangle 25% as wide as the view. Each frame, measure how far the player is past each edge and move the camera by that amount. Then add look-ahead, smoothing and level limits in that order. Use a taller zone for a platformer, so ordinary jumps do not move the view.

- **Unity:** Cinemachine 3: Position Composer, with Dead Zone and Hard Limits (the area between them is the soft zone). Cinemachine 2: Framing Transposer, with Dead Zone and Soft Zone width and height.
- **Unreal:** No 2D deadzone built in; implement in the PlayerCameraManager or camera actor. SpringArm has CameraLagSpeed for smoothing.
- **Godot:** Camera2D drag margins: drag_horizontal_enabled, drag_left_margin, drag_right_margin, etc.

## Traps

Making the zone so wide that the player runs at the edge of the screen and cannot see what is coming. Moving the camera before the player in the frame, which adds one frame of lag and visible shaking. Limiting the target to the level but not the final camera position, so the view still shows the empty area outside. Leaving the camera off center when the player stands still for a long time.

## In VR

The head drives the camera in VR, so a deadzone does not apply to it. It is still useful for third-person VR cameras and for recentring world-locked UI only after the head has turned past a threshold.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers) (Itay Keren, 2015). Taxonomy of 2D camera techniques (camera window, position snapping, platform snapping, lerp smoothing, look-ahead) with GIFs from dozens of games. The written version of the GDC 2015 talk.
- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) (Squirrel Eiserloh, 2016). Smoothing, framing and multi-target cameras that build on a deadzone.
- [Real-Time Cameras](https://www.sciencedirect.com/book/9780123116345/real-time-cameras) (Mark Haigh-Hutchinson, 2009). A whole book on game cameras (3D and 2D): dead zones, damping, collision, look-at.

Shipped games:

- **Tiny Thor**: The horizontal zone lets small moves pass, and it shifts with facing and speed to show more ahead. Vertically the camera waits for the player to land, unless a high jump or long fall crosses one of two panic lines. [Camera Logic in a 2D Platformer](https://www.gamedeveloper.com/design/camera-logic-in-a-2d-platformer)
