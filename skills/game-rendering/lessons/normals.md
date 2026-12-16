# Normals

A normal is an arrow of length one that sticks straight out of a surface. A lamp overhead lights a floor because the floor's normal points at it, and leaves the underside of a table dark because that normal points away. Movement code reads the same arrow. If it points mostly up you can stand there, and if it points sideways you have hit a wall. In the demo the top hill has its normals reversed, so it is lit from the wrong side and no part of it counts as ground.

## When to use it

You need normals for lighting, slope checks, bounces, wall slides, and for placing footprints, bullet holes or grass flush with the ground. Average the normals at shared corners for a smooth shape, and keep one normal per face for a hard-edged one.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Read the normal from every ground and collision query. Treat a surface as walkable when the dot product of the normal and the up axis is at least the cosine of the steepest allowed slope, 0.71 for 45 degrees. Reflect velocity around the normal for bounces, and remove the part of the velocity that points into it for wall slides.

- **Unity:** RaycastHit.normal / ContactPoint.normal; Vector3.Reflect. CharacterController.slopeLimit (degrees) and Rigidbody ground checks: `Vector3.Dot(n, Vector3.up) > 0.7f`.
- **Unreal:** FHitResult::ImpactNormal (surface) vs Normal (of the swept shape). CharacterMovementComponent::SetWalkableFloorAngle (default ≈44.77°). FMath::GetReflectionVector.
- **Godot:** CharacterBody3D.floor_max_angle, is_on_floor(), get_floor_normal(). Vector3.bounce()/reflect().

## Symptoms

- bounces go the wrong way
- character can walk up walls or slides off gentle slopes
- lighting looks faceted or inverted

## Mistakes to avoid

Scaling a mesh unevenly and rotating its normals like ordinary points, which tilts them; use the inverse transpose of the matrix and normalize again. Comparing a normal in local space with a direction in world space. Forgetting to normalize after averaging or interpolating. Mirroring a mesh with a negative scale and leaving its faces inside out.

## In VR

Walkable-slope rules matter for artificial locomotion and teleport targets: validate the teleport hit normal so players can't land on walls.

## Sources

- [Mathematics for 3D Game Programming and Computer Graphics, 3rd ed.](https://mathfor3dgameprogramming.com/) (Eric Lengyel, 2011, Ch. 1–2 Vectors and transforms (normal transformation by the inverse transpose)). Why normals transform differently from positions under non-uniform scale, the bug behind most broken lighting after scaling.
- [Illumination for Computer Generated Pictures](https://doi.org/10.1145/360825.360839) (Bui Tuong Phong, 1975). Interpolating normals across a face, the basis of smooth shading.
- [Weights for Computing Vertex Normals from Facet Normals](https://doi.org/10.1080/10867651.1999.10487501) (Nelson Max, 1999). How to weight face normals when building vertex normals, which is why some imported meshes shade badly.
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) (Christer Ericson, 2004, §3.6 Planes, §5.1 Closest-point computations). Using plane normals for side tests, distances and response.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2016, §3.2 Normal Vectors). Why normals must be transformed by the inverse transpose, shown properly.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/normals
