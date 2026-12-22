# Animation compression

Also called: ACL, Animation Compression Library, quantization, keyframe reduction, range reduction, object-space error, virtual vertex distance, shell distance, animation memory, Anim. Compression, bit rate.

Measure lost precision at the end of the sword. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/animation-compression/

## Symptoms

- animation files are too big or eat too much memory
- sword tip or gun barrel shakes after import
- feet slide or tremble only in the build, not in the DCC tool
- hands wobble slightly while the character stands still

## Use it when

Start with the engine's default compression, and spend time here when animation memory shows up in a budget or a compressed clip visibly shakes. Raw data adds up fast: 60 bones at 30 frames per second, with 40 bytes each, take 4.3 MB for one minute. Give more precision to bones that carry something long, to hands seen up close and to feet that must stay planted. Background characters can take much less.

## Not when

Do not judge quality by the average error of local rotations, because one bad wrist disappears in it: use the worst error at the skin or the socket. Do not write your own codec for a project that can use the engine's or ACL. Before adding bits everywhere, look for tracks that never move, scale tracks that stay at 1, and clips sampled at 60 fps that hold up at 30. Never let compression round event times.

## Targets and checks

Decode every frame and compare with the source after the full hierarchy, at the skin and at each socket: worst error under 0.1 mm for hero characters and under 1 mm for background ones. With a 180 degree range, 8 bits must give about 6 mm at 1 m and 12 bits about 0.4 mm. Doubling the lever must double the error. Check that event times and the root's total travel are unchanged. Report bytes per second of animation, headers included, and decode time per pose. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Measure before compressing: list the clips by memory, with keys, bones and seconds. Then, per track, offline: drop tracks that never change and store one value; store each moving track's minimum and range; find the fewest bits whose decoded pose stays inside the error limit. Take that error in object space, after the whole hierarchy, at a point some distance from each bone: about 3 cm for ordinary bones, and the real length of the prop for hands and sockets. Start from a limit of 0.1 mm for hero characters and relax it for distant ones. Keep event times and root motion exact. Report bytes before and after, worst error with its bone and frame, and decode time per pose.

- **Unity:** Model importer, Animation tab, Anim. Compression: Off, Keyframe Reduction or Optimal. Rotation Error is in degrees, Position Error and Scale Error are percentages. These are errors of each curve by itself, so a long weapon can still shake inside the tolerance: lower Rotation Error for those clips and compare at the weapon's socket.
- **Unreal:** Enable the Animation Compression Library plugin and assign its Bone Compression Settings; Epic recommends the default Anim Compress ACL codec for most projects. Its Error Threshold defaults to 0.01 cm, measured at the Default Virtual Vertex Distance of 3 cm. Bones with a socket use the Safe Virtual Vertex Distance instead, so give the weapon bone a socket. Add the character's mesh to Optimization Targets.
- **Godot:** The import runs an Optimizer that removes keys; turn it off for one clip to see whether it causes a wobble. Animation.compress(page_size, fps, split_tolerance) packs the tracks. Compressed tracks cannot be edited in the editor, so do it last, and only for clips that need it.

## Traps

A byte count for packed samples excludes headers, track ranges and alignment. A codec also spends CPU time seeking and decoding.

## In VR

Hands and held tools sit close to the eyes, where a millimeter shows. Give them the tightest limit and measure at the tip of the tool.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Animation Compression: Table of Contents](https://nfrechette.github.io/2016/10/21/anim_compression_toc) (Nicholas Frechette, 2016). A free series that explains how animation clips are stored and shrunk: constant tracks, range reduction, quantization, sample reduction, and how to measure the error at the skin instead of the bone.
- [Animation Compression Library (ACL)](https://github.com/nfrechette/acl) (Nicholas Frechette, 2017). Open-source, production-tested clip compression for engines, with a documentation site and benchmarks. Read it to see what a good codec optimizes: error first, then decompression speed, then size.
- [Error metrics](https://nfrechette.github.io/acl/develop/error_metrics/) (Animation Compression Library). See how object-space error accounts for the lever arm of a rotating joint.
- [Simple and Powerful Animation Compression](https://www.youtube.com/watch?v=85uOa2m_kBc) (Nicholas Frechette (Eidos-Montreal), 2017, Bit rates from minute 21, the error metric from minute 28). A compression scheme explained end to end: a bit rate picked for each track, and error measured in object space on virtual vertices around each bone, so that it matches what a skinned mesh would show.

Shipped games:

- **Uncharted: Drake’s Fortune**: Naughty Dog added a look direction to each base pose, preserving the underlying sway. Gyrling reports compressed clips under 1 KB each for this system and nine clips and nine blends in a typical combat pose. [Creating a Character in Uncharted: Drake’s Fortune](https://media.gdcvault.com/gdc08/slides/S6169i1.pdf)
