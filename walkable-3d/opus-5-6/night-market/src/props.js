/* Materials, sign-atlas layout and reusable props */
(function (NM) {
'use strict';
const L = NM.L = { SM: 0, IRON: 1, BRICK: 2, PLAS: 3, WOOD: 4, CLOTH: 5, BRUSH: 6, GALV: 7, CHIP: 8, TILE: 9, CONC: 10, PEEL: 11, LEAF: 12, WICK: 13, PAPER: 14, FIBR: 15 };
/* texture repeats per metre for each layer */
const SC = [2, 2, 0.5, 0.4, 1, 5, 1.2, 1, 1, 1, 0.5, 12, 5, 4, 3, 4];
const M = NM.M = (l, c, r, m, o) => Object.assign({ l, c, r, m: m || 0, e: 0, s: SC[l], sw: 0, at: 0, tr: 0, f: 0 }, o || {});

/* sign atlas, 2048 x 2048, regions in pixels: x, y, w, h */
const A = NM.atlas = {
  noodle: [0, 0, 1024, 256], clay: [1024, 0, 1024, 256],
  produce: [0, 256, 1024, 192], bun: [1024, 256, 1024, 192],
  noren0: [0, 448, 256, 384], noren1: [256, 448, 256, 384], noren2: [512, 448, 256, 384], noren3: [768, 448, 256, 384],
  poster0: [1024, 448, 256, 384], poster1: [1280, 448, 256, 384], poster2: [1536, 448, 256, 384], poster3: [1792, 448, 256, 384],
  win0: [0, 832, 256, 384], win1: [256, 832, 256, 384], win2: [512, 832, 256, 384], win3: [768, 832, 256, 384],
  menu0: [1024, 832, 384, 384], menu1: [1408, 832, 384, 384], arrow: [1792, 832, 256, 128], warn: [1792, 960, 128, 128], num: [1920, 960, 128, 128], stencil: [1792, 1088, 256, 128],
  lan0: [0, 1216, 512, 256], lan1: [512, 1216, 512, 256], lan2: [1024, 1216, 512, 256], tea: [1536, 1216, 512, 256],
  banner: [0, 1696, 1024, 176], court: [0, 1872, 1024, 176], mural: [1024, 1696, 512, 352], scroll: [1536, 1696, 256, 352], cloth: [1792, 1696, 256, 352]
};
for (let i = 0; i < 16; i++) { A['tag' + i] = [i * 128, 1472, 128, 96]; A['lab' + i] = [i * 128, 1568, 128, 128]; }
const AT = NM.AT = (name) => { const r = A[name]; return (s, t) => [(r[0] + 2 + s * (r[2] - 4)) / 2048, (r[1] + 2 + (1 - t) * (r[3] - 4)) / 2048]; };

const WARM = [1, 0.56, 0.23], BULB = [1, 0.66, 0.34];
const mats = NM.mats = {
  steel: M(L.BRUSH, [208, 210, 212], 0.34, 1), dsteel: M(L.BRUSH, [140, 142, 146], 0.42, 1), galv: M(L.GALV, [176, 182, 186], 0.5, 0.9), zinc: M(L.GALV, [120, 126, 130], 0.55, 0.8),
  iron: M(L.IRON, [46, 46, 48], 0.55, 0.5), black: M(L.SM, [26, 25, 26], 0.4), brass: M(L.BRUSH, [214, 166, 88], 0.32, 1), copper: M(L.BRUSH, [204, 120, 78], 0.3, 1),
  oak: M(L.WOOD, [182, 134, 88], 0.6), pine: M(L.WOOD, [205, 164, 112], 0.65), dark: M(L.WOOD, [98, 62, 40], 0.5), grey: M(L.WOOD, [136, 122, 106], 0.72), cord: M(L.FIBR, [40, 36, 34], 0.8),
  rope: M(L.FIBR, [170, 138, 92], 0.9), straw: M(L.FIBR, [206, 172, 104], 0.9), bamboo: M(L.WICK, [212, 172, 112], 0.6), rubber: M(L.IRON, [30, 30, 32], 0.75), white: M(L.SM, [232, 226, 212], 0.14), leaf: M(L.LEAF, [92, 142, 62], 0.42, 0, { tr: 0.4 })
};

class Kit {
  constructor(g) { this.g = g; this.lights = []; this.solids = []; this.steam = []; this.drips = []; this.R = NM.rng(77); }
  light(x, y, z, c, I, r) { const p = this.g.world(x, y, z); I *= 1.8; this.lights.push({ p, c: [c[0] * I, c[1] * I, c[2] * I], r }); }
  solid(x, z, hx, hz) { const g = this.g, p = g.world(x, 0, z), d = g.dir(1, 0, 0); this.solids.push({ x: p[0], z: p[2], hx, hz, c: d[0], s: d[2] }); }
  post(x, z, r) { const p = this.g.world(x, 0, z); this.solids.push({ x: p[0], z: p[2], r }); }
  steamAt(x, y, z, k) { const p = this.g.world(x, y, z); this.steam.push([p[0], p[1], p[2], k]); }
  drip(x, y, z) { const p = this.g.world(x, y, z); this.drips.push([p[0], p[1], p[2], this.R()]); }

  /* paper lantern centred at x,y,z */
  lantern(x, y, z, rad, hh, o) {
    const g = this.g; o = o || {}; const sw = o.sw === undefined ? 0.35 : o.sw, E = o.e || 0.335, ribs = o.ribs || 10, rows = ribs * 3, pr = [], ex = o.pow || 0.86;
    g.push().move(x, y, z);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, q = 2 * t - 1; let r = rad * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(q), o.sq || 2) * ex));
      if (o.dia) r = rad * (1 - 0.68 * Math.abs(q));
      r *= 1 - 0.04 * Math.pow(Math.abs(Math.cos(Math.PI * ribs * t)), 6); pr.push([r, -hh + 2 * hh * t]);
    }
    const at = o.at ? AT(o.at) : null;
    g.mat(M(L.PAPER, o.c || [255, 158, 74], 0.7, 0, { e: E, sw, f: 1, at: at ? 8 : 0 }));
    g.lathe(pr, o.n || 20, { em: (u, v) => E * (0.7 + 0.3 * Math.sin(Math.PI * v)), uv: at ? (u, v) => at(1 - u, v) : null });
    const er = pr[0][0], bk = M(L.SM, o.cap || [34, 22, 20], 0.35, 0, { sw });
    g.mat(bk).cyl(0, hh - 0.008, 0, er * 1.12, er * 1.0, 0.03, 14).cyl(0, -hh - 0.022, 0, er * 1.0, er * 1.12, 0.03, 14);
    g.mat(M(L.FIBR, [38, 34, 32], 0.8, 0, { sw })).rod([0, hh + 0.02, 0], [0, hh + (o.cord || 0.15), 0], 0.004, 5);
    if (o.tassel) {
      g.mat(M(L.FIBR, [196, 44, 34], 0.8, 0, { sw })).cyl(0, -hh - 0.06, 0, 0.012, 0.012, 0.04, 8).cyl(0, -hh - 0.17, 0, 0.022, 0.011, 0.11, 10);
      g.mat(mats.brass).sph(0, -hh - 0.055, 0, 0.012, 8);
    }
    if (o.I !== 0) this.light(0, 0, 0, o.lc || WARM, o.I || 1.2, rad * 0.75);
    g.pop();
  }
  /* enamel work lamp; x,y,z is the bulb */
  lamp(x, y, z, o) {
    const g = this.g; o = o || {}; const r = o.r || 0.15, col = o.c || [44, 74, 62];
    g.push().move(x, y, z);
    const pr = [[r, -0.02], [r * 0.93, 0.02], [r * 0.62, 0.075], [r * 0.28, 0.105], [0.03, 0.13], [0.026, 0.17], [0, 0.175]];
    g.mat(M(L.CHIP, col, 0.35)).lathe(pr, 20); g.mat(M(L.SM, [236, 228, 208], 0.3)).lathe(pr.slice(0, 5).map(p => [Math.max(0.004, p[0] - 0.003), p[1] - 0.002]), 20, { flip: 1 });
    g.mat(M(L.SM, [255, 206, 140], 0.3, 0, { e: 0.86, f: 1 })).sph(0, 0.005, 0, 0.034, 12, { sy: 1.15 });
    g.mat(mats.brass).cyl(0, 0.04, 0, 0.017, 0.017, 0.05, 10);
    if (o.cord) g.mat(mats.cord).rod([0, 0.17, 0], [0, 0.17 + o.cord, 0], 0.005, 5);
    this.light(0, -0.005, 0, o.lc || BULB, o.I || 1.0, 0.045);
    g.pop();
  }
  bulb(x, y, z, cord, I) {
    const g = this.g; g.push().move(x, y, z);
    g.mat(M(L.SM, [255, 200, 128], 0.2, 0, { e: 0.84, f: 1 })).sph(0, 0, 0, 0.036, 12, { sy: 1.25 });
    g.mat(mats.black).cyl(0, 0.036, 0, 0.018, 0.016, 0.05, 10); if (cord) g.mat(mats.cord).rod([0, 0.08, 0], [0, 0.08 + cord, 0], 0.004, 5);
    this.light(0, 0, 0, BULB, I || 0.7, 0.04); g.pop();
  }
  /* framed sign centred at local origin facing +z */
  sign(name, w, h, o) {
    const g = this.g; o = o || {}; const f = o.frame || [66, 42, 28], t = o.t || 0.035;
    g.mat(M(L.WOOD, f, 0.55)).box(0, 0, -0.022, w + 0.02, h + 0.02, 0.036, { seg: 0.4 });
    g.mat(M(o.l === undefined ? L.WOOD : o.l, [255, 255, 255], o.r || 0.5, 0, { at: o.at || 5, e: o.e || 0 })).push().move(0, 0, 0.001).quad(w, h, { seg: 0.1, uv: AT(name) }).pop();
    g.mat(M(L.WOOD, f, 0.45));
    g.box(0, h / 2 + t / 2, 0, w + 2 * t, t, 0.05, { b: 0.007 }).box(0, -h / 2 - t / 2, 0, w + 2 * t, t, 0.05, { b: 0.007 });
    g.box(-w / 2 - t / 2, 0, 0, t, h, 0.05, { b: 0.007 }).box(w / 2 + t / 2, 0, 0, t, h, 0.05, { b: 0.007 });
  }
  /* unframed print: paper, label, tag */
  print(name, w, h, o) { o = o || {}; this.g.mat(M(o.l === undefined ? L.PAPER : o.l, o.c || [255, 255, 255], o.r || 0.7, 0, { at: o.at || 6, e: o.e || 0, sw: o.sw || 0 })); this.g.surf((u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0.004 + (o.curl || 0) * Math.pow(Math.abs(v - 0.5) * 2, 3)], 4, 4, { face: [0, 0, 1], uv: AT(name), two: o.two }); }
  tag(name, x, y, z) { const g = this.g; g.push().move(x, y, z).rx(-0.25); g.mat(mats.pine).box(0, -0.05, -0.004, 0.012, 0.12, 0.006); this.print(name, 0.11, 0.08, { two: 1 }); g.pop(); }

  /* ---- produce ---- */
  orange(x, y, z, r, c) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6).rx(R.r(-0.7, 0.7)); const k = R.r(0.9, 1.05); c = c || [240, 138, 34];
    g.mat(M(L.PEEL, [c[0] * k, c[1] * k, c[2] * k], 0.42)).sph(0, 0, 0, r, 12, { sy: 0.94 }); g.mat(M(L.SM, [96, 122, 50], 0.6)).cyl(0, r * 0.9, 0, r * 0.14, r * 0.08, r * 0.09, 6); g.pop();
  }
  lemon(x, y, z, r) { const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6).rx(1.45 + R.r(-0.2, 0.2)); g.mat(M(L.PEEL, [246, R.r(204, 220), 62], 0.4)); g.lathe([[0, -1.32], [0.16, -1.24], [0.42, -1.0], [0.82, -0.52], [0.95, 0], [0.82, 0.52], [0.42, 1.0], [0.18, 1.2], [0, 1.26]].map(p => [p[0] * r, p[1] * r]), 11); g.pop(); }
  apple(x, y, z, r, c) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6).rx(R.r(-0.5, 0.5)); const a = c || [186, 34, 30], b = [226, 172, 74], s = R() * 9;
    g.mat(M(L.SM, a, 0.24)).lathe([[0, -0.78], [0.32, -0.92], [0.7, -0.72], [0.96, -0.18], [1, 0.2], [0.84, 0.62], [0.5, 0.84], [0.2, 0.74], [0.02, 0.52]].map(p => [p[0] * r, p[1] * r]), 13,
      { col: (u, v) => { const t = Math.max(0, Math.min(1, NM.noise2(Math.sin(u * 6.283) * 2 + s, v * 3) * 1.7 - 0.75)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } });
    g.mat(mats.dark).tube([[0, r * 0.5, 0], [r * 0.05, r * 0.85, 0], [r * 0.16, r * 1.12, 0]], 0.0028, 4); g.pop();
  }
  tomato(x, y, z, r) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6).rx(R.r(-0.4, 0.4)); g.mat(M(L.SM, [206, R.r(38, 58), 30], 0.16)).sph(0, 0, 0, r, 13, { sy: 0.8 });
    g.mat(M(L.LEAF, [70, 118, 46], 0.5)); for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.tube([[0, r * 0.8, 0], [Math.cos(a) * r * 0.3, r * 0.86, Math.sin(a) * r * 0.3], [Math.cos(a) * r * 0.6, r * 0.74, Math.sin(a) * r * 0.6]], t => 0.004 * (1.1 - t), 4); } g.pop();
  }
  cabbage(x, y, z, r) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6).rx(R.r(-0.3, 0.3)); g.mat(M(L.LEAF, [186, 206, 132], 0.45)).sph(0, 0, 0, r * 0.9, 14);
    for (let k = 0; k < 6; k++) {
      const a0 = k * 2.4, w = R.r(1.5, 2.0), lift = 0.04 + k * 0.022, ph = R() * 6, top = R.r(0.55, 0.95);
      g.mat(M(L.LEAF, k > 3 ? [104, 146, 68] : [148, 182, 96], 0.45, 0, { tr: 0.35 }));
      g.surf((u, v) => { const a = a0 + (u - 0.5) * w * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, v)) * 0.75 + 0.35)), e = -1.25 + v * (1.25 + top), rr = r * (0.92 + lift + 0.16 * v * v * v + 0.035 * v * Math.sin(u * 17 + ph)); return [Math.cos(a) * Math.cos(e) * rr, Math.sin(e) * rr, Math.sin(a) * Math.cos(e) * rr]; }, 8, 7, { two: 1, uv: (u, v) => [u, v], out: [0, 0, 0] });
    }
    g.pop();
  }
  eggplant(x, y, z, l, a) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(a); const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([(t - 0.5) * l, 0.012 * Math.sin(t * 3), 0.035 * Math.sin(t * 2.4)]); }
    const rr = l * 0.17 * R.r(0.92, 1.06); g.mat(M(L.SM, [58, 26, 66], 0.12)).tube(p, t => rr * Math.sqrt(Math.max(0.01, Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.92)))) * (0.62 + 0.45 * t), 12, { caps: 1 });
    g.mat(M(L.LEAF, [86, 112, 52], 0.55)).tube([[-l * 0.62, 0.004, 0], [-l * 0.52, 0.002, 0.0], [-l * 0.47, 0.001, 0.002], [-l * 0.36, 0.004, 0.012]], t => t < 0.3 ? 0.006 : rr * (0.34 + t * 0.42), 9, { caps: 1 }); g.pop();
  }
  chili(x, y, z, l, a, c, tilt) { const g = this.g; g.push().move(x, y, z).ry(a).rz(tilt || 0); g.mat(M(L.SM, c || [196, 28, 22], 0.14)).tube([[0, 0, 0], [l * 0.3, l * 0.05, 0], [l * 0.65, l * 0.03, 0.01], [l, -l * 0.1, 0.02]], t => 0.0085 * (1.03 - t * 0.95), 6); g.mat(M(L.SM, [82, 122, 48], 0.5)).tube([[0.004, 0, 0], [-0.012, 0.001, 0], [-0.03, 0.008, 0]], t => t < 0.5 ? 0.008 : 0.0025, 5); g.pop(); }
  carrot(x, y, z, l, a) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(a); g.mat(M(L.PEEL, [236, 116, 34], 0.5)).tube([[0, 0, 0], [l * 0.1, 0, 0], [l * 0.55, -0.002, 0.004], [l * 0.9, -0.006, 0.0], [l, -0.008, 0]], t => 0.019 * Math.sqrt(Math.max(0.02, 1 - t * 0.98)) * (t < 0.05 ? 0.7 : 1), 8);
    g.mat(M(L.LEAF, [78, 138, 52], 0.55, 0, { tr: 0.3 })); for (let i = 0; i < 4; i++) { const s = R.r(-0.05, 0.05); g.tube([[0, 0, 0], [-0.05, 0.012, s * 0.5], [-0.12, 0.004 + R() * 0.02, s * 1.6]], t => 0.0025 + 0.007 * t * t, 4); } g.pop();
  }
  bokchoy(x, y, z, l, a) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(a);
    for (let k = 0; k < 6; k++) {
      const b = k * 1.047 + 0.3, ph = R() * 5, col = (u, v) => v < 0.45 ? [226, 234, 206] : v < 0.62 ? [150, 186, 108] : [58, 112, 44];
      g.mat(M(L.LEAF, [255, 255, 255], 0.38, 0, { tr: 0.35 }));
      g.surf((u, v) => { const w = (v < 0.5 ? 0.026 : 0.026 + 0.05 * Math.sin((v - 0.5) * 5.4)) * 1.1, s = (u - 0.5) * 2, rad = 0.03 + 0.018 * Math.sin(v * 3.1) + 0.035 * v * v - 0.012 * s * s; const ox = Math.cos(b) * rad - Math.sin(b) * s * w, oz = Math.sin(b) * rad + Math.cos(b) * s * w; return [v * l, 0.045 + ox * 0.75 + 0.006 * v * Math.sin(u * 14 + ph), oz]; }, 4, 7, { two: 1, col, uv: (u, v) => [u, v] });
    }
    g.pop();
  }
  pumpkin(x, y, z, r, c) {
    const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6); const cc = c || [214, 122, 40];
    g.mat(M(L.PEEL, cc, 0.5)).surf((u, v) => { const a = u * Math.PI * 2, p = Math.PI * v, k = 1 - 0.13 * Math.pow(Math.abs(Math.cos(a * 5)), 5), s = Math.sin(p); return [Math.cos(a) * s * r * k, r * 0.72 * (1 - Math.cos(p)) - 0.12 * r * Math.pow(Math.abs(Math.cos(p)), 6) * (v > 0.5 ? 1 : 0), Math.sin(a) * s * r * k]; }, 40, 12, { w: r * 6, h: r * 3, out: [0, r * 0.7, 0], col: (u) => { const k = 0.72 + 0.32 * Math.pow(Math.abs(Math.sin(u * Math.PI * 10)), 0.6); return [cc[0] * k, cc[1] * k, cc[2] * k]; } });
    g.mat(M(L.FIBR, [112, 116, 66], 0.8)).tube([[0, r * 1.26, 0], [0.004, r * 1.48, 0.004], [0.03, r * 1.68, 0.012]], t => r * (0.13 - 0.05 * t), 7, { caps: 1 }); g.pop();
  }
  garlic(x, y, z, r) { const g = this.g; g.push().move(x, y, z).ry(this.R() * 6).rx(this.R.r(-0.9, 0.9)); g.mat(M(L.PAPER, [236, 224, 212], 0.55)).surf((u, v) => { const a = u * 6.2832, t = v, k = 1 - 0.09 * Math.abs(Math.cos(a * 3)), q = t < 0.7 ? Math.sin(Math.PI * Math.min(1, t / 0.76 + 0.02)) : 0.13 + 0.42 * Math.pow((1 - t) / 0.3, 2) * 0.6; return [Math.cos(a) * q * r * k, (t * 1.9 - 0.6) * r, Math.sin(a) * q * r * k]; }, 12, 9, { out: [0, 0, 0], w: 0.2, h: 0.1 }); g.pop(); }

  pile(w, d, r, layers, keep, fn) {
    const R = this.R;
    for (let k = 0; k < layers; k++) {
      const nx = Math.max(1, Math.floor((w - k * r * 1.2) / (2.04 * r))), nz = Math.max(1, Math.floor((d - k * r * 1.2) / (1.9 * r)));
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (k === layers - 1 && R() > keep) continue;
        fn((i - (nx - 1) / 2) * 2.04 * r + ((j & 1) ? 0.22 : -0.22) * r + R.r(-0.05, 0.05) * r, r + k * 1.5 * r, (j - (nz - 1) / 2) * 1.9 * r + R.r(-0.05, 0.05) * r, r * R.r(0.93, 1.03));
      }
    }
  }
  /* slatted crate; origin at bottom centre */
  crate(w, h, d, c, o) {
    const g = this.g, R = this.R; o = o || {}; const n = o.n || 2, t = 0.011, sh = h / n * 0.78;
    const wood = () => { const k = R.r(0.85, 1.08); return M(L.WOOD, [c[0] * k, c[1] * k, c[2] * k], 0.68); };
    for (let i = 0; i < n; i++) {
      const y = (i + 0.5) * h / n;
      g.mat(wood()).box(0, y, d / 2, w, sh, t, { seg: 0.22 }).mat(wood()).box(0, y, -d / 2, w, sh, t, { seg: 0.22 });
      g.mat(wood()).box(-w / 2 + t / 2, y, 0, t, sh, d - t, { seg: 0.22 }).mat(wood()).box(w / 2 - t / 2, y, 0, t, sh, d - t, { seg: 0.22 });
    }
    g.mat(wood()).box(0, 0.006, 0, w - 0.02, 0.01, d - 0.02, { seg: 0.15 });
    for (let i = 0; i < 4; i++) g.box((i & 1 ? 1 : -1) * (w / 2 - 0.028), h / 2, (i & 2 ? 1 : -1) * (d / 2 - 0.02), 0.026, h + 0.012, 0.026);
    if (o.label) { g.push().move(0, h * 0.5, d / 2 + 0.006); this.print(o.label, Math.min(0.24, w * 0.6), Math.min(0.12, h * 0.8), { l: L.WOOD, at: 5, c: c }); g.pop(); }
  }
  straw(w, d, y) { const g = this.g, R = this.R; g.mat(mats.straw).push().move(0, y, 0).surf((u, v) => [(u - 0.5) * w, 0.02 * NM.noise2(u * 9 + w * 30, v * 9), (v - 0.5) * d], 8, 6, { face: [0, 1, 0], w, h: d }); for (let i = 0; i < 16; i++) { const a = R() * 6, l = R.r(0.05, 0.1), x = R.r(-0.35, 0.35) * w, z = R.r(-0.35, 0.35) * d; g.rod([x, 0.018, z], [x + Math.cos(a) * l, R.r(0.02, 0.045), z + Math.sin(a) * l], 0.0016, 3, { caps: 0 }); } g.pop(); }

  /* ---- vessels ---- */
  bowl(x, y, z, r, c, inner) {
    const g = this.g; g.push().move(x, y, z); const h = r * 0.62; g.mat(M(L.SM, c || [232, 228, 216], 0.12));
    g.lathe([[0, 0], [r * 0.46, 0], [r * 0.46, h * 0.12], [r * 0.7, h * 0.36], [r * 0.9, h * 0.7], [r, h], [r * 0.97, h * 1.01]], 20);
    g.mat(M(L.SM, inner || [238, 232, 220], 0.12)).lathe([[0, h * 0.2], [r * 0.4, h * 0.22], [r * 0.7, h * 0.46], [r * 0.88, h * 0.76], [r * 0.97, h * 1.01]], 20, { flip: 1 }); g.pop();
  }
  vessel(x, y, z, pr, s, c, r, o) { const g = this.g; o = o || {}; g.push().move(x, y, z); g.mat(M(o.l || L.SM, c, r === undefined ? 0.14 : r, o.m || 0)).lathe(pr.map(p => [p[0] * s, p[1] * s]), o.n || 22, { col: o.col }); g.pop(); }
  teapot(x, y, z, s, c, a, o) {
    const g = this.g; o = o || {}; const mt = M(o.l || L.SM, c, o.r || 0.16, o.m || 0); g.push().move(x, y, z).ry(a || 0).scale(s);
    g.mat(mt).lathe([[0, 0], [0.42, 0], [0.62, 0.08], [0.86, 0.36], [0.9, 0.6], [0.74, 0.9], [0.4, 1.06], [0.36, 1.08]], 22).lathe([[0.4, 1.07], [0.34, 1.14], [0.12, 1.22], [0.08, 1.28], [0.14, 1.36], [0.1, 1.44], [0, 1.46]], 16);
    g.tube([[0.72, 0.42, 0], [1.02, 0.5, 0], [1.18, 0.78, 0], [1.4, 1.0, 0]], t => 0.17 - 0.1 * t, 9);
    if (o.top) g.tube([[-0.6, 0.95, 0], [-0.7, 1.4, 0], [-0.35, 1.85, 0], [0.2, 1.9, 0], [0.62, 1.5, 0], [0.55, 0.98, 0]], 0.05, 7); else g.tube([[-0.78, 0.86, 0], [-1.16, 0.92, 0], [-1.3, 0.62, 0], [-1.1, 0.32, 0], [-0.8, 0.3, 0]], 0.065, 7);
    g.pop();
  }
  bottle(x, y, z, h, c, cap, label) {
    const g = this.g; g.push().move(x, y, z).ry(this.R.r(-0.5, 0.5)); g.mat(M(L.SM, c, 0.08)).lathe([[0, 0], [0.028, 0], [0.032, 0.006], [0.032, h * 0.6], [0.026, h * 0.7], [0.012, h * 0.8], [0.012, h * 0.92]], 14); g.mat(M(L.SM, cap || [180, 40, 30], 0.35)).cyl(0, h * 0.91, 0, 0.0145, 0.0135, h * 0.09, 10);
    if (label) { g.mat(M(L.PAPER, [255, 255, 255], 0.6, 0, { at: 6 })).surf((u, v) => { const a = 0.5 + 2.14 * (1 - u); return [Math.cos(a) * 0.0328, h * (0.14 + 0.38 * v), Math.sin(a) * 0.0328]; }, 8, 1, { out: [0, h * 0.3, 0], uv: AT(label) }); } g.pop();
  }
  pot(x, y, z, r, h, o) {
    const g = this.g; o = o || {}; g.push().move(x, y, z).ry(o.a || 0); g.mat(o.mat || mats.steel).lathe([[0, 0], [r * 0.97, 0], [r, 0.012], [r, h * 0.5], [r, h - 0.01], [r * 1.03, h], [r * 0.985, h + 0.002]], 28);
    if (o.lid) { g.lathe([[r * 1.02, h + 0.002], [r * 1.02, h + 0.014], [r * 0.7, h + 0.03], [0.03, h + 0.045], [0.012, h + 0.05], [0.012, h + 0.07], [0.026, h + 0.078], [0.022, h + 0.095], [0, h + 0.097]], 26); }
    else { g.lathe([[r * 0.96, h * 0.72], [r * 0.985, h + 0.002]], 28, { flip: 1 }); g.mat(M(L.SM, o.broth || [150, 92, 40], 0.06)).push().move(0, h * 0.78, 0).surf((u, v) => [Math.cos(u * 6.2832) * v * r * 0.975, 0.003 * Math.sin(v * 22 + u * 19), Math.sin(u * 6.2832) * v * r * 0.975], 26, 4, { face: [0, 1, 0] }).pop(); }
    g.mat(o.mat || mats.steel); for (const s of [-1, 1]) g.tube([[s * r * 0.98, h * 0.72, -0.05], [s * (r + 0.035), h * 0.74, -0.035], [s * (r + 0.035), h * 0.74, 0.035], [s * r * 0.98, h * 0.72, 0.05]], 0.006, 6); g.pop();
  }
  bun(x, y, z, r) { const g = this.g, R = this.R; g.push().move(x, y, z).ry(R() * 6); g.mat(M(L.SM, [240, 230, 210], 0.5, 0, { tr: 0.2 })).surf((u, v) => { const a = u * 6.2832, t = Math.min(1, Math.max(0, v)), q = Math.sin(Math.PI * (0.5 - 0.5 * t) + 0.02) , k = 1 - 0.07 * t * t * Math.abs(Math.sin(a * 6 + t * 4)); const yy = r * 0.95 * Math.pow(Math.sin(t * 1.5708), 0.8) + (t > 0.92 ? -0.0 : 0); return [Math.cos(a) * r * q * k, yy, Math.sin(a) * r * q * k]; }, 24, 7, { out: [0, r * 0.2, 0], w: 0.2, h: 0.1 }); g.pop(); }
  steamer(x, y, z, r, n, open) {
    const g = this.g; g.push().move(x, y, z).ry(this.R() * 3); const h = 0.085;
    for (let i = 0; i < n; i++) {
      const Y = i * h; g.mat(mats.bamboo).cyl(0, Y + 0.004, 0, r, r, h - 0.008, 26, { open: 1 }); g.lathe([[r * 0.93, Y + 0.02], [r * 0.93, Y + h - 0.004], [r, Y + h - 0.004]], 26, { flip: 1 });
      g.mat(M(L.WOOD, [196, 150, 92], 0.6)); for (const q of [0.012, h - 0.012]) g.push().move(0, Y + q, 0).ring(r + 0.002, 0.006, 26, 5).pop();
      g.mat(mats.bamboo).push().move(0, Y + 0.022, 0).surf((u, v) => [Math.cos(u * 6.2832) * v * r * 0.94, 0, Math.sin(u * 6.2832) * v * r * 0.94], 20, 2, { face: [0, 1, 0], uv: (u, v) => [Math.cos(u * 6.2832) * v * r * 4, Math.sin(u * 6.2832) * v * r * 4] }).pop();
    }
    const T = n * h;
    if (open) { for (let i = 0; i < 7; i++) { const a = i * 1.0472, q = i === 6 ? 0 : r * 0.6; this.bun(Math.cos(a) * q, T - h + 0.024, Math.sin(a) * q, r * 0.25); } }
    else { g.mat(mats.bamboo).lathe([[r + 0.004, T], [r + 0.004, T + 0.02], [r * 0.9, T + 0.036], [r * 0.5, T + 0.055], [0, T + 0.062]], 26); g.mat(M(L.WOOD, [170, 124, 74], 0.6)).tube([[-0.05, T + 0.056, 0], [-0.03, T + 0.085, 0], [0.03, T + 0.085, 0], [0.05, T + 0.056, 0]], 0.006, 6); }
    g.pop();
  }
  /* ---- yard furniture ---- */
  stool(x, z, a, o) {
    const g = this.g; o = o || {}; const h = o.h || 0.46; g.push().move(x, 0, z).ry(a); g.mat(o.mat || M(L.WOOD, [156, 104, 64], 0.5)).cyl(0, h - 0.035, 0, 0.165, 0.17, 0.035, 22); g.mat(mats.dark);
    for (let i = 0; i < 4; i++) { const t = i * 1.5708 + 0.785; g.rod([Math.cos(t) * 0.1, h - 0.035, Math.sin(t) * 0.1], [Math.cos(t) * 0.165, 0, Math.sin(t) * 0.165], 0.014, 7); }
    g.push().move(0, h * 0.42, 0).ring(0.14, 0.008, 20, 5).pop(); this.post(0, 0, 0.17); g.pop();
  }
  bucket(x, z, r, h, c, metal) { const g = this.g; g.push().move(x, 0, z).ry(this.R() * 6); g.mat(metal ? mats.galv : M(L.SM, c, 0.35)).lathe([[0, 0.006], [r * 0.78, 0.006], [r * 0.8, 0.012], [r, h * 0.94], [r * 1.05, h], [r * 0.98, h]], 22).lathe([[0, 0.02], [r * 0.76, 0.02], [r * 0.98, h]], 22, { flip: 1 }); g.mat(mats.dsteel).tube([[-r, h * 0.93, 0], [-r * 0.9, h * 0.8, r * 0.7], [0, h * 0.72, r * 1.13], [r * 0.9, h * 0.8, r * 0.7], [r, h * 0.93, 0]], 0.004, 5); this.post(0, 0, r); g.pop(); }
  gas(x, z, c) { const g = this.g; g.push().move(x, 0, z); g.mat(M(L.CHIP, c, 0.42)).lathe([[0, 0.03], [0.1, 0.03], [0.14, 0.05], [0.15, 0.1], [0.15, 0.34], [0.15, 0.56], [0.13, 0.63], [0.07, 0.68], [0.035, 0.69]], 22).cyl(0, 0, 0, 0.125, 0.125, 0.05, 20, { open: 1 }); g.mat(mats.brass).cyl(0, 0.68, 0, 0.022, 0.018, 0.07, 10); g.mat(mats.iron).cyl(0, 0.75, 0, 0.032, 0.032, 0.014, 12); g.mat(M(L.CHIP, c, 0.42)); g.lathe([[0.095, 0.66], [0.1, 0.8]], 18, { arc: 4.4 }).lathe([[0.092, 0.66], [0.097, 0.8]], 18, { arc: 4.4, flip: 1 }); this.post(0, 0, 0.16); g.pop(); }
  plant(x, y, z, r, o) {
    const g = this.g, R = this.R; o = o || {}; g.push().move(x, y, z); g.mat(o.glaze ? M(L.SM, o.glaze, 0.18) : M(L.CONC, [186, 104, 72], 0.75)).lathe([[0, 0], [r * 0.7, 0], [r * 0.95, r * 1.35], [r * 1.08, r * 1.4], [r * 1.08, r * 1.62], [r * 0.95, r * 1.62], [r * 0.92, r * 1.4]], 20);
    g.mat(M(L.IRON, [58, 42, 32], 0.95)).push().move(0, r * 1.42, 0).surf((u, v) => [Math.cos(u * 6.2832) * v * r * 0.93, 0.01 * NM.noise2(u * 9, v * 5), Math.sin(u * 6.2832) * v * r * 0.93], 16, 2, { face: [0, 1, 0] }).pop();
    const n = o.n || 16, hh = o.h || r * 4, wd = o.w || 0.045;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, sp = (0.25 + 0.75 * Math.sqrt(i / n)) * hh * (o.sp || 0.55), H = hh * R.r(0.55, 1), k = R.r(0.8, 1.15), c = o.c || [74, 122, 58], y0 = r * 1.4, ca = Math.cos(a), sa = Math.sin(a), droop = R.r(0.1, 0.5) * H;
      g.mat(M(L.LEAF, [c[0] * k, c[1] * k, c[2] * k], 0.35, 0, { tr: 0.4, sw: 0.15 }));
      g.surf((u, v) => { const w = wd * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) * (u - 0.5) * 2, d = sp * v * v * 0.8 + sp * 0.2 * v; return [ca * d - sa * w, y0 + H * v - droop * v * v * v + 0.25 * Math.abs(w), sa * d + ca * w]; }, 2, 7, { two: 1, uv: (u, v) => [u, v], face: [0.01, 1, 0.01], sw: (u, v) => 0.2 * v });
    }
    if (o.solid !== 0 && y < 0.1) this.post(0, 0, r * 1.1); g.pop();
  }
  carton(x, y, z, w, h, d, a, label) { const g = this.g; g.push().move(x, y, z).ry(a); g.mat(M(L.FIBR, [176, 132, 86], 0.85)).box(0, h / 2, 0, w, h, d, { seg: 0.15 }); g.mat(M(L.SM, [198, 168, 118], 0.35)).box(0, h + 0.001, 0, w + 0.002, 0.002, 0.05, { b: 0 }); if (label) { g.push().move(0, h * 0.52, d / 2 + 0.001); this.print(label, w * 0.5, w * 0.25, { l: L.FIBR, c: [176, 132, 86] }); g.pop(); } g.pop(); }
  sack(x, z, r, h, c, fill) {
    const g = this.g; g.push().move(x, 0, z).ry(this.R() * 6); const f = (u, v, i) => { const a = u * 6.2832, k = 1 + 0.05 * Math.sin(a * 7 + v * 3) + 0.04 * Math.sin(a * 3 + 1), b = Math.sin(Math.PI * (0.18 + 0.64 * Math.min(1, v))); return [Math.cos(a) * r * k * b, v * h, Math.sin(a) * r * k * b]; };
    g.mat(M(L.CLOTH, [184, 152, 106], 0.92, 0, { s: 9 })).surf((u, v) => f(u, v), 28, 8, { out: [0, h * 0.4, 0], w: r * 6, h }); const t = f(0.1, 1); const tr = Math.hypot(t[0], t[2]); g.push().move(0, h, 0).ring(tr * 1.0, 0.024, 26, 8).pop();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * tr * 0.92; fill(Math.cos(a) * q, h - 0.02 + 0.05 * (1 - q / tr), Math.sin(a) * q, 0.03); } this.post(0, 0, r); g.pop();
  }
}
NM.Kit = Kit;

