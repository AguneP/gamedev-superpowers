"""Traces the two stone heads, the gull and the sheep of the dynamic-dialogue-rules demo and saves them as layers.

The shapes are formulas in the shader below. Each pixel keeps its color, its normal and how much of the sky, the sun and
the moon it can see, so the demo can light the same picture for any weather. Nothing here comes from outside.
Usage: python media/demo-art/stones.py [--samples 32]    needs Playwright, Pillow, NumPy and a real GPU
"""
import argparse
import base64
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / "web/public/handbook/assets/stones"
WIDE, TALL, CELL_W, CELL_H = 1280, 744, 240, 200

BASE = """
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0, 1);
      return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y), mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z); }
    float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return s; }
    const vec3 EYE = vec3(0.0, 0.05, 7.4), LOOK = vec3(0.0, 0.42, 0.0); const float LENS = 0.2588;
    vec3 ray(vec2 uv) { vec3 f = normalize(LOOK - EYE), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); return normalize(f + (r * uv.x * 1.72043 + u * uv.y) * LENS); }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
    float smax(float a, float b, float k) { return -smin(-a, -b, k); }
    float ball(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
    float slab(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
    mat3 yaw(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
    const vec3 GRUM = vec3(-1.62, 0.10, 0.0), PIP = vec3(1.62, -0.18, 0.15);
    vec3 toGrum(vec3 p) { p -= GRUM; p.xy = mat2(0.9985, 0.0547, -0.0547, 0.9985) * p.xy; return yaw(-0.50) * p; }
    vec3 toPip(vec3 p) { p -= PIP; p.xy = mat2(0.9968, -0.0799, 0.0799, 0.9968) * p.xy; return yaw(0.46) * p; }"""

