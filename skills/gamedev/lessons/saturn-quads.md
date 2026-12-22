# Sega Saturn's quads

Also called: Sega Saturn, VDP1, VDP2, distorted sprite, forward texture mapping, painter's algorithm, mesh transparency, SGL.

Draw a 3D world out of bent sprites, and see which problems a triangle would not have had. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/saturn-quads/

## Symptoms

- Make my game look like a Sega Saturn game
- Emulate Saturn VDP1 distorted sprites
- Half-transparent quads show dotted or double-blended pixels
- Quads with two merged corners look wrong

## Use it when

Rebuild this renderer when you want the Saturn's own look or its failures, such as in a retro style or an emulator. For any other 3D, use your engine's triangles and a depth buffer.

## Not when

Do not build a forward mapper for a game that only wants a chunky look: low-resolution rendering, nearest filtering and vertex snapping give most of it on ordinary triangles. Do not copy the painter's sort into a scene with intersecting surfaces unless the wrong order is the point.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Texel stepping versus pixel stepping: where holes and double writes come from
- Quad size on screen compared with its texture: how much work lands on the same pixels
- Draw order: which surface wins without a depth buffer
- Layer chosen for the job: flat floors and skies can go to a background plane instead of quads
- Blending mode: true half-transparency or a dot pattern

## Targets and checks

Draw an opaque checker quad and confirm there are no holes at any rotation. Draw it half-transparent and confirm the write-count view shows pixels written twice along skewed lines. Pinch two corners together and count the writes at the point. Cross two quads and check that the order flips as a whole, not per pixel.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Put a switch between two renderers over the same scene of four-cornered faces. Mode A, ordinary: split each quad into two triangles with a depth buffer. Mode B, forward mapped: for each quad, step n times along edge A-D and edge B-C, with n at least the longer of the two edges in pixels, interpolate both end points, and rasterize the line between them while stepping the texture's u from 0 to 1 and v by the step. Where two successive lines leave a diagonal gap, plot the extra pixel and count it. Sort quads by average depth, far to near, with no depth buffer. Add a half-transparent quad and a view that colors each pixel by how many times it was written. Render at 320 x 224 and scale up with nearest filtering. Offer the mesh pattern (draw only pixels where x + y is even) as the second way to see through.

- **Unity:** Mode B needs its own rasterizer: a compute shader writing to a RenderTexture, or C# into a Texture2D for a small scene. MeshTopology.Quads is only a way to submit geometry and keeps triangle texturing.
- **Unreal:** Write the forward mapper into a render target from C++ or a compute shader. A material on triangles cannot reproduce the double writes.
- **Godot:** A compute shader through RenderingDevice, or an Image filled from script, shown with nearest filtering. ArrayMesh triangles give the ordinary mode.

## In VR

Keep this inside a virtual screen. Painter's order and dropped pixels differ between the eyes and are uncomfortable in stereo.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Sega Saturn Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/sega-saturn/) (Rodrigo Copetti, Graphics: VDP1, visibility and transparency). The whole machine, forward mapping, the sort in SGL and the transparency workarounds in shipped games.
- [VDP1 User's Manual](https://antime.kapsi.fi/sega/files/ST-013-R3-061694.pdf) (Sega, 1994, Distorted sprites, anti-aliasing, polygons and color calculation). Sega's own words on how lines fill a quad, why pixels are written twice and what blending costs.
- [VDP2 User's Manual](https://antime.kapsi.fi/sega/files/ST-058-R2-060194.pdf) (Sega, 1994, Scroll screens and rotation). The second chip, which drew the planes that games used for floors, skies and blending.
- [Sega Saturn](https://en.wikipedia.org/wiki/Sega_Saturn) (Wikipedia contributors, Hardware and reception). Developers' complaints about quads, with links to the interviews they come from.
- [PlayStation Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, Graphics). The rival that drew triangles, for a side-by-side view of the two choices.
