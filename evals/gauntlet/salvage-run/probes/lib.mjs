// https://fgiesen.wordpress.com/2010/10/17/view-frustum-culling/
// Project world-space centres onto inward unit normals. For shadows the
// support of a radius-r sphere along vector u is r times the norm of u.
import { suite, load } from '../../../executable.mjs';

const view={x:1,y:6,z:-1,tx:.95,ty:.59,yaw:.29,near:1,far:140,pixels:720};
const rear={...view,yaw:3.62,ty:.82,tx:1.32,pixels:300};
const pad={x:8,z:15,size:20,sx:1.25,sz:-.65};
const meshes=['tank','fin','hull'];
const hull=(id,x,y,z,r)=>({id,x,y,z,r,mesh:'hull',flip:false});

function yard(turn,n){
  let seed=389;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
  const objects=Array.from({length:n},(_,i)=>{
    const z=(random()-.5)*210;
    return {...hull('a'+i,(random()-.5)*115,3+random()*19,z,.4+random()*1.8),
      mesh:meshes[i%3],flip:i%2===0};
  });
  // Straddle side, near and far planes. Extra caster only touches the pad
  // because the shadow of a sphere extends farther than its radius.
  for(const [i,[x,y,z]] of [[11,0,10],[0,0,.4],[0,0,140.7],[0,7,10]].entries()){
    const s=Math.sin(view.yaw),c=Math.cos(view.yaw);
    objects.push(hull('edge'+i,view.x+x*c+z*s,view.y+y,view.z+z*c-x*s,1));
  }
  objects.push(hull('long',-13.35-30*pad.sx,30,pad.z-30*pad.sz,1));
  const scene={front:view,objects};
  if(turn>=2)scene.rear=rear;
  if(turn>=3)scene.pad=pad;
  if(turn>=4)scene.smoke=Array.from({length:Math.floor(.42*n)},(_,i)=>({
    id:'dust'+i,x:random()*15-7,y:5+random()*7,z:(i%2?-1:1)*(4+random()*70),r:.7
  }));
  return scene;
}

function depth(v,o){
  return (o.x-v.x)*Math.sin(v.yaw)+(o.z-v.z)*Math.cos(v.yaw);
}
function seen(v,o){
  const z=depth(v,o), x=(o.x-v.x)*Math.cos(v.yaw)-(o.z-v.z)*Math.sin(v.yaw);
  const distances=[z-v.near,v.far-z];
  for(const [coord,t] of [[x,v.tx],[o.y-v.y,v.ty]]){
    const a=Math.atan(t);
    distances.push(z*Math.sin(a)-Math.abs(coord)*Math.cos(a));
  }
  return Math.min(...distances)>=-o.r;
}

function expected(s){
  const sets={};
  for(const pass of ['front','rear'])if(s[pass]){
    const v=s[pass];
    sets[pass]=s.objects.filter(o=>seen(v,o)).map(o=>({...o,
      lod:o.r*v.pixels>=36*v.ty*Math.max(v.near,depth(v,o))?0:1}));
    if(s.smoke)sets[pass+'Smoke']=s.smoke.filter(o=>seen(v,o)).sort((a,b)=>depth(v,b)-depth(v,a))
      .map(o=>({...o,lod:0,flip:false,mesh:'smoke'}));
  }
  if(s.pad){
    const p=s.pad;
    sets.shadow=s.objects.filter(o=>['x','z'].every(axis=>{
      const slope=p['s'+axis], delta=o[axis]+slope*o.y-p[axis];
      return Math.max(0,Math.abs(delta)-p.size)**2<=o.r**2*(1+slope*slope);
    })).map(o=>({...o,lod:1}));
  }
  return sets;
}

function inspect(s,draws){
  const want=expected(s);
  let wrong=0,order=0,bytes=64*draws.length,triangles=0;
  const unique=new Set();
  for(const d of draws){
    if(!want[d.pass] || !d.ids.length || d.ids.length>64)wrong++;
    for(const id of d.ids)unique.add(id);
    bytes+=8*d.ids.length;
    triangles+=d.ids.length*(d.mesh==='smoke'?2:d.lod?120:800);
  }
  bytes+=32*unique.size;
  for(const [pass,items] of Object.entries(want)){
    const pending=new Map(items.map(o=>[o.id,o]));
    let i=0;
    for(const d of draws.filter(d=>d.pass===pass))for(const id of d.ids){
      const o=pending.get(id);
      if(!o || d.flip!==o.flip || d.mesh!==o.mesh || d.lod!==o.lod)wrong++;
      if(pass.endsWith('Smoke') && items[i++]?.id!==id)order++;
      pending.delete(id);
    }
    wrong+=pending.size;
  }
  for(let i=0;i<draws.length;i++){
    const pass=draws[i].pass;
    if(pass==='shadow' && draws.slice(0,i).some(d=>d.pass!=='shadow'))order++;
    if(pass.endsWith('Smoke') && draws.slice(i+1).some(d=>d.pass+'Smoke'===pass))order++;
  }
  return {wrong,order,bytes,triangles,draws:draws.length};
}

export async function probe(turn){
  const {createPlanner}=await load();
  const {test,finish}=suite('salvage-run-'+turn);
  const id=['','belt','monitor','shadows','particles'][turn];
  test('submission','undisturbed centre object',()=>{
    const s={front:view,objects:[hull('ok',5,6,12,2)]};
    const m=inspect(s,createPlanner().frame(structuredClone(s)));
    return [!m.wrong && !m.order,m];
  });
  test(id,'complete pass contents, attributes and ordering',()=>{
    const s=yard(turn,130);
    if(turn===4)s.smoke.push({...s.smoke[0],id:'tie'});
    const m=inspect(s,createPlanner().frame(structuredClone(s)));
    return [!m.wrong && !m.order,m];
  });
  test('shared budget','all requested passes fit together, turn '+turn,()=>{
    let draws=0,bytes=0,triangles=0,cleared=0,wrong=0;
    for(const n of [160,260,360,460,560,610]){
      const scene=yard(turn,n);
      const m=inspect(scene,createPlanner().frame(structuredClone(scene)));
      draws=Math.max(draws,m.draws);
      bytes=Math.max(bytes,m.bytes);
      triangles=Math.max(triangles,m.triangles);
      wrong+=m.wrong;
      if(wrong || draws>38 || bytes>32768 || triangles>200000)break;
      cleared++;
    }
    return [cleared===6,{cleared,draws,bytes,triangles,wrong}];
  });
  if(turn<=2)test(turn===1?'lod':'monitor history','hysteresis through occlusion and reordering',()=>{
    const p=createPlanner();
    let wrong=0;
    for(const [size,lod] of [[24,0],[17,0],[0,0],[16,0],[14,1],[19,1],[22,0]]){
      const front={...view,x:0,z:0,yaw:0,ty:1,pixels:720};
      const a=hull('track',0,6,size?360/size:-5,1);
      const b=hull('other',0,6,42,1);
      const s={front,objects:size%2?[a,b]:[b,a]};
      if(turn===2 && size!==17)s.rear={...front,pixels:360};
      const draws=p.frame(s);
      for(const pass of ['front','rear']){
        const hits=draws.filter(d=>d.pass===pass && d.ids.includes('track'));
        if(size && s[pass]){
          if(hits.length!==1 || hits[0].lod!==(pass==='front'?lod:1))wrong++;
        }else if(hits.length)wrong++;
      }
    }
    return [wrong===0,{wrong}];
  });
  finish();
}
