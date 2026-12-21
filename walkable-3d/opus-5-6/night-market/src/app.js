/* WebGL2 renderer, load-time light bake, first-person controls. No dependencies. */
(function (NM) {
'use strict';
const $ = (id) => document.getElementById(id);
const cv = $('view'), panel = $('panel'), bar = $('bar'), note = $('note'), stats = $('stats'), hint = $('hint');
let dead = false;
function fail(title, detail) {
  if (dead) return; dead = true; panel.className = 'show error'; $('title').textContent = title; note.textContent = String(detail).slice(0, 1800); bar.parentNode.style.display = 'none'; $('go').style.display = 'none';
  console.error(title, detail);
}
window.addEventListener('error', (e) => fail('Script error', (e.message || '') + '\n' + (e.filename || '') + ':' + (e.lineno || '')));
window.addEventListener('unhandledrejection', (e) => fail('Could not finish loading', (e.reason && (e.reason.stack || e.reason.message)) || e.reason));

const gl = cv.getContext('webgl2', { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { fail('WebGL 2 is not available', 'Open this page in a current desktop browser with hardware acceleration enabled.'); return; }
if (!gl.getExtension('EXT_color_buffer_float')) { fail('Float render targets are not available', 'This scene needs the EXT_color_buffer_float WebGL extension.'); return; }
const extA = gl.getExtension('EXT_texture_filter_anisotropic'), maxA = extA ? Math.min(8, gl.getParameter(extA.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
const extP = gl.getExtension('KHR_parallel_shader_compile');
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('Graphics context lost', 'The GPU reset or the browser reclaimed the context. Reload the page to continue.'); });

/* yield to the browser; message tasks are not throttled when the tab is in the background */
const sleep = () => new Promise(r => { if (!document.hidden) { setTimeout(r, 0); return; } const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const S = NM.shaders;
const UNIT = { uAlb: 0, uNrm: 1, uAtlas: 2, uCube: 3, uLA: 4, uLB: 5, uGA: 6, uGN: 7, uRefl: 8, uSh: 9, uT0: 10, uT1: 11 }, WORK = 15;

/* ---------------------------------------------------------------- GL helpers */
function program(name, vs, fs, defs) {
  const p = gl.createProgram(), mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, S.HEAD + (defs || '') + src); gl.compileShader(s); gl.attachShader(p, s); return s; };
  const a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p); return { name, p, a, b, u: null };
}
function ready(P) {
  if (P.u) return P;
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error('Shader "' + P.name + '" failed\n' + (gl.getShaderInfoLog(P.a) || '') + '\n' + (gl.getShaderInfoLog(P.b) || '') + '\n' + (gl.getProgramInfoLog(P.p) || ''));
  P.u = {}; gl.useProgram(P.p); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(P.p, i), k = inf.name.replace(/\[0\]$/, ''), l = gl.getUniformLocation(P.p, inf.name); P.u[k] = l; if (UNIT[k] !== undefined) gl.uniform1i(l, UNIT[k]); }
  gl.deleteShader(P.a); gl.deleteShader(P.b); return P;
}
/* one rejected shader should cost one effect, not the whole scene */
const issues = [];
function optional(P) { try { ready(P); return true; } catch (e) { P.u = null; issues.push(P.name); console.error(e.message); return false; } }
const use = (P) => { gl.useProgram(P.p); return P.u; };
const bind = (unit, target, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); };
function params(target, min, mag, wrap, aniso) {
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
  if (aniso && extA) gl.texParameterf(target, extA.TEXTURE_MAX_ANISOTROPY_EXT, maxA);
}
function tex2(fmt, w, h, levels, min, mag, wrap, aniso) { const t = gl.createTexture(); bind(WORK, gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h); params(gl.TEXTURE_2D, min, mag, wrap, aniso); return t; }
function cubeTex(fmt, n, levels, min, mag) { const t = gl.createTexture(); bind(WORK, gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, fmt, n, n); params(gl.TEXTURE_CUBE_MAP, min, mag, gl.CLAMP_TO_EDGE); return t; }
function checkFB(what) { const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer "' + what + '" incomplete: 0x' + s.toString(16)); }
const lv = (n) => Math.floor(Math.log2(n)) + 1;

/* ---------------------------------------------------------------- maths (column-major) */
function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
function ortho(w, h, n, f) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
const dot = NM.v3.dot, crs = NM.v3.crs, nrm = NM.v3.nrm;
function view(e, r, u, f) { return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]); }
function planes(m) {
  const p = []; for (let i = 0; i < 3; i++) for (let s = 1; s >= -1; s -= 2) { const a = m[3] + s * m[i], b = m[7] + s * m[4 + i], c = m[11] + s * m[8 + i], d = m[15] + s * m[12 + i]; p.push([a, b, c, d]); } return p;
}
function visible(pl, lo, hi) { for (let i = 0; i < 6; i++) { const p = pl[i]; if (p[0] * (p[0] > 0 ? hi[0] : lo[0]) + p[1] * (p[1] > 0 ? hi[1] : lo[1]) + p[2] * (p[2] > 0 ? hi[2] : lo[2]) + p[3] < 0) return false; } return true; }
const CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
const faceVP = (e, i, n, f) => { const d = CUBE[i][0], u = CUBE[i][1]; return mul(persp(Math.PI / 2, 1, n, f), view(e, crs(d, u), u, d)); };

