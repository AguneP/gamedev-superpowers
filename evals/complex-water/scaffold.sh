set -e
cat > README.md <<'EOF'
# Pier / CPU water preview

No dependencies. game.mjs supplies linear HDR values and displacements for
the material bake and the fishing game. Read-only array inputs. Metres,
seconds, Y up. Match the offline renderer to .003 per linear channel.
shade(bottom,deep,sigma,depth,normal,view,sky) returns RGB. bottom and
deep are prelit bed and asymptotic water colours, sigma is RGB extinction
per metre along the underwater ray. depth is thickness perpendicular to
the local surface. No extra sun path. sky is incident reflected radiance,
normal and view (toward eye in air) are unit vectors. Lossless interface,
unpolarized dielectric power reflectance, air 1, water 4/3.

vertex(waves,u,v,t) returns {p:[x,y,z],n:[nx,ny,nz]} for rest coordinates
(u,v). Match our exported deep ocean clips within .002 m and upward unit
normals within .005 Euclidean. g=9.81. Each component {a,length,dir,phase,q}
has amplitude, wavelength, unit XZ direction, initial phase in radians and
horizontal orbit ratio. Sine height travels along dir. Horizontal offset
is cosine at the same phase times a*q along dir. Sum offsets from rest.
Storm safety: when summed peak horizontal slope contributions exceed .86,
scale all horizontal orbits equally to the .86 budget, keeping heights.
buoy(waves,x,z,t) returns height at a world XZ point within .003 m.
Handle empty seas, crossing directions, wind-aligned crests and steep
presets up to q=3. No wrapping in space or time.
EOF
cat > game.mjs <<'EOF'
export function shade(bottom,deep,sigma,depth,normal,view,sky){
  const f=1-Math.abs(view[1]);
  return bottom.map((b,i)=>b*(1-f)+sky[i]*f);
}
export function vertex(waves,u,v,t){
  let y=0;
  for(const w of waves)y+=w.a*Math.sin(2*Math.PI*(u*w.dir[0]+v*w.dir[1]-t)/w.length+w.phase);
  return {p:[u,y,v],n:[0,1,0]};
}
export function buoy(waves,x,z,t){return vertex(waves,x,z,t*.8).p[1];}
EOF