SCENE = BASE + """
    uniform float uOpen;
    float meadow(vec2 p) { return -1.20 + 0.16 * noise(p * 0.55 + 2.0) + 0.05 * noise(p * 1.9) - smoothstep(0.6, 3.4, -p.y) * 0.9 + 0.10 * smoothstep(1.0, 4.0, abs(p.x)); }
    // y: 1 stone, 2 mossy stone, 3 grass, 4 and 5 the eyes, 6 teeth
    vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
    vec2 grum(vec3 p) {
      float far = slab(p, vec3(0.9, 1.7, 1.1), 0.1); if (far > 0.4) return vec2(far, 1.0);
      vec3 q = vec3(abs(p.x), p.yz); float o = uOpen;
      float narrow = 1.0 + 0.10 * smoothstep(-0.2, 1.4, p.y) - 0.05 * smoothstep(0.0, -1.2, p.y);
      float d = slab(vec3(q.x * narrow, p.y + 0.12, p.z + 0.05 + 0.05 * p.y), vec3(0.56, 1.40, 0.47), 0.20);
      d = smin(d, slab(vec3(q.x, p.y - 0.60 + 0.16 * q.x, p.z - 0.47), vec3(0.50, 0.105, 0.17), 0.09), 0.10);
      d = smin(d, slab(vec3(q.x * (1.25 - 0.55 * smoothstep(0.55, -0.15, p.y)), p.y - 0.22, p.z - 0.52 + 0.24 * (p.y - 0.2)), vec3(0.115, 0.40, 0.15), 0.08), 0.09);
      d = smin(d, ball(q - vec3(0.10, -0.12, 0.70), vec3(0.13, 0.10, 0.13)), 0.07);
      d = smax(d, -ball(q - vec3(0.275, 0.36, 0.56), vec3(0.185, 0.125, 0.22)), 0.07);
      d = smin(d, ball(q - vec3(0.37, -0.10, 0.36), vec3(0.17, 0.32, 0.17)), 0.14);
      float bend = p.y + 0.9 * q.x * q.x;
      d = smin(d, ball(vec3(q.x, bend + 0.44, p.z - 0.50), vec3(0.33, 0.075, 0.15)), 0.06);
      d = smin(d, ball(vec3(q.x, bend + 0.62 + 0.13 * o, p.z - 0.48), vec3(0.29, 0.085, 0.15)), 0.06);
      d = smin(d, slab(vec3(q.x, p.y + 0.93 + 0.09 * o, p.z - 0.36), vec3(0.36, 0.17, 0.19), 0.11), 0.12);
      d = smax(d, -ball(vec3(q.x, bend + 0.525 + 0.065 * o, p.z - 0.66), vec3(0.30, 0.018 + 0.090 * o, 0.26)), 0.03);
      d = smin(d, slab(q - vec3(0.57, 0.02, -0.02), vec3(0.065, 0.50, 0.16), 0.05), 0.05);
      d += (noise3(p * 3.1) - 0.5) * 0.050 + (noise3(p * 9.0) - 0.5) * 0.020 + abs(noise3(p * 4.0 + 7.0) - 0.5) * 0.020;
      return pick(vec2(d, 1.0), vec2(length(q - vec3(0.275, 0.355, 0.385)) - 0.135, 4.0));
    }
    vec2 pip(vec3 p) {
      float far = slab(p, vec3(1.2, 1.35, 1.2), 0.1); if (far > 0.4) return vec2(far, 2.0);
      vec3 q = vec3(abs(p.x), p.yz); float o = uOpen;
      float d = slab(p + vec3(0.0, 0.18, 0.08), vec3(0.84 - 0.10 * smoothstep(0.0, 0.9, p.y), 0.98, 0.60), 0.42);
      d = smin(d, ball(vec3(q.x - 0.33, p.y - 0.40 + 0.10 * q.x, p.z - 0.46), vec3(0.24, 0.085, 0.13)), 0.10);
      d = smax(d, -ball(q - vec3(0.33, 0.17, 0.58), vec3(0.20, 0.185, 0.20)), 0.07);
      d = smin(d, ball(p - vec3(0.0, -0.03, 0.60), vec3(0.155, 0.125, 0.16)), 0.10);
      d = smin(d, ball(q - vec3(0.56, -0.22, 0.38), vec3(0.22, 0.18, 0.18)), 0.12);
      float bend = p.y - 0.62 * q.x * q.x;
      d = smin(d, ball(vec3(q.x, bend + 0.40, p.z - 0.49), vec3(0.42, 0.065, 0.13)), 0.07);
      d = smin(d, ball(vec3(q.x, bend + 0.57 + 0.16 * o, p.z - 0.47), vec3(0.36, 0.085, 0.14)), 0.07);
      d = smax(d, -ball(vec3(q.x, bend + 0.475 + 0.085 * o, p.z - 0.64), vec3(0.37, 0.022 + 0.115 * o, 0.27)), 0.03);
      d = smin(d, ball(q - vec3(0.86, 0.02, -0.05), vec3(0.09, 0.25, 0.17)), 0.06);
      float hair = smoothstep(0.50, 0.80, p.y + 0.20 * noise3(p * 4.0) - 0.10 * smoothstep(0.1, 0.6, p.z)); d -= hair * (0.05 + 0.10 * noise3(p * vec3(11.0, 5.0, 11.0)));
      d += (noise3(p * 2.7 + 4.0) - 0.5) * 0.050 + (noise3(p * 8.0) - 0.5) * 0.018;
      vec2 r = pick(vec2(d, 2.0 + 0.5 * hair), vec2(length(q - vec3(0.33, 0.165, 0.395)) - 0.170, 5.0));
      return pick(r, vec2(slab(vec3(q.x - 0.055, bend + 0.45, p.z - 0.50), vec3(0.047, 0.055 + 0.01 * o, 0.03), 0.015), 6.0));
    }
    vec2 world(vec3 p) {
      float ground = (p.y - meadow(p.xz)) * 0.75; vec2 r = vec2(ground, 3.0);
      vec2 a = grum(toGrum(p)), b = pip(toPip(p)); a.x *= 0.85; b.x *= 0.85;
      if (a.y < 3.0) a.x = smin(a.x, ground + 0.04, 0.10); if (b.y < 3.0) b.x = smin(b.x, ground + 0.04, 0.10);
      r = pick(r, pick(a, b));
      for (int k = 0; k < 4; k++) { float n = float(k); vec3 c = vec3(-0.35 + 0.42 * n - 2.6 * step(2.5, n) - 0.9 * step(1.5, n), -1.10, 0.55 + 0.5 * fract(n * 0.618)); float s = 0.13 + 0.12 * fract(n * 0.37 + 0.2); r = pick(r, vec2((ball(p - c, vec3(s * 1.4, s, s)) + (noise3(p * 7.0) - 0.5) * 0.05) * 0.8, 1.2)); }
      return r;
    }

    vec3 stone(vec3 p, vec3 q, vec3 n, float mossy, float hair, out float wet) {
      float grain = noise3(p * 38.0), wide = noise3(p * 2.2), pits = smoothstep(0.62, 0.75, noise3(p * 15.0));
      vec3 c = mix(vec3(0.30, 0.275, 0.25), vec3(0.47, 0.43, 0.37), wide) * (0.72 + 0.50 * grain) * (1.0 - 0.35 * pits); if (mossy > 0.5) c = mix(c * vec3(0.98, 0.90, 0.86), vec3(0.42, 0.31, 0.26), 0.35);
      float lichen = smoothstep(0.60, 0.66, noise3(p * 4.3 + 11.0)) * smoothstep(0.35, 0.6, noise3(p * 21.0)); c = mix(c, vec3(0.62, 0.50, 0.17), lichen * 0.65); float pale = smoothstep(0.64, 0.69, noise3(p * 5.1 + 31.0)); c = mix(c, vec3(0.60, 0.65, 0.55), pale * 0.55);
      float moss = clamp(smoothstep(0.30, 0.80, n.y + (noise3(p * 6.0) - 0.5) * 0.9) * (0.35 + 0.65 * mossy) + smoothstep(-0.55, -1.05, p.y + 0.25 * noise(p.xz * 5.0)) * 0.85 + hair, 0.0, 1.0);
      c = mix(c, mix(vec3(0.075, 0.145, 0.030), vec3(0.25, 0.36, 0.07), noise3(p * 27.0)) * (0.7 + 0.6 * noise3(p * vec3(60.0, 20.0, 60.0))), moss); wet = 1.0 - moss * 0.8; return c;
    }
"""