/* ---------------------------------------------------------------- state */
let scene, chunks, vao, empty, LW = 1024, LH = 1, probes = [], P = {}, exposure = 1.2, T = {}, triTotal = 0;
const drip16 = new Float32Array(64), src12 = new Float32Array(48); let nSteam = 0;
const can = { steam: true, drip: true, bloom: true };
const quality = { level: 3, msaa: 4, maxPix: 2.4e6, refl: 0.5 };

const progress = (f, s) => { bar.style.width = Math.round(f * 100) + '%'; note.textContent = s; };

/* ---------------------------------------------------------------- load */
/* wait for the driver's compile threads without blocking the page */
async function settle(a, f0, f1, s) {
  if (!extP) return; const t0 = performance.now();
  for (;;) { let n = 0; for (const q of a) if (gl.getProgramParameter(q.p, extP.COMPLETION_STATUS_KHR)) n++; progress(f0 + (f1 - f0) * n / a.length, s); if (n === a.length || performance.now() - t0 > 60000) return; await new Promise(r => setTimeout(r, 30)); }
}
function upload(g) {
  const n = g.nv, buf = new ArrayBuffer(n * 44), f = new Float32Array(buf), h = new Int16Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf);
  for (let i = 0; i < n; i++) {
    const F = i * 11, H = i * 22 + 6, B = i * 44, i2 = i * 2, i3 = i * 3, i4 = i * 4;
    f[F] = g.P[i3]; f[F + 1] = g.P[i3 + 1]; f[F + 2] = g.P[i3 + 2]; f[F + 6] = g.UV[i2]; f[F + 7] = g.UV[i2 + 1];
    for (let k = 0; k < 4; k++) { h[H + k] = g.N[i4 + k]; b[B + 20 + k] = g.T[i4 + k]; u[B + 32 + k] = g.C[i4 + k]; u[B + 36 + k] = g.M[i4 + k]; u[B + 40 + k] = g.X[i4 + k]; }
  }
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  [[3, gl.FLOAT, false, 0], [4, gl.SHORT, true, 12], [4, gl.BYTE, true, 20], [2, gl.FLOAT, false, 24], [4, gl.UNSIGNED_BYTE, true, 32], [4, gl.UNSIGNED_BYTE, true, 36], [4, gl.UNSIGNED_BYTE, true, 40]].forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], a[1], a[2], 44, a[3]); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.I.subarray(0, g.ni), gl.STATIC_DRAW);
  gl.bindVertexArray(null); empty = gl.createVertexArray();
}
const tri = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

async function materials() {
  const N = 1024, L = S.materials.length, L2 = gl.LINEAR_MIPMAP_LINEAR, okN = optional(P.normal);
  const arr = () => { const t = gl.createTexture(); bind(WORK, gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv(N), gl.RGBA8, N, N, L); params(gl.TEXTURE_2D_ARRAY, L2, gl.LINEAR, gl.REPEAT, true); return t; };
  T.alb = arr(); T.nrm = arr(); T.ga = tex2(gl.RGBA8, 2048, 2048, lv(2048), L2, gl.LINEAR, gl.REPEAT, true); T.gn = tex2(gl.RGBA8, 2048, 2048, lv(2048), L2, gl.LINEAR, gl.REPEAT, true);
  const f1 = gl.createFramebuffer(), f2 = gl.createFramebuffer(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  const make = (pr, k, size, tmp, a1, a2) => {
    gl.viewport(0, 0, size, size); gl.bindFramebuffer(gl.FRAMEBUFFER, f1); a1(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tmp, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); checkFB('material');
    if (optional(pr)) { use(pr); tri(); } else { gl.clearBufferfv(gl.COLOR, 0, [0.72, 0.72, 0.72, 1]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0, 0.5, 1]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, f2); a2(); checkFB('normal');
    if (!okN) { gl.clearBufferfv(gl.COLOR, 0, [0.5, 0.5, 0.5, 1]); return; }
    bind(UNIT.uT0, gl.TEXTURE_2D, tmp); const u = use(P.normal); gl.uniform1f(u.uK, k * size * 0.5); gl.uniform1i(u.uN, size); tri();
  };
  const tmp = tex2(gl.RGBA8, N, N, 1, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE), tmpG = tex2(gl.RGBA8, 2048, 2048, 1, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  for (let i = 0; i < L; i++) {
    make(P.mats[i], S.materials[i].k, N, tmp, () => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.alb, 0, i), () => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.nrm, 0, i));
    progress(0.30 + 0.25 * i / L, 'Mixing plaster, brick, cloth and steel'); await sleep();
  }
  make(P.paving, S.paving.k, 2048, tmpG, () => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.ga, 0), () => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.gn, 0));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f1); gl.deleteFramebuffer(f2);
  for (const t of [T.alb, T.nrm]) { bind(WORK, gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } for (const t of [T.ga, T.gn]) { bind(WORK, gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
  bind(UNIT.uT0, gl.TEXTURE_2D, null); gl.deleteTexture(tmp); gl.deleteTexture(tmpG); for (const q of P.mats) gl.deleteProgram(q.p); gl.deleteProgram(P.paving.p);
  /* sign atlas */
  const sheet = NM.paintAtlas(); T.atlas = gl.createTexture(); bind(WORK, gl.TEXTURE_2D, T.atlas); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, 2048, 2048); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); params(gl.TEXTURE_2D, L2, gl.LINEAR, gl.CLAMP_TO_EDGE, true);
  bind(UNIT.uAlb, gl.TEXTURE_2D_ARRAY, T.alb); bind(UNIT.uNrm, gl.TEXTURE_2D_ARRAY, T.nrm); bind(UNIT.uAtlas, gl.TEXTURE_2D, T.atlas); bind(UNIT.uGA, gl.TEXTURE_2D, T.ga); bind(UNIT.uGN, gl.TEXTURE_2D, T.gn);
}

