# A 2D look from 3D: Guilty Gear Xrd

Also called: limited animation, stepped keys, held frames, normal editing, inverted hull, vertex color threshold, cel shading, Guilty Gear Xrd.

Cel shading is the start. The drawing feel comes from posing each frame and breaking the 3D on purpose. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/xrd-2d-look-3d/

## Symptoms

- My cel-shaded 3D character still looks 3D
- Make 3D look like anime or hand-drawn 2D
- Stepped animation looks choppy instead of drawn
- Shadows on the face flicker or look blotchy

## Use it when

Use it when the camera is mostly fixed or staged, the cast is small and a hand-drawn identity sells the game. Skip it for open cameras, large casts or lighting that must change with the world.

## Not when

Do not step an already smooth clip and call it done: dropping frames without reposing reads as a low frame rate. Do not step anything the player steers if it delays the response. Do not promise the look for dynamic world lighting or a free camera.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Key spacing and holds: how drawn or how smooth it feels
- Per-key scale and deformation: whether parts read as rigid 3D
- Normals and threshold paint: the shape of each shadow
- Light per character: consistency of that shape across stages
- Line width and inner lines: where the drawing has ink
- Camera and background rate: smoothness around the stepped figure

## Shipping bar

What a shipped version does that a first working version leaves out: Every shown pose is authored, limbs and faces are reshaped for the camera, shadows and lines are controlled by artists, and the camera stays smooth.

Signs of the first-try version, to look for in a render or a run:
- In-between poses that rotate rigidly through space
- Limbs that keep exact perspective in a punch toward the viewer
- Face shadows that follow raw normals
- Lines of one width everywhere
- A stepped camera or a stuttering background

Measured cost: Motomura gave about 40,000 triangles and 500 bones per character, three textures (one 2K and two 1K), 60 fps on PS4 with two characters on screen, and about two months of modeling plus an estimated two of animation per character.

From [GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D (talk video)](https://www.youtube.com/watch?v=yhGjCzxJV3E).

## Targets and checks

Freeze any frame of a move and check that the silhouette reads as a drawing from the game camera. Play it: no in-between pose should appear between keys, while the camera and root movement stay smooth. Sweep the character's light and look for blotches on the face. Zoom to the closest cutscene distance and check line edges. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Read the project's camera, cast and animation source first. For each hero character: 1) animation: set keys to constant (stepped) interpolation, author poses on the frames that must read, hold the others, and keep gameplay movement, the camera and effects updating every frame; 2) deformation: allow per-bone non-uniform scale in the rig and the importer, and confirm it survives export and compression; add alternate meshes to swap for shapes bones cannot make; 3) shading: a two-tone step shader with its own light direction per character, a vertex-color channel that offsets the threshold, edited face normals, and a tint texture multiplied into the base for the shaded color; 4) lines: inverted hull with width from vertex color, using a separate set of normals from the shading ones; inner lines through UVs laid along axis-aligned strips. Give artists the shader in their modeling tool or a fast preview in the engine.

- **Unity:** Set curve tangents to Constant (AnimationUtility.TangentMode) or key stepped curves, check the importer's resampling and compression do not add in-betweens, and keep bone scale curves.
- **Unreal:** Set the Animation Sequence's Interpolation to Step, and check that compression keeps bone scale.
- **Godot:** Set tracks to nearest interpolation (Animation.INTERPOLATION_NEAREST) or discrete updates for value tracks, including scale tracks.

## Traps

Playing motion capture through a toon shader. Stepping the camera and the world along with the character. Sharing one world light across characters and backgrounds. Leaving normals as the modeling tool computed them on faces.

## In VR

Held poses and broken perspective are visible as such in stereo and at close range. Test one character in the headset before committing, and never step the head or hand tracking.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D (talk video)](https://www.youtube.com/watch?v=yhGjCzxJV3E) (Junya C. Motomura, 2015, 15:28 shading, 24:17 inner lines, 29:03 limited animation, Q&A from 36:53). The talk itself, with live edits of normals and UVs and the animation compared with and without in-betweens.
- [GuiltyGearXrd's Art Style (slides and notes)](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf) (Junya C. Motomura, 2015, Models, shading, lines and animation). The speaker's notes, easier to search than the video.
- [GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D (session page)](https://www.gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The) (Junya C. Motomura, 2015, Overview). The team's goal in their own summary.
- [Guilty Gear Toon Line Control Techniques](https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng) (Junya C. Motomura, 2025, Whole deck). A later, detailed account of how the studio controls its outlines.
- [Animation](https://docs.godotengine.org/en/stable/classes/class_animation.html) (Godot Engine contributors, InterpolationType and UpdateMode). The settings that hold a value until the next key.
- [AnimationUtility.TangentMode](https://docs.unity3d.com/ScriptReference/AnimationUtility.TangentMode.html) (Unity, Constant). The tangent mode that makes a curve step.

Shipped games:

- **Guilty Gear Xrd**: The artists edited the direction of the normals and used a vertex color channel to move the shadow threshold. Follow the edge of a cheek shadow as the head turns to see why both controls matter. [GuiltyGear Xrd’s Art Style: The X Factor Between 2D and 3D](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf)
