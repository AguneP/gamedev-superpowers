import { suite, load } from '../executable.mjs';
const { test, finish } = suite('complex-water');
// https://www.pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission
// https://www.pbr-book.org/4ed/Volume_Scattering/Transmittance
// https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models
// Tessendorf, Simulating Ocean Water, dispersion relation:
// https://www.researchgate.net/publication/264839743_Simulating_Ocean_Water
const {shade,vertex,buoy}=await load();
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const black=[0,0,0], white=[1,1,1], up=[0,1,0];

test('baseline','clear flat water over matching bed and sky',()=>{
  const error=dist(shade(white,black,white,0,up,up,white),white);
  return [error<=.003*Math.sqrt(3),{error}];
});
test('reflection','isolated interface, tilted through grazing',()=>{
  let error=0;
  for(const tilt of [0,.71,-1.04])for(const angle of [0,.35,.85,1.12,1.38,1.55]){
    const ray=a=>[Math.sin(a),Math.cos(a),0];
    const r=Math.asin(.75*Math.sin(angle));
    const want=angle===0?1/49:.5*((Math.sin(angle-r)/Math.sin(angle+r))**2+(Math.tan(angle-r)/Math.tan(angle+r))**2);
    const rgb=shade(black,black,white,3,ray(tilt),ray(tilt+angle),white);
    for(let i=0;i<3;i++)error=Math.max(error,Math.abs(rgb[i]-want));
  }
  return [error<=.003,{maxChannelError:error}];
});
test('absorption','colour extinction along refracted path',()=>{
  let error=0;
  for(const c of [1,.65,.19])for(const d of [.3,3,35]){
    const view=[Math.sqrt(1-c*c),c,0],sig=[.9,.13,0],deep=[.03,.25,.48],bed=[2,.8,.1];
    const path=d/Math.sqrt(1-(1-c*c)*9/16);
    // Equal reflected and underwater radiances cancel any interface error.
    const want=bed.map((v,i)=>deep[i]+(v-deep[i])*Math.exp(-sig[i]*path));
    const got=shade(bed,deep,sig,d,up,view,want);
    for(let i=0;i<3;i++)error=Math.max(error,Math.abs(got[i]-want[i]));
  }
  return [error<=.003,{maxChannelError:error}];
});

const component=(length,a,q,dir,phase=0)=>({length,a,q,dir,phase});
const sea=[component(8,.38,1,[.6,.8],.21),component(3,.12,.72,[-.8,.6],1.8),component(2,.09,.62,[1,0])];
const storm=sea.map(w=>({...w,q:3}));
test('dispersion','short ripples to long swell over many periods',()=>{
  let error=0;
  for(const length of [.8,3,19,84])for(const cycles of [.25,.63,15.9]){
    const w=component(length,.21,.35,[.6,.8],.42);
    const t=cycles*Math.sqrt(2*Math.PI*length/9.81);
    const phase=.42+2*Math.PI*(.6*1.31/length-.8*.7/length-cycles);
    const shift=.21*.35*Math.cos(phase);
    const p=vertex([w],1.31,-.7,t).p;
    error=Math.max(error,dist(p,[1.31+.6*shift,.21*Math.sin(phase),-.7+.8*shift]));
  }
  return [error<=.002,{positionError:error}];
});

test('storm','coincident crests retain height and stay injective',()=>{
  let error=0, minSlope=Infinity;
  for(const q of [.12,.6,1.7,3]){
    const waves=[2,4,8].map(length=>component(length,.2,q,[1,0],Math.PI/2));
    let last;
    for(let i=-40;i<=40;i++){
      const u=i*.01, [x,y]=vertex(waves,u,0,0).p;
      const ratio=Math.min(q,.86/(.2*Math.PI*1.75));
      const X=u-.2*ratio*[1,.5,.25].reduce((s,k)=>s+Math.sin(k*Math.PI*u),0);
      error=Math.max(error,Math.abs(x-X),i===0?Math.abs(y-.6):0);
      if(i>-40)minSlope=Math.min(minSlope,(x-last)*100);
      last=x;
    }
  }
  return [error<=.002 && minSlope>0,{error,minSlope}];
});

test('normals','lit normal versus numerical surface tangents',()=>{
  let error=0;
  for(const waves of [sea,storm])for(let i=0;i<90;i++){
    const x=i*.19,z=3-i*.07,t=i*.13,h=.0001;
    const diff=(a,b)=>vertex(waves,x+a,z+b,t).p.map((v,j)=>v-vertex(waves,x-a,z-b,t).p[j]);
    const [a,b,c]=diff(0,h),[d,e,f]=diff(h,0);
    const n=[b*f-c*e,c*d-a*f,a*e-b*d],norm=Math.hypot(...n);
    error=Math.max(error,dist(vertex(waves,x,z,t).n,n.map(v=>v/norm)));
  }
  return [error<=.005,{normalError:error}];
});

test('buoy','round trip from displaced mesh to world sampler',()=>{
  let error=0,cleared=0;
  for(const waves of [[],sea,storm]){
    for(let i=0;i<120;i++){
      const [x,y,z]=vertex(waves,-7+i*.14,i*.37,i*.16).p;
      error=Math.max(error,Math.abs(buoy(waves,x,z,i*.16)-y));
    }
    if(error>.003)break;
    cleared++;
  }
  return [error<=.003,{heightError:error,cleared}];
});
finish();