const drawRange = (c) => gl.drawElements(gl.TRIANGLES, c.end - c.start, gl.UNSIGNED_INT, c.start * 4);

/* Soft-shadowed light from every lamp, plus directional ambient occlusion, stored once per vertex. */
async function bake() {
  const nv = scene.g.nv; LH = Math.ceil(nv / LW); T.la = tex2(gl.RGBA16F, LW, LH, 1, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); T.lb = tex2(gl.RGBA16F, LW, LH, 1, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  const fL = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fL); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.la, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, T.lb, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); checkFB('light'); const okB = optional(P.bake), okA = optional(P.ao);
  gl.clearBufferfv(gl.COLOR, 0, okB ? [0, 0, 0, okA ? 0 : 1] : [0.42, 0.29, 0.18, okA ? 0 : 1]); gl.clearBufferfv(gl.COLOR, 1, okB ? [0, 0, 0, 0] : [0, 0.3, 0, 1]);
  const SN = 512, sh = cubeTex(gl.DEPTH_COMPONENT24, SN, 1, gl.NEAREST, gl.NEAREST), fS = []; for (let i = 0; i < 6; i++) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, sh, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); if (!i) checkFB('shadow'); fS.push(f); }
  const casters = chunks.filter(c => !c.sky && !c.ground), NF = [0.028, 26], points = () => { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.bindFramebuffer(gl.FRAMEBUFFER, fL); gl.viewport(0, 0, LW, LH); };
  gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.bindVertexArray(vao);
  const nl = scene.lights.length;
  for (let q = 0; okB && q < nl; q++) {
    const l = scene.lights[q]; gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); let u = use(P.depth); gl.viewport(0, 0, SN, SN);
    for (let i = 0; i < 6; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, fS[i]); gl.clear(gl.DEPTH_BUFFER_BIT); const m = faceVP(l.p, i, NF[0], NF[1]), pl = planes(m); gl.uniformMatrix4fv(u.uVP, false, m); for (const c of casters) if (visible(pl, c.lo, c.hi)) drawRange(c); }
    points(); u = use(P.bake); bind(UNIT.uSh, gl.TEXTURE_CUBE_MAP, sh); gl.uniform2i(u.uLS, LW, LH); gl.uniform3fv(u.uLP, l.p); gl.uniform3fv(u.uLC, l.c); gl.uniform1f(u.uLR, l.r); gl.uniform2f(u.uNF, NF[0], NF[1]); gl.drawArrays(gl.POINTS, 0, nv);
    if (q % 4 === 3) { gl.flush(); progress(0.56 + 0.24 * q / nl, 'Lighting the lanterns, ' + (q + 1) + ' of ' + nl); await sleep(); }
  }
  bind(UNIT.uSh, gl.TEXTURE_CUBE_MAP, null); for (const f of fS) gl.deleteFramebuffer(f); gl.deleteTexture(sh);
  /* ambient visibility from directions spread over the sphere */
  const AN = 2048, ad = tex2(gl.DEPTH_COMPONENT24, AN, AN, 1, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE), fA = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, ad, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); checkFB('occlusion');
  const ND = 44, soft = chunks.filter(c => !c.shell && !c.ground), ctr = [0.5, 1.5, -2.6], RAD = 15.5;
  for (let i = 0; okA && i < ND; i++) {
    const y = 1 - 2 * (i + 0.5) / ND, s = Math.sqrt(1 - y * y), a = i * 2.399963, d = [Math.cos(a) * s, y, Math.sin(a) * s], f = [-d[0], -d[1], -d[2]], r = nrm(crs(f, Math.abs(y) < 0.95 ? [0, 1, 0] : [1, 0, 0])), up = crs(r, f), e = [ctr[0] + d[0] * 20, ctr[1] + d[1] * 20, ctr[2] + d[2] * 20], m = mul(ortho(RAD, RAD, 0.5, 40), view(e, r, up, f));
    gl.bindVertexArray(vao); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); let u = use(P.depth); gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.viewport(0, 0, AN, AN); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.uVP, false, m); for (const c of soft) drawRange(c);
    points(); u = use(P.ao); bind(UNIT.uT0, gl.TEXTURE_2D, ad); gl.uniform2i(u.uLS, LW, LH); gl.uniformMatrix4fv(u.uLVP, false, m); gl.uniform3fv(u.uDir, d); gl.uniform1f(u.uW, 4 / ND); gl.uniform1f(u.uTx, 0.9 / AN); gl.drawArrays(gl.POINTS, 0, nv);
    if (i % 8 === 7) { gl.flush(); progress(0.80 + 0.08 * i / ND, 'Settling the shadows'); await sleep(); }
  }
  bind(UNIT.uT0, gl.TEXTURE_2D, null); gl.deleteFramebuffer(fA); gl.deleteTexture(ad); gl.deleteFramebuffer(fL); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  bind(UNIT.uLA, gl.TEXTURE_2D, T.la); bind(UNIT.uLB, gl.TEXTURE_2D, T.lb);
}