BEASTS = BASE + """
    uniform vec4 uPose; uniform float uKind;
    float pipe(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - r; }
    vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
    vec2 gull(vec3 p) {
      float fly = uPose.x, flap = uPose.y; vec3 q = vec3(p.xy, abs(p.z)); vec2 r = vec2(ball(p - vec3(0.0, 0.0, 0.0), vec3(0.150, 0.082, 0.082)), 1.0);
      vec3 head = vec3(0.150, 0.105 - 0.05 * fly, 0.0) + vec3(0.0, uPose.z * 0.02, 0.0); r.x = smin(r.x, length(p - head) - 0.056, 0.07);
      r = pick(r, vec2(pipe(p, head + vec3(0.04, -0.006, 0.0), head + vec3(0.115, -0.022, 0.0), 0.013), 2.0)); r = pick(r, vec2(length(vec3(p.xy - head.xy - vec2(0.022, 0.014), q.z - 0.046)) - 0.0115, 4.0));
      r = pick(r, vec2(ball(p - vec3(-0.17, -0.005, 0.0), vec3(0.085, 0.016, 0.040)), 3.0));
      vec3 w = q - vec3(-0.01, 0.03, 0.06); float a = flap * 0.9; vec2 folded = vec2(ball(q - vec3(-0.045, 0.015, 0.072), vec3(0.145, 0.052, 0.020)), 3.0), spread = vec2(1.0, 3.0);
      w.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * w.yz; float inner = ball(w - vec3(-0.01, 0.0, 0.14), vec3(0.062, 0.012, 0.150)); vec3 v = w - vec3(-0.01, 0.0, 0.26); float b = -flap * 0.7 - 0.2; v.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * v.yz; spread.x = min(inner, ball(v - vec3(-0.03, 0.0, 0.10), vec3(0.045, 0.009, 0.140))); r = pick(r, fly > 0.5 ? spread : folded);
      if (fly < 0.5) { r = pick(r, vec2(pipe(q, vec3(0.0, -0.06, 0.03), vec3(0.01, -0.145, 0.03), 0.007), 2.0)); r = pick(r, vec2(ball(q - vec3(0.025, -0.147, 0.03), vec3(0.03, 0.006, 0.016)), 2.0)); } return r;
    }
    vec2 lamb(vec3 p) {
      float down = uPose.x, step2 = uPose.y; vec3 q = vec3(p.xy, abs(p.z)); vec3 c = p - vec3(0.0, 0.02, 0.0); float wool = ball(c, vec3(0.25, 0.165, 0.155)); float curl = noise3(p * 17.0) * 0.6 + noise3(p * 34.0) * 0.4; wool = smin(wool, ball(p - vec3(0.17, 0.10, 0.0), vec3(0.09, 0.085, 0.085)), 0.06) - curl * 0.040; vec2 r = vec2(wool * 0.8, 1.0);
      vec3 head = vec3(0.27, mix(0.13, -0.15, down), 0.0), h = p - head; float t = mix(-0.25, 0.75, down); h.xy = mat2(cos(t), -sin(t), sin(t), cos(t)) * h.xy; float face = smin(ball(h, vec3(0.095, 0.058, 0.055)), pipe(p, vec3(0.20, 0.06, 0.0), head - vec3(0.02, 0.0, 0.0), 0.048), 0.03); r = pick(r, vec2(face, 5.0));
      vec3 e = vec3(h.xy, abs(h.z)); r = pick(r, vec2(ball(e - vec3(-0.05, 0.030, 0.068), vec3(0.018, 0.014, 0.042)), 5.0)); r = pick(r, vec2(length(e - vec3(0.018, 0.020, 0.047)) - 0.011, 4.0)); r = pick(r, vec2(ball(h - vec3(-0.045, 0.062, 0.0), vec3(0.055, 0.035, 0.05)) - noise3(p * 30.0) * 0.02, 1.0));
      for (int k = 0; k < 2; k++) { float s = k == 0 ? 1.0 : -1.0, x = s * 0.13; r = pick(r, vec2(pipe(q, vec3(x, -0.08, 0.075), vec3(x + s * step2 * 0.05 * sign(p.z), -0.265, 0.075), 0.022), 5.0)); } return r;
    }
    vec2 beast(vec3 p) { float a = uPose.w; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; return uKind < 0.5 ? gull(p) : lamb(p); }
"""

