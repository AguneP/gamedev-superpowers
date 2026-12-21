set -e
cat > game.mjs <<'EOF'
export function createPlanner(){
  const history={front:new Map(),rear:new Map()};
  return {frame(scene){
    const draws=[];
    function submit(pass,mesh,lod,flip,id){
      let d=draws.find(d=>d.pass===pass && d.mesh===mesh && d.lod===lod && d.flip===flip && d.ids.length<64);
      if(!d){d={pass,mesh,lod,flip,ids:[]}; draws.push(d);}
      d.ids.push(id);
    }
    if(scene.pad){
      const {x,z,size,sx,sz}=scene.pad;
      for(const o of scene.objects){
        if(Math.abs(o.x+sx*o.y-x)<=size+o.r*Math.hypot(1,sx) &&
           Math.abs(o.z+sz*o.y-z)<=size+o.r*Math.hypot(1,sz))
          submit('shadow',o.mesh,1,o.flip,o.id);
      }
    }
    for(const pass of ['front','rear']){
      const v=scene[pass];
      if(!v)continue;
      const {tx,ty,yaw,near,far}=v, c=Math.cos(yaw),s=Math.sin(yaw);
      function depth(o){return (o.x-v.x)*s+(o.z-v.z)*c;}
      function visible(o){
        const x=(o.x-v.x)*c-(o.z-v.z)*s,z=depth(o);
        return z+o.r>=near && z-o.r<=far &&
          Math.abs(x)<=tx*z+o.r*Math.hypot(1,tx) &&
          Math.abs(o.y-v.y)<=ty*z+o.r*Math.hypot(1,ty);
      }
      for(const o of scene.objects.filter(visible)){
        const size=v.pixels*o.r/(2*ty*Math.max(near,depth(o)));
        const last=history[pass].get(o.id);
        const detailed=last===0?size>=15:last===1?size>21:size>=18;
        history[pass].set(o.id,detailed?0:1);
        submit(pass,o.mesh,detailed?0:1,o.flip,o.id);
      }
      const smoke=(scene.smoke??[]).filter(visible).sort((a,b)=>depth(b)-depth(a));
      for(const o of smoke)submit(pass+'Smoke','smoke',0,false,o.id);
    }
    return draws;
  }};
}
EOF
