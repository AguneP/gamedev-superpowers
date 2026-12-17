# Z-fighting

Also called: depth fighting, z fighting, flickering surfaces, coplanar, reversed-Z, depth precision, near plane, decal flicker, logarithmic depth, depth buffer precision, polygon offset, Z-buffer fighting.

Put a road marking exactly on the road and it breaks into crawling stripes as the camera moves. The depth buffer stores how far away each pixel is, but only to limited precision. When two surfaces round to the same value, tiny errors pick the winner, and the pick changes every frame. Precision also gets worse with distance: with a 24-bit buffer and the near plane at 0.1 m, surfaces 500 m away need about 15 cm between them. Move the near plane to 0.01 m and they need 1.5 m.

**Read first** [Depth Precision Visualized](https://developer.nvidia.com/content/depth-precision-visualized) by Nathan Reed (NVIDIA). Graphs showing where float/int depth precision goes, and why reversed-Z with a float depth buffer nearly removes the problem. Read this before touching near/far planes.

## When to use it

Check for it whenever two surfaces nearly touch: decals, posters, road paint, water meeting a floor, overlapping modular pieces. If the flicker only shows far from the camera, look at the near plane first. If it shows up close, the surfaces really are in the same place.

## When not to use it

Don't reach for reversed-Z, logarithmic depth or a custom depth buffer before you know the flicker only starts far from the camera and the near plane is already as far out as gameplay allows. Pushing the near plane out is the cheap fix, and it is usually enough. Unity URP/HDRP, Unreal 5 and Godot 4.3+ already use reversed-Z, so flicker that shows up at short range in those engines means two coplanar surfaces, not a precision problem: delete or merge the duplicate faces. Don't bias or offset a decal to hide flicker between two meshes you could simply remove one of.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Push the camera's near plane out until something close to the player gets clipped, then come back a little. Do this before shortening the far plane, which matters far less. Delete hidden duplicate faces. For decals, use the renderer's depth bias, or lift them a few millimeters along the surface normal. For very large worlds, use a reversed floating-point depth buffer.

- **Unity:** URP/HDRP already use reversed-Z on D3D11/12, Vulkan, Metal and consoles. Raise Camera.nearClipPlane first. For decals use the Decal Projector, or `Offset -1, -1` in a custom shader.
- **Unreal:** Reversed-Z with an infinite far plane is the default. Near plane is Project Settings > Engine > General > Near Clip Plane (r.SetNearClipPlane). Use Deferred Decals or DBuffer decals, not coplanar meshes.
- **Godot:** Camera3D.near/far. Godot 4.3+ uses reversed-Z. For coplanar meshes, use Decal nodes or `render_priority` with depth tests off for overlays.

## Symptoms

- two surfaces flicker where they overlap
- decals or coplanar faces flicker in stripes
- distant geometry shimmers when the camera moves
- flicker gets worse far from the camera

## Mistakes to avoid

Lowering the near plane to stop the camera clipping into a wall. That trades one bug near the camera for flicker everywhere else, so move the camera instead. Raising the decal bias until the flicker stops, then finding the decal drawn through a thin wall or floating at a low angle. Testing only up close, when the problem grows with the square of the distance.

## Check that it worked

Put the camera at 1, 50, 200 and 500 m from the suspect surfaces, take a screenshot at each, and note the distance where the flicker starts. For a standard 24-bit buffer the smallest resolvable gap is about distance² / (near × 16,777,216), so log near, far and your farthest play distance and check the gap you need is larger than that. After the fix, hold the camera still, capture two consecutive frames at each distance and diff them: any changed pixels in the overlap area mean it still fights. Also check that the raised near plane does not clip the player's weapon, hands or a wall they stand against.

## In VR

Each eye can flicker differently, so z-fighting reads as shimmer and eye strain, not as a stripe pattern. Keep near ≈ 0.05–0.1 m (hands still need to render close up), rely on reversed-Z, and never ship coplanar trim in a play space.

## Shipped games

- **Portal (2007)**: Seeing through a portal means rendering the scene again from a virtual camera behind the other portal. Moving the near plane onto the portal surface with an oblique projection keeps objects behind the portal from showing up, without an extra clip plane. Recursion depth is capped for cost. [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf)

## Sources

- [Depth Precision Visualized](https://developer.nvidia.com/content/depth-precision-visualized) (Nathan Reed (NVIDIA), 2015). Graphs showing where float/int depth precision goes, and why reversed-Z with a float depth buffer nearly removes the problem. Read this before touching near/far planes.
- [Tightening the Precision of Perspective Rendering](https://doi.org/10.1080/2151237X.2012.649987) (Paul Upchurch, Mathieu Desbrun, 2012). The formal analysis behind reversed-Z and infinite far planes; shows which matrix forms lose bits.
- [Optimal Depth Buffer for Low-Cost Graphics Hardware](https://doi.org/10.1145/311534.311579) (Eugene Lapidous, Guofang Jiao, 1999). Origin of the complementary (reversed) depth idea for floating-point buffers.
- [Maximizing Depth Buffer Range and Precision](https://outerra.blogspot.com/2012/11/maximizing-depth-buffer-range-and.html) (Brano Kemen (Outerra), 2012). Logarithmic depth versus reversed float depth for planet-scale scenes, with shader code.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §4.7.2 Perspective Projection, §23.7 Depth Culling, Testing, and Buffers). How the projection matrix maps z, and how hardware stores and compresses depth.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, §6.3 Projection Matrices). Infinite and reversed projection matrices and their effect on depth precision.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/z-fighting

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
