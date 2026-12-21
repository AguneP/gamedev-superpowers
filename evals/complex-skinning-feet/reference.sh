set -e
cat > game.mjs <<'EOF'
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
const unit=a=>mul(a,1/norm(a));
function product([x,y,z,w],[i,j,k,s]) {
  return [w*i+x*s+y*k-z*j,w*j+y*s+z*i-x*k,w*k+z*s+x*j-y*i,w*s-x*i-y*j-z*k];
}

export function skin(point,weights){
  const pivot=weights.find(b=>b.weight>0).q;
  let r=[0,0,0,0],d=[0,0,0,0];
  for(const {q,t,weight} of weights){
    const s=dot(q,pivot)<0?-weight:weight;
    r=add(r,mul(q,s));
    d=add(d,mul(product([...t,0],q),s*.5));
  }
  const real=unit(r), inverse=[-real[0],-real[1],-real[2],real[3]];
  const p=product(real,[...point,0]);
  return product(add(p,mul(d,2/norm(r))),inverse).slice(0,3);
}

export function leg(root,target,a,b,pole,previous){
  const offset=sub(target,root), radius=norm(offset);
  const f=radius?unit(offset):[0,-1,0];
  const d=Math.max(Math.abs(a-b),Math.min(a+b,radius));
  const x=d?(a*a-b*b+d*d)/(2*d):0;
  const project=v=>sub(v,mul(f,dot(v,f)));
  const candidates=[pole,previous,[0,0,1],[1,0,0]].filter(Boolean).map(project);
  const side=unit(candidates.find(v=>norm(v)>1e-5));
  const y=Math.sqrt(Math.max(0,a*a-x*x));
  return {knee:add(add(root,mul(f,x)),mul(side,y)),ankle:add(root,mul(f,d))};
}

export function stance(){
  const locks=[null,null];
  return (hips,feet)=>{
    const goals=feet.map(({point,normal,down},i)=>{
      if(!down){locks[i]=null;return {point,normal:[0,1,0]};}
      return locks[i]??={point:[...point],normal:[...normal]};
    });
    let dy=0;
    goals.forEach(({point:p},i)=>{
      if(locks[i]){
        const [x,y,z]=sub(hips[i],p);
        dy=Math.min(dy,Math.sqrt(Math.max(0,1-x*x-z*z))-y);
      }
    });
    const pose=hips.map((h,i)=>{
      const root=add(h,[0,dy,0]);
      return {...leg(root,goals[i].point,.5,.5,[0,0,1]),up:goals[i].normal};
    });
    return {dy,pose};
  };
}
EOF