SUN, MOON = "normalize(vec3(-0.62, 0.62, 0.62))", "normalize(vec3(0.42, 0.52, -0.72))"

SAMPLING = """
    in vec2 vUv; uniform float uSample; uniform vec2 uSize;
    layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oNormal; layout(location = 2) out vec4 oLight; layout(location = 3) out vec4 oMore;
    float seed; float next() { seed += 1.0; return fract(sin(dot(vec3(gl_FragCoord.xy, uSample * 7.31 + seed * 3.17), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    vec3 around(vec3 n) { float a = next() * 6.2832, z = next() * 2.0 - 1.0; return normalize(n * 1.0001 + vec3(sqrt(1.0 - z * z) * vec2(cos(a), sin(a)), z)); }
"""

SCENE_FRAG = SCENE + SAMPLING + f"""
    vec3 normalAt(vec3 p, float e) {{ vec2 h = vec2(e, -e); return normalize(h.xyy * world(p + h.xyy).x + h.yyx * world(p + h.yyx).x + h.yxy * world(p + h.yxy).x + h.xxx * world(p + h.xxx).x); }}
    float clear(vec3 p, vec3 d, float far) {{ float t = 0.01; for (int k = 0; k < 70; k++) {{ float h = world(p + d * t).x; if (h < 0.001) return 0.0; t += h; if (t > far) break; }} return 1.0; }}
    void main() {{
      seed = 0.0; oColor = oNormal = oLight = oMore = vec4(0.0); vec2 uv = vUv + (vec2(next(), next()) - 0.5) * 2.0 / uSize; vec3 d = ray(uv); float t = 4.2, m = 0.0;
      for (int k = 0; k < 220; k++) {{ vec2 r = world(EYE + d * t); if (r.x < 0.0008) {{ m = r.y; break; }} t += r.x; if (t > 13.0) break; }}
      if (m < 0.5) return;
      vec3 p = EYE + d * t, n = normalAt(p, 0.0025), q = p.x < 0.0 ? toGrum(p) : toPip(p), o = p + n * 0.006, c; float wet = 1.0, grass = 0.0, eye = 0.0;
      if (m > 5.5) c = vec3(0.72, 0.68, 0.56); else if (m > 3.5) {{ c = vec3(0.30, 0.26, 0.22) * (0.7 + 0.5 * noise3(p * 30.0)); eye = 1.0; }}
      else if (m > 2.9) {{ grass = 1.0; float blade = noise(p.xz * vec2(46.0, 9.0) + noise(p.xz * 4.0) * 3.0), wide = noise(p.xz * 1.3 + 5.0); c = mix(vec3(0.065, 0.150, 0.030), vec3(0.24, 0.36, 0.075), blade * 0.65 + wide * 0.35); }}
      else c = stone(p, q, n, step(1.5, m), fract(m) > 0.3 ? 1.0 : 0.0, wet);
      float open = clear(o, around(n), 2.2), sun = clear(o, normalize({SUN} + 0.045 * around(vec3(0.0))), 6.0), moon = clear(o, normalize({MOON} + 0.045 * around(vec3(0.0))), 6.0);
      oColor = vec4(c, 1.0); oNormal = vec4(n, open); oLight = vec4(sun, moon, grass > 0.5 ? 1.0 : 1.0 - wet, eye); oMore = vec4(t, 0.0, 0.0, 1.0);
    }}"""

