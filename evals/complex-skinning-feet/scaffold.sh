set -e
cat > README.md <<'EOF'
# Ridgewalker animation runtime

Plain Node modules. game.mjs exports these functions to the importer and
runtime. XYZ arrays in metres, Y up. No input mutation. Match offline poses
to 1 mm Euclidean per point, .002 per unit direction. Use the same tolerance
for segment lengths and pelvis displacement.

skin(point,weights) returns deformed position. Each influence {q,t,weight}
is a rigid transform from bind to pose, quaternion xyzw then translation.
Nonnegative weights, positive total. Match the DCC's normalized linear
dual quaternion blend, shortest signs relative to the first nonzero weight.
Equivalent q signs occur across clips. Assets avoid ambiguous exact half
turns between distinct influences.

leg(root,target,a,b,pole,previous) returns {knee,ankle}. Rigid upper and
lower lengths a,b. Closest reachable ankle on the target ray, straight
down for a zero ray. Knee bends toward the projected world pole direction.
For near-parallel poles (projection length <= 1e-5), project the previous
bend direction instead. If neither is usable any perpendicular is fine.
Keep consecutive knees within 1 mm for stationary goals with pole noise
inside that dead zone. previous may be absent.

stance() returns a separate stateful function per actor. Call each frame
with (hips,feet), left and right hip positions and matching
{point,normal,down} records. Return {dy,pose}, a shared vertical pelvis
offset and two {knee,ankle,up} records for .5 + .5 metre legs, pole +Z.
Points include the boot offset. At touchdown capture world point and unit
surface normal for the whole plant. Lift releases immediately to the
animated point and world up. Lower both hips by the smallest amount that
keeps all planted ankles reachable. Clips guarantee a solution below or
at the authored pelvis, with hips above the goals. Swing feet don't drive
the hips. Apply leg limits even to unreachable swing goals.
EOF
cat > game.mjs <<'EOF'
export function skin([x,y,z],weights) {
  const p=[0,0,0];
  for(const {q:[a,b,c,w],t,weight} of weights) {
    const u=2*(b*z-c*y),v=2*(c*x-a*z),r=2*(a*y-b*x);
    const q=[x+w*u+b*r-c*v,y+w*v+c*u-a*r,z+w*r+a*v-b*u];
    for(let i=0;i<3;i++) p[i]+=weight*(t[i]+q[i]);
  }
  return p;
}
export function leg(root,target,a,b,pole,previous){
  return {knee:root.map((x,i)=>(x+target[i])/2),ankle:target};
}
export function stance(){
  return (hips,feet)=>({dy:0,pose:feet.map((f,i)=>({...leg(hips[i],f.point),up:[0,1,0]}))});
}
EOF
