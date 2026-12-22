# Modeling a car body

Also called: car modeling, hard surface, subdivision, zebra stripes, reflection lines, panel gap, shut line, clear coat, weighted normals, level of detail, wheelbase.

Put a car under striped lights and find the dents you made. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/car-body-modeling/

## Symptoms

- my car model looks like a box
- car reflections look wobbly
- car looks like plastic
- car looks like a toy
- the doors look painted on
- the generated car looks fake

## Use it when

Work this way for any large shiny shape seen up close: cars, bikes, helmets, phones, boats. For a car that is only seen from above or far away, a simple shell with gaps painted in the texture is enough. For a matte or very rusty wreck, reflections matter less and silhouette and dirt matter more.

## Not when

Do not use a scan or a model of a real brand's car without a license. Do not start texturing before the stripes are clean: paint cannot hide a dent, only rust can. Do not spend triangles in the gaps or under the car before the silhouette is right.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Proportions: wheel size, wheelbase, glass height; wrong ones cannot be saved by detail
- Order of work: shell, openings, gaps, parts
- Normals: kept from the clean shell or recalculated
- Bevel width: whether edges catch light
- Surroundings: a car needs something with contrast to reflect
- Paint: color, flakes and a clear coat
- Lamps, tires and stance: the first places people look

## Shipping bar

What a shipped version does that a first working version leaves out: The panels stay one continuous shell until the reflections are perfect, and gaps are carved at the end. A bright highlight is rotated across every panel to look for waves, bands and seams, and the mesh is fixed, not the shader. Lamps have a cover with thickness over a bright reflector.

Signs of the first-try version, to look for in a render or a run:
- The stripes pinch around the doors
- Edges with no highlight
- Lamps are a flat picture
- You can see through empty windows to the other side of the car

From [3D Car Models for Games: Modeling Workflow, Topology & PBR Guide](https://sunstrikestudios.com/en/blog/car_modeling_for_games/).

## Targets and checks

Render the striped view from the front corner, the side, the rear corner and above. On the finished shell no stripe may bend sharply except at a crease you meant. Turn the panel gaps on: the stripes on both sides must line up. Overlay the silhouette on the reference photo at the same angle; it must match within 2% of the length. Then look at the car on its street at the distance the player sees it from.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a car in this order and render a check after each stage. (1) Collect side, front, rear and top references and the real wheelbase, track, length, width, height and wheel diameter. (2) Place wheels at those numbers. (3) Build one continuous shell from few control points with a subdivision surface, mirrored. (4) Render it with a striped reflection from four angles and fix every stripe that wobbles. (5) Cut windows and arches, then panel gaps of 4 to 6 mm with beveled edges, keeping the normals of the finished shell. (6) Add parts as separate objects: bumpers, lamps with a cover over a reflector, handles, seals, wipers, mirrors, plates, wheels with a round tire shoulder. (7) Add a dark floor and simple seats so the windows are not empty. (8) Make lower levels of detail and pack the texture. Compare silhouettes with the references at the same camera angle.

- **Unity:** Use the Lit shader with Clear Coat (HDRP Lit, or URP Complex Lit) and a Reflection Probe near the car. Import with the authored normals (Normals: Import), or the engine recalculates them and brings the pinches back.
- **Unreal:** Use the Clear Coat shading model. Import with Import Normals so the shell's normals survive. A car that moves needs captures or Lumen reflections around it, or the paint has nothing to show. For Chaos vehicles, point the mesh along +X with one joint per wheel.
- **Godot:** StandardMaterial3D has a clearcoat setting with its own roughness. Place a ReflectionProbe on the street or use a sky with contrast; a plain gradient hides the shape of the body.

## Traps

Starting with a detailed front lamp and growing the car around it. Adding points to fix a dent, when removing them is what smooths a surface. Judging the shape in flat gray light. Sharp edges with no bevel, which catch no light and look like paper. Lamps as a flat texture, when a lamp is a clear cover with thickness over a bright bowl. Tires with a square edge or a shiny side. A grille with real thin bars, which shimmers in motion. Making the inside of the gaps in detail nobody can see.

## In VR

Both eyes see a reflection at a different depth from the paint, so wobbles stand out more than on a screen. Check the stripes in the headset before you approve a shell.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [3D Car Models for Games: Modeling Workflow, Topology & PBR Guide](https://sunstrikestudios.com/en/blog/car_modeling_for_games/) (SunStrike Studios). A studio's whole order of work, from references to levels of detail, with a list of the mistakes that repeat on every car.
- [A look at vehicle workflow: Part 1](https://www.beamng.com/game/news/blog/a-look-at-vehicle-workflow-part-1/) (BeamNG, 2013). How one artist builds cars that come apart: wheels first at real measurements, the full shell, then panels a few millimeters apart.
- [Efficient Acquisition and Realistic Rendering of Car Paint](https://www.sci.utah.edu/~wald/Publications/2005/CarPaint/carpaint.pdf) (Johannes Günther, Tongbo Chen, Michael Goesele, Ingo Wald, Hans-Peter Seidel, 2005). Measured car paint: why it takes several highlights and a clear coat on top, and how flakes sparkle up close and blend with distance.
