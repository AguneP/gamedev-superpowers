# Easing

Also called: tweening, tween, easing functions, ease in ease out, easeOutCubic, Penner easing, DOTween, LitMotion, smoothstep, ease-in-out, UI animation curves, inbetweening.

Slide a menu in at constant speed and it looks mechanical, because real things take time to start and stop. An easing curve changes how far along the move is at each moment, without changing how long it lasts. Every row in the demo covers the same distance in the same time. The dots are equal slices of time, so wide gaps mean fast and tight gaps mean slow.

**Read first** [Motion, Tweening, and Easing (Ch. 7 of Programming Macromedia Flash MX)](http://robertpenner.com/easing/penner_chapter7_tweening.pdf) by Robert Penner. The original definitions of the easing equations every tween library still copies.

## When to use it

Use it when you know where the move starts, where it ends and how long it takes: menus, doors, pickups, camera cuts, score counters. When the target keeps moving, use a spring or a damped follow instead, because a curve needs a fixed end point.

## When not to use it

Don't ease a move whose target keeps changing, such as a following camera or a health bar chasing a value; use a damped follow or spring. Don't use curves that overshoot on bounded values like opacity or fill amount. Never ease or tween the player's camera in VR, and don't make frequent menus wait over 0.3 s for a pretty curve.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Compute progress as elapsed time over duration, clamped to 0 to 1. Pass it through a curve, then blend from the stored start to the stored end. Use ease-out for things that appear, because they react at once, and ease-in for things that leave. Keep interface moves between 0.15 and 0.3 s.

- **Unity:** AnimationCurve.Evaluate(t) for designer-authored curves; DOTween/LitMotion for tween libraries; Mathf.SmoothStep for a quick ease-in-out.
- **Unreal:** FMath::InterpEaseInOut / InterpExpoOut; Curve assets in Timelines; UMG animations have curve editors.
- **Godot:** Tween with set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT); ease() for a one-liner.

## Symptoms

- UI motion feels mechanical
- tweens start or stop abruptly
- overshoot looks wrong

## Mistakes to avoid

Blending from the current position and also advancing the progress, which applies the curve twice. Using a curve that overshoots on a health bar or an opacity, where values past the end make no sense. Making frequent menus wait half a second for a pretty curve. Restarting from the old start point when the player reverses halfway, so the panel jumps.

## Check that it worked

Write a unit test: curve(0) = 0 and curve(1) = 1 within 1e-6, monotonic for non-overshooting curves, and clamped for t outside 0-1. Print the position at 10 equal time slices to see the shape. Measure real duration from start to the last frame at 30 and 144 fps and check it equals the setting within one frame. Reverse the move halfway and assert the position never jumps by more than 1 px between frames.

## In VR

Ease UI panels and objects freely, but never ease or tween the player's camera position. Fade to black instead of moving the view for transitions.

## Sources

- [Motion, Tweening, and Easing (Ch. 7 of Programming Macromedia Flash MX)](http://robertpenner.com/easing/penner_chapter7_tweening.pdf) (Robert Penner, 2002). The original definitions of the easing equations every tween library still copies.
- [Easing Functions Cheat Sheet](https://easings.net/) (Andrey Sitnik, Ivan Solovev, 2024). Visual reference of each curve with formulas; useful to agree on a curve name with designers.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Principle 6: Slow In and Slow Out). Why eased motion reads as natural: the animation principle easing implements.
- [The Beauty of Bézier Curves](https://www.youtube.com/watch?v=aVwxzDHniEw) (Freya Holmér, 2021). How custom curves (like CSS cubic-bezier or AnimationCurve) are built, for when the stock easings aren't enough.
- [Animating in C++: Curves and Easing Functions](https://tomlooman.com/unreal-engine-animation-cpp-curves-and-easing-functions/) (Tom Looman, 2025). Builds a small animation subsystem driven by curve assets or by math easing functions (FMath::InterpEaseInOut, EEasingFunc), and covers FRuntimeFloatCurve for curves edited inline.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/easing

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
