/* Geometry builder: records tessellated, vertex-lit meshes into flat typed arrays. */
var NM = globalThis.NM = globalThis.NM || {};
(function (NM) {
'use strict';
NM.rng = function (seed) {
  let s = seed >>> 0;
  const f = function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = (a) => a[Math.floor(f() * a.length)];
  return f;
};
const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
NM.noise2 = function (x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
NM.fbm2 = (x, y) => NM.noise2(x, y) * 0.55 + NM.noise2(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + NM.noise2(x * 4.3 + 1, y * 4.3 + 9) * 0.15;

const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  nrm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  crs: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
};
NM.v3 = v3;
const cl255 = (x) => x < 0 ? 0 : x > 255 ? 255 : x;

class Geo {
  constructor(capV, capI) {
    this.P = new Float32Array(capV * 3);
    this.N = new Int16Array(capV * 4);
    this.T = new Int8Array(capV * 4);
    this.UV = new Float32Array(capV * 2);
    this.C = new Uint8Array(capV * 4);
    this.M = new Uint8Array(capV * 4);   // layer, roughness, metalness, emission
    this.X = new Uint8Array(capV * 4);   // sway, atlas flag, translucency, flags (1 = does not block light, 2 = ground)
    this.I = new Uint32Array(capI);
    this.nv = 0; this.ni = 0; this.capV = capV; this.capI = capI;
    this.chunks = [];
    this.stack = [];
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.k = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    this.cur = null;
    this.rand = NM.rng(4242);
  }
  growV() {
    this.capV = Math.ceil(this.capV * 1.5);
    const up = (a, n) => { const b = new a.constructor(this.capV * n); b.set(a); return b; };
    this.P = up(this.P, 3); this.N = up(this.N, 4); this.T = up(this.T, 4); this.UV = up(this.UV, 2);
    this.C = up(this.C, 4); this.M = up(this.M, 4); this.X = up(this.X, 4);
  }
  chunk(name, zone, probe, o) {
    if (this.chunks.length) { const c = this.chunks[this.chunks.length - 1]; c.end = this.ni; c.vend = this.nv; }
    this.chunks.push(Object.assign({ name, zone, probe, start: this.ni, end: this.ni, vstart: this.nv, vend: this.nv }, o || {}));
  }
  finish() {
    const l = this.chunks[this.chunks.length - 1]; l.end = this.ni; l.vend = this.nv;
    for (const c of this.chunks) {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = c.vstart; i < c.vend; i++) for (let a = 0; a < 3; a++) {
        const p = this.P[i * 3 + a]; if (p < lo[a]) lo[a] = p; if (p > hi[a]) hi[a] = p;
      }
      c.lo = lo.map(v => v - 0.06); c.hi = hi.map(v => v + 0.06);
    }
    this.chunks = this.chunks.filter(c => c.end > c.start);
  }
  mat(m) { this.cur = m; return this; }
  push() { this.stack.push(this.m.slice(), this.k.slice()); return this; }
  pop() { this.k = this.stack.pop(); this.m = this.stack.pop(); return this; }
  move(x, y, z) {
    const m = this.m;
    m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z;
    return this;
  }
  _rot(r) {
    const m = this.m, k = this.k, a = m.slice(), b = k.slice();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      m[i * 4 + j] = a[i * 4] * r[j] + a[i * 4 + 1] * r[3 + j] + a[i * 4 + 2] * r[6 + j];
      k[i * 3 + j] = b[i * 3] * r[j] + b[i * 3 + 1] * r[3 + j] + b[i * 3 + 2] * r[6 + j];
    }
    return this;
  }
  rx(t) { const c = Math.cos(t), s = Math.sin(t); return this._rot([1, 0, 0, 0, c, -s, 0, s, c]); }
  ry(t) { const c = Math.cos(t), s = Math.sin(t); return this._rot([c, 0, s, 0, 1, 0, -s, 0, c]); }
  rz(t) { const c = Math.cos(t), s = Math.sin(t); return this._rot([c, -s, 0, s, c, 0, 0, 0, 1]); }
  scale(x, y, z) {
    if (y === undefined) { y = x; z = x; }
    const m = this.m, k = this.k, s = [x, y, z];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { m[i * 4 + j] *= s[j]; k[i * 3 + j] /= s[j]; }
    return this;
  }
  world(x, y, z) {
    const m = this.m;
    return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  }
  dir(x, y, z) { const m = this.m; return v3.nrm([m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]); }

  /* position, normal, tangent (+bitangent sign), uv in texture repeats, optional colour / emission / sway overrides */
  v(px, py, pz, nx, ny, nz, tx, ty, tz, ts, u, v, col, em, sw) {
    const i = this.nv++; if (i >= this.capV) this.growV();
    const m = this.m, k = this.k, q = this.cur, i3 = i * 3, i4 = i * 4;
    this.P[i3] = m[0] * px + m[1] * py + m[2] * pz + m[3];
    this.P[i3 + 1] = m[4] * px + m[5] * py + m[6] * pz + m[7];
    this.P[i3 + 2] = m[8] * px + m[9] * py + m[10] * pz + m[11];
    let a = k[0] * nx + k[1] * ny + k[2] * nz, b = k[3] * nx + k[4] * ny + k[5] * nz, c = k[6] * nx + k[7] * ny + k[8] * nz;
    let l = 32767 / (Math.sqrt(a * a + b * b + c * c) || 1);
    this.N[i4] = Math.round(a * l); this.N[i4 + 1] = Math.round(b * l); this.N[i4 + 2] = Math.round(c * l);
    a = m[0] * tx + m[1] * ty + m[2] * tz; b = m[4] * tx + m[5] * ty + m[6] * tz; c = m[8] * tx + m[9] * ty + m[10] * tz;
    l = 127 / (Math.sqrt(a * a + b * b + c * c) || 1);
    this.T[i4] = Math.round(a * l); this.T[i4 + 1] = Math.round(b * l); this.T[i4 + 2] = Math.round(c * l); this.T[i4 + 3] = ts < 0 ? -127 : 127;
    this.UV[i * 2] = u; this.UV[i * 2 + 1] = v;
    const cc = col || q.c;
    this.C[i4] = cl255(cc[0]); this.C[i4 + 1] = cl255(cc[1]); this.C[i4 + 2] = cl255(cc[2]); this.C[i4 + 3] = 255;
    this.M[i4] = q.l; this.M[i4 + 1] = q.r * 255; this.M[i4 + 2] = q.m * 255;
    this.M[i4 + 3] = cl255((em === undefined ? q.e : em) * 255);
    this.X[i4] = cl255((sw === undefined ? q.sw : sw) * 255);
    this.X[i4 + 1] = q.at; this.X[i4 + 2] = q.tr * 255; this.X[i4 + 3] = q.f;
    return i;
  }
  /* winding is always derived from the vertex normals, so shapes cannot be inside out */
  tri(a, b, c) {
    if (a === b || b === c || a === c) return;
    const P = this.P, N = this.N, a3 = a * 3, b3 = b * 3, c3 = c * 3;
    const ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2];
    const vx = P[c3] - P[a3], vy = P[c3 + 1] - P[a3 + 1], vz = P[c3 + 2] - P[a3 + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-16) return;
    const a4 = a * 4, b4 = b * 4, c4 = c * 4;
    const d = x * (N[a4] + N[b4] + N[c4]) + y * (N[a4 + 1] + N[b4 + 1] + N[c4 + 1]) + z * (N[a4 + 2] + N[b4 + 2] + N[c4 + 2]);
    const n = this.ni; if (n + 3 > this.capI) { this.capI = Math.ceil(this.capI * 1.5); const I = new Uint32Array(this.capI); I.set(this.I); this.I = I; }
    this.I[n] = a;
    if (d >= 0) { this.I[n + 1] = b; this.I[n + 2] = c; } else { this.I[n + 1] = c; this.I[n + 2] = b; }
    this.ni = n + 3;
  }
  /* parametric surface.
     o: w,h (metres, for uv) two flip out:[centre] face:[dir] uv(u,v) col(u,v,p,side) em(u,v) sw(u,v) */
  surf(fn, nu, nv, o) {
    o = o || {}; const q = this.cur, s = q.s, W = (o.w || 1) * s, H = (o.h || 1) * s, E = 1e-3, ou = o.ou || 0, ov = o.ov || 0;
    for (let side = 0; side < (o.two ? 2 : 1); side++) {
      const base = this.nv;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = fn(u, v);
        let a = fn(u + E, v), b = fn(u - E, v), c = fn(u, v + E), d = fn(u, v - E);
        let ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
        if (ux * ux + uy * uy + uz * uz < 1e-12) {
          const v2 = v < 0.5 ? v + 0.03 : v - 0.03; a = fn(u + E, v2); b = fn(u - E, v2); ux = a[0] - b[0]; uy = a[1] - b[1]; uz = a[2] - b[2];
        }
        if (vx * vx + vy * vy + vz * vz < 1e-12) {
          const u2 = u < 0.5 ? u + 0.03 : u - 0.03; c = fn(u2, v + E); d = fn(u2, v - E); vx = c[0] - d[0]; vy = c[1] - d[1]; vz = c[2] - d[2];
        }
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        let ts = 1, f = !!o.flip;
        if (o.out) f = (nx * (p[0] - o.out[0]) + ny * (p[1] - o.out[1]) + nz * (p[2] - o.out[2])) < 0;
        else if (o.face) f = (nx * o.face[0] + ny * o.face[1] + nz * o.face[2]) < 0;
        if (side) f = !f;
        if (f) { nx = -nx; ny = -ny; nz = -nz; ts = -1; }
        let tu, tv; if (o.uv) { const t = o.uv(u, v); tu = t[0]; tv = t[1]; } else { tu = u * W + ou; tv = v * H + ov; }
        this.v(p[0], p[1], p[2], nx, ny, nz, ux, uy, uz, ts, tu, tv, o.col ? o.col(u, v, p, side) : null, o.em ? o.em(u, v) : undefined, o.sw ? o.sw(u, v) : undefined);
      }
      const r = nu + 1;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * r + i;
        if ((i + j) & 1) { this.tri(a, a + 1, a + r); this.tri(a + 1, a + r + 1, a + r); }
        else { this.tri(a, a + 1, a + r + 1); this.tri(a, a + r + 1, a + r); }
      }
    }
    return this;
  }
  /* flat panel centred on the local origin, facing +z */
  quad(w, h, o) {
    o = o || {}; const seg = o.seg || 0.25;
    return this.surf((u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0], Math.max(1, Math.ceil(w / seg - 1e-4)), Math.max(1, Math.ceil(h / seg - 1e-4)), Object.assign({ w, h, face: [0, 0, 1] }, o));
  }
  /* tessellated box with a chamfer whose interpolated normals read as a rounded edge */
  box(cx, cy, cz, sx, sy, sz, o) {
    o = o || {}; const S = [sx, sy, sz], seg = o.seg || 0.3, q = this.cur;
    const b = Math.min(o.b === undefined ? 0.004 : o.b, Math.min(sx, sy, sz) * 0.3);
    const n = S.map(t => Math.max(1, Math.ceil(t / seg - 1e-4)));
    const ou = o.fix ? 0 : this.rand() * 3, ov = o.fix ? 0 : this.rand() * 3, grain = q.l === 4 || q.l === 6;
    const F = {}, skip = o.skip || '', nm = 'xyz';
    for (let ax = 0; ax < 3; ax++) for (let sg = -1; sg <= 1; sg += 2) {
      const key = nm[ax] + (sg > 0 ? '+' : '-');
      if (skip.indexOf(key) >= 0) continue;
      let ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1;
      if (grain && S[va] > S[ua]) { const t = ua; ua = va; va = t; }
      const base = this.nv, nr = [0, 0, 0], tn = [0, 0, 0]; nr[ax] = sg; tn[ua] = 1;
      const ts = v3.crs(nr, tn)[va];
      for (let j = 0; j <= n[va]; j++) for (let i = 0; i <= n[ua]; i++) {
        const p = [0, 0, 0]; p[ax] = sg * S[ax] / 2;
        p[ua] = -S[ua] / 2 + b + (S[ua] - 2 * b) * i / n[ua]; p[va] = -S[va] / 2 + b + (S[va] - 2 * b) * j / n[va];
        const w = [p[0] + cx, p[1] + cy, p[2] + cz];
        const uu = (o.fix ? w[ua] : p[ua]) * q.s + ou, vv = (o.fix ? w[va] : p[va]) * q.s + ov;
        this.v(w[0], w[1], w[2], nr[0], nr[1], nr[2], tn[0], tn[1], tn[2], ts, uu, vv, o.col ? o.col(w, nr) : null);
      }
      F[key] = (id) => base + id[ua] + id[va] * (n[ua] + 1);
      const r = n[ua] + 1;
      for (let j = 0; j < n[va]; j++) for (let i = 0; i < n[ua]; i++) { const a = base + j * r + i; this.tri(a, a + 1, a + r + 1); this.tri(a, a + r + 1, a + r); }
    }
    if (b > 1e-5) {
      for (let a = 0; a < 3; a++) for (let e = a + 1; e < 3; e++) {
        const r = 3 - a - e;
        for (let sa = -1; sa <= 1; sa += 2) for (let se = -1; se <= 1; se += 2) {
          const fa = F[nm[a] + (sa > 0 ? '+' : '-')], fe = F[nm[e] + (se > 0 ? '+' : '-')]; if (!fa || !fe) continue;
          for (let k = 0; k < n[r]; k++) {
            const ia = [0, 0, 0], ie = [0, 0, 0]; ia[e] = se > 0 ? n[e] : 0; ie[a] = sa > 0 ? n[a] : 0;
            ia[r] = ie[r] = k; const a0 = fa(ia), e0 = fe(ie); ia[r] = ie[r] = k + 1; const a1 = fa(ia), e1 = fe(ie);
            this.tri(a0, a1, e0); this.tri(a1, e1, e0);
          }
        }
      }
      for (let i = 0; i < 8; i++) {
        const s = [i & 1, (i >> 1) & 1, (i >> 2) & 1], id = [s[0] ? n[0] : 0, s[1] ? n[1] : 0, s[2] ? n[2] : 0];
        const f = [0, 1, 2].map(a => F[nm[a] + (s[a] ? '+' : '-')]); if (f[0] && f[1] && f[2]) this.tri(f[0](id), f[1](id), f[2](id));
      }
    }
    return this;
  }
  /* surface of revolution around local y; profile [[r,y],...]. Creases sharper than ~44 degrees stay hard */
  lathe(pr, n, o) {
    o = o || {}; const q = this.cur, m = pr.length, arc = o.arc || Math.PI * 2, a0 = o.a0 || 0; let rm = 0; for (const p of pr) rm = Math.max(rm, p[0]);
    const seg = []; for (let i = 0; i < m - 1; i++) { const dr = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = Math.hypot(dr, dy) || 1; seg.push([dy / l, -dr / l, l]); }
    const sg = o.flip ? -1 : 1; let len = 0;
    const avg = (a, b) => { if (!a) return b; if (!b) return a; if (a[0] * b[0] + a[1] * b[1] < 0.7) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const row = (k, nn, l) => {
      const b = this.nv, vv = k / (m - 1);
      for (let j = 0; j <= n; j++) {
        const t = a0 + arc * j / n, c = Math.cos(t), s = Math.sin(t), r = pr[k][0] * (o.rad ? o.rad(t, vv) : 1), tt = o.uv ? o.uv(j / n, vv) : null;
        this.v(r * c, pr[k][1], r * s, nn[0] * c * sg, nn[1] * sg, nn[0] * s * sg, -s, 0, c, sg > 0 ? -1 : 1,
          tt ? tt[0] : j / n * arc * rm * q.s, tt ? tt[1] : l * q.s, o.col ? o.col(j / n, vv) : null, o.em ? o.em(j / n, vv) : undefined);
      }
      return b;
    };
    let prev = -1;
    for (let i = 0; i < m - 1; i++) {
      const s = seg[i], n0 = avg(seg[i - 1], s), n1 = avg(s, seg[i + 1]);
      const A = (n0 && prev >= 0) ? prev : row(i, n0 || s, len);
      len += s[2]; const B = row(i + 1, n1 || s, len); prev = n1 ? B : -1;
      for (let j = 0; j < n; j++) { this.tri(A + j, A + j + 1, B + j); this.tri(A + j + 1, B + j + 1, B + j); }
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, n, o) {
    o = o || {}; const k = Math.max(1, Math.ceil(h / (o.seg || 0.4))), pr = []; if (!o.open) pr.push([0, 0]);
    for (let i = 0; i <= k; i++) pr.push([r0 + (r1 - r0) * i / k, h * i / k]); if (!o.open) pr.push([0, h]);
    return this.push().move(x, y, z).lathe(pr, n || 12, o).pop();
  }
  sph(x, y, z, r, n, o) {
    o = o || {}; n = n || 10; const k = Math.max(4, Math.round(n * 0.6)), pr = [], sy = o.sy || 1;
    for (let i = 0; i <= k; i++) { const t = Math.PI * i / k; pr.push([Math.sin(t) * r, -Math.cos(t) * r * sy]); }
    return this.push().move(x, y, z).lathe(pr, n, o).pop();
  }
  /* swept tube; r is a number or fn(t) */
  tube(pts, r, n, o) {
    o = o || {}; n = n || 6; const q = this.cur, m = pts.length, R = typeof r === 'function' ? r : () => r;
    const t0 = v3.nrm(v3.sub(pts[1], pts[0])); let a = v3.nrm(v3.crs(Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t0)), len = 0;
    const capRing = (i, t) => {
      const d = o.col ? o.col(i ? 1 : 0, 0) : null, b = v3.crs(t, a), rr = R(i ? 1 : 0), P = pts[i];
      const c = this.v(P[0], P[1], P[2], t[0], t[1], t[2], a[0], a[1], a[2], 1, 0, 0, d); let pv = -1;
      for (let j = 0; j <= n; j++) {
        const th = Math.PI * 2 * j / n, x = Math.cos(th) * rr, y = Math.sin(th) * rr;
        const w = this.v(P[0] + a[0] * x + b[0] * y, P[1] + a[1] * x + b[1] * y, P[2] + a[2] * x + b[2] * y, t[0], t[1], t[2], a[0], a[1], a[2], 1, x * q.s, y * q.s, d);
        if (j) this.tri(c, pv, w); pv = w;
      }
    };
    let last = -1;
    for (let i = 0; i < m; i++) {
      const t = i === 0 ? t0 : i === m - 1 ? v3.nrm(v3.sub(pts[m - 1], pts[m - 2])) : v3.nrm(v3.sub(pts[i + 1], pts[i - 1]));
      const d = v3.dot(a, t); a = v3.nrm([a[0] - t[0] * d, a[1] - t[1] * d, a[2] - t[2] * d]); const b = v3.crs(t, a), rr = R(i / (m - 1));
      if (i) { const e = v3.sub(pts[i], pts[i - 1]); len += Math.hypot(e[0], e[1], e[2]); }
      const base = this.nv;
      for (let j = 0; j <= n; j++) {
        const th = Math.PI * 2 * j / n, c = Math.cos(th), s = Math.sin(th), x = a[0] * c + b[0] * s, y = a[1] * c + b[1] * s, z = a[2] * c + b[2] * s;
        this.v(pts[i][0] + x * rr, pts[i][1] + y * rr, pts[i][2] + z * rr, x, y, z, t[0], t[1], t[2], -1, len * q.s, j / n * 6.283 * rr * q.s,
          o.col ? o.col(i / (m - 1), j / n) : null, undefined, o.sw ? o.sw(i / (m - 1)) : undefined);
      }
      if (last >= 0) for (let j = 0; j < n; j++) { this.tri(last + j, last + j + 1, base + j); this.tri(last + j + 1, base + j + 1, base + j); }
      last = base;
      if (o.caps && i === 0) capRing(0, [-t[0], -t[1], -t[2]]);
      if (o.caps && i === m - 1) capRing(i, t);
    }
    return this;
  }
  rod(a, b, r, n, o) {
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), k = Math.max(1, Math.ceil(d / 0.35)), p = [];
    for (let i = 0; i <= k; i++) { const t = i / k; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
    return this.tube(p, r, n || 8, Object.assign({ caps: 1 }, o || {}));
  }
  ring(R, r, n, k, o) { const p = []; for (let i = 0; i <= n; i++) { const t = Math.PI * 2 * i / n; p.push([Math.cos(t) * R, 0, Math.sin(t) * R]); } return this.tube(p, r, k || 6, o); }
}
NM.Geo = Geo;
/* hanging cable between two points */
NM.cat = function (a, b, sag, n) {
  const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } return p;
};
})(NM);
