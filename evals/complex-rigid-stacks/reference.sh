set -e
cat > game.mjs <<'EOF'
export function box(x,y,{w=1,h=1,m=1,a=0,vx=0,vy=0,spin=0}={}) {
  return {x,y,w,h,m,a,vx,vy,spin,asleep:false};
}

const dot=(x,y,u,v)=>x*u+y*v;
function axes(b) {
  const c=Math.cos(b.a), s=Math.sin(b.a);
  return [[c,s,b.w/2],[-s,c,b.h/2]];
}
function extent(b,x,y) {
  return axes(b).reduce((s,[u,v,r])=>s+r*Math.abs(dot(u,v,x,y)),0);
}

// Return a separating translation and the part of the incident edge
// inside both side planes of the reference face.
function contact(a,b) {
  let best=Infinity, ref, inc, nx,ny,half;
  for (const [r,i] of [[a,b],[b,a]]) {
    for (const [x,y,h] of axes(r)) {
      const d=dot(i.x-r.x,i.y-r.y,x,y);
      const depth=h+extent(i,x,y)-Math.abs(d);
      if (depth<-.00001) return;
      if (depth<best-1e-8) {
        best=depth; ref=r; inc=i; half=h;
        nx=d<0?-x:x; ny=d<0?-y:y;
      }
    }
  }
  const [u,v]=axes(inc).sort(([x,y],[p,q])=>Math.abs(dot(p,q,nx,ny))-Math.abs(dot(x,y,nx,ny)));
  const sign=dot(u[0],u[1],nx,ny)>0?-1:1;
  const x=inc.x+sign*u[0]*u[2], y=inc.y+sign*u[1]*u[2];
  const span=extent(ref,-ny,nx);
  const t=dot(x-ref.x,y-ref.y,-ny,nx), rate=dot(v[0],v[1],-ny,nx);
  const limits=[(-span-t)/rate,(span-t)/rate].sort((a,b)=>a-b);
  const points=[];
  for (const f of [Math.max(-v[2],limits[0]),Math.min(v[2],limits[1])]) {
    const px=x+v[0]*f, py=y+v[1]*f;
    if (dot(px-ref.x,py-ref.y,nx,ny)<=half+.00001) points.push([px,py]);
  }
  return {nx:ref===a?nx:-nx,ny:ref===a?ny:-ny,depth:best,points};
}

export function world(bodies,g=9.81,mu=.6) {
  const inv=b=>b.m?1/b.m:0, rot=b=>12*inv(b)/(b.w*b.w+b.h*b.h);
  let cache=new Map();
  const quiet=new Map();
  function wake(b){ b.asleep=false; quiet.set(b,0); }
  function kick(b,x,y) {if(b.m){wake(b);b.vx+=x/b.m;b.vy+=y/b.m;}}
  function tick(){
    const dt=1/120;
    const rows=[], next=new Map(), pairs=[];
    const graph=new Map(bodies.map(b=>[b,[]]));
    for(let i=0;i<bodies.length;i++)for(let j=0;j<i;j++){
      const a=bodies[j],b=bodies[i];
      if(!a.m&&!b.m) continue;
      const c=contact(a,b);
      if(!c) continue;
      if(a.m&&b.m){graph.get(a).push(b);graph.get(b).push(a);}
      pairs.push({a,b,c,key:i+':'+j});
    }
    const awake=bodies.filter(b=>b.m&&!b.asleep);
    for(const a of awake) for(const b of graph.get(a)) if(b.asleep){wake(b);awake.push(b);}
    for(const b of awake)b.vy-=g*dt;
    for(const {a,b,c,key} of pairs){
      if(!(a.m&&!a.asleep || b.m&&!b.asleep))continue;
      c.points.forEach(([x,y],index)=>{
        const id=key+':'+index;
        function axis(u,v,limit){
          const ra=(x-a.x)*v-(y-a.y)*u, rb=(x-b.x)*v-(y-b.y)*u;
          const k=inv(a)+inv(b)+ra*ra*rot(a)+rb*rb*rot(b);
          function apply(j){
            a.vx-=j*u*inv(a);a.vy-=j*v*inv(a);a.spin-=j*ra*rot(a);
            b.vx+=j*u*inv(b);b.vy+=j*v*inv(b);b.spin+=j*rb*rot(b);
          }
          const row={sum:0,solve(){
            const dv=dot(b.vx-a.vx,b.vy-a.vy,u,v)+rb*b.spin-ra*a.spin;
            const cap=limit?mu*limit.sum:Infinity;
            const value=Math.max(limit?-cap:0,Math.min(cap,row.sum-dv/k));
            apply(value-row.sum);row.sum=value;
          }};
          const old=cache.get(id);
          if(old && dot(c.nx,c.ny,old.nx,old.ny)>.99){
            row.sum=(limit?old.t:old.n).sum;
            apply(row.sum);
          }
          rows.push(row);
          return row;
        }
        const n=axis(c.nx,c.ny);
        next.set(id,{n,t:axis(-c.ny,c.nx,n),nx:c.nx,ny:c.ny});
      });
    }
    cache=next;
    for(let i=0;i<80;i++) for(const row of rows)row.solve();
    for(const b of awake){b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.spin*dt;}
    for(const {a,b,c} of pairs){
      const d=.65*Math.max(0,c.depth-.0005)/(inv(a)+inv(b));
      a.x-=c.nx*d*inv(a);a.y-=c.ny*d*inv(a);
      b.x+=c.nx*d*inv(b);b.y+=c.ny*d*inv(b);
    }
    const visited=new Set();
    for(const b of awake){
      if(visited.has(b))continue;
      const island=new Set([b]);
      for(const a of island){
        visited.add(a);
        for(const c of graph.get(a))island.add(c);
        quiet.set(a,Math.hypot(a.vx,a.vy,a.spin)<.003?(quiet.get(a)||0)+1:0);
      }
      if([...island].every(a=>quiet.get(a)>80))for(const a of island){
        a.asleep=true;a.vx=a.vy=a.spin=0;
      }
    }
  }
  return {tick,kick};
}
EOF