/* Reflection and bounce-light cubemaps for each area; two passes give one extra bounce. */
async function probePass() {
  const N = 128, LV = lv(N), dum = cubeTex(gl.RGBA8, 1, 1, gl.NEAREST, gl.NEAREST); let prev = scene.probes.map(() => dum);
  const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); const fb = gl.createFramebuffer();
  for (let it = 0; it < 2; it++) {
    const cur = [];
    for (let k = 0; k < scene.probes.length; k++) {
      const t = cubeTex(gl.RGBA16F, N, LV, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); cur.push(t); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0.01, 0.012, 0.02, 1);
      for (let i = 0; i < 6; i++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); if (!i && !k) checkFB('probe'); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const m = faceVP(scene.probes[k].p, i, 0.04, 70), pl = planes(m);
        gl.bindVertexArray(vao); for (const gr of [false, true]) { const u = use(gr ? P.liteG : P.lite); gl.uniformMatrix4fv(u.uVP, false, m); gl.uniform1f(u.uTime, 0); gl.uniform1i(u.uLW, LW); gl.uniform3fv(u.uAmbC, it ? [0.004, 0.005, 0.009] : [0.05, 0.045, 0.045]); for (const c of chunks) if (!!c.ground === gr && visible(pl, c.lo, c.hi)) { bind(UNIT.uCube, gl.TEXTURE_CUBE_MAP, prev[c.probe]); drawRange(c); } }
      }
      bind(WORK, gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    }
    if (it) for (const t of prev) gl.deleteTexture(t); prev = cur; progress(0.90 + 0.04 * it, 'Catching reflections'); await sleep();
  }
  /* exposure from the log-average brightness of the courtyard */
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); const px = new Float32Array(8 * 8 * 4); let s = 0, n = 0;
  for (let i = 0; i < 6; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, prev[0], 4); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) continue; gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.FLOAT, px); for (let j = 0; j < 64; j++) { const y = 0.21 * px[j * 4] + 0.72 * px[j * 4 + 1] + 0.07 * px[j * 4 + 2]; if (y >= 0 && isFinite(y)) { s += Math.log(Math.max(y, 0.002)); n++; } } }
  if (n) { const avg = Math.exp(s / n); exposure = Math.max(0.75, Math.min(1.9, 0.085 / avg)); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); probes = prev;
}

