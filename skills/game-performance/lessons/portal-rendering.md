# Portal rendering

Also called: portals, portal culling, cell and portal, see-through portals, Portal game, Rooms and Portals, SceneCapture2D, render-to-texture portal, oblique near plane, doorway rendering, stencil portal, Luebke and Georges.

Portal rendering covers two related ideas. For culling, a level is split into cells joined by portals (doorways, windows); starting in the camera's cell, the renderer projects each portal to the screen, shrinks the view to that rectangle, and recurses into the next cell only if anything is left (Luebke & Georges 1995 'Portals and mirrors'). Unlike a PVS it runs at runtime, so it handles doors and changing views exactly. For see-through effects, a portal is a window into another place or a mirror: render the scene again from a virtual camera transformed through the portal, and show it only inside the portal's outline, using a stencil mask or a render texture. Anything between the virtual camera and the portal plane must be clipped, and the clean way is an oblique projection that moves the near plane onto the portal plane (Lengyel 2005). Portal (2007) uses this kind of recursive view with a capped recursion depth, because each level of recursion adds another scene render.

**Read first** [Portals and mirrors: simple, fast evaluation of potentially visible sets](https://doi.org/10.1145/199404.199422) by David Luebke, Chris Georges. Runtime cell-and-portal culling: shrink the view through each portal's screen-space box, and handle mirrors as portals into a reflected cell.

## When to use it

Indoor levels with clear rooms and doorways (culling), and gameplay or visual effects that need a true view into another space: mirrors, security cameras, portals, magic windows. For shiny floors or water, screen-space or planar reflections are usually cheaper.

## When not to use it

Don't render a second camera for every window or mirror. Each see-through portal re-renders the scene, so keep to one or two on screen, and use cheaper fakes for decoration: a cubemap, a planar or screen-space reflection, or a painted interior. For culling, skip runtime portal culling if baked occlusion culling or the engine's own occlusion works. Cap recursion at depth 2. On mobile VR, two eyes multiplied by recursion rarely fits the budget.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Implement see-through portals: for each visible portal (frustum test plus screen size above a threshold), compute virtualCam = otherPortal.world * inverse(thisPortal.world) * mainCam.world, build an oblique projection whose near plane is the destination portal plane, and render into either a stencil-masked region of the main target or a render texture sampled in screen space on the portal mesh. Recurse to depth 2 at most, drawing a flat fallback color at the limit. Also cull the scene through cells and portals: clip the view rectangle by each portal's screen bounds and only recurse into neighbors whose rectangle is non-empty.

- **Unity:** No built-in portal culling; use baked occlusion culling for that. For see-through portals render a second Camera into a RenderTexture (or stencil via a URP Render Objects feature) and use Camera.CalculateObliqueMatrix for the near plane.
- **Unreal:** Use a SceneCapture2D with a render target and its clip plane option for windows and portals, or a Planar Reflection actor for mirrors. Both re-render the scene, so limit capture size and update rate.
- **Godot:** Godot 4: a SubViewport with its own Camera3D, shown on the portal mesh via a ViewportTexture; clip behind the portal in the shader or with a custom projection. Godot 3.x has the Rooms and Portals culling system.

## Symptoms

- objects behind a mirror or portal show up inside it
- frame time doubles whenever a portal is on screen
- a flash or black frame when walking through a portal
- distant geometry seen through a portal flickers
- facing portals freeze the game or show garbage at the deepest level

## Mistakes to avoid

Clipping with a user clip plane only on some shaders, so objects behind the destination portal leak into the view. Forgetting the oblique near plane hurts depth precision, giving z-fighting far away. Unlimited recursion when two portals face each other. Rendering portals that are tiny on screen at full cost. Teleporting the player through a portal without also transforming velocity, and showing a one-frame flash when the camera crosses the portal plane because the near plane clips the portal mesh.

## Check that it worked

Count scene renders per frame (Unity Frame Debugger, RenderDoc, Unreal `stat scenerendering`, Godot's render monitors) and check it equals 1 plus visible portals × depth, and falls when portals are off screen or tiny. Walk through a portal slowly and capture every frame: no one-frame flash, no object visible from behind the destination plane, and velocity rotated to match. Put two portals facing each other and confirm recursion stops at the cap and draws the fallback colour. Look for z-fighting in far geometry while the oblique projection is active.

## In VR

In VR a portal needs two virtual cameras, one per eye, each with its own oblique projection; a single mono render looks flat and wrong in depth. That doubles the cost, so cap recursion at 1 on standalone headsets like Quest and lower the portal render resolution. Walking through a portal also teleports the player's view, which can be uncomfortable; keep orientation changes small or fade. The same applies on PC VR and PSVR2.

## Sources

- [Portals and mirrors: simple, fast evaluation of potentially visible sets](https://doi.org/10.1145/199404.199422) (David Luebke, Chris Georges, 1995). Runtime cell-and-portal culling: shrink the view through each portal's screen-space box, and handle mirrors as portals into a reflected cell.
- [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) (Seth J. Teller, Carlo H. Séquin, 1991). Splits a building model into cells joined by portals and works out offline which cells can ever see which; the basis of PVS in Quake-era engines.
- [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf) (Eric Lengyel, 2005). Turns the near plane into the portal or mirror plane by editing the projection matrix, so nothing behind the portal leaks into the view; also covers the depth-precision cost.
- [Coding Adventure: Portals](https://www.youtube.com/watch?v=cWpFZbjtSQg) (Sebastian Lague, 2020). A visual, step-by-step walkthrough of building see-through, walk-through portals in a game engine.
- [Rooms and Portals](https://docs.godotengine.org/en/3.5/tutorials/3d/portals/index.html) (Godot Engine contributors, 2022). A full engine implementation of rooms-and-portals culling, with tips on authoring rooms and the caveats for level designers.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/portal-rendering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
