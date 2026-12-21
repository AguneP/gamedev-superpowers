# Lens effects: chromatic aberration, vignette and grain

Also called: chromatic aberration, color fringing, vignette, film grain, lens distortion, camera effects.

Camera flaws that sell a mood when you can barely see them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/lens-effects/

## Symptoms

- players complain the image looks blurry or broken at the edges
- colored fringes on UI text
- grain looks like dirt stuck on the screen
- banding in dark gradients
- the screen looks like a tunnel

## Use it when

Use a light vignette almost anywhere to frame the shot. Use grain for a filmic or gritty look, and in dark games to break up banding in gradients. Use chromatic aberration sparingly, as a flash when the player is hit or in a stylised camera look, more than as a constant layer.

## Not when

Do not use aberration and grain as a constant layer in UI-heavy or text-heavy games. Do not stack strong versions of all three at once. Never ship any of them without an off switch.

## Targets and checks

Measure the fringe in a screenshot of a white edge at the corner: at default settings it should be 1-2 px at 1080p and zero at the center. Capture two consecutive frames and diff them: grain must change every frame. Check the UI in a capture: it must have no fringes and no grain. Confirm each effect has its own option in the settings menu and that turning it off restores the clean frame exactly. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement chromatic aberration, vignette and film grain in the final post pass, after tone mapping and before UI. Chromatic aberration: offset red and blue samples along (uv - 0.5) by strength * r^2 (r = normalized distance from center), green unshifted; default max fringe 1-2 px at the corners at 1080p, scale with resolution. Vignette: multiply by a smooth falloff such as (1 / (1 + k * r^2))^2, default under 1 stop at the corners. Film grain: add zero-mean noise regenerated every frame from a hash of pixel position and frame index, scaled by a midtone weight 4 * L * (1 - L), default amplitude 2-4 percent; grain size 1 px at 1080p. Expose each as a separate player option with an off switch. Do not apply any of them to UI.

- **Unity:** URP and HDRP Volume overrides: Chromatic Aberration (Intensity), Vignette (Color, Center, Intensity, Smoothness, Rounded), Film Grain (Type, Intensity, Response). Expose them in your options menu by setting `override.active` or the intensity on the Volume profile from script.
- **Unreal:** Post Process Volume > Lens > Chromatic Aberration (Intensity, Start Offset), Image Effects > Vignette Intensity, Film Grain (Intensity, Shadows/Midtones/Highlights response, Texel Size). Toggle per player through a post-process settings struct on the camera or `r.SceneColorFringeQuality 0`.
- **Godot:** No built-in chromatic aberration or grain in Godot 4.4; write them as a canvas_item shader on a full-screen ColorRect reading `hint_screen_texture`, or as a CompositorEffect. Keep UI on a separate CanvasLayer above it.

## Traps

Applying grain or aberration to the UI, so text shimmers and gets fringes. Static grain that does not change per frame, which looks like dirt on the screen. Aberration that is constant across the screen instead of growing toward the corners. Defaults loud enough to see in every screenshot. No player option to turn each one off.

## In VR

Skip chromatic aberration and vignette as constant layers in VR: the headset's lenses already add aberration, which the runtime corrects. A dynamic vignette that narrows the view during fast artificial motion is a comfort feature, not a look, and is worth keeping.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Realistic Film Grain Rendering](https://www.ipol.im/pub/art/2017/192/) (Alasdair Newson, Julie Delon, Bruno Galerne, 2017). How real film grain arises from silver halide crystals and a physically based model for it, with an online demo; the reference for what game grain approximates.
- [Chromatic Aberration Volume Override reference for URP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/post-processing-chromatic-aberration.html) (Unity Technologies, 2025). Intensity only, with a note that the effect is strongest at the edges: a typical engine implementation.
- [Film Grain Volume Override reference for URP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/Post-Processing-Film-Grain.html) (Unity Technologies, 2025). Grain types (thin, medium, large and custom textures), intensity and the Response setting that keeps grain out of highlights.
- [Vignette Volume Override reference for URP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/post-processing-vignette.html) (Unity Technologies, 2025). Intensity, smoothness, center and the rounded option, which shows the usual controls for a vignette.
- [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/) (Ellis, Ford-Williams, Hamilton and others, 2012). The checklist studios use for player options; visual effects that some players cannot tolerate should be adjustable or removable.

Shipped games:

- **Day of Defeat: Source**: Valve remapped the scene colors through a volume texture, then added film grain. The same scene could lose saturation during spectator mode without a second set of textures. [Shading in Valve’s Source Engine, §8.6 Color Correction](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf#page=12)
- **The Order: 1886**: Ru Weerasuriya describes modeling lenses in the engine to get optical distortion. Watch straight lines near the edges of the frame, where a lens changes the shape of the image. [The Order: 1886 – A closer look at Ready At Dawn’s stunning PS4 exclusive](https://blog.playstation.com/archive/2013/06/25/the-order-1886-a-closer-look-at-ready-at-dawns-stunning-ps4-exclusive)
