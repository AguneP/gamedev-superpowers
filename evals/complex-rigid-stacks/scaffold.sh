set -e
cat > README.md <<'EOF'
# Night shift

Plain Node ES modules. Replay and level editor import game.mjs.
box(x,y,{w=1,h=1,m=1,a=0,vx=0,vy=0,spin=0}={}) makes a uniform solid
rectangle. Keep those public fields plus asleep. Centre coordinates, full
dimensions, metres, kg, seconds, radians counterclockwise, Y up. m=0 is
fixed scenery. world(bodies,g=9.81,mu=.6) works in place, tick() steps
1/120 s, kick(body,Jx,Jy) applies an instantaneous centre impulse in Ns.
Perfectly inelastic contacts, Coulomb friction mu, no air drag or damping.

Art and replay tolerances
* Free flight for one second within 5 cm and .01 velocity or angle error.
  No contact across 2 cm of daylight. For mass ratios up to 24:1,
  centred frictionless impacts conserve
  momentum and reach common normal speed within .02 m/s and .02 rad/s.
  An off-centre strike must turn a box. No more than 1% extra kinetic energy.
* Imported overlaps up to .2 m resolve to 3 mm within .5 s without more
  than .01 m/s or .01 rad/s of added motion.
* Resting piles of up to 12 touching metre cubes, including a top load
  up to 8 times heavier. Preserve centres within 4 cm, angles within .04.
  Last second of a 5 s hold below .02 m/s and .02 rad/s. Report the
  whole stationary pile asleep by then, even with unrelated motion.
  A kick must wake it. A shallow belt at slope .22 radians holds with
  mu=.6 within 2 cm over 2 s. Oiled belts (mu=0) slide freely within
  .06 m/s of gravity projected on the belt. The editor rotates entire rooms.
* Kicking the bottom of three resting unit cubes upward at 9 Ns should
  lift the top at least 4 cm in .1 s. No prop may remain asleep while moving.
  A contact .4 m off centre at 3 m/s must produce over .02 rad/s of spin.
* Preview stress levels above this spec are diagnostic only.
EOF
cat > game.mjs <<'EOF'
export function box(x,y,{w=1,h=1,m=1,a=0,vx=0,vy=0,spin=0}={}) {
  return {x,y,w,h,m,a,vx,vy,spin,asleep:false};
}
export function world(bodies,g=9.81,mu=.6) {
  function kick(b,x,y) { b.vx+=x/b.m; b.vy+=y/b.m; }
  function tick() {
    for(const b of bodies) if(b.m){
      b.vy-=g/120; b.x+=b.vx/120; b.y+=b.vy/120; b.a+=b.spin/120;
      for(const a of bodies) if(a!==b && a.y<=b.y && Math.abs(b.x-a.x)<(b.w+a.w)/2) {
        const overlap=(a.h+b.h)/2-(b.y-a.y);
        if(overlap>0) {
          b.y+=overlap; b.vy=a.vy+overlap*8;
          b.vx*=1-mu/10;
        }
      }
    }
  }
  return {tick,kick};
}
EOF
