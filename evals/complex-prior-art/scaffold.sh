set -e
cat > README.md <<'EOF'
# Surveyor / road and zoning tools

Offline ES modules, no dependencies. The map format stores exact binary64
coordinate pairs [x,y] in metres. No tolerance or snapping. Survey layers
range from 2^-400 to 2^400, including mixtures and zero. Results must be
exact for the values read from disk, even when translated. Y is up.

Public functions in game.mjs. Inputs are read-only.
* turn(a,b,c) gives +1 left, -1 right, 0 collinear.
* circle(a,b,c,p) decides whether a road flip would put p inside (+1),
  outside (-1) or on (0) the circumcircle. Either winding, noncollinear abc.
* cut(a,b,c,d) classifies closed fence segments ab and cd as 'cross'
  (both interiors, transverse), 'overlap' (positive length), 'touch'
  (single other shared point) or 'none'. A zero length fence is a point.
* zone(ring,p) returns 'edge', 'in' or 'out' for simple polygons of either
  winding, implicit closing edge. Boundary belongs to neither district.

The save pipeline in archive/ shares this format with the road editor.
EOF
mkdir -p archive
cat > archive/coordinates.mjs <<'EOF'
// Lossless delta codec. One archive tick is the smallest positive binary64.
const view = new DataView(new ArrayBuffer(8));
export function ticks(x) {
  view.setFloat64(0, Math.abs(x));
  const bits=view.getBigUint64(0), power=bits>>52n;
  const fraction=bits&((1n<<52n)-1n);
  const value=power ? ((1n<<52n)|fraction)<<(power-1n) : fraction;
  return x<0 ? -value : value;
}
EOF
cat > game.mjs <<'EOF'
function sign(x) { return Math.abs(x)<1e-9 ? 0 : Math.sign(x); }
export function turn([x,y],[u,v],[a,b]) { return sign((u-x)*(b-y)-(v-y)*(a-x)); }
export function circle(a,b,c,p) {
  const rows=[a,b,c].map(([x,y])=>[x-p[0],y-p[1]]);
  const det=rows.reduce((s,[x,y],i)=>{
    const [u,v]=rows[(i+1)%3], [r,t]=rows[(i+2)%3];
    return s+(x*x+y*y)*(u*t-v*r);
  },0);
  return sign(det)*turn(a,b,c);
}
export function cut(a,b,c,d) {
  const x=turn(a,b,c)*turn(a,b,d), y=turn(c,d,a)*turn(c,d,b);
  return x<0 && y<0 ? 'cross' : x<=0 && y<=0 ? 'touch' : 'none';
}
export function zone(ring,[x,y]) {
  let inside=false;
  ring.forEach(([u,v],i)=>{
    const [a,b]=ring[(i+1)%ring.length];
    if ((v>y)!=(b>y) && x<u+(a-u)*(y-v)/(b-v)) inside=!inside;
  });
  return inside?'in':'out';
}
EOF
