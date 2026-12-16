# Easing

Slide a menu in at constant speed and it looks mechanical, because real things take time to start and stop. An easing curve changes how far along the move is at each moment, without changing how long it lasts. Every row in the demo covers the same distance in the same time. The dots are equal slices of time, so wide gaps mean fast and tight gaps mean slow.

## When to use it

Use it when you know where the move starts, where it ends and how long it takes: menus, doors, pickups, camera cuts, score counters. When the target keeps moving, use a spring or a damped follow instead, because a curve needs a fixed end point.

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

## In VR

Ease UI panels and objects freely, but never ease or tween the player's camera position. Fade to black instead of moving the view for transitions.

## Sources

- [Motion, Tweening, and Easing (Ch. 7 of Programming Macromedia Flash MX)](http://robertpenner.com/easing/penner_chapter7_tweening.pdf) (Robert Penner, 2002). The original definitions of the easing equations every tween library still copies.
- [Easing Functions Cheat Sheet](https://easings.net/) (Andrey Sitnik, Ivan Solovev, 2024). Visual reference of each curve with formulas; useful to agree on a curve name with designers.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) (Frank Thomas, Ollie Johnston, 1981, Principle 6: Slow In and Slow Out). Why eased motion reads as natural: the animation principle easing implements.
- [The Beauty of Bézier Curves](https://www.youtube.com/watch?v=aVwxzDHniEw) (Freya Holmér, 2021). How custom curves (like CSS cubic-bezier or AnimationCurve) are built, for when the stock easings aren't enough.
- [Animating in C++: Curves and Easing Functions](https://tomlooman.com/unreal-engine-animation-cpp-curves-and-easing-functions/) (Tom Looman, 2025). Builds a small animation subsystem driven by curve assets or by math easing functions (FMath::InterpEaseInOut, EEasingFunc), and covers FRuntimeFloatCurve for curves edited inline.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/easing