/* single-stroke letterforms for bent neon tube */
const F = {
  A: [0.62, [[0, 0], [0.31, 1], [0.62, 0]], [[0.13, 0.36], [0.49, 0.36]]], E: [0.55, [[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.44, 0.52]]], T: [0.64, [[0, 1], [0.64, 1]], [[0.32, 1], [0.32, 0]]],
  N: [0.62, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]], I: [0.06, [[0.03, 0], [0.03, 1]]], G: [0.62, [[0.58, 0.82], [0.44, 0.97], [0.26, 1], [0.08, 0.86], [0, 0.5], [0.08, 0.14], [0.26, 0], [0.46, 0.03], [0.61, 0.2], [0.61, 0.46], [0.36, 0.46]]],
  H: [0.6, [[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.52], [0.6, 0.52]]], M: [0.76, [[0, 0], [0.04, 1], [0.38, 0.34], [0.72, 1], [0.76, 0]]], R: [0.58, [[0, 0], [0, 1], [0.38, 1], [0.55, 0.9], [0.55, 0.64], [0.38, 0.52], [0, 0.52]], [[0.3, 0.52], [0.58, 0]]],
  K: [0.6, [[0, 0], [0, 1]], [[0.56, 1], [0.02, 0.44]], [[0.2, 0.6], [0.6, 0]]], O: [0.64, [[0.32, 1], [0.1, 0.88], [0, 0.5], [0.1, 0.12], [0.32, 0], [0.54, 0.12], [0.64, 0.5], [0.54, 0.88], [0.32, 1]]], P: [0.56, [[0, 0], [0, 1], [0.38, 1], [0.55, 0.88], [0.55, 0.62], [0.38, 0.48], [0, 0.48]]]
};
const soften = (p) => { if (p.length < 3) return p.map(q => q.slice()); const r = [p[0].slice()]; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1]; const k = 0.16, la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ta = Math.min(0.45, k / la * 0.5), tc = Math.min(0.45, k / lc * 0.5); const s = [b[0] + (a[0] - b[0]) * ta, b[1] + (a[1] - b[1]) * ta], e = [b[0] + (c[0] - b[0]) * tc, b[1] + (c[1] - b[1]) * tc]; r.push(s, [(s[0] + 2 * b[0] + e[0]) / 4, (s[1] + 2 * b[1] + e[1]) / 4], e); } r.push(p[p.length - 1].slice()); return r; };
NM.neonStroke = function (kit, pts, r, col, e) {
  const g = kit.g, p = pts.map(q => [q[0], q[1], q[2] || 0]); g.mat(M(L.SM, col, 0.2, 0, { e: e || 0.62, f: 1 })).tube(p, r, 8, { caps: 1 });
  g.mat(mats.black); for (const q of [p[0], p[p.length - 1]]) g.push().move(q[0], q[1], q[2] - 0.02).rx(1.5708).cyl(0, -0.02, 0, r * 1.5, r * 1.5, 0.04, 7).pop();
};
/* text centred on local origin, height h, in the xy plane */
NM.neonText = function (kit, text, h, col, e, bend) {
  let w = 0; const gap = 0.26; for (const c of text) w += (c === ' ' ? 0.35 : F[c][0]) + gap; w -= gap; let x = -w / 2;
  for (const c of text) { if (c === ' ') { x += 0.35 + gap; continue; } const d = F[c]; for (let i = 1; i < d.length; i++) { const pts = soften(d[i]).map(p => { const X = (x + p[0]) * h, y = (p[1] - 0.5) * h; return [X, y + (bend ? bend(X) : 0), 0]; }); NM.neonStroke(kit, pts, h * 0.032, col, e); } x += d[0] + gap; }
  return w * h;
};
})(NM);
