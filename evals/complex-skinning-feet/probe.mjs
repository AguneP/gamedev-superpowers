import { suite, load } from '../executable.mjs';
const { test, finish } = suite('complex-skinning-feet');
// Kavan et al. linear dual quaternion blend and antipodality:
// https://dcgi.fel.cvut.cz/wp-content/wpallimport-dist/publications/pdf/publications-2008-kavan-tog-adqb-paper.pdf
// https://theorangeduck.com/page/simple-two-joint (law of cosines and bend axis).
// Test spherical intersections, not joint rotations or any particular IK solver.
const {skin,leg,stance}=await load();
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const O=[0,0,0],up=[0,1,0],pole=[0,0,1];
const bone=(angle,weight,t=O)=>({q:[0,0,Math.sin(angle/2),Math.cos(angle/2)],t,weight});

test('bind','single bone rigid transform',()=>{
  const error=dist(skin([1,0,1],[bone(Math.PI/2,1,[1,2,3])]),[1,3,4]);
  return [error<=.001,{error}];
});
test('twist','sleeve radius and shared pivot under increasing twist',()=>{
  let error=0;
  for(const angle of [.2,1.7,2.7,3.13]){
    const weights=[bone(0,.5),bone(angle,.5,[1-Math.cos(angle),-Math.sin(angle),0])];
    error=Math.max(error,dist(skin([2,0,.3],weights),[1+Math.cos(angle/2),Math.sin(angle/2),.3]));
  }
  return [error<=.001,{error}];
});
test('translation','mixed rigid transforms, unequal weights',()=>{
  let error=0;
  for(const b of [.17,.5,.84]){
    // About Z, use complex arithmetic for t_xy: sum(w*t*conj(q))/conj(sum(w*q)).
    const weights=[bone(0,1-b,[1,0,0]),bone(2.3,b,[0,2,1])];
    const c=Math.cos(1.15),s=Math.sin(1.15),x=1-b+b*c,y=b*s,r=x*x+y*y;
    const u=1-b+2*b*s,v=2*b*c;
    const goal=[(u*x-v*y)/r,(u*y+v*x)/r,b*(c*x+s*y)/r];
    error=Math.max(error,dist(skin(O,weights),goal));
  }
  // Two non-coaxial quarter turns about a common pivot plus identity.
  // The components of the rotation sum here
  // are (1,1,0,2+sqrt(2)), up to a common factor. Rotate +Z analytically.
  const h=Math.SQRT1_2,k=2+Math.SQRT2,d=2+k*k;
  const three=[bone(0,1/3),{q:[h,0,0,h],t:[0,2,0],weight:1/3},
    {q:[0,h,0,h],t:[-1,0,1],weight:1/3}];
  error=Math.max(error,dist(skin([0,1,2],three),[2*k/d,1-2*k/d,1+(k*k-2)/d]));
  return [error<=.001,{error}];
});
test('signs','mirrored quaternion encodings, including zero-weight prefix',()=>{
  const weights=[bone(-.3,.35,[-.3,2,1]),bone(2.2,.65,[1,.5,0])];
  const p=[.3,.7,.2], want=skin(p,weights);
  const altered=[bone(-2,0),weights[0],{...weights[1],q:weights[1].q.map(x=>-x)}];
  const error=dist(skin(p,altered),want);
  return [error<=.001,{error}];
});

test('reach','inner and outer limits, coincident and oblique targets',()=>{
  let error=0;
  for(const [a,b] of [[.6,.4],[.4,.6],[.5,.5]])for(const d of [0,.03,.65,.9999,1.6,10]){
    const ray=d?[.6,-.8,0]:[0,-1,0];
    const {ankle,knee}=leg(O,ray.map(v=>v*d),a,b,pole);
    const reach=Math.min(a+b,Math.max(Math.abs(a-b),d));
    error=Math.max(error,Math.abs(dist(O,knee)-a),Math.abs(dist(knee,ankle)-b),dist(ankle,ray.map(v=>v*reach)));
  }
  return [error<=.001,{error}];
});
test('pole','bending plane and knee continuity through pole singularity',()=>{
  let error=0;
  for(const side of [[1,0,0],[-.6,0,.8]]){
    for(const hint of [side,[1e-7,-1,0],[-1e-7,-1,0],[0,-1,0]]){
      const {knee}=leg(O,[0,-.8,0],.5,.5,hint,side);
      error=Math.max(error,dist(knee,[.3*side[0],-.4,.3*side[2]]));
    }
  }
  return [error<=.001,{error}];
});

const foot=(point,down=true,normal=up)=>({point,down,normal});
test('lock','slope touchdown, drift, lift and new step',()=>{
  const animate=stance(), slope=[0,.8,-.6], hips=[[0,.8,0],[.3,.8,0]];
  let drift=0,tilt=0;
  for(let i=0;i<40;i++){
    const down=i<22||i>=30;
    const point=[i*.004,0,0];
    const goal=i<22?O:i>=30?[.12,0,0]:point;
    const {pose}=animate(hips,[foot(point,down,i===0?slope:up),foot([.3,0,0])]);
    drift=Math.max(drift,dist(pose[0].ankle,goal));
    tilt=Math.max(tilt,dist(pose[0].up,i<22?slope:up));
  }
  return [drift<=.001 && tilt<=.002,{drift,tilt}];
});
test('hips','shared minimal correction across changing stair height',()=>{
  let error=0;
  for(const step of [.04,.12,.28,.4]){
    const hips=[[0,1,0],[.3,1,0]], goals=[[.28,-step,0],[.3,.15,0]];
    const {dy,pose}=stance()(hips,goals.map(p=>foot(p)));
    error=Math.max(error,Math.abs(dy+step+.04));
    for(const [i,h] of hips.entries()){
      const {ankle,knee}=pose[i];
      error=Math.max(error,dist(ankle,goals[i]),Math.abs(dist([h[0],1+dy,0],knee)-.5),Math.abs(dist(knee,ankle)-.5));
    }
  }
  return [error<=.001,{error}];
});
finish();
