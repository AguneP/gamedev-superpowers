# Animation compression

Also called: ACL, quantization, object-space error.

Measure lost precision at the end of the sword. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/animation-compression/

## Symptoms

- A wrist track meets its local angle tolerance but a long tool visibly jitters
- A sword tip shakes after reducing rotation bits

## Do not use it when

Avoid lossy reduction of exact event times and gameplay markers.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Quantize a rotation track over its measured range. Pack and unpack samples, reconstruct the tip after forward kinematics and report maximum error and payload bytes.

- **Unity:** Compare imported animation compression at a weapon socket.
- **Unreal:** Compare an ACL-compressed sequence with its source at a socket.
- **Godot:** Compare sampled Animation tracks before and after compression.

## Traps

A byte count for packed samples excludes headers, track ranges and alignment. A codec also spends CPU time seeking and decoding.

## Check that it worked

Round-trip every key at 4, 8 and 12 bits. Repeat with twice the lever length and verify roughly double the tip error.

## In VR

Budget extra precision near first-person hands.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Animation Compression Library (ACL)](https://github.com/nfrechette/acl) (Nicholas Frechette, 2017). Open-source, production-tested clip compression for engines, with a documentation site and benchmarks. Read it to see what a good codec optimizes: error first, then decompression speed, then size.
- [Error metrics](https://nfrechette.github.io/acl/develop/error_metrics/) (Animation Compression Library). See how object-space error accounts for the lever arm of a rotating joint.
- [Animation Compression: Table of Contents](https://nfrechette.github.io/2016/10/21/anim_compression_toc) (Nicholas Frechette, 2016). A free series that explains how animation clips are stored and shrunk: constant tracks, range reduction, quantization, sample reduction, and how to measure the error at the skin instead of the bone.

Shipped games:

- **Uncharted: Drake’s Fortune**: Naughty Dog added a look direction to each base pose, preserving the underlying sway. Gyrling reports compressed clips under 1 KB each for this system and nine clips and nine blends in a typical combat pose. [Creating a Character in Uncharted: Drake’s Fortune](https://media.gdcvault.com/gdc08/slides/S6169i1.pdf)
