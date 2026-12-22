# Temporal reprojection and motion vectors

Also called: TAA, temporal anti-aliasing, TSR, temporal super resolution, FSR 2, DLSS, STP, motion vectors, velocity buffer, history buffer, sub-pixel jitter, Halton sequence, neighborhood clamping, variance clipping, YCoCg, disocclusion, ghosting.

Reuse last frame's pixels, and know exactly when not to. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/temporal-reprojection/

## Symptoms

- ghost trails behind moving characters, particles or foliage
- the whole image smears when i turn the camera
- thin lines and wires flicker or crawl with temporal AA on
- objects moved by a vertex shader leave a blurry streak
- a few frames of the old scene show after a camera cut or teleport

## Use it when

Build or tune this layer when you adopt TAA, a temporal upscaler (TSR, FSR 2, DLSS, XeSS, Unity STP), a temporal denoiser, or any effect that spreads its sampling over several frames, such as SSAO, SSR or volumetric fog. It pays off most in deferred renderers, where MSAA is expensive and the real problem is shading aliasing (specular, thin geometry, alpha test). Do not use it for pixel-art or 2D games with integer scaling: they have no sub-pixel detail to recover. Do not rely on it while most of the screen cannot give a correct motion vector (many alpha-blended effects, vertex-animated meshes, scrolling textures); fix that first, or use MSAA, SMAA or a spatial upscaler (see anti-aliasing and upscaling). In VR, forward MSAA is usually the safer default. If your engine already ships TAA or TSR, switch it on and fix your motion vectors instead of writing a resolver.

## Not when

Do not write your own temporal resolver if the engine already ships TAA, TSR, STP or FSR 2: enable it and spend the time making motion vectors correct. Skip temporal techniques in pixel-art, 2D and integer-scaled games, in VR titles that already run clean on forward MSAA, and in scenes where most surfaces cannot produce a correct vector. If you only need smoother edges on a static or slow game, SMAA or MSAA is smaller, has no ghosting and needs no motion vectors.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- motion vector coverage: what ghosts
- disocclusion handling: trails behind moving edges
- history constraint: ghosting against flicker
- blend weight: stability against lag
- history filter: blur after many frames
- jitter sequence: which detail is recovered

## Shipping bar

What a shipped version does that a first working version leaves out: History is fetched with camera and per-object velocity, taking the velocity of the closest depth in a 3x3 neighborhood so moving edges carry their background correctly, and is clipped toward the colors around the current pixel before blending, with motion blur covering where it has to be thrown away.

Signs of the first-try version, to look for in a render or a run:
- Ghost trails behind characters
- A halo of aliasing around moving silhouettes
- Transparent or unwritten motion smears
- History survives a camera cut

From [Temporal Reprojection Anti-Aliasing in INSIDE](https://www.gdcvault.com/play/1022970/Temporal-Reprojection-Anti-Aliasing-in).

## Targets and checks

Add a debug view that prints motion vector length in pixels. With a static camera and a static scene the maximum should stay under about 0.05 px once jitter is removed, and a constant pan across a flat wall should show one smooth value; animated characters, particles and scrolling surfaces should each differ from their background. Ghost test: move a bright 32 px square at 10 px per frame across black, capture the frame, and measure the trail behind it, which should be no more than about 2-3 px; check that the measured vector maps a point back 10 px, then zero the vector and confirm this correspondence test fails. Flicker test: hold the camera still on a fence for 120 frames and check that the mean absolute difference between consecutive resolved frames stays within a few levels of 255. Log the share of pixels where history was clipped: in a still scene it should settle near the share of edge pixels, and compare against a known-good capture of this scene. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement the shared temporal layer. 1) Jitter: each frame add a Halton (2,3) offset (index 1 through 8 or 16, minus 0.5, in pixels) to the projection matrix, and keep the unjittered matrices for motion vectors. 2) Velocity: write an RG16F screen-space vector (current UV minus previous UV, jitter removed, converted to the SDK sign and scale at integration) for every visible mesh using last frame's model matrix and last frame's skinned or animated vertex positions; derive camera-only motion for everything else from depth. 3) Resolve: take the velocity from the closest-depth pixel of the 3x3, read history at uv - velocity, clip it to the 3x3 YCoCg box (mean +/- 1 sigma), blend 5-10% new. Reject history on cuts, invalid previous projections, off-screen reads and disocclusions. Compare expected previous depth with stored depth in the same space. Reduce history on reactive pixels. Convert back to RGB before storing. Add debug views for velocity length and for clip amount.