/* ---------------------------------------------------------------- screen targets */
const RT = { w: 0, h: 0 };
function targets() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); let w = Math.max(320, Math.round(cv.clientWidth * dpr)), h = Math.max(200, Math.round(cv.clientHeight * dpr)); const k = Math.min(1, Math.sqrt(quality.maxPix / (w * h))); w = Math.round(w * k); h = Math.round(h * k);
  if (RT.w === w && RT.h === h && RT.q === quality.level) return; const old = RT.kill; if (old) old.forEach(f => f()); const kill = []; RT.kill = kill; RT.w = w; RT.h = h; RT.q = quality.level; cv.width = w; cv.height = h;
  const HDR = gl.R11F_G11F_B10F, C = gl.CLAMP_TO_EDGE, keepT = (t) => { kill.push(() => gl.deleteTexture(t)); return t; }, keepF = () => { const f = gl.createFramebuffer(); kill.push(() => gl.deleteFramebuffer(f)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); return f; }, keepR = () => { const r = gl.createRenderbuffer(); kill.push(() => gl.deleteRenderbuffer(r)); gl.bindRenderbuffer(gl.RENDERBUFFER, r); return r; };
  const sup = gl.getInternalformatParameter(gl.RENDERBUFFER, HDR, gl.SAMPLES), ms = Math.min(quality.msaa, sup && sup.length ? sup[0] : 0); RT.ms = ms;
  RT.color = keepT(tex2(HDR, w, h, 1, gl.LINEAR, gl.LINEAR, C)); RT.resolve = keepF(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, RT.color, 0);
  const depth = (rb, W, H, s) => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb); if (s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); };
  if (ms) { RT.main = keepF(); const c = keepR(); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, HDR, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); depth(keepR(), w, h, ms); } else { RT.main = RT.resolve; depth(keepR(), w, h, 0); } checkFB('main');
  RT.rw = Math.max(64, Math.round(w * quality.refl)); RT.rh = Math.max(64, Math.round(h * quality.refl)); RT.rl = Math.min(7, lv(Math.min(RT.rw, RT.rh))); RT.refl = keepT(tex2(gl.RGBA16F, RT.rw, RT.rh, RT.rl, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, C)); RT.rf = keepF(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, RT.refl, 0); depth(keepR(), RT.rw, RT.rh, 0); checkFB('reflection');
  RT.bloom = []; let bw = w, bh = h; for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); const t = keepT(tex2(HDR, bw, bh, 1, gl.LINEAR, gl.LINEAR, C)), f = keepF(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); RT.bloom.push({ t, f, w: bw, h: bh }); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(UNIT.uRefl, gl.TEXTURE_2D, RT.refl);
}

/* ---------------------------------------------------------------- player */
const cam = { x: 0, y: 1.65, z: 7.5, yaw: 0, pitch: 0, vx: 0, vz: 0, eye: 1.65 }, keys = {}, RADIUS = 0.25;
function reset() { const s = scene.start; cam.x = s.x; cam.z = s.z; cam.yaw = s.yaw; cam.pitch = s.pitch; cam.vx = cam.vz = 0; cam.eye = 1.65; }
function collide(p) {
  for (let it = 0; it < 4; it++) {
    let hit = false;
    for (const s of scene.solids) {
      const dx = p.x - s.x, dz = p.z - s.z;
      if (s.r !== undefined) { const m = s.r + RADIUS, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2); if (d > 1e-5) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } else p.x += m; hit = true; } continue; }
      const lx = dx * s.c + dz * s.s, lz = -dx * s.s + dz * s.c; if (Math.abs(lx) >= s.hx + RADIUS || Math.abs(lz) >= s.hz + RADIUS) continue;
      const cx = Math.max(-s.hx, Math.min(s.hx, lx)), cz = Math.max(-s.hz, Math.min(s.hz, lz)), ex = lx - cx, ez = lz - cz, d2 = ex * ex + ez * ez; let nx = lx, nz = lz;
      if (d2 > 1e-10) { if (d2 >= RADIUS * RADIUS) continue; const d = Math.sqrt(d2); nx = cx + ex / d * RADIUS; nz = cz + ez / d * RADIUS; }
      else { const px = s.hx + RADIUS - Math.abs(lx), pz = s.hz + RADIUS - Math.abs(lz); if (px < pz) nx = (lx < 0 ? -1 : 1) * (s.hx + RADIUS); else nz = (lz < 0 ? -1 : 1) * (s.hz + RADIUS); }
      p.x = s.x + nx * s.c - nz * s.s; p.z = s.z + nx * s.s + nz * s.c; hit = true;
    }
    if (!hit) return true;
  }
  return false;
}
const inside = (p) => scene.walk.some(r => p.x >= r[0] && p.x <= r[1] && p.z >= r[2] && p.z <= r[3]);
function step(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), l = Math.hypot(f, s) || 1, crouch = keys.KeyC, sp = crouch ? 1.0 : (keys.ShiftLeft || keys.ShiftRight ? 3.5 : 1.95), sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw);
  const tx = (sn * f + cs * s) / l * sp, tz = (-cs * f + sn * s) / l * sp, k = 1 - Math.exp(-dt * 12); cam.vx += (tx - cam.vx) * k; cam.vz += (tz - cam.vz) * k; if (!f && !s && Math.hypot(cam.vx, cam.vz) < 0.01) cam.vx = cam.vz = 0;
  const mx = cam.vx * dt, mz = cam.vz * dt, n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.07));
  for (let i = 0; i < n; i++) { const p = { x: cam.x + mx / n, z: cam.z + mz / n }; collide(p); if (!inside(p)) break; cam.x = p.x; cam.z = p.z; }
  cam.eye += ((crouch ? 0.92 : 1.65) - cam.eye) * (1 - Math.exp(-dt * 10)); cam.y = cam.eye;
}

