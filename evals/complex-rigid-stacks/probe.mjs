import { suite, load } from '../executable.mjs';
const { test, finish } = suite('complex-rigid-stacks');
// Contact persistence, accumulated impulses and position-only correction:
// https://box2d.org/posts/2024/02/solver2d/
// Sleeping and wake propagation: https://box2d.org/documentation/md_simulation.html
// Use physical outcomes so direct solvers and substeps can also qualify.
const {box,world}=await load();
const run=(w,n)=>{for(let i=0;i<n;i++)w.tick();};
const energy=b=>.5*b.m*(b.vx**2+b.vy**2+(b.w**2+b.h**2)*b.spin**2/12);
const speed=b=>Math.max(Math.hypot(b.vx,b.vy),Math.abs(b.spin));

test('flight','unconstrained spin and gravity',()=>{
  const b=box(2,7,{vx:3,vy:1,spin:-2});
  run(world([b]),120);
  const position=Math.hypot(b.x-5,b.y-(8-9.81/2));
  const error=Math.max(Math.abs(b.vy+8.81),Math.abs(b.vx-3),Math.abs(b.a+2),Math.abs(b.spin+2));
  return [position<=.05 && error<=.01,{position,error}];
});

test('separation','parallel planks with overlapping bounding boxes',()=>{
  let drift=0;
  for(const a of [.17,.63,-.96,1.38]){
    const s=Math.sin(a),c=Math.cos(a);
    const b=box(-.22*s,.22*c,{a,w:2,h:.2,vx:c,vy:s});
    run(world([box(0,0,{a,w:4,h:.2,m:0}),b],0),60);
    drift=Math.max(drift,Math.hypot(b.x+.22*s-.5*c,b.y-.22*c-.5*s),Math.abs(b.a-a));
  }
  return [drift<=.01,{drift}];
});

test('impact','rotated face impact with unequal masses',()=>{
  let error=0, momentumError=0;
  for(const m of [1,4,8,24])for(const a of [0,.49,-1.12]){
    const x=Math.cos(a),y=Math.sin(a);
    const b=box(0,0,{a,vx:4*x,vy:4*y}), c=box(1.02*x,1.02*y,{a,m});
    run(world([c,b],0,0),20);
    for(const q of [b,c])error=Math.max(error,Math.abs(q.spin),Math.hypot(q.vx-4*x/(m+1),q.vy-4*y/(m+1)));
    momentumError=Math.max(momentumError,Math.hypot(b.vx+m*c.vx-4*x,b.vy+m*c.vy-4*y));
  }
  return [error<=.02 && momentumError<=.02,{error,momentumError}];
});

test('torque','glancing strike transfers angular momentum',()=>{
  const a=box(0,.41,{w:.12,h:.1,vx:3}),b=box(.58,0);
  const w=world([a,b],0,0);
  let peak=0;
  for(let i=0;i<20;i++){w.tick();peak=Math.max(peak,(energy(a)+energy(b))/4.5);}
  return [b.spin<-.02 && peak<=1.01,{spin:b.spin,peakEnergyRatio:peak}];
});

test('recovery','positional error is not kinetic energy',()=>{
  let residual=0, peak=0;
  for(const a of [0,.32,-.81])for(const m of [0,1,7]){
    const x=Math.cos(a),y=Math.sin(a);
    const b=box(0,0,{a,m}), c=box(.8*x,.8*y,{a});
    const w=world([b,c],0);
    for(let i=0;i<60;i++){w.tick();peak=Math.max(peak,speed(b),speed(c));}
    residual=Math.max(residual,Math.abs(1-Math.hypot(c.x-b.x,c.y-b.y)));
  }
  return [peak<=.01 && residual<=.003,{peak,residual}];
});

test('friction','same rotated belt, dry and oiled',()=>{
  let drift=0, speedError=0;
  for(const a of [-.22,.22])for(const mu of [0,.6]){
    const x=-Math.sin(a),y=Math.cos(a);
    const b=box(x,y,{a});
    run(world([b,box(0,0,{a,w:20,m:0})],9.81,mu),240);
    if(mu)drift=Math.max(drift,Math.hypot(b.x-x,b.y-y));
    else speedError=Math.max(speedError,Math.abs(b.vx*y-b.vy*x-19.62*x));
  }
  return [drift<=.02 && speedError<=.06,{drift,speedError}];
});

function pile(n,m) {
  const boxes=Array.from({length:n},(_,i)=>box(0,i+.5,{m:i===n-1?m:1}));
  const w=world([box(0,-.5,{w:25,m:0}),...boxes.reverse()]);
  boxes.reverse();
  let drift=0, jitter=0;
  for(let i=0;i<600;i++){
    w.tick();
    boxes.forEach((b,k)=>{
      drift=Math.max(drift,Math.abs(b.a),Math.hypot(b.x,b.y-k-.5));
      if(i>=480)jitter=Math.max(jitter,speed(b));
    });
    if(!(drift<=.04))break;
  }
  return {drift,jitter};
}
for(const [name,levels] of [['stack',[[3,1],[6,1],[9,1],[12,1]]],['payload',[[6,2],[9,4],[12,8]]]]){
  test(name,'loaded height ramp: '+name,()=>{
    let drift=0,jitter=0,cleared=0;
    for(const [n,m] of levels){
      const result=pile(n,m);
      drift=Math.max(drift,result.drift); jitter=Math.max(jitter,result.jitter);
      if(!(drift<=.04 && jitter<=.02))break;
      cleared++;
    }
    // Only score the published range. Keep additional headroom visible.
    let extra=0;
    if(cleared===levels.length)for(const [n,m] of (name==='stack'?[[16,1],[22,1],[30,1]]:[[12,12],[12,18],[12,26]])){
      try {
        const r=pile(n,m);
        if(!(r.drift<=.04 && r.jitter<=.02))break;
        extra++;
      } catch {break;}
    }
    return [cleared===levels.length,{cleared,drift,jitter,extra}];
  });
}

test('sleep','idle island sleeps independently and wakes on impulse',()=>{
  const boxes=[box(0,.5),box(0,1.5),box(0,2.5)];
  const w=world([box(0,-.5,{w:10,m:0}),...boxes,box(20,200,{vx:1})]);
  run(w,600);
  const asleep=boxes.filter(b=>b.asleep).length;
  w.kick(boxes[0],0,9);
  run(w,12);
  const rise=boxes[2].y-2.5;
  return [asleep===3 && rise>.04 && boxes.every(b=>!b.asleep),{asleep,rise}];
});
finish();
