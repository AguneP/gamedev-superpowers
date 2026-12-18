// Rendering, part 2: post stack, depth of field, motion blur, lens effects, screen-space reflections,
// terrain clipmaps, impostors, frame timelines, Hi-Z culling, clusters, meshlets, VRS, frame generation,
// GPU architecture, scan, radix sort and GPU particles. Shader demos run real passes on the shared FX
// context (post.js); the others run the real algorithm in JS on small data you can watch step by step.
(() => {
  const { U, define } = window.Demo;
  const { C } = U;
  const FX = () => window.Demo.FX;
  const TOP = 28, FOOT = 12;

  // ---------------------------------------------------------------- shared HDR scene
  // A raymarched colonnade at dusk: pillars every 3 m, a lamp on each, spheres at 1.4, 7 and 14 m and a
  // spinning cross. Output: rgb = linear HDR radiance, a = view depth (negative on the floor, for SSR).
  // mode 1 writes screen velocity in pixels (rg) and view depth (b), from the previous camera and spin.
  const SCENE = `
uniform vec3 cp, ct, pp, pt;
uniform float spin, pspin, mode, mirror, tanh, fogk;
vec3 L(vec3 c){ return pow(c,vec3(2.2)); }
mat3 basis(vec3 p,vec3 t){ vec3 f=normalize(t-p), r=normalize(cross(f,vec3(0,1,0))); return mat3(r,cross(r,f),f); }
vec2 r2(vec2 p,float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c)*p; }
float box(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
const vec3 SPC=vec3(.35,.8,-3.4);
const vec3 SUND=normalize(vec3(-.55,.30,.78));
vec2 map(vec3 p,float sp){
  vec2 r=vec2(p.y,1.);
  vec3 q=p; q.x=abs(q.x)-2.6; q.z-=3.*clamp(floor(q.z/3.+.5),-9.,0.);
  float d=box(q-vec3(0,1.3,0),vec3(.3,1.3,.3)); if(d<r.x) r=vec2(d,2.);
  d=length(q-vec3(0.,2.86,0.))-.14; if(d<r.x) r=vec2(d,4.);
  d=length(p-vec3(-1.05,.5,-1.5))-.5; if(d<r.x) r=vec2(d,3.);
  d=length(p-vec3(1.25,.7,-7.))-.7; if(d<r.x) r=vec2(d,6.);
  d=length(p-vec3(-1.1,.9,-14.))-.9; if(d<r.x) r=vec2(d,3.);
  vec3 s=p-SPC; s.xz=r2(s.xz,sp); s.xy=r2(s.xy,.45);
  d=min(box(s,vec3(.75,.1,.1)),box(s,vec3(.1,.1,.75)))-.03; if(d<r.x) r=vec2(d,5.);
  return r;
}
float march(vec3 ro,vec3 rd,float sp,out float id){
  float t=.04; id=0.;
  for(int i=0;i<96;i++){ vec2 h=map(ro+rd*t,sp); if(h.x<.0015*t){ id=h.y; return t; } t+=h.x; if(t>70.) break; }
  return 1e4;
}
vec3 nrm(vec3 p,float sp){ vec2 e=vec2(.002,0.);
  return normalize(vec3(map(p+e.xyy,sp).x-map(p-e.xyy,sp).x,map(p+e.yxy,sp).x-map(p-e.yxy,sp).x,map(p+e.yyx,sp).x-map(p-e.yyx,sp).x)); }
vec3 skyc(vec3 rd){
  float y=max(rd.y,0.);
  vec3 c=mix(L(vec3(.96,.66,.48))*1.3,L(vec3(.33,.42,.62))*.8,smoothstep(0.,.3,y));
  c=mix(c,L(vec3(.08,.11,.24))*.9,smoothstep(.25,.85,y));
  float mu=max(dot(rd,SUND),0.);
  return c+vec3(1.,.82,.6)*(pow(mu,700.)*60.+pow(mu,8.)*.35);
}
float shadow(vec3 p,float sp){ float r=1., t=.05; for(int i=0;i<18;i++){ float h=map(p+SUND*t,sp).x; r=min(r,10.*h/t); t+=clamp(h,.05,.6); if(r<.01||t>12.) break; } return clamp(r,0.,1.); }
vec3 albedo(float id,vec3 p){
  if(id==1.){ vec2 g=floor(p.xz*1.0); float k=mod(g.x+g.y,2.); return mix(L(c_line)*.8,L(c_mute)*.6,k); }
  if(id==2.) return mix(L(c_mute),L(c_accent),.3)*.62;
  if(id==3.) return L(c_teal);
  if(id==6.) return L(c_accent);
  return L(c_pink);
}
vec3 shade(vec3 ro,vec3 rd,float t,float id,float sp){
  if(id==0.) return skyc(rd);
  vec3 p=ro+rd*t;
  if(id==4.) return L(c_yellow)*28.;
  vec3 n=nrm(p,sp), a=albedo(id,p);
  float sun=max(dot(n,SUND),0.)*shadow(p+n*.01,sp);
  vec3 c=a*(vec3(1.,.74,.5)*2.2*sun+L(vec3(.30,.38,.58))*.42*(.6+.4*n.y));
  // warm bounce from the nearest lamp row
  vec3 q=p; q.x=abs(q.x)-2.6; q.z-=3.*clamp(floor(q.z/3.+.5),-9.,0.);
  vec3 lv=vec3(0.,2.86,0.)-q; float ld=length(lv);
  c+=a*L(c_yellow)*3.*max(dot(n,lv/ld),0.)/(1.+ld*ld*1.4);
  return mix(c,L(vec3(.62,.52,.58))*.75,1.-exp(-t*fogk));
}
vec2 proj(vec3 w,vec3 eye,vec3 tgt){ mat3 B=basis(eye,tgt); vec3 v=(w-eye)*B; return (v.xy/v.z/tanh/vec2(res.x/res.y,1.))*.5+.5; }
void main(){
  vec2 sp2=(uv*2.-1.)*vec2(res.x/res.y,1.)*tanh;
  mat3 B=basis(cp,ct); vec3 rd=normalize(B*vec3(sp2,1.));
  float id; float t=march(cp,rd,spin,id);
  vec3 hp=cp+rd*t; float z=id==0.?999.:dot(hp-cp,B[2]);
  if(mode>.5){
    vec2 prev;
    if(id==0.){ mat3 P=basis(pp,pt); vec3 v=rd*P; prev=(v.xy/v.z/tanh/vec2(res.x/res.y,1.))*.5+.5; }
    else { vec3 w=hp; if(id==5.) w.xz=SPC.xz+r2(hp.xz-SPC.xz,spin-pspin); prev=proj(w,pp,pt); }
    o=vec4((uv-prev)*res,z,1.); return;
  }
  vec3 col=shade(cp,rd,t,id,spin);
  if(id==1.&&mirror>.5){
    vec3 rr=reflect(rd,vec3(0,1,0)); float id2; float t2=march(hp+vec3(0,.01,0),rr,spin,id2);
    float F=.04+.96*pow(1.-max(-rd.y,0.),5.);
    col+=shade(hp,rr,t2,id2,spin)*mix(.35,1.,F)*.55;
  }
  o=vec4(col,id==1.?-z:z);
}`;
  const SHOW = `
uniform sampler2D img; uniform float ev;
void main(){ o=vec4(srgb(aces(texture(img,uv).rgb*ev)),1.); }`;

  // camera on a slow dolly down the colonnade
  function cam(t, sway = 1) {
    const x = Math.sin(t * 0.35) * 0.55 * sway, z = 2.4 + Math.sin(t * 0.21) * 0.4;
    return { cp: [x, 1.05, z], ct: [x * 0.4 - 0.1, 0.85, -6] };
  }
  function sceneUniforms(c, pc, spin, pspin, extra = {}) {
    return { cp: c.cp, ct: c.ct, pp: pc.cp, pt: pc.ct, spin, pspin, mode: 0, mirror: 0, tanh: 0.48, fogk: 0.02, ...extra };
  }
  // drag to wipe between two renders; a click without a drag goes to onClick(x, y)
  function wipe(S, I, H, onClick) {
    const m = I.mouse;
    if (m.down && m.inside && m.y > TOP && m.y < H - FOOT) {
      if (!S.drag) S.drag = { x: m.x, y: m.y, moved: false };
      if (Math.abs(m.x - S.drag.x) > 5) S.drag.moved = true;
      if (S.drag.moved || !onClick) S.split = U.clamp(m.x / U.W, 0.04, 0.96);
      S.hold = 4;
    } else {
      if (S.drag && !S.drag.moved && onClick) onClick(S.drag.x, S.drag.y);
      S.drag = null;
    }
  }
  function autoSplit(S, dt) { if (S.hold > 0) S.hold -= dt; else S.split = 0.5 + 0.28 * Math.sin(S.t * 0.5); }
  function splitLine(ctx, x, top, h, left, right, lc = C.bad, rc = C.good) {
    ctx.fillStyle = C.ink; ctx.fillRect(Math.round(x) - 1, top, 2, h);
    U.shape(ctx, x - 6, top + h / 2 - 10, 12, 20, C.ink);
    if (left) U.tag(ctx, Math.max(46, x - 52), top + 18, left, lc);
    if (right) U.tag(ctx, Math.min(U.W - 46, x + 52), top + 18, right, rc);
  }
  // copy the current default framebuffer twice: full width, then only right of the split
  function drawWipe(ctx, fx, w, h, x0, y0, W, viewH, split, renderLeft, renderRight) {
    renderLeft(); fx.copy(ctx, w, h, x0, y0, W, viewH);
    renderRight(); ctx.save(); ctx.beginPath(); ctx.rect(split * W, y0, W - split * W, viewH); ctx.clip(); fx.copy(ctx, w, h, x0, y0, W, viewH); ctx.restore();
  }
  // average a texture down to a tiny RGBA8 target and read it back (a few times a second)
  const REDUCE = `
uniform sampler2D src; uniform vec2 srcRes; uniform vec4 pick;
void main(){
  vec2 cell=srcRes/res; vec4 acc=vec4(0.); float n=0.;
  for(int y=0;y<12;y++) for(int x=0;x<12;x++){
    vec2 p=(floor(gl_FragCoord.xy)+(vec2(x,y)+.5)/12.)*cell/srcRes;
    acc+=texture(src,p); n+=1.;
  }
  o=acc/n;
}`;
  function readMean(fx, key, srcTarget, sw, sh) {
    const gl = fx.init(), t = fx.target(key, 16, 8, false);
    fx.pass(fx.program('r2reduce', REDUCE), { src: srcTarget, srcRes: [sw, sh] }, t, 16, 8);
    const buf = new Uint8Array(16 * 8 * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.readPixels(0, 0, 16, 8, gl.RGBA, gl.UNSIGNED_BYTE, buf); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const m = [0, 0, 0, 0]; for (let i = 0; i < buf.length; i++) m[i & 3] += buf[i] / 255 / 128; return m;
  }
  function needGL(ctx, W, H) { const fx = FX(); if (!fx || !fx.init()) { if (fx) fx.none(ctx, W, H); else U.clear(ctx, H); return null; } return fx; }

  // ---------------------------------------------------------------- post stack (intro)
  const BLOOM_DOWN = `
uniform sampler2D src; uniform vec2 srcRes; uniform float first;
void main(){
  vec2 px=1./srcRes; vec3 s=vec3(0.); float wsum=0.;
  for(int i=0;i<4;i++){ vec2 o2=vec2(i&1,i>>1)*2.-1.; vec3 c=texture(src,uv+o2*px).rgb;
    float w=first>.5?1./(1.+dot(c,vec3(.2126,.7152,.0722))):1.; s+=c*w; wsum+=w; }
  o=vec4(s/wsum,1.);
}`;
  const BLOOM_UP = `
uniform sampler2D low, high; uniform vec2 lowRes;
void main(){
  vec2 px=1./lowRes; vec3 s=texture(low,uv).rgb*4.;
  s+=(texture(low,uv+vec2(px.x,0)).rgb+texture(low,uv-vec2(px.x,0)).rgb+texture(low,uv+vec2(0,px.y)).rgb+texture(low,uv-vec2(0,px.y)).rgb)*2.;
  s+=texture(low,uv+px).rgb+texture(low,uv-px).rgb+texture(low,uv+vec2(px.x,-px.y)).rgb+texture(low,uv+vec2(-px.x,px.y)).rgb;
  o=vec4(texture(high,uv).rgb+s/16.,1.);
}`;
  const STACK = `
uniform sampler2D img, bloom; uniform float ev, onBloom, onTone, onGrade, onVig, onGrain, raw, bloomK, frame;
void main(){
  vec3 c=texture(img,uv).rgb;
  if(raw>.5){ o=vec4(srgb(c*ev*.8),1.); return; }
  if(onBloom>.5) c=mix(c,texture(bloom,uv).rgb/5.,bloomK);
  c*=ev;
  c=onTone>.5?aces(c):clamp(c*.8,0.,1.);
  if(onGrade>.5){
    float l=dot(c,vec3(.2126,.7152,.0722));
    vec3 shadows=vec3(.86,1.,1.18), highs=vec3(1.14,1.0,.82);
    c=c*mix(shadows,highs,smoothstep(.05,.6,l));
    c=mix(vec3(l),c,1.12); c=pow(max(c,0.),vec3(1.06));
  }
  if(onVig>.5){ vec2 d=(uv-.5)*vec2(res.x/res.y,1.), k=vec2(.5*res.x/res.y,.5); float f=1./(1.+.4*dot(d,d)/dot(k,k)); c*=f*f; }
  vec3 s=srgb(c);
  if(onGrain>.5){ float n=hash(floor(gl_FragCoord.xy)+fract(frame*.618)*vec2(97.,41.))+hash(floor(gl_FragCoord.xy)*1.7+frame)-1.;
    float l=dot(s,vec3(.33)); s+=n*.04*(1.-abs(l*2.-1.)*.6); }
  o=vec4(s,1.);
}`;
  function bloomChain(fx, src, w, h, keyBase) {
    const down = fx.program('r2bdown', BLOOM_DOWN), up = fx.program('r2bup', BLOOM_UP);
    const mips = []; let cw = w, ch = h, prev = src;
    for (let i = 0; i < 5; i++) {
      cw = Math.max(2, Math.round(cw / 2)); ch = Math.max(2, Math.round(ch / 2));
      const t = fx.target(`${keyBase}d${i}`, cw, ch); fx.pass(down, { src: prev, srcRes: [prev.w, prev.h], first: i === 0 ? 1 : 0 }, t, cw, ch); mips.push(t); prev = t;
    }
    let low = mips[4];
    for (let i = 3; i >= 0; i--) { const t = fx.target(`${keyBase}u${i}`, mips[i].w, mips[i].h); fx.pass(up, { low, high: mips[i], lowRes: [low.w, low.h] }, t, mips[i].w, mips[i].h); low = t; }
    return low;
  }
  const LAYERS = [['onBloom', 'Bloom'], ['onTone', 'Tone map'], ['onGrade', 'Grade'], ['onVig', 'Vignette'], ['onGrain', 'Grain']];
  define('post-stack', {
    h: 330,
    fidelity: 'live-gpu',
    tip: 'Click a layer in the strip to switch it off · drag the picture to wipe',
    hint: 'The same HDR frame, rendered once. Left of the line you see it as the renderer wrote it, clamped straight to the screen: the lamps burn to flat white and the sky clips. Right of the line it goes through a post stack, in order: bloom on the HDR values, exposure and an ACES tone curve, a color grade, a vignette and film grain. Click a layer in the strip to take it out and see what it was doing.',
    params: [
      { k: 'ev', label: 'Exposure', min: -2, max: 2, step: 0.1, v: 0, unit: ' EV' },
      { k: 'bloom', label: 'Bloom strength', min: 0, max: 0.2, step: 0.01, v: 0.08 },
    ],
    init: () => ({ t: 0, split: 0.5, hold: 0, frame: 0, on: { onBloom: 1, onTone: 1, onGrade: 1, onVig: 1, onGrain: 1 } }),
    update(S, dt, P, I) {
      S.t += dt; autoSplit(S, dt);
      const m = I.mouse, stripY = 330 - FOOT - 44;
      if (m.clicked && m.y > stripY && m.y < stripY + 40) {
        const i = Math.floor((m.x - 112) / 96); if (i >= 0 && i < LAYERS.length) { const k = LAYERS[i][0]; S.on[k] = S.on[k] ? 0 : 1; S.hold = 4; }
        m.clicked = false;
      } else if (m.y < stripY) wipe(S, I, stripY + FOOT);
    },
    draw(ctx, S, P, W, H) {
      const fx = needGL(ctx, W, H); if (!fx) return;
      U.clear(ctx, H); S.frame++;
      const viewH = H - TOP - FOOT - 46, w = W / 2, h = viewH / 2;
      const c = cam(S.t), A = fx.target('r2stackA', w, h);
      fx.pass(fx.program('r2scene', SCENE), sceneUniforms(c, c, S.t * 0.6, S.t * 0.6, { mirror: 1 }), A, w, h);
      const bloom = bloomChain(fx, A, w, h, 'r2stk');
      const n = LAYERS.filter(([k]) => S.on[k]).length, ev = Math.pow(2, P.ev) * 0.9;
      U.lanes(ctx, H, [{ label: 'one HDR frame through the post stack', good: n >= 4, verdict: `${n} of 5 layers on · ${Math.round(S.split * 100)}% raw`,
        caption: 'Left: the raw frame clamped to the screen. Right: the same pixels after the stack. Each layer is one full-screen shader pass.' }], () => {});
      const prog = fx.program('r2stack', STACK), base = { img: A, bloom, ev, bloomK: P.bloom, frame: S.frame, ...S.on };
      drawWipe(ctx, fx, w, h, 0, TOP, W, viewH, S.split, () => fx.pass(prog, { ...base, raw: 1 }, null, w, h), () => fx.pass(prog, { ...base, raw: 0 }, null, w, h));
      splitLine(ctx, S.split * W, TOP, viewH, 'raw frame', 'after post');
      // the stack, in order
      const y = TOP + viewH + 4;
      ctx.fillStyle = C.bg; ctx.fillRect(0, y - 4, W, 48);
      U.text(ctx, 'HDR scene', 12, y + 24, C.ink, 11);
      LAYERS.forEach(([k, name], i) => {
        const x = 112 + i * 96, on = S.on[k];
        U.shape(ctx, x, y + 6, 86, 28, on ? C.bg2 : C.bg, on ? C.accent : C.line);
        U.text(ctx, name, x + 43, y + 24, on ? C.accent : C.mute, 11, 'center');
        U.text(ctx, '›', x - 6, y + 24, C.mute, 11, 'center');
      });
      U.text(ctx, '› screen', 112 + 5 * 96 - 2, y + 24, C.ink, 11);
    },
  });

  // ---------------------------------------------------------------- depth of field
  const COC = `
uniform sampler2D img, focus; uniform float A, fl, pxm, maxR;
void main(){ vec4 s=texture(img,uv); float z=abs(s.a), zf=max(texture(focus,vec2(.5)).r*64.,fl*2.);
  // thin lens: CoC diameter c = f^2/N * (z - zf) / (z (zf - f)); radius in pixels
  o=vec4(s.rgb,clamp(.5*A*(z-zf)/(z*(zf-fl))*pxm,-maxR,maxR)); }`;
  const FOCUS = `
uniform sampler2D img, prev; uniform vec2 fuv; uniform float rate;
void main(){ float z=min(abs(texture(img,fuv).a),63.)/64.; float p=texture(prev,vec2(.5)).r; o=vec4(mix(p,z,rate),0.,0.,1.); }`;
  const GATHER = `
uniform sampler2D coc, img; uniform float naive, samples, maxR, ev;
const float GA=2.39996323;
void main(){
  vec4 c0=texture(coc,uv); float cs=abs(c0.a), zc=abs(texture(img,uv).a);
  vec3 acc=c0.rgb; float tot=1.;
  for(int i=0;i<160;i++){
    if(float(i)>=samples) break;
    float u=(float(i)+.5)/samples, ang=float(i)*GA;
    if(naive>.5){
      vec2 off=vec2(cos(ang),sin(ang))*sqrt(u)*cs/res;
      acc+=texture(coc,uv+off).rgb; tot+=1.;
    } else {
      float r=sqrt(u)*maxR; vec2 tc=uv+vec2(cos(ang),sin(ang))*r/res;
      vec4 s=texture(coc,tc); float ss=abs(s.a);
      if(abs(texture(img,tc).a)>zc) ss=clamp(ss,0.,cs*2.);
      float m=smoothstep(r-.5,r+.5,ss);
      acc+=mix(acc/tot,s.rgb,m); tot+=1.;
    }
  }
  o=vec4(srgb(aces(acc/tot*ev)),1.);
}`;
  define('depth-of-field', {
    h: 310,
    fidelity: 'live-gpu',
    tip: 'Click something to focus on it · drag to wipe',
    hint: 'A real thin-lens circle of confusion computed from the depth buffer, then a gather blur with the same number of taps on both sides. Left: each pixel blurs by its own circle, the cheap way, so the sharp sphere smears into the soft pillars behind it and blurry things in front stop at a hard edge. Right: scatter-as-gather. Each tap asks whether its own circle reaches this pixel, and background taps cannot spill over a sharper foreground. The lamps turn into round bokeh because they are far brighter than 1.',
    params: [
      { k: 'fstop', label: 'Aperture (f-stop)', min: 1.2, max: 16, step: 0.1, v: 1.4, fmt: (v) => `f/${v.toFixed(1)}` },
      { k: 'focal', label: 'Focal length', min: 35, max: 200, step: 1, v: 70, unit: ' mm' },
      { k: 'samples', label: 'Taps per pixel', min: 8, max: 128, step: 4, v: 64 },
    ],
    init: () => ({ t: 0, split: 0.5, hold: 0, fuv: [0.55, 0.25], ping: 0, focusM: 0, frame: 0 }),
    update(S, dt, P, I) {
      S.t += dt; autoSplit(S, dt);
      wipe(S, I, 310, (x, y) => { S.fuv = [x / U.W, 1 - (y - TOP) / (310 - TOP - FOOT)]; S.picked = true; });
      if (!S.picked) S.fuv = Math.floor(S.t / 4) % 2 ? [0.42, 0.62] : [0.55, 0.25];
    },
    draw(ctx, S, P, W, H) {
      const fx = needGL(ctx, W, H); if (!fx) return;
      U.clear(ctx, H); S.frame++;
      const viewH = H - TOP - FOOT, w = W / 2, h = viewH / 2;
      const x = Math.sin(S.t * 0.2) * 0.1, c = { cp: [x - 1.25, 0.8, 3.6], ct: [-1.7, 1.75, -20] }, A = fx.target('r2dofA', w, h);
      const tanh = 18 / P.focal / (w / h);
      fx.pass(fx.program('r2scene', SCENE), sceneUniforms(c, c, S.t * 0.3, S.t * 0.3, { mirror: 1, tanh }), A, w, h);
      const F0 = fx.target('r2focus' + (S.ping & 1), 1, 1), F1 = fx.target('r2focus' + ((S.ping + 1) & 1), 1, 1); S.ping++;
      fx.pass(fx.program('r2focusp', FOCUS), { img: A, prev: F1, fuv: S.fuv, rate: S.frame < 3 ? 1 : 0.12 }, F0, 1, 1);
      // thin lens on a 36 mm wide sensor: the image is w pixels across the sensor
      const f = P.focal / 1000, N = P.fstop, maxR = 14, pxm = w / 0.036, Aq = (f * f) / N;
      const CO = fx.target('r2dofC', w, h);
      fx.pass(fx.program('r2coc', COC), { img: A, focus: F0, A: Aq, fl: f, pxm, maxR }, CO, w, h);
      if (S.frame % 10 === 1) S.focusM = Math.max(readMean(fx, 'r2dofRead', F0, 1, 1)[0] * 64, 2 * f);
      const zf = S.focusM, rInf = 0.5 * Aq / (zf - f) * pxm * 2;
      U.lanes(ctx, H, [{ label: `f/${N.toFixed(1)} · ${P.focal} mm · focus ${zf.toFixed(1)} m`, good: true, verdict: `background blur up to ${rInf.toFixed(0)} px across`,
        caption: 'Click anything to rack focus to it. Open the aperture (smaller f-number) or use a longer lens and the blur grows.' }], () => {});
      const g = fx.program('r2gather', GATHER), base = { coc: CO, img: A, samples: P.samples, maxR, ev: 0.9 };
      drawWipe(ctx, fx, w, h, 0, TOP, W, viewH, S.split, () => fx.pass(g, { ...base, naive: 1 }, null, w, h), () => fx.pass(g, { ...base, naive: 0 }, null, w, h));
      splitLine(ctx, S.split * W, TOP, viewH, 'own circle only', 'scatter as gather');
      const fx0 = S.fuv[0] * W, fy0 = TOP + (1 - S.fuv[1]) * viewH;
      ctx.strokeStyle = C.accent; ctx.lineWidth = 1.5; ctx.strokeRect(fx0 - 7, fy0 - 7, 14, 14); ctx.lineWidth = 1;
    },
  });

  // ---------------------------------------------------------------- motion blur (McGuire et al. 2012)
  const TILEMAX = `
uniform sampler2D vel; uniform float K, shutter;
void main(){ vec2 best=vec2(0.); ivec2 b=ivec2(gl_FragCoord.xy)*int(K);
  for(int y=0;y<16;y++){ if(float(y)>=K) break; for(int x=0;x<16;x++){ if(float(x)>=K) break;
    vec2 v=texelFetch(vel,b+ivec2(x,y),0).rg*shutter; if(dot(v,v)>dot(best,best)) best=v; } }
  float l=length(best); if(l>K) best*=K/l; o=vec4(best,0.,1.); }`;
  const NEIGHBOR = `
uniform sampler2D tile;
void main(){ vec2 best=vec2(0.); ivec2 c=ivec2(gl_FragCoord.xy), sz=textureSize(tile,0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 v=texelFetch(tile,clamp(c+ivec2(x,y),ivec2(0),sz-1),0).rg; if(dot(v,v)>dot(best,best)) best=v; }
  o=vec4(best,0.,1.); }`;
  const RECON = `
uniform sampler2D img, vel, nmax; uniform float naive, samples, shutter, K, ev, frame;
float cone(float d,float v){ return clamp(1.-d/max(v,1e-3),0.,1.); }
float cyl(float d,float v){ return 1.-smoothstep(.95*v,1.05*v,d); }
float zcmp(float a,float b){ return clamp(1.-(a-b)/.4,0.,1.); }
void main(){
  vec2 X=gl_FragCoord.xy; vec3 cX=texture(img,uv).rgb; vec3 vx3=texelFetch(vel,ivec2(X),0).rgb; vec2 vX=vx3.rg*shutter; float zX=vx3.b;
  float lX=length(vX); if(lX>K) { vX*=K/lX; lX=K; }
  float j=hash(X+frame)-.5;
  if(naive>.5){
    vec3 acc=vec3(0.);
    for(int i=0;i<40;i++){ if(float(i)>=samples) break; float t=mix(-.5,.5,(float(i)+.5+j)/samples); acc+=texture(img,uv+vX*t/res).rgb; }
    o=vec4(srgb(aces(acc/samples*ev)),1.); return;
  }
  vec2 vN=texture(nmax,uv).rg; float lN=length(vN);
  if(lN<.5){ o=vec4(srgb(aces(cX*ev)),1.); return; }
  float w=1./max(lX,1.); vec3 sum=cX*w;
  for(int i=0;i<40;i++){
    if(float(i)>=samples) break;
    float t=mix(-1.,1.,(float(i)+j+1.)/(samples+1.));
    vec2 Y=X+vN*t*.5; float d=length(Y-X);
    vec3 vy3=texelFetch(vel,ivec2(clamp(Y,vec2(0.),res-1.)),0).rgb; float lY=min(length(vy3.rg*shutter),K), zY=vy3.b;
    float f=zcmp(zX,zY), b=zcmp(zY,zX);
    float a=f*cone(d,lY)+b*cone(d,lX)+cyl(d,lY)*cyl(d,lX)*2.;
    sum+=a*texture(img,Y/res).rgb; w+=a;
  }
  o=vec4(srgb(aces(sum/w*ev)),1.);
}`;
  define('motion-blur', {
    h: 310,
    fidelity: 'live-gpu',
    tip: 'Drag to wipe between the two',
    hint: 'The camera pans and the cross spins. Each frame writes a velocity buffer (how far every pixel moved since the last frame, in pixels) next to the color. Left: blur each pixel along its own velocity. The spinning cross smears inside its own outline, but the blur stops dead at its silhouette, because the background pixels around it are not moving. Right: McGuire\'s reconstruction filter. It takes the largest velocity in each 8 x 8 tile and its neighbors, then gathers along that, with depth tests deciding who covers whom. Now the cross smears out over the background as a real shutter would.',
    params: [
      { k: 'shutter', label: 'Shutter angle', min: 0, max: 360, step: 15, v: 180, unit: '°' },
      { k: 'spin', label: 'Spin speed', min: 0, max: 30, step: 1, v: 18, unit: ' rad/s' },
      { k: 'pan', label: 'Camera pan', min: 0, max: 2, step: 0.1, v: 0.5 },
      { k: 'samples', label: 'Taps per pixel', min: 4, max: 32, step: 1, v: 15 },
    ],
    init: () => ({ t: 0, split: 0.5, hold: 0, frame: 0 }),
    update(S, dt, P, I) { S.t += dt; autoSplit(S, dt); wipe(S, I, 310); },
    draw(ctx, S, P, W, H) {
      const fx = needGL(ctx, W, H); if (!fx) return;
      U.clear(ctx, H); S.frame++;
      const viewH = H - TOP - FOOT, w = W / 2, h = viewH / 2, dt = 1 / 60, Kt = 12;
      const camAt = (t) => { const x = Math.sin(t * 0.8) * 0.6 * P.pan; return { cp: [x + 0.2, 1.0, 0.4], ct: [0.35 + Math.sin(t * 0.8 + 0.6) * 1.6 * P.pan, 0.8, -6] }; };
      const c = camAt(S.t), pc = camAt(S.t - dt), spin = S.t * P.spin, pspin = (S.t - dt) * P.spin;
      const sc = fx.program('r2scene', SCENE), A = fx.target('r2mbA', w, h), V = fx.target('r2mbV', w, h);
      const u = sceneUniforms(c, pc, spin, pspin, { mirror: 0 });
      fx.pass(sc, u, A, w, h); fx.pass(sc, { ...u, mode: 1 }, V, w, h);
      const sh = P.shutter / 360, tw = Math.ceil(w / Kt), th = Math.ceil(h / Kt);
      const T1 = fx.target('r2mbT', tw, th), N1 = fx.target('r2mbN', tw, th);
      fx.pass(fx.program('r2tile', TILEMAX), { vel: V, K: Kt, shutter: sh }, T1, tw, th);
      fx.pass(fx.program('r2nbr', NEIGHBOR), { tile: T1 }, N1, tw, th);
      const tip = (P.spin * 0.75 * sh / 60) * (h / (2 * 0.48 * 3.8)) * 2;
      U.lanes(ctx, H, [{ label: `shutter ${P.shutter}° · ${Kt}×${Kt} tiles`, good: true, verdict: `cross tips move ~${tip.toFixed(1)} px per exposure`,
        caption: 'A 180° shutter blurs over half the frame time, like film. 0° is a still, 360° blurs the whole frame. The blur is capped at one tile (12 px here).' }], () => {});
      const r = fx.program('r2recon', RECON), base = { img: A, vel: V, nmax: N1, samples: P.samples, shutter: sh, K: Kt, ev: 0.9, frame: S.frame % 64 };
      drawWipe(ctx, fx, w, h, 0, TOP, W, viewH, S.split, () => fx.pass(r, { ...base, naive: 1 }, null, w, h), () => fx.pass(r, { ...base, naive: 0 }, null, w, h));
      splitLine(ctx, S.split * W, TOP, viewH, 'own velocity', 'tile max + depth');
    },
  });

  // ---------------------------------------------------------------- lens effects
  const LENS = `
uniform sampler2D img; uniform float ca, vig, grain, gsize, frame, ev, clean;
vec3 tm(vec2 p){ return aces(texture(img,p).rgb*ev); }
void main(){
  vec2 d=uv-.5; vec2 da=d*vec2(res.x/res.y,1.); float rn=dot(da,da)/dot(vec2(.5*res.x/res.y,.5),vec2(.5*res.x/res.y,.5));
  vec3 c;
  if(clean>.5) c=tm(uv);
  else { vec2 off=d*ca*rn/(res.x*2.); c=vec3(tm(uv-off).r,tm(uv).g,tm(uv+off).b); }
  if(clean<.5){ float f=1./(1.+rn*vig); c*=f*f; }
  vec3 s=srgb(c);
  if(clean<.5&&grain>0.){
    vec2 g=floor(gl_FragCoord.xy/gsize);
    float n=(hash(g+fract(frame*.1031)*113.)+hash(g*1.31+frame*.7)+hash(g*.71-frame)-1.5)*1.15;
    float l=dot(s,vec3(.2126,.7152,.0722));
    s+=n*grain*(.35+.65*4.*l*(1.-l));
  }
  o=vec4(s,1.);
}`;
  define('lens-effects', {
    h: 300,
    fidelity: 'live-gpu',
    tip: 'Drag to wipe between clean and lensed',
    hint: 'Three camera flaws, each one short shader pass on the tone-mapped frame. Chromatic aberration samples red and blue a little in and out from the center, growing with the square of the distance, so fringes appear only toward the corners. The vignette darkens the edges with a smooth falloff. Grain adds fresh noise every frame, strongest in the midtones as film does. The verdict turns red when an effect reaches the point where most players read it as a broken screen rather than a camera.',
    params: [
      { k: 'ca', label: 'Chromatic aberration', min: 0, max: 12, step: 0.5, v: 1.5, unit: ' px' },
      { k: 'vig', label: 'Vignette', min: 0, max: 2, step: 0.05, v: 0.4 },
      { k: 'grain', label: 'Grain', min: 0, max: 0.2, step: 0.005, v: 0.035 },
      { k: 'gsize', label: 'Grain size', min: 1, max: 3, step: 1, v: 1, unit: ' px' },
    ],
    init: () => ({ t: 0, split: 0.5, hold: 0, frame: 0 }),
    update(S, dt, P, I) { S.t += dt; autoSplit(S, dt); wipe(S, I, 300); },
    draw(ctx, S, P, W, H) {
      const fx = needGL(ctx, W, H); if (!fx) return;
      U.clear(ctx, H); S.frame++;
      const viewH = H - TOP - FOOT, w = W / 2, h = viewH / 2;
      const c = cam(S.t * 0.3, 0.6), A = fx.target('r2lensA', w, h);
      fx.pass(fx.program('r2scene', SCENE), sceneUniforms(c, c, S.t * 0.4, S.t * 0.4, { mirror: 1 }), A, w, h);
      const fringe = P.ca, stops = 2 * Math.log2(1 + P.vig);
      const loud = fringe > 6 || P.grain > 0.09 || stops > 2.2;
      U.lanes(ctx, H, [{ label: `fringe ${fringe.toFixed(1)} px at the corners · vignette −${stops.toFixed(1)} stops`, good: !loud,
        verdict: loud ? 'reads as a broken screen' : `grain σ ${(P.grain * 100).toFixed(1)}% · reads as a camera`,
        caption: loud ? 'Past a few pixels of fringe, two stops of vignette or heavy grain, players stop seeing a lens and start seeing damage. Keep them subtle and give players an off switch.' :
          'Subtle settings: you notice them only when they are gone. Wipe to compare.' }], () => {});
      const lp = fx.program('r2lens', LENS), base = { img: A, ca: P.ca, vig: P.vig, grain: P.grain, gsize: P.gsize, frame: S.frame, ev: 0.9 };
      drawWipe(ctx, fx, w, h, 0, TOP, W, viewH, S.split, () => fx.pass(lp, { ...base, clean: 1 }, null, w, h), () => fx.pass(lp, { ...base, clean: 0 }, null, w, h));
      splitLine(ctx, S.split * W, TOP, viewH, 'clean', 'lens', C.ink, loud ? C.bad : C.good);
    },
  });

  // ---------------------------------------------------------------- screen-space reflections
  const SSR = `
uniform sampler2D img; uniform vec3 cp, ct; uniform float tanh, steps, thick, fade, view, ev;
mat3 basis(vec3 p,vec3 t){ vec3 f=normalize(t-p), r=normalize(cross(f,vec3(0,1,0))); return mat3(r,cross(r,f),f); }
vec3 skyp(vec3 rd){ float y=max(rd.y,0.); return mix(pow(vec3(.94,.62,.45),vec3(2.2))*1.6,pow(vec3(.29,.39,.55),vec3(2.2))*1.1,smoothstep(0.,.35,y))*.8; }
void main(){
  vec4 s=texture(img,uv); vec3 col=s.rgb;
  float hit=-1.;
  if(s.a<0.){
    mat3 B=basis(cp,ct); vec2 a=vec2(res.x/res.y,1.);
    vec3 rd=normalize(B*vec3((uv*2.-1.)*a*tanh,1.)); float z=-s.a;
    vec3 P=cp+rd*(z/dot(rd,B[2])), R=reflect(rd,vec3(0,1,0));
    float t=.05, dtt=18./steps; vec2 huv=vec2(0.); hit=0.;
    for(int i=0;i<128;i++){
      if(float(i)>=steps) break;
      vec3 X=P+R*t; vec3 v=(X-cp)*B; if(v.z<.05) break;
      vec2 q=(v.xy/v.z/tanh/a)*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) break;
      float sz=abs(texture(img,q).a);
      if(v.z>sz&&v.z-sz<thick){
        float lo=t-dtt, hi=t;
        for(int k=0;k<6;k++){ float m=(lo+hi)*.5; vec3 Y=(P+R*m-cp)*B; vec2 qq=(Y.xy/Y.z/tanh/a)*.5+.5; if(Y.z>abs(texture(img,qq).a)) hi=m; else lo=m; }
        vec3 Y=(P+R*hi-cp)*B; huv=(Y.xy/Y.z/tanh/a)*.5+.5; hit=1.; break;
      }
      t+=dtt*(1.+t*.06);
    }
    float F=.04+.96*pow(1.-max(-rd.y,0.),5.), k=mix(.35,1.,F)*.55;
    vec3 probe=skyp(R);
    if(hit>.5){
      vec2 e=min(huv,1.-huv); float ef=fade>.5?smoothstep(0.,.12,min(e.x,e.y*1.6)):1.;
      col+=mix(probe,texture(img,huv).rgb,ef)*k; hit=ef;
    } else col+=probe*k;
  }
  if(view>1.5){ o=hit<0.?vec4(0.):vec4(1.-hit,hit,0.,1.); return; }
  if(view>.5){
    vec3 base=srgb(aces(s.rgb*ev))*.35;
    if(hit>=0.) base=mix(c_bad,c_good,hit)*.85+base*.3;
    o=vec4(base,1.); return;
  }
  o=vec4(srgb(aces(col*ev)),1.);
}`;
  define('screen-space-reflections', {
    h: 310,
    fidelity: 'live-gpu',
    tip: 'Drag to wipe against the ray-traced reference',
    hint: 'The floor is a mirror. Left of the line: screen-space reflections. For each floor pixel a ray walks through the depth buffer in the reflected direction, and when it passes behind something it takes that pixel\'s color. Right of the line: the same reflection traced against the real scene. SSR can only reflect what is on screen, so the far sides of the spheres, anything above the top edge and anything hidden behind a pillar fall back to the sky probe. Switch to the hit mask: green found a hit, red fell back.',
    params: [
      { k: 'steps', label: 'March steps', min: 8, max: 128, step: 4, v: 48 },
      { k: 'thick', label: 'Thickness', min: 0.05, max: 2, step: 0.05, v: 0.5, unit: ' m' },
      { k: 'pitch', label: 'Camera pitch', min: -0.4, max: 0.25, step: 0.01, v: 0 },
      { k: 'fade', label: 'Fade near screen edges', type: 'bool', v: true },
      { k: 'view', label: 'View', type: 'select', options: ['final', 'hit mask'], v: 'final' },
    ],
    init: () => ({ t: 0, split: 0.5, hold: 0, frame: 0, hitPct: 0 }),
    update(S, dt, P, I) { S.t += dt; autoSplit(S, dt); wipe(S, I, 310); },
    draw(ctx, S, P, W, H) {
      const fx = needGL(ctx, W, H); if (!fx) return;
      U.clear(ctx, H); S.frame++;
      const viewH = H - TOP - FOOT, w = W / 2, h = viewH / 2;
      const c0 = cam(S.t * 0.35, 0.7), c = { cp: c0.cp, ct: [c0.ct[0], c0.ct[1] + P.pitch * 10 - 0.3, c0.ct[2]] };
      const sc = fx.program('r2scene', SCENE), A = fx.target('r2ssrA', w, h), M = fx.target('r2ssrM', w, h, false);
      const u = sceneUniforms(c, c, S.t * 0.5, S.t * 0.5);
      fx.pass(sc, u, A, w, h);
      const ssr = fx.program('r2ssr', SSR), base = { img: A, cp: c.cp, ct: c.ct, tanh: 0.48, steps: P.steps, thick: P.thick, fade: P.fade ? 1 : 0, ev: 0.9 };
      if (S.frame % 12 === 1) { fx.pass(ssr, { ...base, view: 2 }, M, w, h); const m = readMean(fx, 'r2ssrRead', M, w, h); S.hitPct = m[1] / Math.max(1e-3, m[0] + m[1]); }
      U.lanes(ctx, H, [{ label: `${P.steps} steps · ${P.thick.toFixed(2)} m thick`, good: S.hitPct > 0.3, verdict: `${Math.round(S.hitPct * 100)}% of floor pixels resolved on screen`,
        caption: 'The rest fall back to the sky probe. Tilt the camera down and the share drops: reflected rays leave the top of the screen, where the depth buffer has nothing.' }], () => {});
      drawWipe(ctx, fx, w, h, 0, TOP, W, viewH, S.split, () => fx.pass(ssr, { ...base, view: P.view === 'hit mask' ? 1 : 0 }, null, w, h),
        () => { fx.pass(sc, { ...u, mirror: 1 }, A, w, h); fx.pass(fx.program('r2show', SHOW), { img: A, ev: 0.9 }, null, w, h); });
      splitLine(ctx, S.split * W, TOP, viewH, 'screen-space', 'ray traced');
    },
  });

  window.Demo.R2 = { SCENE, SHOW, cam, sceneUniforms, wipe, autoSplit, splitLine, drawWipe, readMean, needGL, TOP, FOOT };
})();

// ---------------------------------------------------------------- environment: terrain clipmaps, impostors
(() => {
  const { U, define, GL } = window.Demo;
  const { C } = U;
  const T = GL && GL.T;
  const TOP = 28;

  // ---------- geometry clipmaps (Losasso & Hoppe 2004) ----------
  // Five nested 32 x 32 grids, each twice the spacing of the one inside it, snapped to the coarser
  // grid so their edges always land on coarse vertices. Near each ring's outer edge the heights blend
  // toward the coarse level's interpolation, so the shared edge has no T-junction cracks.
  const LV = 5, NQ = 32, NV = NQ + 1, S0 = 1;
  const hgt = (x, z) => {
    let a = 0, amp = 9, f = 1 / 60;
    for (let o = 0; o < 5; o++) { a += (U.vnoise(x * f, z * f, o + 3) - 0.5) * 2 * amp; amp *= 0.45; f *= 2.1; }
    return a + Math.abs(U.vnoise(x / 180, z / 180, 9) - 0.5) * 40;
  };
  const LEVEL_COL = [C.good, C.teal, C.info, C.blue, C.violet];
  function clipmapGeo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(LV * NV * NV * 3), 3));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(LV * NV * NV * 3), 3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(LV * NQ * NQ * 6), 1));
    return g;
  }
  // returns {verts, cracks}: fills positions, colors and index for the camera at (vx, vz)
  function updateClipmap(g, vx, vz, morph, tint) {
    const pos = g.attributes.position.array, col = g.attributes.color.array, idx = g.index.array;
    const tmp = new T.Color(), low = new T.Color(C.bg2), high = new T.Color('#d8cfa8');
    let n = 0, cracks = 0, verts = 0; const centers = [];
    for (let l = 0; l < LV; l++) { const s = S0 * 2 ** l, snap = 2 * s; centers.push([Math.round(vx / snap) * snap, Math.round(vz / snap) * snap]); }
    for (let l = 0; l < LV; l++) {
      const s = S0 * 2 ** l, [cx, cz] = centers[l], base = l * NV * NV, lc = new T.Color(LEVEL_COL[l]);
      for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
        const x = cx + (i - NQ / 2) * s, z = cz + (j - NQ / 2) * s, k = base + j * NV + i;
        let h = hgt(x, z);
        const d = Math.max(Math.abs(x - vx), Math.abs(z - vz)) / s, a = l < LV - 1 ? U.clamp((d - (NQ / 2 - 4)) / 3, 0, 1) : 0;
        const oi = (i - NQ / 2) & 1, oj = (j - NQ / 2) & 1;
        if (a > 0 && (oi || oj)) {
          const hc = oi && oj ? (hgt(x + s, z - s) + hgt(x - s, z + s)) / 2 : oi ? (hgt(x - s, z) + hgt(x + s, z)) / 2 : (hgt(x, z - s) + hgt(x, z + s)) / 2;
          if (morph) h = U.lerp(h, hc, a); else if (a >= 1 && Math.abs(h - hc) > 0.05) cracks++;
        }
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
        tmp.copy(low).lerp(high, U.clamp((h + 6) / 40, 0, 1));
        if (tint) tmp.lerp(lc, 0.55);
        col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
      }
      // skip the quads covered by the finer level inside (its extent lies on this level's even lines)
      const inner = l ? centers[l - 1] : null, half = (NQ / 2) * S0 * 2 ** (l - 1);
      for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) {
        const x = cx + (i - NQ / 2 + 0.5) * s, z = cz + (j - NQ / 2 + 0.5) * s;
        if (inner && Math.abs(x - inner[0]) < half && Math.abs(z - inner[1]) < half) continue;
        const a = base + j * NV + i, b = a + 1, c = a + NV, d = c + 1;
        idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d;
      }
      verts += NV * NV;
    }
    g.setDrawRange(0, n); g.index.needsUpdate = true; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    g.computeVertexNormals(); g.computeBoundingSphere();
    return { verts, tris: n / 3, cracks, centers };
  }

  define('terrain-clipmaps', {
    h: 320,
    fidelity: 'live-gpu',
    tip: 'Drag on the left view to steer',
    hint: 'Left: the terrain mesh the GPU draws, colored by ring. Right: the same rings from above. Every ring is the same 32 x 32 grid of vertices, each one twice as wide as the ring inside it, so detail falls off with distance at a fixed vertex count. As you fly, each ring jumps by two of its own cells at a time, which keeps its outer edge on the coarser ring\'s vertices. Turn off the blend and the odd vertices on each edge no longer match the coarse triangles: thin cracks open and the rings pop as they move.',
    params: [
      { k: 'speed', label: 'Fly speed', min: 0, max: 40, step: 1, v: 14, unit: ' m/s' },
      { k: 'morph', label: 'Blend heights at ring edges', type: 'bool', v: true },
      { k: 'tint', label: 'Color by ring', type: 'bool', v: true },
      { k: 'wire', label: 'Wireframe', type: 'bool', v: true },
    ],
    init: () => ({ t: 0, x: 0, z: 0, yaw: 0.3, map: null }),
    update(S, dt, P, I) {
      S.t += dt;
      if (I.mouse.down && I.mouse.inside && I.mouse.x < 320) S.yaw += ((I.mouse.x - 160) / 160) * dt * 1.6;
      else if (I.auto) S.yaw += Math.sin(S.t * 0.15) * dt * 0.25;
      S.x += Math.sin(S.yaw) * P.speed * dt; S.z -= Math.cos(S.yaw) * P.speed * dt;
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      if (!GL || !GL.ok()) { U.text(ctx, 'WebGL is not available in this browser', W / 2, H / 2, C.bad, 12, 'center'); return; }
      if (!S.scene) {
        S.scene = new T.Scene(); S.scene.background = new T.Color('#9cbfc0'); S.scene.fog = new T.Fog('#9cbfc0', 140, 260);
        const sun = new T.DirectionalLight('#ffe2ad', 2.4); sun.position.set(-3, 5, 2);
        S.scene.add(sun, new T.HemisphereLight('#c7e4ff', '#5b4238', 1.4));
        S.geo = clipmapGeo();
        S.mesh = new T.Mesh(S.geo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
        S.wire = new T.Mesh(S.geo, new T.MeshBasicMaterial({ color: '#0d1413', wireframe: true, transparent: true, opacity: 0.22 }));
        S.scene.add(S.mesh, S.wire);
        S.cam = new T.PerspectiveCamera(60, 1, 0.5, 600);
      }
      const info = updateClipmap(S.geo, S.x, S.z, P.morph, P.tint);
      S.wire.visible = P.wire;
      const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), eye = hgt(S.x, S.z) + 9;
      S.cam.position.set(S.x - fx * 6, Math.max(eye, hgt(S.x - fx * 6, S.z - fz * 6) + 4), S.z - fz * 6);
      S.cam.lookAt(S.x + fx * 30, eye - 7, S.z + fz * 30);
      const top = TOP, bh = H - 2 * TOP, uniform = (2 * 16 * 2 ** (LV - 1) / S0 + 1) ** 2;
      GL.render(ctx, S.scene, S.cam, 0, top, 319, bh);
      // top-down map, 280 m across, centered on the camera
      const mw = 318, R = 150, sc = mw / (2 * R), mx0 = 322, cxm = mx0 + mw / 2, cym = top + bh / 2;
      const res = 48; S.map ||= document.createElement('canvas'); S.map.width = S.map.height = res;
      const mc = S.map.getContext('2d'), img = mc.createImageData(res, res);
      for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
        const h = hgt(S.x + (i / res - 0.5) * 2 * R, S.z + (j / res - 0.5) * 2 * R), v = U.clamp((h + 6) / 40, 0, 1), k = (j * res + i) * 4;
        img.data[k] = 23 + v * 90; img.data[k + 1] = 33 + v * 95; img.data[k + 2] = 31 + v * 70; img.data[k + 3] = 255;
      }
      mc.putImageData(img, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(mx0, top, mw, bh); ctx.clip();
      ctx.imageSmoothingEnabled = true; ctx.drawImage(S.map, cxm - R * sc, cym - R * sc, 2 * R * sc, 2 * R * sc);
      const X = (x) => cxm + (x - S.x) * sc, Z = (z) => cym + (z - S.z) * sc;
      info.centers.forEach(([cx, cz], l) => {
        const s = S0 * 2 ** l, e = (NQ / 2) * s;
        if (l >= 2) { ctx.strokeStyle = LEVEL_COL[l] + '55'; ctx.beginPath();
          for (let k = -NQ / 2; k <= NQ / 2; k++) { ctx.moveTo(X(cx + k * s), Z(cz - e)); ctx.lineTo(X(cx + k * s), Z(cz + e)); ctx.moveTo(X(cx - e), Z(cz + k * s)); ctx.lineTo(X(cx + e), Z(cz + k * s)); }
          ctx.stroke(); }
        ctx.strokeStyle = LEVEL_COL[l]; ctx.lineWidth = 2; ctx.strokeRect(X(cx - e), Z(cz - e), 2 * e * sc, 2 * e * sc); ctx.lineWidth = 1;
      });
      ctx.fillStyle = C.accent; ctx.beginPath(); ctx.moveTo(cxm, cym); ctx.lineTo(cxm + Math.sin(S.yaw - 0.5) * 60, cym - Math.cos(S.yaw - 0.5) * 60); ctx.lineTo(cxm + Math.sin(S.yaw + 0.5) * 60, cym - Math.cos(S.yaw + 0.5) * 60); ctx.closePath();
      ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; U.circle(ctx, cxm, cym, 4, C.accent, C.bg);
      ctx.restore();
      U.pair(ctx, H, [
        { label: `camera view · ${LV} rings of 32 × 32`, good: P.morph, verdict: P.morph ? `${info.verts.toLocaleString('en-US')} vertices · no cracks` : `${info.cracks} edge vertices off the coarse edge`,
          caption: P.morph ? 'Heights blend toward the coarse ring before its edge, so the seams close and rings do not pop.' : 'Without the blend, odd vertices on each ring edge sit above or below the coarse triangle: T-junction cracks.' },
        { label: 'from above · rings snap to the coarser grid', good: true, verdict: `one 1 m grid this wide: ${uniform.toLocaleString('en-US')} vertices`,
          caption: 'Each ring is 32 cells across. Fly and watch the rings jump in steps of two of their own cells.' },
      ], () => {});
    },
    dispose(S) { if (S.geo) S.geo.dispose(); },
  });

  // ---------- octahedral impostors ----------
  const FR = 8, CELL = 64;
  let atlas = null, treeGeo = null, treeTris = 0;
  function makeTree() {
    const D = window.Demo.Diorama, b = new D.Batch(), ico = new T.IcosahedronGeometry(0.5, 2), rnd = U.rng(11);
    b.add(new T.CylinderGeometry(0.07, 0.12, 1.4, 7), D.paint.bark, 0, 0.7, 0);
    const greens = [D.paint.pine, D.paint.ivy, D.paint.tip, '#4f8a5a'];
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, r = 0.15 + rnd() * 0.45, y = 1.25 + rnd() * 1.3 - (r - 0.3) * 0.6, s = 0.45 + rnd() * 0.35;
      b.add(ico, greens[i % 4], Math.cos(a) * r, y, Math.sin(a) * r, s, s * 0.85, s);
    }
    const g = b.geometry(); treeTris = g.attributes.position.count / 3; return g;
  }
  // hemi-octahedral direction for atlas cell (i, j)
  function cellDir(i, j) {
    const gx = ((i + 0.5) / FR) * 2 - 1, gy = ((j + 0.5) / FR) * 2 - 1, px = (gx + gy) * 0.5, pz = (gx - gy) * 0.5;
    return new T.Vector3(px, Math.max(0.001, 1 - Math.abs(px) - Math.abs(pz)), pz).normalize();
  }
  function bake(r) {
    const scene = new T.Scene(), sun = new T.DirectionalLight('#ffe2ad', 2.6); sun.position.set(-3, 5, 2);
    scene.add(sun, new T.HemisphereLight('#c7e4ff', '#5b4238', 1.5), new T.Mesh(treeGeo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    const rt = new T.WebGLRenderTarget(FR * CELL, FR * CELL), cam = new T.OrthographicCamera(-1.35, 1.35, 1.35, -1.35, 0.1, 20), center = new T.Vector3(0, 1.45, 0);
    const prevRT = r.getRenderTarget(), prevC = new T.Color(); r.getClearColor(prevC); const prevA = r.getClearAlpha();
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear();
    rt.scissorTest = true;
    for (let j = 0; j < FR; j++) for (let i = 0; i < FR; i++) {
      const d = cellDir(i, j); cam.up.set(0, 1, 0); if (d.y > 0.98) cam.up.set(0, 0, -1);
      cam.position.copy(center).addScaledVector(d, 8); cam.lookAt(center);
      rt.viewport.set(i * CELL, j * CELL, CELL, CELL); rt.scissor.set(i * CELL, j * CELL, CELL, CELL);
      r.setRenderTarget(rt); r.render(scene, cam);
    }
    rt.scissorTest = false; rt.viewport.set(0, 0, FR * CELL, FR * CELL);
    r.setRenderTarget(prevRT); r.setClearColor(prevC, prevA);
    return rt;
  }
  const IMP_VS = `
uniform float mode, frames; uniform vec3 camPos;
varying vec2 vLocal; varying vec4 vCell; varying vec2 vW;
void main(){
  vec3 center=(instanceMatrix*vec4(0.,1.45,0.,1.)).xyz; float sc=length(instanceMatrix[0].xyz);
  vec3 V=normalize(camPos-center);
  vec2 g;
  if(mode<.5){ g=vec2(1.,-1.)*(1.-.5/frames); }
  else { vec3 d=V; d.y=max(d.y,0.); d/=abs(d.x)+abs(d.y)+abs(d.z); g=vec2(d.x+d.z,d.x-d.z); }
  vec2 gp=clamp((g*.5+.5)*frames-.5,0.,frames-1.001);
  if(mode<1.5) { vCell=vec4(floor(gp+.5),floor(gp+.5)); vW=vec2(0.); }
  else { vec2 b=floor(gp); vCell=vec4(b,min(b+1.,frames-1.)); vW=gp-b; }
  vec3 up0=abs(V.y)>.98?vec3(0.,0.,-1.):vec3(0.,1.,0.);
  vec3 right=normalize(cross(up0,V)), up=cross(V,right);
  vLocal=position.xy*.5+.5;
  vec3 wp=center+(right*position.x+up*position.y)*1.35*sc;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
  const IMP_FS = `
uniform sampler2D atlasTex; uniform float frames;
varying vec2 vLocal; varying vec4 vCell; varying vec2 vW;
vec4 at(vec2 c){ return texture2D(atlasTex,(c+vLocal)/frames); }
void main(){
  vec4 a=at(vCell.xy), b=at(vec2(vCell.z,vCell.y)), c=at(vec2(vCell.x,vCell.w)), d=at(vCell.zw);
  vec4 col=mix(mix(a,b,vW.x),mix(c,d,vW.x),vW.y);
  if(col.a<.5) discard;
  gl_FragColor=vec4(col.rgb/col.a,1.);
  #include <colorspace_fragment>
}`;
  const MODES = ['octahedral, blended', 'octahedral, nearest view', 'one billboard view', 'all full meshes'];
  define('vegetation-impostors', {
    h: 320,
    fidelity: 'live-gpu',
    tip: 'Drag on the left view to orbit',
    hint: 'The atlas on the right is real: the tree was rendered once from 64 directions over a half-sphere and packed in an 8 x 8 grid (hemi-octahedral layout). Trees beyond the switch distance are a single camera-facing quad that looks up the atlas cell for the direction you see them from. Orbit and watch the highlighted cell move. A single billboard view turns to face you like a cardboard cutout and looks flat from above; blending the four nearest views hides the jumps between cells.',
    params: [
      { k: 'mode', label: 'Far trees', type: 'select', options: MODES, v: MODES[0] },
      { k: 'near', label: 'Switch distance', min: 0, max: 60, step: 1, v: 14, unit: ' m' },
      { k: 'pitch', label: 'Camera height', min: 1, max: 40, step: 1, v: 9, unit: ' m' },
    ],
    init: () => ({ t: 0, yaw: 0.4 }),
    update(S, dt, P, I) {
      S.t += dt;
      if (I.mouse.down && I.mouse.inside && I.mouse.x < 320) S.yaw += ((I.mouse.x - 160) / 160) * dt * 2;
      else if (I.auto) S.yaw += dt * 0.12;
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      if (!GL || !GL.ok() || !window.Demo.Diorama) { U.text(ctx, 'WebGL is not available in this browser', W / 2, H / 2, C.bad, 12, 'center'); return; }
      const r = GL.get();
      if (!treeGeo) treeGeo = makeTree();
      if (!atlas) atlas = bake(r);
      if (!S.scene) {
        const N = 13, sp = 4.2, rnd = U.rng(5); S.spots = [];
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) S.spots.push([(i - (N - 1) / 2) * sp + (rnd() - 0.5) * 2.4, (j - (N - 1) / 2) * sp + (rnd() - 0.5) * 2.4, 0.8 + rnd() * 0.5]);
        S.scene = new T.Scene(); S.scene.background = new T.Color('#9cbfc0');
        const sun = new T.DirectionalLight('#ffe2ad', 2.6); sun.position.set(-3, 5, 2);
        S.scene.add(sun, new T.HemisphereLight('#c7e4ff', '#5b4238', 1.5));
        const ground = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#6f9a4f' }));
        S.scene.add(ground);
        S.trees = new T.InstancedMesh(treeGeo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), S.spots.length);
        S.mat = new T.ShaderMaterial({ vertexShader: IMP_VS, fragmentShader: IMP_FS, uniforms: { atlasTex: { value: atlas.texture }, frames: { value: FR }, mode: { value: 2 }, camPos: { value: new T.Vector3() } } });
        S.imps = new T.InstancedMesh(new T.PlaneGeometry(2, 2), S.mat, S.spots.length);
        S.imps.frustumCulled = S.trees.frustumCulled = false;
        S.scene.add(S.trees, S.imps);
        S.cam = new T.PerspectiveCamera(50, 1, 0.3, 300);
        S.ascene = new T.Scene(); S.ascene.background = new T.Color(C.bg);
        S.ascene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: atlas.texture, transparent: true })));
        S.acam = new T.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, -1, 1);
      }
      const R = 30, cam = S.cam; cam.position.set(Math.sin(S.yaw) * R, P.pitch, Math.cos(S.yaw) * R); cam.lookAt(0, 1.5, 0);
      const mode = MODES.indexOf(P.mode), m4 = new T.Matrix4(); let nm = 0, ni = 0;
      for (const [x, z, s] of S.spots) {
        m4.makeScale(s, s, s).setPosition(x, 0, z);
        const d = Math.hypot(x - cam.position.x, z - cam.position.z);
        if (mode === 3 || d < P.near) S.trees.setMatrixAt(nm++, m4); else S.imps.setMatrixAt(ni++, m4);
      }
      S.trees.count = nm; S.imps.count = ni; S.trees.instanceMatrix.needsUpdate = S.imps.instanceMatrix.needsUpdate = true;
      S.mat.uniforms.mode.value = mode === 0 ? 2 : mode === 1 ? 1 : 0; S.mat.uniforms.camPos.value.copy(cam.position);
      const bh = H - 2 * TOP;
      GL.renderViews(ctx, 0, TOP, W, bh, [[S.scene, cam, 0, 0, 319, bh], [S.ascene, S.acam, 321, 0, 319, bh]]);
      // highlight the atlas cell the center tree uses
      const V = cam.position.clone().sub(new T.Vector3(0, 1.45, 0)).normalize(); let gx, gy;
      if (mode === 2) { gx = FR - 1; gy = 0; } else { const d = V.clone(); d.y = Math.max(d.y, 0); d.divideScalar(Math.abs(d.x) + Math.abs(d.y) + Math.abs(d.z)); gx = U.clamp(Math.round(((d.x + d.z) * 0.5 + 0.5) * FR - 0.5), 0, FR - 1); gy = U.clamp(Math.round(((d.x - d.z) * 0.5 + 0.5) * FR - 0.5), 0, FR - 1); }
      const side = bh / 1.2, ax = 321 + 160 - side / 2, ay = TOP + bh / 2 - side / 2, cs = side / FR;
      ctx.strokeStyle = C.line; ctx.strokeRect(ax + 0.5, ay + 0.5, side - 1, side - 1);
      if (mode !== 3) { ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.strokeRect(ax + gx * cs, ay + (FR - 1 - gy) * cs, cs, cs); ctx.lineWidth = 1; }
      const meshTris = S.spots.length * treeTris, now = nm * treeTris + ni * 2;
      U.pair(ctx, H, [
        { label: mode === 3 ? 'every tree a full mesh' : `${nm} meshes near, ${ni} impostors far`, good: mode !== 2 && mode !== 3,
          verdict: `${now.toLocaleString('en-US')} triangles (all meshes: ${meshTris.toLocaleString('en-US')})`,
          caption: mode === 2 ? 'One captured view, turned to face you: fine from the side, flat as cardboard from above.' : mode === 3 ? 'Every tree costs its full triangle count, even when it covers a few pixels.' : 'Far trees are two triangles each and still show the side of the tree you are looking at.' },
        { label: `atlas · ${FR}×${FR} views of one tree`, good: true, verdict: `${FR * CELL}² texels · cell (${gx}, ${gy}) in use`,
          caption: 'Each cell is the tree seen from one direction on a half-sphere. The orange cell is the one the center tree shows right now.' },
      ], () => {});
    },
  });
})();