/* ---------------------------------------------------------------- frame */
let time = 0, last = 0, scale = 1, drawn = 0, running = false; const ring = new Float32Array(600); let ringN = 0;
function gather(pl, z) {
  const out = []; const zone = z > -6 ? 'c' : 'p'; const pv = visible(pl, scene.portal.lo, scene.portal.hi) || Math.abs(z + 6) < 0.6;
  for (const c of chunks) { if ((zone === 'c') !== (c.zone === 'c') && !pv) continue; if (visible(pl, c.lo, c.hi)) out.push(c); } return out;
}
function common(p, m, c) {
  const u = use(p); gl.uniformMatrix4fv(u.uVP, false, m); gl.uniform1f(u.uTime, time); gl.uniform1i(u.uLW, LW); gl.uniform3f(u.uAmbC, 0.004, 0.005, 0.009); gl.uniform1f(u.uExp, exposure); gl.uniform3f(u.uCam, cam.x, cam.y, cam.z); gl.uniform3f(u.uFogC, 0.020, 0.019, 0.024);
  if (c) { gl.uniform3fv(u.uRight, c.r); gl.uniform3fv(u.uUpv, c.u); } return u;
}
function drawList(a, u) { let pb = -1; for (const c of a) { if (c.probe !== pb) { pb = c.probe; bind(UNIT.uCube, gl.TEXTURE_CUBE_MAP, probes[pb]); if (u.uPP) { const q = scene.probes[pb]; gl.uniform3fv(u.uPP, q.p); gl.uniform3fv(u.uPLo, q.lo); gl.uniform3fv(u.uPHi, q.hi); } } drawRange(c); drawn += (c.end - c.start) / 3; } }

