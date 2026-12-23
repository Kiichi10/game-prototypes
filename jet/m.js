// けいさん と ちけい（node でも うごく）
(function (g) {
  const M = {};
  M.WORLD = 9600;      // ちけいの ひろさ
  M.GRID = 300;        // ます の かず
  M.SUN = norm([0.5, 0.25, 0.83]);

  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mulS(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  Object.assign(M, { norm, cross, dot, sub, add, mulS, lerp, sstep });

  // ---- ぎょうれつ（れつ ゆうせん）
  M.persp = function (fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
  };
  M.lookAt = function (e, c, u) {
    const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  };
  M.mul = function (a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  };
  M.basis = function (p, l, u, f, s) {
    s = s || 1;
    return [l[0] * s, l[1] * s, l[2] * s, 0, u[0] * s, u[1] * s, u[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, p[0], p[1], p[2], 1];
  };
  M.project = function (vp, p) {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return [x / w, y / w, w];
  };
  // むき: yaw(ψ) pitch(θ) roll(φ) → まえ・うえ・ひだり
  M.orient = function (yaw, pitch, roll) {
    const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const r0 = norm(cross(f, [0, 1, 0]));      // みぎ
    const u0 = cross(r0, f);
    const u = add(mulS(u0, Math.cos(roll)), mulS(r0, Math.sin(roll)));
    const l = cross(u, f);
    return { f, u, l };
  };

  // ---- ノイズ
  function h2(ix, iz) {
    let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }
  function vn(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    let fx = x - ix, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    return lerp(lerp(h2(ix, iz), h2(ix + 1, iz), fx), lerp(h2(ix, iz + 1), h2(ix + 1, iz + 1), fx), fz);
  }
  function fbm(x, z, o) {
    let a = 0.5, s = 0, t = 0;
    for (let i = 0; i < o; i++) { s += a * vn(x, z); t += a; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; a *= 0.5; }
    return s / t;
  }
  M.vn = vn; M.fbm = fbm;

  // ---- しまの たかさ（うみ = 0）
  M.off = [0, 0]; M.mt = 1; M.R = 3900; M.flat = null; M.city = null;
  M.heightRaw = function (x, z) {
    const ox = M.off[0], oz = M.off[1];
    const d = Math.hypot(x, z) / M.R;
    const w = fbm(x / 1500 + 11.3 + ox, z / 1500 + 4.7 + oz, 3);
    const m = 1 - sstep(0.22, 1.0, d + (w - 0.5) * 1.1);
    const e = fbm(x / 1000 + 2.1 + ox, z / 1000 + 8.4 + oz, 5);
    const h = m * 1.0 + e * 0.75 - 0.93;
    if (h <= 0) return h * 260;
    const r = 1 - Math.abs(2 * vn(x / 640 + 3.3 + ox, z / 640 + 7.1 + oz) - 1);
    const mt = sstep(0.16, 0.5, h);
    return h * 170 + mt * (r * r * 560 + e * 150) * M.mt + sstep(0, 0.05, h) * 4;
  };

  // ます に やきつけて つかう
  M.build = function () {
    const N = M.GRID, W = M.WORLD, c = W / N;
    const H = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      H[j * (N + 1) + i] = M.heightRaw(-W / 2 + i * c, -W / 2 + j * c);
    }
    // かっそうろ: まわりを なだらかに つないで たいらに する
    const F = M.flat;
    if (F) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = -W / 2 + i * c, z = -W / 2 + j * c;
      const dx = Math.max(0, Math.abs(x - F.x) - F.hw - 50), dz = Math.max(0, F.z0 - 60 - z, z - F.z1 - 60), d = Math.hypot(dx, dz);
      if (d < 170) { const t = sstep(0, 170, d), k = j * (N + 1) + i; H[k] = lerp(F.h, Math.max(H[k], -6), t); }
    }
    // まち: しかくく たいらに（うみがわは きしの かべ・りくがわは なだらか）
    const C = M.city;
    if (C) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = -W / 2 + i * c, z = -W / 2 + j * c; if (z < C.q) continue;
      const d = Math.hypot(Math.max(0, C.x0 - x, x - C.x1), Math.max(0, z - C.z1));
      if (d < 420) { const t = sstep(0, 420, d), k = j * (N + 1) + i; H[k] = lerp(C.h, H[k], t); }
    }
    M.H = H;
    return H;
  };
  M.height = function (x, z) {
    const N = M.GRID, W = M.WORLD, c = W / N;
    let fx = (x + W / 2) / c, fz = (z + W / 2) / c;
    if (fx < 0 || fz < 0 || fx >= N || fz >= N) return -200;
    const i = Math.floor(fx), j = Math.floor(fz); fx -= i; fz -= j;
    const H = M.H, s = N + 1;
    return lerp(lerp(H[j * s + i], H[j * s + i + 1], fx), lerp(H[(j + 1) * s + i], H[(j + 1) * s + i + 1], fx), fz);
  };
  M.normalAt = function (x, z) {
    const e = M.WORLD / M.GRID;
    return norm([M.height(x - e, z) - M.height(x + e, z), 2 * e, M.height(x, z - e) - M.height(x, z + e)]);
  };

  // たねつき らんすう
  M.rng = function (seed) {
    let s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };

  // き を うえる → [x,y,z,おおきさ,しゅるい+ゆらぎ] ...
  // kinds = いろの くにの わりあい [さかい1, さかい2, さかい3]
  M.trees = function (count, kinds) {
    kinds = kinds || [0.26, 0.5, 0.74];
    const rnd = M.rng(20261222), out = [];
    let tries = 0;
    while (out.length < count * 5 && tries < count * 14) {
      tries++;
      const x = (rnd() - 0.5) * M.WORLD * 0.94, z = (rnd() - 0.5) * M.WORLD * 0.94;
      const h = M.height(x, z);
      if (h < 9 || h > 470) continue;
      if (M.flat && Math.abs(x - M.flat.x) < M.flat.hw + 70 && z > M.flat.z0 - 90 && z < M.flat.z1 + 90) continue;
      if (M.city && x > M.city.x0 - 25 && x < M.city.x1 + 25 && z > M.city.q - 25 && z < M.city.z1 + 25) continue;
      const n = M.normalAt(x, z);
      if (n[1] < 0.73) continue;
      const f = fbm(x / 520 + 31.7 + M.off[0], z / 520 + 12.9 + M.off[1], 3);
      const dens = sstep(0.40, 0.56, f);
      if (rnd() > dens) continue;
      // いろの くに: あか・だいだい・き・みどり が かたまって はえる
      const zc = (fbm(x / 520 + 71.1, z / 520 + 44.3, 2) - 0.5) * 3.0 + 0.5 + (rnd() - 0.5) * 0.12;
      let kind = zc < kinds[0] ? 0 : zc < kinds[1] ? 1 : zc < kinds[2] ? 2 : 3;
      if (rnd() < 0.30) kind = Math.floor(rnd() * 4);
      const sc = 6.5 + rnd() * 5.5 + (kind === 3 ? 1.5 : 0);
      out.push(x, h - sc * 0.2, z, sc, kind + rnd() * 0.98);
      // こぶ を たして もこもこ に
      const ex = rnd() < 0.7 ? (rnd() < 0.4 ? 2 : 1) : 0;
      for (let e = 0; e < ex; e++) {
        const a = rnd() * 6.283, s2 = sc * (0.55 + rnd() * 0.25);
        out.push(x + Math.cos(a) * sc * 0.62, h - sc * 0.2 + sc * (0.1 + rnd() * 0.5), z + Math.sin(a) * sc * 0.62, s2, kind + rnd() * 0.98);
      }
    }
    return new Float32Array(out);
  };

  if (typeof module !== 'undefined') module.exports = M; else g.M = M;
})(typeof window !== 'undefined' ? window : globalThis);
