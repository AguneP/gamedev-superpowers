# Normals

Also called: surface normal, normal vector, face normal, slope limit, floor angle, ground check, reflect vector, ImpactNormal, get_floor_normal, walkable slope, wall or floor, flipped normals.

The direction a surface points. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/normals/

## Symptoms

- bounces go the wrong way
- character can walk up walls or slides off gentle slopes
- lighting looks faceted or inverted
- part of the mesh is black or see-through

## Use it when

You need normals for lighting, slope checks, bounces, wall slides, and for placing footprints, bullet holes or grass flush with the ground. Average the normals at shared corners for a smooth shape, and keep one normal per face for a hard-edged one.

## Not when

Don't write normal-recalculation or shader code before checking the import settings: most normal problems are fixed in the mesh or the import (recalculate or smooth by angle, flip faces, apply scale). Don't hand-roll slope checks with a dot product when the character controller already exposes a floor angle and floor normal (Godot `floor_max_angle`, Unreal walkable floor angle, Unity `slopeLimit`); set that and test it. On stairs and noisy mesh colliders a single ray's normal flickers, so use a capsule or sphere cast, or several rays, before trusting it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Import settings: smoothing angle and recalculated normals decide whether the light looks faceted.
- Face winding: a flipped face or a negative scale turns the normal inward.
- Normal matrix: non-uniform scale tilts normals unless you use the inverse transpose.
- Collision mesh: movement reads its normals, not those of the visible mesh.
- Slope limit: the angle at which ground turns into wall.
- Probe shape: a single ray hits edges and seams that a capsule or sphere cast glides over.

## Targets and checks

Look at the normals directly: output `n * 0.5 + 0.5` as a colour from a debug material, or use the engine's view (Unreal Buffer Visualization > World Normal, Godot Debug Draw > Normal Buffer). Faces that point inward show up as the wrong colour or as dark, unlit patches. Write a unit test for the slope check at 44° and 46° with a 45° limit, one that must be walkable and one that must not. Assert that normals have length 1 ± 0.0001 after transforming a non-uniformly scaled mesh, and that a mirrored (negative-scale) mesh still lights correctly with backface culling on. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Read the normal from every ground and collision query. Treat a surface as walkable when the dot product of the normal and the up axis is at least the cosine of the steepest allowed slope, 0.71 for 45 degrees. Reflect velocity around the normal for bounces, and remove the part of the velocity that points into it for wall slides.

- **Unity:** RaycastHit.normal / ContactPoint.normal; Vector3.Reflect. CharacterController.slopeLimit (degrees) and Rigidbody ground checks: `Vector3.Dot(n, Vector3.up) > 0.7f`.
- **Unreal:** FHitResult::ImpactNormal (surface) vs Normal (of the swept shape). CharacterMovementComponent::SetWalkableFloorAngle (default ≈44.77°). FMath::GetReflectionVector.
- **Godot:** CharacterBody3D.floor_max_angle (radians, 45 degrees by default), is_on_floor(), get_floor_normal(). Use Vector3.bounce(normal) for a bounce and slide(normal) for a wall slide. Vector3.reflect() is a different operation from reflect in other engines.

## Traps

Scaling a mesh unevenly and rotating its normals like ordinary points, which tilts them; use the inverse transpose of the matrix and normalize again. Comparing a normal in local space with a direction in world space. Forgetting to normalize after averaging or interpolating. Mirroring a mesh with a negative scale and leaving its faces inside out.

## In VR

Walkable-slope rules matter for artificial locomotion and teleport targets: validate the teleport hit normal so players can't land on walls.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Illumination for Computer Generated Pictures](https://doi.org/10.1145/360825.360839) (Bui Tuong Phong, 1975). Interpolating normals across a face, the basis of smooth shading.
- [Vector math](https://docs.godotengine.org/en/stable/tutorials/math/vector_math.html) (Godot contributors). Unit vectors, normals, bouncing and the dot product, each with a drawing and a few lines of code.
- [Applying Transformations](https://pbr-book.org/4ed/Geometry_and_Transformations/Applying_Transformations) (Pharr, Jakob and Humphreys). Section 3.10.3 shows with a picture why a scaled surface needs the inverse transpose for its normals.
- [Mathematics for 3D Game Programming and Computer Graphics, 3rd ed.](https://mathfor3dgameprogramming.com/) (Eric Lengyel, 2011, Ch. 1–2 Vectors and transforms (normal transformation by the inverse transpose)). Why normals transform differently from positions under non-uniform scale, the bug behind most broken lighting after scaling.
- [Weights for Computing Vertex Normals from Facet Normals](https://doi.org/10.1080/10867651.1999.10487501) (Nelson Max, 1999). How to weight face normals when building vertex normals, which is why some imported meshes shade badly.
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) (Christer Ericson, 2004, §3.6 Planes, §5.1 Closest-point computations). Using plane normals for side tests, distances and response.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2016, §3.2 Normal Vectors). Why normals must be transformed by the inverse transpose, shown properly.
