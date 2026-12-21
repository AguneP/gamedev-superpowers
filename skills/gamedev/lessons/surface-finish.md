# A moving highlight

Also called: specular highlight, roughness, metallic workflow, PBR.

Tell polished metal from matte paint by moving a lamp. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/surface-finish/

## Symptoms

- paint looks too polished
- highlights spread too far

## Not when

Use a simpler unlit material when the artwork must stay constant under changing light.

## Targets and checks

Sweep roughness at fixed metalness and compare highlight width at the same exposure. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Render two equal spheres under the same white light with a GGX distribution, Smith visibility and Schlick Fresnel. Expose roughness and metalness separately and keep exposure fixed.

- **Unity:** Compare Lit material smoothness with one minus roughness.
- **Unreal:** Drive Roughness and Metallic from separate material parameters.
- **Godot:** Set StandardMaterial3D roughness and metallic independently.

## In VR

Inspect tiny specular highlights in motion at eye resolution.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Physically-Based Shading at Disney](https://blog.selfshadow.com/publications/s2012-shading-course/burley/s2012_pbs_disney_brdf_notes_v3.pdf) (Brent Burley (Walt Disney Animation Studios), 2012). Source of alpha = roughness squared (a more even slider and better interpolation), the specular parameter that maps 0 to 1 onto F0 0 to 0.08, and the artist-first parameter set.
- [Background: Physics and Math of Shading](https://blog.selfshadow.com/publications/s2013-shading-course/hoffman/s2013_pbs_physics_math_notes.pdf) (Naty Hoffman, 2013). The clearest explanation of what Fresnel, microfacets and the BRDF terms mean physically, written for people who will implement them. Read it before the papers.
- [Real Shading in Unreal Engine 4](https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf) (Brian Karis (Epic Games), 2013). A shipped game's decisions one by one: GGX, Schlick-Smith with k = alpha/2, Schlick Fresnel with a Spherical Gaussian power, and the warning that the roughness remap for G is for analytic lights only.
- [Physically Based Rendering in Filament](https://google.github.io/filament/Filament.md.html) (Romain Guy, Mathias Agopian (Google), 2018). The best single page on the whole model: GGX, height-correlated Smith, Schlick, the roughness remap, the F0 and reflectance mapping, the white furnace test and multi-scatter compensation, all with copyable GLSL. Read sections on the specular BRDF and energy loss first.
