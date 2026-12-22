# Growing rust

Also called: rust, corrosion, weathering, growth map, arrival time, random walk, aging, patina, decay, wear mask.

Age a car thirty years with one slider. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rust-growth/

## Symptoms

- rust looks like a texture on top
- rust looks like brown paint
- rust is everywhere at once
- weathering looks random
- every car on the street looks the same
- rust looks shiny
- all my cars look brand new

## Use it when

Use it when the same object must show several ages, when wear has to look caused, or when you need many different cars from one model. The same map works for moss, snow, burnt paper, frost and mold: anything that starts in certain places and spreads. For one fixed prop, paint it by hand. For general wear on hundreds of assets, a mask from edges and hollows is quicker.

## Not when

Do not simulate corrosion while the game runs unless the player watches it happen. Do not use the growth map for dirt, which gathers and washes off by different rules. Do not cover a car to hide a bad model; the silhouette still shows.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where it starts: decides whether it looks caused
- Random wait between neighbors: how ragged the edge is
- Local speed: near the ground, in seams, on flat panels
- Color by depth: fresh at the edge, dark in the middle
- Lifted paint and lost clear coat: what separates rust from brown paint
- Roughness: rust must stop the reflections
- What surrounds it: faded paint, dust, a gray bumper

## Targets and checks

Render the car at 0, 8, 16, 24 and 32 years from the same camera. At 0 there must be no rust. Rust must appear first at the arches and sills and may never shrink as the age rises. Measure the share of rusted pixels per age: it must grow slowly at first. Compare with photos of three old cars of the same type. Move the camera back until the car is 100 pixels wide: no flicker.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Make a growth map offline and age the object with one shader value. Choose seeds by cause: lower wheel arches, sills, door bottoms, drip rails, seams, trim holes, stone chips on the leading edge, each with a start year and a random offset. Spread with a priority queue where each neighbor's wait is drawn from an exponential distribution and divided by a local factor that is high near the ground and in seams and low on smooth upper panels. Store arrival time normalized to the longest age, with a reserved value for never. In the shader compare it with the age, add fine noise that fades when it gets smaller than a pixel, and blend four layers: paint, lifted paint, fresh rust, old rust. Rust gets roughness 1, metal 0 and no clear coat. Fade paint on upward faces and add dust low on the body from the same age. Give each instance its own age.

- **Unity:** Sample the map in a Shader Graph and drive it with an _Age property. Give each car its own value: with the SRP Batcher use a material per age step, with GPU instancing use an instanced property.
- **Unreal:** Read the map in the material and compare it with Custom Primitive Data, so every instance has its own age without a new material. Blend to a rough, nonmetal rust and take Clear Coat to 0 with the same mask. Import the map as Masks or Grayscale, with sRGB off.
- **Godot:** Use a ShaderMaterial with an instance uniform for the age, so cars can share one material. Import the map without the sRGB hint and keep mipmaps on, or the edges crawl at a distance.

## Traps

Covering the car evenly with noise, so rust sits on the roof before the sills. Leaving rust shiny: it is rough and is no longer metal, and the clear coat over it is gone. One orange for everything, when fresh rust is bright and old rust is dark brown. A clean cut between paint and rust, with no lifted edge. Growing at the same speed on every side, which gives circles. Forgetting that spots the rust never reaches need a value the slider cannot pass.

## In VR

Rust seen from 30 cm needs detail the map does not have. Add a fine normal and color texture inside the rust area that fades in up close.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Modeling and Rendering Techniques for Imperfections](https://www.cg.tuwien.ac.at/courses/Seminar/SS2007/Imperfections-Schwaerzler.pdf) (Michael Schwärzler, 2007). A short survey of ways to make things look used: dust, scratches, peeling paint and corrosion, with where each one gathers.
- [Corrosion: Simulating and Rendering](https://graphicsinterface.org/wp-content/uploads/gi2001-20.pdf) (Stéphane Mérillou, Jean-Michel Dischler, Djamchid Ghazanfarpour, 2001). The idea behind this lesson: rust starts at defects and spreads by a random walk, and its color, roughness and holes follow from the kind of corrosion.
- [Efficient Acquisition and Realistic Rendering of Car Paint](https://www.sci.utah.edu/~wald/Publications/2005/CarPaint/carpaint.pdf) (Johannes Günther, Tongbo Chen, Michael Goesele, Ingo Wald, Hans-Peter Seidel, 2005). What the rust takes away: the layers of car paint, with the clear coat on top.
