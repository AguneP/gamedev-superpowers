set -e
cat > game.mjs <<'EOF'
export function shade(bottom,deep,sigma,depth,normal,view,sky){
  const c=Math.max(0,Math.min(1,normal.reduce((s,v,i)=>s+v*view[i],0)));
  const eta=4/3, ct=Math.sqrt(1-(1-c*c)/(eta*eta));
  const F=.5*(((c-eta*ct)/(c+eta*ct))**2+((eta*c-ct)/(eta*c+ct))**2);
  return sky.map((s,i)=>F*s+(1-F)*(deep[i]+(bottom[i]-deep[i])*Math.exp(-sigma[i]*depth/ct)));
}

function evaluate(waves,u,v,t) {
  let x=u,y=0,z=v,xx=1,xz=0,zz=1,yx=0,yz=0;
  const strength=waves.reduce((s,w)=>s+w.q*w.a*2*Math.PI/w.length,0);
  for(const w of waves){
    const k=2*Math.PI/w.length, [i,j]=w.dir;
    const angle=k*(i*u+j*v)-Math.sqrt(9.81*k)*t+w.phase;
    const s=Math.sin(angle),c=Math.cos(angle),r=w.a*w.q*Math.min(1,.86/strength);
    x+=i*r*c; z+=j*r*c; y+=w.a*s;
    xx-=i*i*r*k*s; xz-=i*j*r*k*s; zz-=j*j*r*k*s;
    yx+=i*w.a*k*c; yz+=j*w.a*k*c;
  }
  const det=xx*zz-xz*xz;
  const n=[yz*xz-yx*zz,det,yx*xz-yz*xx];
  const norm=Math.hypot(...n);
  return {p:[x,y,z],n:n.map(a=>a/norm),xx,xz,zz,det};
}

export function vertex(waves,u,v,t){return evaluate(waves,u,v,t);}
export function buoy(waves,x,z,t){
  let u=x,v=z;
  for(let i=0;i<30;i++){
    const {p,xx,xz,zz,det}=evaluate(waves,u,v,t);
    const dx=p[0]-x,dz=p[2]-z;
    if(Math.hypot(dx,dz)<1e-9)return p[1];
    u-=(dx*zz-dz*xz)/det; v-=(dz*xx-dx*xz)/det;
  }
  return evaluate(waves,u,v,t).p[1];
}
EOF