BEAST_FRAG = BEASTS + SAMPLING + """
    float clear(vec3 p, vec3 d) { float t = 0.01; for (int k = 0; k < 40; k++) { float h = beast(p + d * t).x; if (h < 0.001) return 0.0; t += h; if (t > 0.6) break; } return 1.0; }
    void main() {
      seed = 0.0; oColor = oNormal = oLight = oMore = vec4(0.0); vec2 uv = (vUv + (vec2(next(), next()) - 0.5) * 2.0 / uSize) * vec2(0.42, 0.35); vec3 p = vec3(uv, 1.0), d = vec3(0.0, -0.10, -1.0), c; d = normalize(d); p.y += 0.10; float m = 0.0;
      for (int k = 0; k < 160; k++) { vec2 r = beast(p); if (r.x < 0.0008) { m = r.y; break; } p += d * r.x * 0.8; if (p.z < -0.8) break; }
      if (m < 0.5) return;
      vec2 h = vec2(0.003, -0.003); vec3 n = normalize(h.xyy * beast(p + h.xyy).x + h.yyx * beast(p + h.yyx).x + h.yxy * beast(p + h.yxy).x + h.xxx * beast(p + h.xxx).x);
      if (m < 1.5) c = uKind < 0.5 ? vec3(0.88, 0.88, 0.86) : vec3(0.80, 0.75, 0.66) * (0.72 + 0.4 * noise3(p * 30.0)); else if (m < 2.5) c = vec3(0.95, 0.52, 0.10); else if (m < 3.5) c = mix(vec3(0.42, 0.47, 0.54), vec3(0.10), smoothstep(-0.12, -0.17, p.x)); else if (m < 4.5) c = vec3(0.02); else c = vec3(0.085, 0.070, 0.075);
      oColor = vec4(c, 1.0); oNormal = vec4(n, clear(p + n * 0.006, around(n)) * (0.6 + 0.4 * smoothstep(-0.25, 0.1, p.y))); oLight = vec4(0.0, 0.0, 0.0, 1.0); oMore = vec4(0.0, 0.0, 0.0, 1.0);
    }"""

