/* All GLSL (ES 3.00). */
(function (NM) {
'use strict';
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
precision highp samplerCube;
`;
const S = NM.shaders = { HEAD };

/* fullscreen triangle */
S.quadVS = `
out vec2 vUV;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/* ------------------------------------------------------------------ procedural material textures */
const NOISE = `
uint uhash(uvec2 p) { uint h = p.x * 374761393u + p.y * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u; return h ^ (h >> 16u); }
float h21(ivec2 p, ivec2 per, int sd) {
  ivec2 q = (p + per * 64) % per;
  uvec2 k = uvec2(q) + uvec2(uint(sd) * 131u + 7u, uint(sd) * 977u + 3u);
  return float(uhash(k) & 0xffffffu) / 16777215.0;
}
float vn(vec2 p, ivec2 per, int sd) {
  vec2 b = floor(p); ivec2 i = ivec2(b); vec2 f = p - b; f = f * f * (3.0 - 2.0 * f);
  float a = h21(i, per, sd), c = h21(i + ivec2(1, 0), per, sd), d = h21(i + ivec2(0, 1), per, sd), e = h21(i + ivec2(1, 1), per, sd);
  return mix(mix(a, c, f.x), mix(d, e, f.x), f.y);
}
float fbm(vec2 uv, ivec2 per, int oct, int sd) {
  float s = 0.0, a = 0.5, t = 0.0; ivec2 q = per;
  for (int i = 0; i < oct; i++) { s += a * vn(uv * vec2(q), q, sd + i); t += a; a *= 0.55; q *= 2; }
  return s / t;
}
vec3 worley(vec2 uv, ivec2 per, int sd) {
  vec2 p = uv * vec2(per); vec2 b = floor(p); ivec2 c = ivec2(b); vec2 f = p - b;
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 g = ivec2(x, y); ivec2 k = c + g;
    vec2 r = vec2(g) + vec2(h21(k, per, sd), h21(k, per, sd + 1)) - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h21(k, per, sd + 2); } else if (d < d2) { d2 = d; }
  }
  return vec3(sqrt(d1), sqrt(d2), id);
}
float sat(float x) { return clamp(x, 0.0, 1.0); }
`;
const TEXMAIN = `
in vec2 vUV;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
void main() {
  vec3 alb = vec3(0.8); float h = 0.5, ro = 0.5, ao = 1.0;
  mat(vUV, alb, h, ro, ao);
  o0 = vec4(sqrt(clamp(alb, vec3(0.0), vec3(1.0))), 1.0);
  float q = floor(clamp(h, 0.0, 1.0) * 65535.0); float hi = floor(q / 256.0);
  o1 = vec4(hi / 255.0, (q - hi * 256.0) / 255.0, sat(ro), sat(ao));
}`;
const SIG = 'void mat(vec2 uv, inout vec3 alb, inout float h, inout float ro, inout float ao) {\n';
/* each entry: [glsl body, normal strength = relief depth / tile size] */
const T = [
/* 0 smooth */ [`
  float n = fbm(uv, ivec2(8), 4, 3), f = fbm(uv, ivec2(90), 2, 13);
  alb = vec3(0.90 + 0.10 * n); h = 0.5 + 0.18 * (n - 0.5) + 0.05 * (f - 0.5); ro = 0.46 + 0.16 * (n - 0.5) + 0.06 * f;`, 0.0016],
/* 1 cast iron, soil */ [`
  float n = fbm(uv, ivec2(10), 4, 5), f = fbm(uv, ivec2(110), 3, 17); vec3 w = worley(uv, ivec2(60), 31);
  h = 0.35 + 0.3 * f + 0.25 * smoothstep(0.1, 0.6, w.x); alb = vec3(0.62 + 0.34 * n) * (0.8 + 0.3 * f);
  float rust = smoothstep(0.58, 0.74, n); alb = mix(alb, alb * vec3(1.0, 0.72, 0.52), rust); ro = 0.42 + 0.25 * f + 0.18 * rust;`, 0.006],
/* 2 brick */ [`
  vec2 N = vec2(8.0, 26.0); float r = floor(uv.y * N.y); float x = uv.x * N.x + 0.5 * mod(r, 2.0);
  vec2 f = vec2(fract(x), fract(uv.y * N.y)); ivec2 id = ivec2(int(mod(floor(x), N.x)), int(r));
  float r1 = h21(id, ivec2(8, 26), 3), r2 = h21(id, ivec2(8, 26), 4), r3 = h21(id, ivec2(8, 26), 5);
  float w1 = fbm(uv, ivec2(24), 3, 11), w2 = fbm(uv, ivec2(24), 3, 15);
  vec2 e = min(f, 1.0 - f) * vec2(0.25, 0.0769) + (vec2(w1, w2) - 0.5) * 0.008;
  float d = min(e.x, e.y); float m = smoothstep(0.0035, 0.0105, d);
  float n = fbm(uv, ivec2(64), 4, 21), big = fbm(uv, ivec2(5), 4, 31);
  h = mix(0.22 + 0.12 * n, 0.72 + 0.16 * (r1 - 0.5) + 0.24 * (n - 0.5) - 0.12 * smoothstep(0.62, 0.8, n), m);
  vec3 bc = mix(vec3(0.36, 0.135, 0.085), vec3(0.56, 0.255, 0.155), r1); bc = mix(bc, vec3(0.20, 0.11, 0.095), step(0.86, r2)); bc = mix(bc, vec3(0.62, 0.40, 0.27), step(0.93, r3));
  bc *= 0.68 + 0.62 * n; vec3 mo = vec3(0.34, 0.31, 0.27) * (0.65 + 0.6 * n);
  alb = mix(mo, bc, m) * (0.68 + 0.6 * big); ro = mix(0.62, 0.42 + 0.25 * n, m); ao = mix(0.55, 1.0, smoothstep(0.0, 0.016, d));`, 0.0060],
/* 3 plaster */ [`
  float a = fbm(uv, ivec2(4), 6, 3), b = fbm(uv, ivec2(48), 4, 13);
  vec2 w = uv + (vec2(fbm(uv, ivec2(8), 4, 40), fbm(uv, ivec2(8), 4, 50)) - 0.5) * 0.08;
  vec3 wr = worley(w, ivec2(5), 60); float cr = (1.0 - smoothstep(0.0, 0.028, wr.y - wr.x)) * smoothstep(0.50, 0.62, fbm(uv, ivec2(3), 3, 70));
  float p = smoothstep(0.615, 0.635, fbm(uv, ivec2(5), 5, 80));
  h = 0.62 + 0.30 * (a - 0.5) + 0.20 * (b - 0.5) - 0.30 * cr - 0.16 * p;
  alb = vec3(0.70 + 0.42 * a) * (0.90 + 0.2 * b); alb = mix(alb, alb * vec3(0.66, 0.62, 0.58), p); alb *= 1.0 - 0.55 * cr;
  float st = fbm(uv, ivec2(14, 2), 4, 90); alb *= 1.0 - 0.22 * smoothstep(0.52, 0.75, st); ro = 0.5 + 0.2 * (b - 0.5); ao = 1.0 - 0.4 * cr;`, 0.0035],
/* 4 wood, grain along u */ [`
  float wv = fbm(uv, ivec2(2, 6), 4, 5); vec2 q = vec2(uv.x, uv.y + wv * 0.07);
  float g = fbm(q, ivec2(3, 44), 4, 9), fib = fbm(q, ivec2(8, 250), 2, 19); float ring = 0.5 + 0.5 * sin(6.28318 * (uv.y * 9.0 + wv * 5.0));
  float t = sat(0.55 * g + 0.30 * ring + 0.25 * fib); float pore = smoothstep(0.66, 0.80, fib);
  alb = mix(vec3(0.50, 0.40, 0.33), vec3(1.0, 0.95, 0.88), t) * (1.0 - 0.35 * pore); h = 0.45 + 0.25 * (g - 0.5) + 0.35 * (fib - 0.5) - 0.2 * pore; ro = 0.58 - 0.18 * t + 0.15 * pore;`, 0.0022],
/* 5 woven cloth */ [`
  vec2 p = uv * 96.0; ivec2 c = ivec2(floor(p)); vec2 f = fract(p) - 0.5; float wx = cos(f.x * 3.14159), wy = cos(f.y * 3.14159);
  float over = float((c.x + c.y) & 1); float ha = mix(wx * (0.55 + 0.45 * wy), wy * (0.55 + 0.45 * wx), over);
  float n = fbm(uv, ivec2(5), 4, 3), slub = fbm(uv, ivec2(4, 96), 2, 23);
  h = 0.2 + 0.6 * ha; alb = vec3(0.60 + 0.38 * ha) * (0.86 + 0.26 * n) * (0.92 + 0.16 * slub); ro = 0.52 + 0.1 * (1.0 - ha); ao = 0.7 + 0.3 * ha;`, 0.0030],
/* 6 brushed steel, streaks along u */ [`
  float s = fbm(uv, ivec2(2, 420), 2, 3), s2 = fbm(uv, ivec2(5, 160), 2, 9), sm = fbm(uv, ivec2(5), 5, 17), sp = fbm(uv, ivec2(34), 3, 27);
  alb = vec3(0.84 + 0.16 * s) * (0.88 + 0.16 * sm); h = 0.5 + 0.34 * (s - 0.5) + 0.2 * (s2 - 0.5);
  ro = 0.34 + 0.42 * smoothstep(0.38, 0.72, sm) + 0.16 * (s - 0.5) + 0.2 * smoothstep(0.62, 0.72, sp);`, 0.0008],
/* 7 galvanised sheet */ [`
  vec3 w = worley(uv, ivec2(26), 3), w2 = worley(uv, ivec2(11), 13); float n = fbm(uv, ivec2(5), 5, 23), st = fbm(uv, ivec2(18, 2), 4, 33);
  alb = vec3(0.60 + 0.26 * w.z + 0.10 * w2.z); float r = smoothstep(0.60, 0.74, n); alb = mix(alb, vec3(0.46, 0.27, 0.16), r * 0.7); alb *= 1.0 - 0.2 * smoothstep(0.5, 0.75, st);
  h = 0.5 + 0.1 * (w.z - 0.5) + 0.25 * (n - 0.5); ro = 0.36 + 0.26 * w.z + 0.35 * r;`, 0.0018],
/* 8 chipped paint */ [`
  float n = fbm(uv, ivec2(7), 6, 3), g = fbm(uv, ivec2(3, 60), 3, 13), b = fbm(uv, ivec2(4), 4, 23); float p = smoothstep(0.655, 0.675, n + 0.06 * (g - 0.5)); float rim = smoothstep(0.625, 0.655, n + 0.06 * (g - 0.5)) - p;
  alb = vec3(0.80 + 0.20 * b) * (0.94 + 0.10 * g); alb = mix(alb, vec3(0.36, 0.29, 0.24) * (0.7 + 0.6 * g), p); alb += 0.10 * rim;
  h = 0.62 + 0.12 * (g - 0.5) + 0.10 * (b - 0.5) + 0.08 * rim - 0.26 * p; ro = mix(0.44 + 0.16 * b, 0.86, p); ao = 1.0 - 0.2 * p;`, 0.0022],
/* 9 glazed tile */ [`
  vec2 p = uv * 8.0; vec2 f = fract(p); ivec2 id = ivec2(floor(p)); float r1 = h21(id, ivec2(8), 3), r2 = h21(id, ivec2(8), 4), r3 = h21(id, ivec2(8), 5);
  vec2 e = min(f, 1.0 - f); float d = min(e.x, e.y); float m = smoothstep(0.018, 0.032, d); float pil = smoothstep(0.02, 0.12, d);
  float n = fbm(uv, ivec2(20), 4, 13), big = fbm(uv, ivec2(3), 4, 43); vec3 w = worley(uv, ivec2(70), 23); float cz = (1.0 - smoothstep(0.0, 0.06, w.y - w.x)) * step(0.55, r3);
  h = mix(0.25 + 0.1 * n, 0.55 + 0.16 * pil + 0.14 * dot(f - 0.5, vec2(r1, r2) - 0.5) + 0.05 * (n - 0.5), m);
  alb = mix(vec3(0.30, 0.27, 0.24) * (0.7 + 0.6 * n), vec3(0.68 + 0.30 * r1) * (0.90 + 0.2 * n), m); alb *= 1.0 - 0.28 * cz * m; alb *= 0.82 + 0.3 * big; ro = mix(1.0, 0.36 + 0.24 * smoothstep(0.5, 0.75, big), m); ao = mix(0.6, 1.0, m);`, 0.0075],
/* 10 concrete */ [`
  float a = fbm(uv, ivec2(4), 6, 3), b = fbm(uv, ivec2(70), 3, 13); vec3 w = worley(uv, ivec2(36), 23); float hole = (1.0 - smoothstep(0.10, 0.18, w.x)) * step(0.72, w.z);
  h = 0.6 + 0.25 * (a - 0.5) + 0.22 * (b - 0.5) - 0.4 * hole; alb = vec3(0.64 + 0.44 * a) * (0.86 + 0.28 * b) * (1.0 - 0.4 * hole); ro = 0.52 + 0.14 * (b - 0.5); ao = 1.0 - 0.5 * hole;`, 0.0030],
/* 11 citrus peel */ [`
  vec3 w = worley(uv, ivec2(26), 3); float n = fbm(uv, ivec2(4), 4, 13); float dm = 1.0 - smoothstep(0.05, 0.42, w.x);
  h = 0.65 - 0.4 * dm + 0.1 * n; alb = vec3(0.88 + 0.12 * n) * (1.0 - 0.10 * dm); ro = 0.44 + 0.12 * dm;`, 0.010],
/* 12 leaf, one leaf per tile, midrib along v */ [`
  float x = abs(uv.x - 0.5), y = uv.y; float rib = 1.0 - smoothstep(0.004, 0.030 - 0.018 * y, x);
  float sv = abs(fract((y - x * 0.8) * 7.0) - 0.5) * 2.0; float vein = smoothstep(0.88, 0.99, sv) * (1.0 - 0.6 * smoothstep(0.25, 0.5, x));
  vec3 w = worley(uv, ivec2(24), 3); float net = 1.0 - smoothstep(0.0, 0.10, w.y - w.x); float n = fbm(uv, ivec2(5), 4, 13); float v = max(rib, vein * 0.8);
  alb = mix(vec3(0.62, 0.74, 0.58) * (0.8 + 0.4 * n), vec3(0.98, 1.0, 0.84), v * 0.75); alb *= 0.93 + 0.12 * net; h = 0.4 + 0.4 * v + 0.10 * net + 0.2 * (n - 0.5); ro = 0.46 + 0.12 * n;`, 0.010],
/* 13 bamboo weave */ [`
  vec2 p = uv * 10.0; ivec2 c = ivec2(floor(p)); vec2 f = fract(p) - 0.5; float over = float((c.x + c.y) & 1); vec2 g = mix(f, f.yx, over);
  float ed = 1.0 - smoothstep(0.40, 0.48, abs(g.y)); float bow = cos(g.x * 3.0); float fa = fbm(uv, ivec2(6, 200), 2, 3), fb2 = fbm(uv, ivec2(200, 6), 2, 9); float fi = mix(fa, fb2, over); float r = h21(c, ivec2(10), 5);
  h = (0.25 + 0.55 * bow) * ed + 0.08 * (fi - 0.5); alb = vec3(0.70 + 0.26 * r) * (0.80 + 0.35 * fi) * mix(0.35, 1.0, ed) * (0.75 + 0.25 * bow); ro = 0.5 + 0.1 * fi; ao = mix(0.5, 1.0, ed);`, 0.010],
/* 14 paper */ [`
  float n = fbm(uv, ivec2(6), 4, 3), f1 = abs(fbm(uv, ivec2(12, 5), 4, 13) - 0.5), f2 = abs(fbm(uv, ivec2(5, 14), 4, 23) - 0.5);
  float fb1 = 1.0 - smoothstep(0.0, 0.012, min(f1, f2)); alb = vec3(0.86 + 0.14 * n) * (1.0 - 0.10 * fb1); h = 0.5 + 0.2 * (n - 0.5) + 0.12 * fb1; ro = 0.52;`, 0.003],
/* 15 straw, kraft, fibre */ [`
  float a = fbm(uv, ivec2(4, 90), 3, 3), b = fbm(uv + a * 0.02, ivec2(12, 160), 2, 13), n = fbm(uv, ivec2(5), 4, 23);
  alb = vec3(0.60 + 0.30 * a + 0.24 * b) * (0.84 + 0.3 * n); h = 0.3 + 0.45 * a + 0.3 * (b - 0.5); ro = 0.54; ao = 0.75 + 0.25 * a;`, 0.0040]
];
S.materials = T.map(t => ({ fs: NOISE + SIG + t[0] + '\n}\n' + TEXMAIN, k: t[1] }));

/* large paving stones: ao channel carries height for the water line */
S.paving = { k: 0.0085, fs: NOISE + SIG + `
  float R = 12.0, C = 6.0; float ry = uv.y * R; float r = floor(ry); float off = h21(ivec2(3, int(r)), ivec2(12), 5);
  float x = uv.x * C + off; ivec2 id = ivec2(int(mod(floor(x), C)), int(r)); vec2 f = vec2(fract(x), fract(ry)); vec2 sz = vec2(0.5, 0.25);
  float sp = h21(id, ivec2(6, 12), 9), sub = 0.0; if (sp > 0.52) { sz.x = 0.25; sub = floor(f.x * 2.0); f.x = fract(f.x * 2.0); }
  ivec2 k = ivec2(id.x * 2 + int(sub), id.y); ivec2 kp = ivec2(12, 12);
  float r1 = h21(k, kp, 13), r2 = h21(k, kp, 14), r3 = h21(k, kp, 15), r4 = h21(k, kp, 16);
  float w1 = fbm(uv, ivec2(40), 3, 21), w2 = fbm(uv, ivec2(40), 3, 25);
  vec2 e = min(f, 1.0 - f) * sz + (vec2(w1, w2) - 0.5) * 0.012; vec2 cn = max(vec2(0.030) - e, vec2(0.0)); float d = min(min(e.x, e.y), 0.030 - length(cn));
  float prof = smoothstep(0.003, 0.021, d); float und = fbm(uv, ivec2(18), 4, 31), n = fbm(uv, ivec2(120), 4, 41), gr = fbm(uv, ivec2(420), 2, 51); vec3 w = worley(uv, ivec2(90), 61); float pit = (1.0 - smoothstep(0.08, 0.26, w.x)) * step(0.66, w.z);
  float tilt = dot(f - 0.5, vec2(r3, r4) - 0.5) * 0.20;
  h = mix(0.06 + 0.12 * n, 0.66 + 0.18 * (r2 - 0.5) + tilt + 0.26 * (und - 0.5) + 0.08 * (n - 0.5) - 0.12 * pit, prof);
  vec3 st = mix(vec3(0.225, 0.215, 0.205), vec3(0.40, 0.375, 0.34), r1); st = mix(st, vec3(0.24, 0.27, 0.30), step(0.78, r3)); st = mix(st, vec3(0.38, 0.30, 0.25), step(0.88, r4));
  st *= (0.66 + 0.66 * und) * (0.78 + 0.44 * gr); st *= 1.0 - 0.35 * pit; st = mix(st, st * 1.35, smoothstep(0.60, 0.72, gr) * 0.6);
  vec3 jt = mix(vec3(0.075, 0.068, 0.06), vec3(0.07, 0.088, 0.04), smoothstep(0.45, 0.65, fbm(uv, ivec2(8), 3, 71))) * (0.6 + 0.8 * n);
  alb = mix(jt, st, prof); ro = 0.5 + 0.36 * (und - 0.5) + 0.22 * (n - 0.5) + 0.15 * (1.0 - prof); ao = h;
}
` + TEXMAIN };

/* second pass: height -> tangent-space normal */
S.normalFS = `
uniform sampler2D uT0; uniform float uK; uniform int uN;
out vec4 o0;
float hh(ivec2 p) { vec4 t = texelFetch(uT0, (p + ivec2(uN)) % ivec2(uN), 0); return (floor(t.r * 255.0 + 0.5) * 256.0 + floor(t.g * 255.0 + 0.5)) / 65535.0; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 t = texelFetch(uT0, p, 0);
  float gx = hh(p + ivec2(1, 0)) - hh(p - ivec2(1, 0)), gy = hh(p + ivec2(0, 1)) - hh(p - ivec2(0, 1));
  vec3 n = normalize(vec3(-gx * uK, -gy * uK, 1.0));
  o0 = vec4(n.xy * 0.5 + 0.5, t.b, t.a);
}`;

/* ------------------------------------------------------------------ light bake, one texel per vertex */
S.depthVS = `
layout(location = 0) in vec3 aPos;
layout(location = 6) in vec4 aMis;
uniform mat4 uVP;
void main() {
  float f = aMis.w * 255.0;
  if (f > 0.5 && f < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  else gl_Position = uVP * vec4(aPos, 1.0);
}`;
S.depthFS = `
void main() { }`;
S.bakeVS = `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aNrm;
layout(location = 6) in vec4 aMis;
uniform ivec2 uLS;
out vec3 vP; out vec3 vN; out float vTr;
void main() {
  int x = gl_VertexID % uLS.x; int y = gl_VertexID / uLS.x;
  gl_Position = vec4((vec2(float(x), float(y)) + 0.5) / vec2(uLS) * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
  vP = aPos; vN = aNrm.xyz; vTr = aMis.z;
}`;
S.bakeFS = `
in vec3 vP; in vec3 vN; in float vTr;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform samplerCube uSh; uniform vec3 uLP; uniform vec3 uLC; uniform float uLR; uniform vec2 uNF;
float major(vec3 d) { vec3 a = abs(d); return max(a.x, max(a.y, a.z)); }
float depthAt(vec3 d) { float s = textureLod(uSh, d, 0.0).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - s * (uNF.y - uNF.x)); }
vec2 vogel(int i, float n) { float r = sqrt((float(i) + 0.5) / n), a = float(i) * 2.399963; return vec2(cos(a), sin(a)) * r; }
/* samples spread across the receiving surface itself, so flat surfaces never shadow themselves */
float shadow(vec3 q, vec3 n) {
  vec3 d = q - uLP; float len = length(d); vec3 up = abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 a = normalize(cross(up, n)), b = cross(n, a); float bias = 0.014 + 0.005 * len;
  float bs = 0.0, bn = 0.0; float sr = min(uLR * 1.6 + 0.01, 0.35 * len);
  for (int i = 0; i < 12; i++) { vec2 o = vogel(i, 12.0) * sr; vec3 e = d + a * o.x + b * o.y; float z = depthAt(e); if (z < major(e) - bias) { bs += z; bn += 1.0; } }
  if (bn < 0.5) return 1.0;
  float zb = bs / bn, zr = major(d); float pr = clamp(uLR * (zr - zb) / max(zb, 0.03), 0.012, 0.4 * len);
  float v = 0.0; for (int i = 0; i < 28; i++) { vec2 o = vogel(i, 28.0) * pr; vec3 e = d + a * o.x + b * o.y; v += depthAt(e) < major(e) - bias ? 0.0 : 1.0; }
  return v / 28.0;
}
void main() {
  o0 = vec4(0.0); o1 = vec4(0.0);
  vec3 n = normalize(vN); vec3 l = uLP - vP; float d2 = dot(l, l); float d = sqrt(d2); l /= max(d, 1e-4);
  float lum = dot(uLC, vec3(0.3, 0.59, 0.11)); float nl = dot(n, l); float front = max(nl, 0.0), back = max(-nl, 0.0) * vTr;
  float att = 1.0 / (d2 + uLR * uLR + 0.004);
  if (lum * att < 0.0012 || front + back < 0.002) return;
  float s = nl >= 0.0 ? 1.0 : -1.0; float vis = shadow(vP + n * s * 0.016, n);
  vec3 E = uLC * att * vis * (front + back);
  float w = dot(E, vec3(0.3, 0.59, 0.11));
  o0 = vec4(E, 0.0); o1 = vec4(l * s * w, w);
  if (s < 0.0) o1 = vec4(n * w * 0.3, w);
}`;
S.aoFS = `
in vec3 vP; in vec3 vN; in float vTr;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform sampler2D uT0; uniform mat4 uLVP; uniform vec3 uDir; uniform float uW; uniform float uTx;
void main() {
  o0 = vec4(0.0); o1 = vec4(0.0);
  vec3 n = normalize(vN); float c = dot(n, uDir); if (c <= 0.0) return;
  vec4 p = uLVP * vec4(vP + n * 0.02 + uDir * 0.01, 1.0); vec3 q = p.xyz * 0.5 + 0.5; float z = q.z - 0.0004; float v = 0.0;
  v += textureLod(uT0, q.xy + vec2(-uTx, -uTx), 0.0).r < z ? 0.0 : 0.25;
  v += textureLod(uT0, q.xy + vec2(uTx, -uTx), 0.0).r < z ? 0.0 : 0.25;
  v += textureLod(uT0, q.xy + vec2(-uTx, uTx), 0.0).r < z ? 0.0 : 0.25;
  v += textureLod(uT0, q.xy + vec2(uTx, uTx), 0.0).r < z ? 0.0 : 0.25;
  o0 = vec4(0.0, 0.0, 0.0, c * uW * mix(0.22, 1.0, v));
}`;

/* ------------------------------------------------------------------ scene */
S.sceneVS = `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aNrm;
layout(location = 2) in vec4 aTan;
layout(location = 3) in vec2 aUV;
layout(location = 4) in vec4 aCol;
layout(location = 5) in vec4 aMat;
layout(location = 6) in vec4 aMis;
uniform mat4 uVP; uniform float uTime; uniform sampler2D uLA; uniform sampler2D uLB; uniform int uLW;
out vec3 vPos; out vec3 vNrm; out vec4 vTan; out vec4 vUVL; out vec4 vCM; out vec4 vLit; out vec4 vDir; out vec2 vMis;
void main() {
  vec3 p = aPos;
  if (aMis.x > 0.0) {
    float a = uTime * 1.15 + p.x * 0.8 + p.z * 0.6, b = uTime * 0.83 + p.z * 0.9 + 1.7;
    p.x += aMis.x * 0.040 * (sin(a) + 0.35 * sin(a * 2.3 + p.y)); p.z += aMis.x * 0.040 * (sin(b) + 0.35 * sin(b * 2.1 + p.y));
  }
  vPos = p; vNrm = aNrm.xyz; vTan = aTan;
  vUVL = vec4(aUV, aMat.x * 255.0, aMat.y);
#ifdef GROUND
  vCM = vec4(aCol.rgb, aMat.z);
#else
  vCM = vec4(aCol.rgb * aCol.rgb, aMat.z);
#endif
  ivec2 t = ivec2(gl_VertexID % uLW, gl_VertexID / uLW);
  vLit = texelFetch(uLA, t, 0); vec4 d = texelFetch(uLB, t, 0);
  vDir = vec4(d.xyz / max(d.w, 0.0001), aMat.w * aMat.w * 24.0);
  vMis = vec2(aMis.y * 255.0, aMis.w * 255.0);
  gl_Position = uVP * vec4(p, 1.0);
}`;
const FSIN = `
in vec3 vPos; in vec3 vNrm; in vec4 vTan; in vec4 vUVL; in vec4 vCM; in vec4 vLit; in vec4 vDir; in vec2 vMis;
layout(location = 0) out vec4 outC;
uniform sampler2DArray uAlb; uniform sampler2DArray uNrm; uniform sampler2D uAtlas; uniform samplerCube uCube;
uniform vec3 uCam; uniform vec3 uAmbC; uniform float uExp;
const float AMB_LOD = 4.6;
vec3 ambient(vec3 n) { return textureLod(uCube, n, AMB_LOD).rgb + uAmbC; }
`;
/* reflection and probe views: diffuse + emission only */
S.liteFS = FSIN + `
void main() {
  vec3 alb;
#ifdef GROUND
  alb = vec3(0.075);
#else
  vec2 dx = dFdx(vUVL.xy), dy = dFdy(vUVL.xy);
  if (vMis.x > 0.5) { vec3 t = textureGrad(uAtlas, vUVL.xy, dx, dy).rgb; alb = t * t * vCM.rgb; }
  else { vec3 t = textureGrad(uAlb, vec3(vUVL.xy, floor(vUVL.z + 0.5)), dx, dy).rgb; alb = t * t * vCM.rgb; }
#endif
  vec3 n = normalize(vNrm);
  vec3 c = alb * (vLit.rgb + ambient(n) * vLit.a) + alb * vDir.w;
  outC = vec4(min(c, vec3(24.0)), 1.0);
}`;
/* plain version for screen output, used only if a driver rejects the full surface shader */
S.simpleFS = S.liteFS.replace('outC = vec4(min(c, vec3(24.0)), 1.0);', 'c = clamp(c * uExp, vec3(0.0), vec3(60.0)); outC = vec4(c / (1.0 + max(c.r, max(c.g, c.b))), 1.0);');
const PBR = `
uniform vec3 uFogC; uniform float uTime;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 finish(vec3 c, float dist) {
  c = mix(c, uFogC, 1.0 - exp(-dist * 0.0085)); c = clamp(c * uExp, vec3(0.0), vec3(60.0));
  c *= 1.0 + (ign(gl_FragCoord.xy) - 0.5) * 0.018; float m = max(c.r, max(c.g, c.b)); return c / (1.0 + m);
}
float specD(float nh, float lh, float ro) { float a = max(ro * ro, 0.012); float a2 = a * a; float d = nh * nh * (a2 - 1.0) + 1.0; return min(a2 / (d * d) * 0.25 / (max(lh * lh, 0.1) * (ro + 0.5)), 24.0); }
vec2 envBRDF(float ro, float nv) { vec4 r = ro * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
`;
S.mainFS = FSIN + PBR + `
uniform vec3 uPP; uniform vec3 uPLo; uniform vec3 uPHi;
void main() {
  vec3 V = uCam - vPos; float dist = length(V); V /= dist;
  vec3 Ng = normalize(vNrm); float layer = floor(vUVL.z + 0.5);
  vec2 dx = dFdx(vUVL.xy), dy = dFdy(vUVL.xy);
  float k = vMis.x > 0.5 ? vMis.x : 1.0;
  vec3 dc = vec3(vUVL.xy * k, layer);
  vec3 ta = textureGrad(uAlb, dc, dx * k, dy * k).rgb; vec4 tn = textureGrad(uNrm, dc, dx * k, dy * k);
  vec3 alb = ta * ta * vCM.rgb;
  if (vMis.x > 0.5) { vec3 at = textureGrad(uAtlas, vUVL.xy, dx, dy).rgb; alb *= at * at * 1.12; }
  vec3 T = normalize(vTan.xyz - Ng * dot(vTan.xyz, Ng) + vec3(1e-5, 0.0, 0.0)); vec3 B = cross(Ng, T) * (vTan.w < 0.0 ? -1.0 : 1.0);
  vec2 nx = tn.xy * 2.0 - 1.0;
  vec3 N = normalize(Ng + T * nx.x + B * nx.y);
  vec3 dn = fwidth(N); float ro = clamp(vUVL.w * (0.5 + tn.z), 0.045, 1.0); ro = min(1.0, sqrt(ro * ro + min(0.12, 0.35 * dot(dn, dn))));
  float metal = vCM.a;
  float kd = clamp(length(vDir.xyz), 0.0, 1.0); vec3 L = vDir.xyz / max(length(vDir.xyz), 0.001);
  float gl0 = max(dot(Ng, L), 0.0), nl = max(dot(N, L), 0.0);
  float ratio = mix(1.0, clamp(nl / max(gl0, 0.22), 0.0, 1.7), kd * 0.9);
  float ao = clamp(vLit.a, 0.0, 1.15) * tn.w;
  vec3 E = vLit.rgb * ratio * (0.4 + 0.6 * tn.w) + ambient(N) * ao;
  vec3 F0 = mix(vec3(0.04), alb, metal);
  float nv = clamp(dot(N, V), 0.02, 1.0);
  vec3 R = reflect(-V, N) + vec3(1e-5);
  vec3 ta1 = (uPHi - vPos) / R, tb1 = (uPLo - vPos) / R; vec3 tm = max(ta1, tb1); float td = max(min(tm.x, min(tm.y, tm.z)), 0.15);
  vec3 Rc = vPos + R * td - uPP;
  float lod = clamp(ro * (1.75 - 0.75 * ro) * 5.6, 0.0, 6.0);
  vec3 env = textureLod(uCube, Rc, lod).rgb;
  vec2 ab = envBRDF(ro, nv); float so = clamp(vLit.a * 1.1, 0.0, 1.0) * tn.w;
  vec3 spec = env * (F0 * ab.x + ab.y) * mix(so * so, so, metal);
  vec3 H = normalize(V + L + vec3(1e-5));
  float sd = specD(max(dot(N, H), 0.0), max(dot(L, H), 0.0), max(ro, 0.16)) * kd * nl / max(gl0, 0.3);
  spec += vLit.rgb * min(sd, 8.0) * F0;
  float face = 0.62 + 0.38 * pow(clamp(dot(Ng, V), 0.0, 1.0), 0.8);
  vec3 c = alb * (1.0 - metal) * E + spec + alb * vDir.w * face;
  outC = vec4(finish(c, dist), 1.0);
}`;
S.groundFS = FSIN + PBR + `
uniform sampler2D uGA; uniform sampler2D uGN; uniform sampler2D uRefl; uniform vec2 uInvView; uniform vec3 uRight; uniform vec3 uUpv; uniform vec4 uDrip[16]; uniform float uReflLod;
void main() {
  vec3 V = uCam - vPos; float dist = length(V); V /= dist;
  vec3 ta = texture(uGA, vUVL.xy).rgb; vec4 tn = texture(uGN, vUVL.xy);
  float h = tn.w, lvl = vCM.r, wet = vCM.g, dirt = vCM.b;
  float pud = smoothstep(0.0, 0.085, lvl - h); float edge = smoothstep(-0.16, 0.0, lvl - h);
  float w = clamp(max(wet, edge), 0.0, 1.0);
  vec3 alb = ta * ta; alb *= mix(1.18, 0.50, w); alb *= 1.0 - 0.38 * dirt * dirt; alb = mix(alb, alb * vec3(0.80, 1.02, 0.62), 0.55 * smoothstep(0.62, 0.95, dirt));
  alb *= mix(1.0, 0.62, pud);
  vec2 nx = (tn.xy * 2.0 - 1.0) * mix(1.05, 0.78, w); vec3 Ns = normalize(vec3(nx.x, 1.0, nx.y));
  vec2 rp = vec2(sin(vPos.x * 7.0 + uTime * 0.9) + sin(vPos.z * 9.0 - uTime * 0.7), sin(vPos.z * 8.0 + uTime * 0.8) + sin(vPos.x * 6.0 + vPos.z * 5.0 - uTime)) * 0.0016;
  if (pud > 0.02 && dist < 9.0) {
    for (int i = 0; i < 16; i++) {
      vec2 e = vPos.xz - uDrip[i].xz; float r = length(e); if (r > 0.6) continue;
      float q = (fract(uTime * 0.42 + uDrip[i].w) - 0.27) / 0.73; if (q < 0.0) continue;
      float a = r - q * 0.5; rp += e / max(r, 0.01) * cos(a * 85.0) * exp(-abs(a) * 24.0) * (1.0 - q) * 0.13;
    }
  }
  vec3 Nw = normalize(vec3(rp.x, 1.0, rp.y)); vec3 N = normalize(mix(Ns, Nw, pud));
  float ro = clamp(mix(0.86, 0.30, w) + (tn.z - 0.5) * 0.42, 0.14, 1.0); ro = mix(ro, 0.03, pud);
  float kd = clamp(length(vDir.xyz), 0.0, 1.0); vec3 L = vDir.xyz / max(length(vDir.xyz), 0.001);
  float gl0 = max(L.y, 0.0), nl = max(dot(N, L), 0.0); float ratio = mix(1.0, clamp(nl / max(gl0, 0.22), 0.0, 1.7), kd * 0.9);
  float cav = mix(0.55 + 0.45 * smoothstep(0.1, 0.6, h), 1.0, pud);
  vec3 E = vLit.rgb * ratio * cav + ambient(N) * vLit.a * cav;
  float nv = clamp(dot(N, V), 0.02, 1.0); float f5 = pow(1.0 - nv, 5.0); float F = 0.024 + (max(1.0 - ro, 0.024) - 0.024) * f5; F *= mix(0.35, 1.0, w);
  vec3 dn = N - vec3(0.0, 1.0, 0.0); vec2 off = vec2(dot(dn, uRight), dot(dn, uUpv)) * vec2(0.20, 0.34);
  vec2 uv = gl_FragCoord.xy * uInvView + clamp(off, vec2(-0.09), vec2(0.09)); vec3 refl;
  if (ro < 0.075) { refl = textureLod(uRefl, clamp(uv, vec2(0.003), vec2(0.997)), ro * 6.0).rgb; }
  else {
    float lod = min(ro * 10.5, uReflLod); float st = ro * 0.075; float jt = ign(gl_FragCoord.xy) - 0.5; refl = vec3(0.0);
    for (int i = -2; i <= 2; i++) { vec2 u2 = uv + vec2(0.0, (float(i) + jt * 0.8) * st); refl += textureLod(uRefl, clamp(u2, vec2(0.004), vec2(0.996)), lod).rgb; }
    refl *= 0.2;
  }
  vec3 H = normalize(V + L + vec3(1e-5)); float sd = specD(max(dot(N, H), 0.0), max(dot(L, H), 0.0), max(ro, 0.17)) * kd * nl / max(gl0, 0.3);
  vec3 c = alb * E + refl * F + vLit.rgb * min(sd, 8.0) * 0.032 * w;
  outC = vec4(finish(c, dist), 1.0);
}`;

/* ------------------------------------------------------------------ steam, drips */
S.steamVS = `
uniform mat4 uVP; uniform float uTime; uniform vec4 uSrc[12]; uniform vec3 uRight; uniform vec3 uUpv; uniform vec3 uCam;
out vec2 vC; out float vA; out float vS;
void main() {
  int q = gl_VertexID / 6; int c = gl_VertexID % 6; int s = q / 7; int k = q % 7; vec4 src = uSrc[s];
  float fk = float(k), fs = float(s); float cyc = uTime * 0.17 + fk / 7.0 + fs * 0.37; float ph = fract(cyc);
  vec2 cr = vec2((c == 1 || c == 2 || c == 4) ? 1.0 : -1.0, (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0);
  float size = mix(0.07, 0.36, ph) * (0.55 + 0.45 * src.w); vec3 p = src.xyz;
  p.y += ph * (0.55 + 0.75 * src.w); p.x += sin(cyc * 2.1 + fk * 1.7) * 0.13 * ph + 0.10 * ph * ph; p.z += cos(cyc * 1.7 + fk * 2.3) * 0.10 * ph;
  p += (uRight * cr.x + uUpv * cr.y) * size;
  vC = cr; vS = fk * 1.7 + fs * 3.1 + floor(cyc) * 0.7;
  float fade = smoothstep(0.35, 1.3, length(uCam - src.xyz));
  vA = src.w * smoothstep(0.0, 0.15, ph) * (1.0 - ph) * (1.0 - ph) * 0.30 * fade;
  gl_Position = uVP * vec4(p, 1.0);
}`;
S.steamFS = `
in vec2 vC; in float vA; in float vS; layout(location = 0) out vec4 outC; uniform float uExp; uniform float uTime; uniform sampler2DArray uAlb;
void main() {
  float r = length(vC); float a = 1.0 - smoothstep(0.15, 1.0, r); if (a <= 0.0) discard;
  float n = texture(uAlb, vec3(vC * 0.13 + vec2(vS * 0.31, vS * 0.17 - uTime * 0.02), 3.0)).r; a *= smoothstep(0.55, 1.0, n) * 1.4;
  vec3 c = vec3(0.34, 0.26, 0.19) * uExp; float m = max(c.r, max(c.g, c.b)); outC = vec4(c / (1.0 + m), clamp(a * vA, 0.0, 1.0));
}`;
S.dripVS = `
uniform mat4 uVP; uniform float uTime; uniform vec4 uDrip[16]; uniform vec3 uRight;
out vec2 vC; out float vA;
void main() {
  int q = gl_VertexID / 6; int c = gl_VertexID % 6; vec4 d = uDrip[q]; vec2 cr = vec2((c == 1 || c == 2 || c == 4) ? 1.0 : -1.0, (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0);
  float t = fract(uTime * 0.42 + d.w) / 0.42; float y = d.y - 4.9 * t * t; float v = 9.8 * t; vA = y > 0.0 ? 0.55 : 0.0;
  vec3 p = vec3(d.x, max(y, 0.0), d.z) + uRight * cr.x * 0.0035; p.y += cr.y * (0.006 + v * 0.006); vC = cr; gl_Position = uVP * vec4(p, 1.0);
}`;
S.dripFS = `
in vec2 vC; in float vA; layout(location = 0) out vec4 outC; uniform float uExp;
void main() { float a = (1.0 - vC.x * vC.x) * (1.0 - vC.y * vC.y) * vA; if (a <= 0.003) discard; vec3 c = vec3(0.62, 0.52, 0.40) * uExp; float m = max(c.r, max(c.g, c.b)); outC = vec4(c / (1.0 + m), a); }`;

/* ------------------------------------------------------------------ post */
S.downFS = `
in vec2 vUV; layout(location = 0) out vec4 outC; uniform sampler2D uT0; uniform vec2 uTexel; uniform vec2 uScale; uniform float uFirst;
vec3 tap(vec2 o) {
  vec3 c = texture(uT0, min(vUV * uScale + o * uTexel, uScale - 0.5 * uTexel)).rgb; if (uFirst < 0.5) return c;
  float m = max(c.r, max(c.g, c.b)); c /= max(1.0 - m, 0.017); float l = max(c.r, max(c.g, c.b)); c *= max(l - 0.7, 0.0) / max(l, 0.001); return min(c, vec3(18.0));
}
void main() { vec3 s = tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)); outC = vec4(s * 0.25, 1.0); }`;
S.upFS = `
in vec2 vUV; layout(location = 0) out vec4 outC; uniform sampler2D uT0; uniform vec2 uTexel; uniform float uGain;
void main() {
  vec3 s = texture(uT0, vUV).rgb * 4.0; vec2 t = uTexel;
  s += (texture(uT0, vUV + vec2(t.x, 0.0)).rgb + texture(uT0, vUV - vec2(t.x, 0.0)).rgb + texture(uT0, vUV + vec2(0.0, t.y)).rgb + texture(uT0, vUV - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(uT0, vUV + t).rgb + texture(uT0, vUV - t).rgb + texture(uT0, vUV + vec2(t.x, -t.y)).rgb + texture(uT0, vUV + vec2(-t.x, t.y)).rgb;
  outC = vec4(s / 16.0 * uGain, 1.0);
}`;
S.finalFS = `
in vec2 vUV; layout(location = 0) out vec4 outC; uniform sampler2D uT0; uniform sampler2D uT1; uniform vec2 uScale; uniform vec2 uTexel; uniform float uBloom; uniform float uTime;
void main() {
  vec3 e = texture(uT0, min(vUV * uScale, uScale - 0.5 * uTexel)).rgb; float m = max(e.r, max(e.g, e.b)); vec3 c = e / max(1.0 - m, 0.017);
  c += texture(uT1, vUV).rgb * uBloom;
  vec2 q = vUV - 0.5; c *= 1.0 - 0.42 * dot(q, q);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.05); c += vec3(0.0018, 0.0024, 0.0042) * (1.0 - l);
  c = pow(clamp(c, vec3(0.0), vec3(1.0)), vec3(1.0 / 2.2));
  float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(0.06711056, 0.00583715)))) - 0.5; outC = vec4(c + d / 255.0, 1.0);
}`;
})(globalThis.NM);
