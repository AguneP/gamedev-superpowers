# A moving highlight

Also called: specular highlight, roughness, metallic workflow, PBR.

Tell polished metal from matte paint by moving a lamp. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/surface-finish/

## Symptoms

- paint looks too polished
- highlights spread too far

## Do not use it when

Use a simpler unlit material when the artwork must stay constant under changing light.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Render two equal spheres under the same white light with a GGX distribution, Smith visibility and Schlick Fresnel. Expose roughness and metalness separately and keep exposure fixed.

- **Unity:** Compare Lit material smoothness with one minus roughness.
- **Unreal:** Drive Roughness and Metallic from separate material parameters.
- **Godot:** Set StandardMaterial3D roughness and metallic independently.

## Check that it worked

Sweep roughness at fixed metalness and compare highlight width at the same exposure.

## In VR

Inspect tiny specular highlights in motion at eye resolution.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Physically-Based Shading at Disney](https://blog.selfshadow.com/publications/s2012-shading-course/burley/s2012_pbs_disney_brdf_notes_v3.pdf) (Brent Burley (Walt Disney Animation Studios), 2012). Source of alpha = roughness squared (a more even slider and better interpolation), the specular parameter that maps 0 to 1 onto F0 0 to 0.08, and the artist-first parameter set.
- [Background: Physics and Math of Shading](https://blog.selfshadow.com/publications/s2013-shading-course/hoffman/s2013_pbs_physics_math_notes.pdf) (Naty Hoffman, 2013). The clearest explanation of what Fresnel, microfacets and the BRDF terms mean physically, written for people who will implement them. Read it before the papers.
- [Real Shading in Unreal Engine 4](https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf) (Brian Karis (Epic Games), 2013). A shipped game's decisions one by one: GGX, Schlick-Smith with k = alpha/2, Schlick Fresnel with a Spherical Gaussian power, and the warning that the roughness remap for G is for analytic lights only.
- [Physically Based Rendering in Filament](https://google.github.io/filament/Filament.md.html) (Romain Guy, Mathias Agopian (Google), 2018). The best single page on the whole model: GGX, height-correlated Smith, Schlick, the roughness remap, the F0 and reflectance mapping, the white furnace test and multi-scatter compensation, all with copyable GLSL. Read sections on the specular BRDF and energy loss first.
