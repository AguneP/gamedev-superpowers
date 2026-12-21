set -e
cat > game.mjs <<'EOF'
import { ticks } from './archive/coordinates.mjs';

const sign = x => x>0n ? 1 : x<0n ? -1 : 0;
const sub = ([x,y],[u,v]) => [ticks(x)-ticks(u),ticks(y)-ticks(v)];
const cross = ([x,y],[u,v]) => x*v-y*u;
const norm = ([x,y]) => x*x+y*y;

export function turn(a,b,c) {
  return sign(cross(sub(b,a),sub(c,a)));
}

export function circle(a,b,c,p) {
  const x=sub(a,p), y=sub(b,p), z=sub(c,p);
  return turn(a,b,c)*sign(norm(x)*cross(y,z)+norm(y)*cross(z,x)+norm(z)*cross(x,y));
}

export function cut(a,b,c,d) {
  const x=turn(a,b,c)*turn(a,b,d), y=turn(c,d,a)*turn(c,d,b);
  if (x>0 || y>0) return 'none';
  if (x<0 && y<0) return 'cross';
  let length=false;
  for (const i of [0,1]) {
    const low=Math.max(Math.min(a[i],b[i]),Math.min(c[i],d[i]));
    const high=Math.min(Math.max(a[i],b[i]),Math.max(c[i],d[i]));
    if (high<low) return 'none';
    length ||= high>low;
  }
  return length && !turn(a,b,c) && !turn(a,b,d) && !turn(c,d,a) && !turn(c,d,b)
    ? 'overlap' : 'touch';
}

export function zone(ring,p) {
  let inside=false;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    if (cut(a,b,p,p)==='touch') return 'edge';
    if ((a[1]>p[1])!==(b[1]>p[1]) && turn(a,b,p)===Math.sign(b[1]-a[1])) inside=!inside;
  }
  return inside?'in':'out';
}
EOF
