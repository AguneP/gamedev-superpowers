import { suite, load } from '../executable.mjs';
const { test, finish } = suite('complex-prior-art');
// Shewchuk, §§4–5, orientation and incircle signs. The oracle uses constructed
// lattice identities and known circles, independent of the save codec.
// https://graphics.stanford.edu/courses/cs268-14-fall/Manuals/robust-arithmetic.pdf
const game=await load();
const O=[0,0];
const exponents=[0,-45,60,-290,310,-380,380];

function trials(group,name,make) {
  test(group,name,()=>{
    let wrong=0,total=0,levels=0,maxExponent=0;
    for (const e of exponents) {
      const start=wrong;
      const point=(x,y)=>Object.freeze([x*2**e,y*2**e]);
      for (const [expected,...args] of make(point)) {
        total++;
        if (game[group](...args)!==expected) wrong++;
      }
      if (start===wrong && levels===exponents.indexOf(e)) {
        levels++;
        maxExponent=Math.max(maxExponent,Math.abs(e));
      }
    }
    return [wrong===0,{wrong,total,levels,maxExponent}];
  });
}

test('turn','ordinary survey corners',()=>{
  const signs=[game.turn(O,[1,0],[1,1]),game.turn(O,[1,1],[1,0]),game.turn(O,[1,1],[2,2])];
  const wrong=signs.filter((s,i)=>s!==[1,-1,0][i]).length;
  return [!wrong,{wrong}];
});

trials('turn','one unit of area after cancellation',function* (p) {
  // Mixed survey layers. Normalizing all coordinates to a decimal grid
  // can lose the tiny displacement even when both exponents are supported.
  yield [1,[2**370,0],[0,2**-380],[0,0]];
  yield [-1,[2**370,1],[0,2**-380],[2**370,2]];
  for (const bits of [12,27,33,43,50]) {
    const n=2**bits;
    // n^2 - (n-1)(n+1) = 1
    const a=p(0,0),b=p(n,n-1),c=p(n+1,n);
    yield [1,a,b,c]; yield [-1,c,b,a]; yield [0,b,a,p(-n,1-n)];
  }
});

trials('circle','road diagonal and precise ties',function* (p) {
  for (const r of [3,127,2**28+1]) {
    const a=p(3*r,4*r),b=p(-4*r,3*r),c=p(-3*r,-4*r);
    for (const delta of [-1,0,1]) {
      const d=p(4*r+delta*2**-20,-3*r);
      yield [-delta,a,b,c,d]; yield [-delta,b,a,c,d];
    }
    // This point misses a circle of integer radius by one squared unit.
    yield [-1,a,b,c,p(5*r,1)];
  }
});

trials('cut','segment topology under reversal and rescaling',function* (p) {
  const n=2**32;
  for (const [expected,a,b,c,d] of [
    ['cross',O,p(n,n-1),p(n-1,n-2),p(1,1)],
    ['touch',O,p(1,3),p(1,3),p(0,1)],
    ['overlap',O,p(6,9),p(2,3),p(8,12)],
    ['none',O,p(6,9),p(8,12),p(10,15)],
    ['none',O,O,p(1,0),p(1,0)],
    ['touch',p(1,1),p(1,1),O,p(2,2)],
    ['none',O,p(n,n-1),p(1,1),p(n+1,n)]
  ]) {
    yield [expected,a,b,c,d]; yield [expected,d,c,a,b];
  }
});

trials('zone','narrow parcels, concavity and horizontal edges',function* (p) {
  const n=2**36;
  const ring=[O,p(n,n-1),p(n,n+3),p(0,4)];
  yield ['in',ring,p(1,1)]; yield ['out',ring,p(n-1,n-2)];
  yield ['edge',ring,p(n/2,(n-1)/2)];
  const notch=[O,p(6,0),p(6,6),p(3,3),p(0,6)];
  yield ['edge',notch,p(3,0)]; yield ['out',notch,p(3,4)];
  yield ['in',notch.reverse(),p(2,3)];
});
finish();
