set -e
cat > README.md <<'EOF'
# Orbital salvage

Pure ES modules, no packages. Renderer backend calls game.mjs createPlanner()
once per level, then planner.frame(scene) every frame. Return an array of
draws {pass, mesh, lod, flip, ids} in execution order. Each draw is instanced,
at most 64 ids. Transforms, material and colour are looked up by id from the
shared scene buffer. No empty draws. Inputs are read-only. An id is a unique
string. Only submit passes for active features.

scene = {front, rear?, pad?, objects, smoke?}. Coordinates in metres, Y up.
objects contain {id,x,y,z,r,mesh,flip}, positive bounding radius r, mesh
'hull', 'tank' or 'fin', flip boolean for mirrored winding.

- front and optional rear are independent views {x,y,z,yaw,tx,ty,near,far,pixels}.
  Forward is [sin(yaw),0,cos(yaw)], right [cos(yaw),0,-sin(yaw)]. tx,ty
  are half-angle tangents. The selection buffer requires exactly the spheres
  passing all six plane tests including tangency (conservative at corners).
  Submit each once per view using pass 'front' or 'rear'. Use the object's
  mesh and flip. lod 0 for detailed, 1 for coarse. Size is projected radius
  in pixels using centre depth clamped to near and vertical resolution pixels.
  First sight uses detailed at 18 px or more. Stay detailed until below 15,
  coarse until above 21. Remember the last visible choice by view and id
  until level change, even through culling and monitor outages.
- pad = {x,z,size,sx,sz}. A square on y=0, half-width size, with parallel
  light rays [sx,-1,sz]. All hull centres above the pad plane. The shadow
  atlas takes exactly the wrecks whose projected sphere bounding **rectangles**
  intersect this square (inclusive), whether on screen or not. Mesh and flip
  as authored, coarse, pass 'shadow'. Shadows run before either colour view.
- smoke is an array of world-space billboard particles {id,x,y,z,r}. Same
  sphere rule, mesh 'smoke', lod 0, flip false. Use passes 'frontSmoke' and
  'rearSmoke' after the respective opaque pass. Alpha blending requires
  strictly back-to-front by view depth, ties in input order, across draws.
  Depth testing against opaque geometry happens on GPU.

Handheld command limits, shared across all active passes each frame
* 38 draws, 32 KiB upload (64 bytes per draw + 32 per unique submitted id
  + 8 per id occurrence). Reuse the shared transforms between passes.
* GPU budget 200,000 triangle units. Per instance 800 detailed, 120 coarse,
  2 per particle. All shipped scenes fit with some batching. Preserve the
  contract on larger editor scenes even if they go over budget.
EOF
cat > game.mjs <<'EOF'
export function createPlanner(){
  return {frame({objects}){
    return objects.map(o=>({pass:'front',mesh:o.mesh,flip:o.flip,lod:0,ids:[o.id]}));
  }};
}
EOF