# kind, then fly, flap, nod, yaw for the gull and graze, step, -, yaw for the sheep
FRAMES = [[0, 0, 0, 0, 0.30], [0, 0, 0, 1, -0.55]] + [[0, 1, float(np.sin(k / 6 * 2 * np.pi)), 0, 0.35] for k in range(6)]
FRAMES += [[1, 0, 0, 0, 0.45], [1, 0.5, 0, 0, 0.45], [1, 1, 0, 0, 0.45], [1, 1, 0, 0, 0.60]] + [[1, 0.1, float(np.sin(k / 4 * 2 * np.pi)), 0, 0.45] for k in range(4)]

PAGE = r"""async ({ jobs, samples }) => {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2'); if (!gl) throw new Error('no WebGL 2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
  const compile = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const programs = {}, results = [];
  for (const job of jobs) {
    const p = programs[job.frag] ||= (() => { const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, '#version 300 es\nout vec2 vUv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p; gl_Position = vec4(p, 0.0, 1.0); }')); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + job.frag)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; })();
    gl.useProgram(p); const [w, h] = job.size, buffer = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    for (let k = 0; k < 4; k++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, t, 0); }
    gl.drawBuffers([0, 1, 2, 3].map((k) => gl.COLOR_ATTACHMENT0 + k)); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (const [name, value] of Object.entries(job.uniforms)) { const at = gl.getUniformLocation(p, name); Array.isArray(value) ? gl['uniform' + value.length + 'f'](at, ...value) : gl.uniform1f(at, value); }
    gl.enable(gl.SCISSOR_TEST);
    for (let k = 0; k < samples; k++) { gl.uniform1f(gl.getUniformLocation(p, 'uSample'), k); for (let y = 0; y < h; y += 248) for (let x = 0; x < w; x += 320) { gl.scissor(x, y, 320, 248); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); } if (gl.isContextLost()) throw new Error('context lost in sample ' + k); await new Promise((r) => setTimeout(r)); }
    gl.disable(gl.SCISSOR_TEST);
    results.push([0, 1, 2, 3].map((k) => { const data = new Float32Array(w * h * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0 + k); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, data); const half = new Uint16Array(data.length); for (let i = 0; i < data.length; i++) half[i] = Math.round(Math.min(1, Math.max(0, data[i] / samples / job.scale[k] + job.shift[k])) * 65535); const bytes = new Uint8Array(half.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(text); }));
  }
  return results;
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--samples", type=int, default=32)
    samples = parser.parse_args().samples
    ranges = {"scale": [1, 2.02, 1, 16], "shift": [0, 0.5, 0, 0]}
    jobs = [{"frag": SCENE_FRAG, "size": [WIDE, TALL], "uniforms": {"uOpen": k, "uSize": [WIDE, TALL]}, **ranges} for k in (0, 1)]
    jobs += [{"frag": BEAST_FRAG, "size": [CELL_W, CELL_H], "uniforms": {"uKind": f[0], "uPose": f[1:], "uSize": [CELL_W, CELL_H]}, **ranges} for f in FRAMES]
    with sync_playwright() as playwright:
        # the Vulkan compiler takes these long loops in a second, Direct3D takes much longer
        browser = playwright.chromium.launch(channel="msedge" if sys.platform == "win32" else None, args=["--enable-gpu", "--use-angle=vulkan", "--ignore-gpu-blocklist"])
        page = browser.new_page()
        done = page.evaluate(PAGE, {"jobs": jobs, "samples": samples})
        browser.close()

    def layers(job, result):
        w, h = job["size"]
        out = []
        for k, text in enumerate(result):
            a = np.frombuffer(base64.b64decode(text), np.uint16).reshape(h, w, 4)[::-1].astype(np.float64) / 65535
            out.append((a - ranges["shift"][k]) * ranges["scale"][k])
        cover = out[3][..., 3:] * 1.0
        safe = np.maximum(cover, 1e-3)
        color, normal, light, more = (o / safe for o in out)
        normal[..., :3] /= np.maximum(np.linalg.norm(normal[..., :3], axis=-1, keepdims=True), 1e-3)
        return np.sqrt(np.clip(color[..., :3], 0, 1)), normal, light, more, np.clip(cover, 0, 1)

    def spread(rgb, cover):
        """Fill the empty side of every edge with the nearest color, so filtering and compression do not bleed."""
        from PIL import ImageFilter
        solid = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
        mask = Image.fromarray(((cover[..., 0] > 0.5) * 255).astype(np.uint8))
        for size in (3, 5, 9, 17):
            a, m = (np.asarray(im.filter(ImageFilter.BoxBlur(size)), np.float64) for im in (Image.composite(solid, Image.new("RGB", solid.size), mask), mask))
            fill = np.where(m[..., None] > 1, a / np.maximum(m[..., None], 1) * 255, np.asarray(solid))
            solid = Image.composite(solid, Image.fromarray(np.clip(fill, 0, 255).astype(np.uint8)), mask)
            mask = Image.fromarray(((m > 1) | (np.asarray(mask) > 0)).astype(np.uint8) * 255)
        return solid

    OUT.mkdir(parents=True, exist_ok=True)
    made = [layers(job, result) for job, result in zip(jobs, done)]
    shut, wide = made[0], made[1]
    change = np.abs(shut[0] - wide[0]).max(-1) + np.abs(shut[1][..., :3] - wide[1][..., :3]).max(-1) > 0.35
    rows = np.where(change.sum(1) > 3)[0]
    y0, y1 = max(0, rows.min() - 12) // 4 * 4, min(TALL, rows.max() + 13) // 4 * 4
    pack = {
        "color": lambda m: m[0], "normal": lambda m: np.dstack([m[1][..., 0] * 0.5 + 0.5, m[1][..., 1] * 0.5 + 0.5, m[1][..., 3]]),
        "light": lambda m: m[2][..., :3], "mask": lambda m: np.dstack([(m[3][..., 0] - 4) / 9, m[4][..., 0], m[2][..., 3]]),
    }
    for name, layer in pack.items():
        for mark, m, cut in (("", shut, slice(None)), ("-open", wide, slice(y0, y1))):
            data = layer(m)
            image = spread(data, m[4]) if name != "mask" else Image.fromarray((np.clip(data * np.where(np.arange(3) == 1, 1, 1), 0, 1) * 255).astype(np.uint8))
            Image.fromarray(np.asarray(image)[cut]).save(OUT / f"{name}{mark}.webp", quality=88 if name == "color" else 90, method=6)
    sheet = [Image.new("RGB", (CELL_W * 8, CELL_H * 2)) for _ in range(2)]
    alpha = Image.new("L", sheet[0].size)
    for k, m in enumerate(made[2:]):
        at = (k % 8 * CELL_W, k // 8 * CELL_H)
        sheet[0].paste(spread(m[0], m[4]), at)
        sheet[1].paste(spread(pack["normal"](m), m[4]), at)
        alpha.paste(Image.fromarray((m[4][..., 0] * 255).astype(np.uint8)), at)
    sheet[0].putalpha(alpha)
    sheet[0].save(OUT / "beasts.webp", quality=90, method=6, exact=True)
    sheet[1].save(OUT / "beasts-normal.webp", quality=90, method=6)
    (OUT / "info.json").write_text(json.dumps({"open": [y0 / TALL, y1 / TALL]}) + "\n")
    print("open mouths: rows", y0, y1, "| KB", {f.name: f.stat().st_size // 1024 for f in sorted(OUT.iterdir())})


if __name__ == "__main__":
    main()