function render() {
  targets(); drawn = 0; const w = Math.max(2, Math.round(RT.w * scale)), h = Math.max(2, Math.round(RT.h * scale)), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], up = crs(r, f), e = [cam.x, cam.y, cam.z], asp = RT.w / RT.h, fov = asp > 1.2 ? 1.07 : 1.3, vp = mul(persp(fov, asp, 0.045, 90), view(e, r, up, f)), axes = { r, u: up };
  const vis = gather(planes(vp), cam.z), order = (a, b) => a.d - b.d; for (const c of vis) { let d = 0; for (let i = 0; i < 3; i++) { const q = Math.max(c.lo[i] - e[i], 0, e[i] - c.hi[i]); d += q * q; } c.d = d + (c.shell ? 6 : 0) + (c.sky ? 1e6 : 0); }
  const solid = vis.filter(c => !c.ground).sort(order), ground = vis.filter(c => c.ground);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(vao);
  /* mirrored view for the wet paving */
  if (ground.length) {
    const m = new Float32Array(vp); for (let i = 4; i < 8; i++) m[i] = -m[i]; const rl = [];
    for (const c of gather(planes(m), cam.z)) {
      if (c.ground) continue; let d = 0; for (let i = 0; i < 3; i += 2) { const q = Math.max(c.lo[i] - e[i], 0, e[i] - c.hi[i]); d += q * q; }
      if (c.minor && d > 20) continue; /* small goods sit on counters, hidden from distant puddles */
      c.d2 = d + (c.shell ? 6 : 0) + (c.sky ? 1e6 : 0); rl.push(c);
    }
    rl.sort((a, b) => a.d2 - b.d2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.rf); gl.viewport(0, 0, RT.rw, RT.rh); gl.clearColor(0.012, 0.013, 0.02, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); drawList(rl, common(P.lite, m)); gl.frontFace(gl.CCW);
    bind(UNIT.uRefl, gl.TEXTURE_2D, RT.refl); gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.main); gl.viewport(0, 0, w, h); gl.clearColor(0.01, 0.01, 0.015, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  drawList(solid.filter(c => !c.sky), common(P.main, vp, axes));
  if (ground.length) { const u = common(P.ground, vp, axes); gl.uniform2f(u.uInvView, 1 / w, 1 / h); gl.uniform1f(u.uReflLod, RT.rl - 1); gl.uniform4fv(u.uDrip, drip16); drawList(ground, u); }
  const sky = solid.filter(c => c.sky); if (sky.length) drawList(sky, common(P.main, vp, axes));
  /* steam and falling drips */
  gl.bindVertexArray(empty); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (can.drip && cam.z > -6.5) { const u = common(P.drip, vp, axes); gl.uniform4fv(u.uDrip, drip16); gl.drawArrays(gl.TRIANGLES, 0, 96); }
  if (can.steam) { const u = common(P.steam, vp, axes); gl.uniform4fv(u.uSrc, src12); gl.drawArrays(gl.TRIANGLES, 0, nSteam * 42); }
  gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
  if (RT.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.main); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.resolve); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
  /* bloom */
  const B = RT.bloom, sx = w / RT.w, sY = h / RT.h; let u = can.bloom ? use(P.down) : null;
  for (let i = 0; can.bloom && i < B.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i].f); gl.viewport(0, 0, B[i].w, B[i].h); bind(UNIT.uT0, gl.TEXTURE_2D, i ? B[i - 1].t : RT.color); gl.uniform1f(u.uFirst, i ? 0 : 1); gl.uniform2f(u.uScale, i ? 1 : sx, i ? 1 : sY); gl.uniform2f(u.uTexel, 1 / (i ? B[i - 1].w : RT.w), 1 / (i ? B[i - 1].h : RT.h)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); if (can.bloom) { u = use(P.up); gl.uniform1f(u.uGain, 0.85); }
  for (let i = B.length - 1; can.bloom && i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i - 1].f); gl.viewport(0, 0, B[i - 1].w, B[i - 1].h); bind(UNIT.uT0, gl.TEXTURE_2D, B[i].t); gl.uniform2f(u.uTexel, 1 / B[i].w, 1 / B[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RT.w, RT.h); u = use(P.final); bind(UNIT.uT0, gl.TEXTURE_2D, RT.color); bind(UNIT.uT1, gl.TEXTURE_2D, B[0].t); gl.uniform2f(u.uScale, sx, sY); gl.uniform2f(u.uTexel, 1 / RT.w, 1 / RT.h); gl.uniform1f(u.uBloom, 0.06); gl.uniform1f(u.uTime, time); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* resolution follows sustained frame time; it changes a viewport, never an allocation */
const gov = { buf: [], good: 0, cap: 1, lastDrop: 0, before: 0, locked: false };
function govern(ms) {
  if (gov.locked) return; gov.buf.push(ms); if (gov.buf.length < 45) return; const m = gov.buf.sort((a, b) => a - b)[22]; gov.buf = [];
  if (gov.before) { if (m > gov.before * 0.95 && scale < 0.62) { scale = 1; gov.locked = true; gov.before = 0; return; } }
  if (m > 18.6 && scale > 0.61) { if (!gov.before) gov.before = m; scale = Math.max(0.6, scale - 0.1); if (gov.lastDrop) gov.cap = Math.max(0.6, scale); gov.good = 0; }
  else if (m < 17.4) { gov.before = 0; if (scale < gov.cap && ++gov.good > 10) { scale = Math.min(gov.cap, scale + 0.05); gov.lastDrop = 1; gov.good = 0; } }
}
let statT = 0;
function showStats(now) {
  if (stats.hidden || now - statT < 400) return; statT = now; const n = Math.min(ringN, 600); if (n < 10) return; const a = Array.from(ring.subarray(0, n)).sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / n, q = (p) => a[Math.min(n - 1, Math.floor(p * n))];
  stats.textContent = (1000 / avg).toFixed(0) + ' fps   avg ' + avg.toFixed(1) + ' ms   p95 ' + q(0.95).toFixed(1) + '   p99 ' + q(0.99).toFixed(1) + '   max ' + a[n - 1].toFixed(1) + '\n' + Math.round(RT.w * scale) + ' x ' + Math.round(RT.h * scale) + '   ' + RT.ms + 'x AA   ' + Math.round(drawn / 1000) + 'k triangles   quality ' + quality.level + (issues.length ? '\nfallback in use for: ' + issues.join(', ') : '');
}
function frame(now) {
  if (dead) return; requestAnimationFrame(frame); const ms = last ? now - last : 16; last = now; const dt = Math.min(0.05, Math.max(0.001, ms / 1000)); time += dt;
  if (ms < 250) { ring[ringN++ % 600] = ms; if (running) govern(ms); } if (running) step(dt); render(); showStats(now);
}

/* ---------------------------------------------------------------- input and interface */
let dragMode = false, dragging = false, everLocked = false, hintT = 0;
const look = (mx, my) => { if (Math.abs(mx) > 500 || Math.abs(my) > 500) return; cam.yaw += mx * 0.0021; cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch - my * 0.0021)); };
const say = (t) => { hint.textContent = t; hint.className = 'show'; clearTimeout(hintT); hintT = setTimeout(() => { hint.className = ''; }, 3800); };
function lock() { if (!cv.requestPointerLock) { dragMode = true; return; } try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { if (everLocked) say('Click once more to look around'); else if (!dragMode) { dragMode = true; say('Hold the mouse button and drag to look around'); } }); } catch (err) { dragMode = true; } }
function enter() { if (!scene || !probes.length || dead) return; panel.className = ''; running = true; cv.focus(); lock(); say('WASD to walk   Shift to hurry   C to crouch   R to reset   H for help'); }
function setQuality(l) { quality.level = l; quality.msaa = l === 1 ? 0 : l === 2 ? 2 : 4; quality.maxPix = l === 1 ? 1.0e6 : l === 2 ? 1.7e6 : 2.4e6; quality.refl = l === 1 ? 0.33 : 0.5; scale = 1; gov.locked = false; gov.cap = 1; gov.before = 0; gov.buf = []; gov.lastDrop = 0; }
function wire() {
  $('go').addEventListener('click', enter); cv.addEventListener('click', () => { if (running && !document.pointerLockElement && !dragMode) lock(); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { panel.className = ''; dragMode = false; everLocked = true; } else if (running && !dragMode) { for (const k in keys) keys[k] = false; say('Click the scene to look around again   H for help'); } });
  document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv || (dragging && running)) look(e.movementX || 0, e.movementY || 0); });
  cv.addEventListener('mousedown', () => { dragging = true; }); window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (panel.className.indexOf('show') >= 0 && (e.code === 'Enter' || e.code === 'KeyH') && scene && probes.length) { e.preventDefault(); enter(); return; }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!running) return; keys[e.code] = true; if (e.repeat) return;
    if (e.code === 'KeyR') { reset(); say('Back at the courtyard entrance'); } else if (e.code === 'KeyF') stats.hidden = !stats.hidden; else if (e.code === 'KeyH') { panel.className = 'show'; if (document.exitPointerLock) document.exitPointerLock(); }
    else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') { setQuality(+e.code.slice(5)); say('Quality ' + ['low', 'medium', 'high'][quality.level - 1]); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; }); window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; dragging = false; }); document.addEventListener('visibilitychange', () => { last = 0; gov.buf = []; });
}

