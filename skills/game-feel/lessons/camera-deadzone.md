# Camera deadzone

A camera locked to the player copies every small step and hop, and the whole world jitters with it. A dead zone is an invisible box around the center of the view. Inside it the player moves and the camera rests. Push against a side of the box and the view follows by the same amount. In the demo both players fidget in place, and only the top view shakes with them.

## When to use it

Use it in side-scrollers and top-down games where the player makes many small moves. Skip it when the player needs to see as far as possible in the direction they face, as in a fast runner; there, push the view ahead of the player instead.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give the camera a rectangle 25% as wide as the view. Each frame, measure how far the player is past each edge and move the camera by that amount. Then add look-ahead, smoothing and level limits in that order. Use a taller zone for a platformer, so ordinary jumps do not move the view.

- **Unity:** Cinemachine Position Composer (CM3) / Framing Transposer (CM2): Dead Zone and Soft Zone width/height.
- **Unreal:** No 2D deadzone built in; implement in the PlayerCameraManager or camera actor. SpringArm has CameraLagSpeed for smoothing.
- **Godot:** Camera2D drag margins: drag_horizontal_enabled, drag_left_margin, drag_right_margin, etc.

## Symptoms

- camera jitters with every small movement
- player can't see ahead in the direction of travel

## Mistakes to avoid

Making the zone so wide that the player runs at the edge of the screen and cannot see what is coming. Moving the camera before the player in the frame, which adds one frame of lag and visible shaking. Limiting the target to the level but not the final camera position, so the view still shows the empty area outside. Leaving the camera off center when the player stands still for a long time.

## In VR

The head drives the camera in VR, so a deadzone does not apply to it. It is still useful for third-person VR cameras and for recentring world-locked UI only after the head has turned past a threshold.

## Sources

- [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers) (Itay Keren, 2015). Taxonomy of 2D camera techniques (camera window, position snapping, platform snapping, lerp smoothing, look-ahead) with GIFs from dozens of games. The written version of the GDC 2015 talk.
- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) (Squirrel Eiserloh, 2016). Smoothing, framing and multi-target cameras that build on a deadzone.
- [Real-Time Cameras](https://www.sciencedirect.com/book/9780123116345/real-time-cameras) (Mark Haigh-Hutchinson, 2009). The only full book on game cameras (3D and 2D): dead zones, damping, collision, look-at.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/camera-deadzone
