# Fragment shader

When the GPU draws a triangle, it finds every pixel the triangle covers and runs your fragment shader for each one. The program cannot see its neighbors. It knows its own position on the surface, a few shared values such as the time, and any textures you give it, and it returns a color. Patterns come from that position alone: feed it into a sine and you get stripes, feed it into a distance and you get circles.

## When to use it

Use one when the look can be calculated per pixel: scrolling water, dissolves, outlines, heat haze, damage flashes, gradients. Move the calculation to the vertex shader when the result changes slowly across the surface, because there are usually far fewer vertices than pixels.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write the effect as a function of the UV coordinate and a time value. Pass speed, scale and colors in as uniforms so an artist can change them without a recompile. Keep UVs in 0 to 1, animate by offsetting them, and use smoothstep where a hard edge would show jagged pixels.

- **Unity:** Shader Graph (URP/HDRP) or hand-written HLSL `frag` in a ShaderLab pass. Expose tunables as Material properties.
- **Unreal:** Material Editor (pixel inputs) or a Custom node with HLSL. Use Material Instances to tune parameters without recompiling.
- **Godot:** `shader_type spatial;` or `canvas_item;` with a `fragment()` function; tunables are `uniform` with hints.

## Symptoms

- effect needs per-pixel animation (dissolve, scrolling, tint)
- GPU time dominated by pixel cost
- effect looks different at other resolutions

## Mistakes to avoid

Judging cost by the number of lines. A short shader that covers the screen and reads eight textures costs more than a long one on a small prop. Letting time grow for hours, until the number is so large that the animation stutters; wrap it at a whole cycle. Branching on a texture value and expecting both sides to be free. Leaving out a fallback material for devices where the shader fails to compile.

## In VR

Pixel cost is paid for two eyes at high resolution (panels of 2064×2208 per eye on Quest 3, 2000×2040 on PSVR2, 1440×1600 on Valve Index), on a mobile GPU in standalone headsets. Use fixed foveated rendering (Quest, most PC runtimes) or eye-tracked foveation where available (PSVR2, Quest Pro, Varjo), avoid screen-space UV effects (they don't line up in stereo), and profile on each target device.

## Shipped games

- **INSIDE**: A small team got a filmic look in Unity with temporal AA, dithering against banding, and careful fog and lighting tricks. [Low Complexity, High Fidelity - INSIDE Rendering](https://www.gdcvault.com/play/1023002/Low-Complexity-High-Fidelity-INSIDE)

## Sources

- [The Book of Shaders](https://thebookofshaders.com/) (Patricio Gonzalez Vivo, Jen Lowe, 2015, Chapters 1–11 (Getting started → Noise)). Best interactive way to learn to think per pixel: shaping functions, color, shapes, patterns, noise.
- [Inigo Quilez — Articles](https://iquilezles.org/articles/) (Inigo Quilez, 2024). Reference implementations of SDFs, smooth min, palettes, noise derivatives and other building blocks of procedural shaders.
- [Shade Trees](https://doi.org/10.1145/964965.808602) (Robert L. Cook, 1984). The paper that turned shading into a programmable expression tree, the ancestor of both shader languages and node graphs.
- [An Image Synthesizer](https://doi.org/10.1145/325165.325247) (Ken Perlin, 1985). Introduced per-pixel procedural shading languages and noise as an artistic primitive.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 3 The Graphics Processing Unit, Ch. 5 Shading Basics). How fragments are generated, quad shading and derivatives, and why branches and texture reads cost what they do.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/fragment-shader