/* ---------------------------------------------------------------- boot */
async function boot() {
  progress(0.02, 'Laying the paving'); await sleep();
  P.mats = S.materials.map((m, i) => program('material ' + i, S.quadVS, m.fs)); P.paving = program('paving', S.quadVS, S.paving.fs); P.normal = program('normals', S.quadVS, S.normalFS); P.depth = program('depth', S.depthVS, S.depthFS); P.bake = program('bake', S.bakeVS, S.bakeFS); P.ao = program('occlusion', S.bakeVS, S.aoFS);
  P.lite = program('reflection', S.sceneVS, S.liteFS); P.liteG = program('reflection ground', S.sceneVS, S.liteFS, '#define GROUND\n'); P.main = program('surfaces', S.sceneVS, S.mainFS); P.ground = program('wet ground', S.sceneVS, S.groundFS, '#define GROUND\n'); P.steam = program('steam', S.steamVS, S.steamFS); P.drip = program('drips', S.dripVS, S.dripFS); P.down = program('bloom down', S.quadVS, S.downFS); P.up = program('bloom up', S.quadVS, S.upFS); P.final = program('final', S.quadVS, S.finalFS);
  gl.flush(); progress(0.06, 'Raising walls and stalls'); await sleep();
  scene = NM.buildScene(); chunks = scene.g.chunks; for (const c of chunks) c.minor = /goods/.test(c.name); triTotal = scene.g.ni / 3; progress(0.22, 'Setting out the goods'); await sleep(); upload(scene.g);
  if (Math.ceil(scene.g.nv / LW) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) LW = 4096;
  const nd = scene.drips.length; for (let i = 0; i < 16; i++) drip16.set(scene.drips[Math.floor(i * nd / 16)], i * 4); nSteam = Math.min(12, scene.steam.length); for (let i = 0; i < nSteam; i++) src12.set(scene.steam[i], i * 4);
  await settle(P.mats.concat([P.paving, P.normal, P.depth, P.bake, P.ao, P.lite, P.liteG, P.main, P.ground, P.steam, P.drip, P.down, P.up, P.final]), 0.22, 0.30, 'Preparing surfaces for this graphics card');
  await materials();
  for (const k of ['depth', 'lite', 'liteG', 'final']) ready(P[k]); await bake(); await probePass();
  if (!optional(P.main)) { P.main = program('plain surfaces', S.sceneVS, S.simpleFS); ready(P.main); }
  if (!optional(P.ground)) { P.ground = program('plain ground', S.sceneVS, S.simpleFS, '#define GROUND\n'); ready(P.ground); }
  can.steam = optional(P.steam); can.drip = optional(P.drip); can.bloom = optional(P.down) && optional(P.up); progress(0.97, 'Opening the gate'); await sleep();
  console.info('Night market:', scene.g.nv, 'vertices,', triTotal, 'triangles,', scene.lights.length, 'lights, exposure', exposure.toFixed(2));
  /* draw every area once behind the title so nothing is touched for the first time while walking */
  for (const q of [[1.5, -13.4, 0], [1.5, -13.4, 3.14], [1.5, -8, 3.14], [0, 0, 0], [0, 0, 1.57], [0, 0, 3.14], [0, 0, -1.57]]) { cam.x = q[0]; cam.z = q[1]; cam.yaw = q[2]; cam.y = 1.65; render(); }
  const err = gl.getError(); if (err) console.warn('GL error after warm-up: 0x' + err.toString(16));
  scene.g = { nv: scene.g.nv, chunks }; reset(); cam.y = 1.65; progress(1, 'Ready'); $('go').disabled = false; $('go').textContent = 'Walk in'; bar.parentNode.style.visibility = 'hidden'; note.textContent = 'Click, or press Enter'; requestAnimationFrame(frame);
}
wire(); boot().catch((e) => fail('Could not build the scene', (e && (e.stack || e.message)) || e));
})(globalThis.NM);