- **Unity:** URP: Camera > Rendering > Anti-aliasing > Temporal Anti-aliasing (TAA), with Quality and Contrast Adaptive Sharpening, and Base Blend Factor, Jitter Scale, Mip Bias and Variance Clamp Scale under Advanced Properties. TAA cannot be combined with MSAA, Camera Stacking or Dynamic Resolution; STP forces TAA. URP runs a motion vector pass only when a feature such as TAA or motion blur asks for one; per-object vectors need a MotionVectors pass in the shader and Mesh Renderer > Additional Settings > Motion Vectors set to Per Object Motion (Camera Motion Only skips the pass; Force No Motion writes zeros). URP does not support motion vectors for transparent materials, so fast alpha-blended effects ghost. HDRP: Frame Settings > Motion Vectors with Opaque Object Motion and Transparent Object Motion (transparent is off by default). Read the result as _MotionVectorTexture, or find the motion vector pass in the Frame Debugger and view its render target.
- **Unreal:** r.AntiAliasingMethod 4 is TSR (default), 2 is the older TAA, which still exposes r.TemporalAASamples (default 8; allowed 4, 8, 16, 32, 64), r.TemporalAACurrentFrameWeight (default 0.04, so 96% history) and r.TemporalAAFilterSize (default 1.0). Velocity settings live under Project Settings > Rendering > Optimizations: the Velocity Pass option (r.VelocityOutputPass 0 depth pass, 1 base pass, 2 after base pass) and 'Output velocities due to vertex deformation' (on by default), which gives skinned meshes and World Position Offset animation their previous-frame positions. By default translucent materials never write velocity; the TSR page describes the material option, and the Previous Frame Switch node covers custom previous-frame math. Debug: Show > Visualize > Motion Blur (arrows), Reprojection and Temporal Upscaler, `vis SceneVelocity`, and r.TSR.Visualize 0-7 (0 accumulated sample count, 1 parallax disocclusion, 2-5 history reject, clamp and resurrection masks).
- **Godot:** Forward+ only: Project Settings > Rendering > Anti Aliasing > Quality > Use TAA (default off), or Viewport.use_taa. Godot's docs say motion vectors cover camera and object motion, and that particles and skinned meshes may show artifacts. TAA applies a -0.5 texture mipmap bias. FSR 2.2 (Scaling 3D > Mode, since 4.2, Forward+ only) provides its own temporal AA and makes the Use TAA setting ignored. To see the vectors, set Viewport > Debug Draw to Motion Vectors (Viewport.DEBUG_DRAW_MOTION_VECTORS, Forward+ only), which draws vector lines over the image. Mobile and Compatibility renderers have no TAA.

## Traps

Leaving the jitter in the motion vectors. Build velocity from the unjittered view-projection matrices (current and previous); with jitter left in, a perfectly still scene gets a small nonzero vector that changes every frame and the image shimmers or streaks. Giving skinned, cloth or vertex-animated meshes the same position for 'previous' and 'current'. The vertex shader needs last frame's bone matrices or deformed positions (Playdead's INSIDE code keeps previous positions in a second vertex stream); without them the character's vector holds only camera motion and it drags a ghost. Forgetting everything that is not an opaque mesh: particles, alpha-blended effects, decals, UI, procedural wind and textures that scroll by UV offset. Karis lists procedural animation, scrolling textures and almost-opaque translucency as the hard cases. Write vectors where you can; otherwise draw the object after the temporal resolve or give it a reactive mask that lowers the history weight. Tuning rejection by eye on one scene. A wide clip box (large variance scale) keeps still images stable but leaves ghosts; a tight one removes ghosts but lets thin lines flicker, because their history is clipped away on frames where the neighbors miss them. Salvi's slides start from a scale of 1. Clamping in RGB instead of clipping in YCoCg. A plain min/max clamp piles colors into box corners and shows 3x3 box artifacts; Karis moved to YCoCg, a rounded neighborhood and clipping the line from history toward the box. Averaging bright HDR values also lets one hot pixel dominate, so weight samples by 1/(1+luma) or tone-map before the blend. Not resetting history after a camera cut, teleport or resolution change, and not rejecting history that lands off screen, so the old scene bleeds into the first frames. And forgetting the mip bias: jitter plus the temporal blend recovers detail only if textures are sampled sharper than normal (Godot applies -0.5 with TAA).

## Variants

Ways to decide whether last frame's pixel is still good, from none at all to variance-based clipping. Each step removes a ghost or flicker problem the previous one had.

- **Plain exponential history** (baseline): Blend 5-10% of the new frame into the reprojected history with no check at all. Cost: one texture read and a lerp. Good: perfectly stable on still images. Watch out: any wrong vector, disocclusion or lighting change leaves a long trail.
- **Neighborhood clamp** (2011-2012): Restrict history to the min/max of the current 3x3 neighborhood, assuming the true result is a blend of the neighbors. Cost: 8 extra reads. Good: kills most ghosts cheaply. Watch out: colors pile up in box corners and show 3x3 artifacts; thin features flicker.
- **YCoCg clip toward the box** (2014): Use a rounded neighborhood in YCoCg and clip the line from history to the box instead of clamping each channel. Cost: small extra math over a clamp. Good: no corner buildup, cleaner chroma, shipped in UE4. Watch out: still resets on frames where a thin feature misses the neighborhood, so it flickers.
- **Variance clipping** (2016): Build the box from the neighborhood's mean and standard deviation (scale about 1) and clip against it. Cost: two moments per pixel, which can be prefiltered over larger windows. Good: fewer outliers, so fewer ghosts at the same stability. Watch out: needs a representative neighborhood; heavy aliasing still causes flicker.
- **Dilated velocity plus clipping (INSIDE)** (2016): Take the velocity from the closest-depth pixel of the 3x3, so moving silhouettes keep their anti-aliasing, then clip in YCoCg and weight feedback by luminance difference. Cost: 9 depth reads and a velocity pass. Good: clean edges on moving objects, simple enough to read in one shader. Watch out: closest depth still picks the wrong vector at thin gaps and transparent objects.

