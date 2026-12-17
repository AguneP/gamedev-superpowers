# Frustum culling

Also called: view frustum culling, camera frustum, culling, bounding box test, bounding sphere, AABB, objects disappearing at edge, custom_aabb, updateWhenOffscreen, extra_cull_margin, culling bounds, off-screen culling.

A camera sees a pyramid of space with its tip cut off, called the frustum. Anything outside it cannot appear on screen, so there is no reason to send it to the GPU. The test is cheap because it does not look at the mesh. It checks a simple sphere or box around the object against the six sides of the pyramid. In the demo the top version still draws every red object outside the yellow view.

**Read first** [View frustum culling](https://fgiesen.wordpress.com/2010/10/17/view-frustum-culling/) by Fabian Giesen. Short and precise: plane tests for spheres and boxes, the 'p-vertex' trick, and what to optimize.

## When to use it

It is on by default in the main engines, so your work is to give it good data. Write your own for custom renderers, instanced crowds or GPU particles. It does not help with objects hidden behind a wall; that is occlusion culling.

## When not to use it

Do not write your own frustum culling in Unity, Unreal or Godot for normal meshes: it is on by default, and a second pass only adds cost. Write one only for something the engine cannot see into: instanced crowds, GPU particles or a custom renderer. Never turn culling off to fix an object that vanishes at the screen edge; the bounds are too small (animation, vertex shader or particles move it outside). This is not occlusion culling: objects hidden behind a wall are still inside the frustum.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Leave the engine's culling on. Make sure each object's bounds cover everything it can show, including animation, particles and vertices moved by a shader. Split very large meshes so parts of them can be skipped. Test shadow casters against the light's view, because something behind you can still throw a shadow in front of you.

- **Unity:** Automatic. Fix bounds: Renderer.localBounds, SkinnedMeshRenderer.updateWhenOffscreen, Mesh.RecalculateBounds after procedural edits. Occlusion Culling window for baked occlusion.
- **Unreal:** Automatic (plus HZB occlusion). Fix with Bounds Scale or custom bounds on the component; 'show Bounds' to inspect.
- **Godot:** Automatic. GeometryInstance3D.custom_aabb or extra_cull_margin for shader-displaced meshes.

## Symptoms

- skinned or procedural objects pop out at screen edges
- lots of off-screen objects still rendered
- culling cost itself is high

## Mistakes to avoid

Fixing a character that disappears at the edge of the screen by turning culling off, when its bounds are too small. Testing only the center point, which removes large objects that are half visible. Stopping AI or timers for objects that are not drawn. Merging props across the whole level into one mesh whose bounds are always in view.

## Check that it worked

Unit test the box or sphere against the six planes: fully inside, fully outside, straddling one plane, a huge object whose centre is outside but whose edge crosses the view. Straddling must count as visible. For 10,000 random objects compare your result with a brute-force reference and assert zero false negatives (nothing culled that is actually visible). Turn the camera away and assert the drawn count falls to near zero. For animated or shader-displaced meshes, place them one pixel inside the screen edge and assert they are drawn, with the bounds gizmo on.

## In VR

Cull against the union of both eye frusta (engines do this in single-pass stereo). Vertex-animated foliage and shader-displaced meshes need enlarged bounds or they pop at the edge of one eye only.

## Sources

- [View frustum culling](https://fgiesen.wordpress.com/2010/10/17/view-frustum-culling/) (Fabian Giesen, 2010). Short and precise: plane tests for spheres and boxes, the 'p-vertex' trick, and what to optimize.
- [Hierarchical Geometric Models for Visible Surface Algorithms](https://doi.org/10.1145/360349.360354) (James H. Clark, 1976). Introduced bounding-volume hierarchies for culling and the idea of level of detail.
- [Optimized View Frustum Culling Algorithms for Bounding Boxes](https://doi.org/10.1080/10867651.2000.10487517) (Ulf Assarsson, Tomas Möller, 2000). Faster box tests, plane coherency and octant tests.
- [Fast Extraction of Viewing Frustum Planes from the World-View-Projection Matrix](https://www.gamedevs.org/uploads/fast-extraction-viewing-frustum-planes-from-world-view-projection-matrix.pdf) (Gil Gribb, Klaus Hartmann, 2001). The standard way to get the six planes straight from the matrix.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 19 Acceleration Algorithms (§19.4 View Frustum Culling, occlusion culling)). Culling in context with occlusion, portals and GPU-driven approaches.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, §9.3 Bounding Volumes; §9.4 Frustum Culling). Sphere and box visibility tests against the view frustum.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) (Michael Abrash, 1997, Ch. 65 3-D Clipping and Other Thoughts). Clipping polygons to the view frustum planes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/frustum-culling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