## In VR

TAA needs a jitter and a history per eye, and head rotation causes constant disocclusion, so ghosting is visible at close range (Playdead's code simply turns jitter off when stereo is enabled). Most forward VR titles use 4x MSAA. If you use a temporal upscaler, test both eyes, confirm the motion vectors include head rotation, and reset history on recenter.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/epic/TemporalAA.pptx) (Brian Karis (Epic Games), 2014). The talk that defined production TAA: jitter with Halton (2,3), a Blackman-Harris-like reconstruction filter, velocity dilation, YCoCg neighborhood clipping and the anti-flicker and translucency problems.
- [Temporal Reprojection Anti-Aliasing in INSIDE](https://www.gdcvault.com/play/1022970/Temporal-Reprojection-Anti-Aliasing-in) (Lasse Jon Fuglsang Pedersen (Playdead), 2016). How a shipped game built its TAA step by step: jittered frustum, reprojection, history rejection, disocclusion and trailing artifacts. The Vault page has the abstract; the recording may need a membership.
- [playdeadgames/temporal](https://github.com/playdeadgames/temporal) (Playdead (Lasse Jon Fuglsang Pedersen), 2016). The INSIDE TAA as readable Unity code. FrustumJitter.cs has the Halton (2,3) patterns, VelocityBuffer.cs and VelocityBuffer.shader build camera and per-object vectors (with previous positions for skinned meshes), and TemporalReprojection.shader has the 3x3 closest-depth dilation, YCoCg and clipping.
- [An Excursion in Temporal Supersampling](https://developer.download.nvidia.com/gameworks/events/GDC2016/msalvi_temporal_supersampling.pdf) (Marco Salvi (NVIDIA), 2016). Slides with speaker notes on why history must be rejected, neighborhood clipping, and variance clipping (an AABB built from the local mean and standard deviation, scale about 1). Also shows how a wider window helps stochastic noise at the price of ghosting.
- [A Survey of Temporal Antialiasing Techniques](https://doi.org/10.1111/cgf.14018) (Lei Yang, Shiqiu Liu, Marco Salvi, 2020). The one survey that covers the whole pipeline: sampling, history reprojection, history rectification and the artifacts each step causes. Read it to see the options behind every choice in this lesson.
- [Temporal AA and the Quest for the Holy Trail](https://www.elopezr.com/temporal-aa-and-the-quest-for-the-holy-trail/) (Emilio Lopez (redorav), 2022). A practical walk through the causes of ghosting and the fixes in the order you would add them: camera reprojection, unjittered velocity, color clamping, dilation, rejection, transparency, camera cuts.
- [FidelityFX Super Resolution 2 (FSR2) technique guide](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-temporal/) (AMD GPUOpen, 2026). What a modern temporal upscaler requires from your engine: Halton (2,3) jitter with a phase count tied to the upscale ratio, motion vectors at render resolution, a reactive mask for particles and alpha-blended objects, and a reset flag for camera jump cuts.
- [Temporal Super Resolution in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/temporal-super-resolution-in-unreal-engine) (Epic Games, 2026). Epic's current temporal pipeline: velocity requirements (vertex deformation, translucency), the r.TSR.History.* and r.TSR.Resurrection.* settings, and the r.TSR.Visualize debug views.
- [Motion vectors in URP](https://docs.unity.com/en-us/engine/6000.0/manual/cameras/urp/motion-vectors/motion-vectors) (Unity, 2026). How URP makes camera and per-object motion vectors, the MotionVectors shader pass, the Mesh Renderer Motion Vectors option and the _MotionVectorTexture you can read from your own passes.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 5 Shading Basics (aliasing and antialiasing); Ch. 12 Image-Space Effects (reprojection)). Textbook treatment of temporal antialiasing and reprojection, including why history is rejected and how motion vectors are built.

Shipped games:

- **INSIDE**: Reproject with a velocity buffer, taking the velocity of the closest sample in a 3×3 neighborhood so that edges move with the object in front. Clip the history color to the colors around the current pixel, and jitter with 16 samples of a Halton (2,3) sequence. [Temporal Reprojection Anti-Aliasing in INSIDE](https://www.youtube.com/watch?v=2XXS5UyNjjU)
