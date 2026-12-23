// みなとの まち を ならべる（はこ と つつ の あつまり）
(function (g) {
  const CITY = { cell: 30, grid: null };
  const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const BLD = ['#8c8fa3', '#a39a8f', '#6f7890', '#b5a48c', '#7a6a78', '#9aa7b5', '#c4b9a6', '#5e6b84', '#a88878', '#d0cbc0'].map(hex);
  const BOX = ['#d8453a', '#2f6fc0', '#f08a2c', '#3f9a58', '#e8e4da', '#f0c43a', '#7a3a8a', '#d8453a', '#2f6fc0'].map(hex);
  const RED = hex('#d23c34'), CON = hex('#8f8c98'), HULL = hex('#34364e'), WHITE = hex('#ecebe4'), DECK = hex('#7a4a3c'), ROOFS = ['#b0524a', '#5a7a9a', '#c8c4b8', '#6a8a6a'].map(hex);
  CITY.P = 76; CITY.ROAD = 16; CITY.PORT = 420;

  // うみぞいの ばしょを きめる（x=0 を みなみから たどって りくに あたる ところ）
  CITY.place = function () {
    let zc = -2000; for (let z = -4800; z < 0; z += 10) if (M.heightRaw(0, z) > 2) { zc = z; break; }
    const q = zc - 200; return { x0: -1444, x1: 1444, q, z1: q + CITY.PORT + CITY.P * 12, h: 9 };
  };

  // → { box: Float32Array, cyl: Float32Array }  1こ = [x,y0,z, sx,sy,sz, r,g,b, ぬりかた]  ぬりかた 0=むじ 1=まど 2=やね
  CITY.gen = function (C, scale) {
    const rnd = M.rng(31337), box = [], cyl = [], cs = CITY.cell;
    const gw = Math.ceil((C.x1 - C.x0 + 200) / cs), gh = Math.ceil((C.z1 - C.q + 600) / cs), grid = new Float32Array(gw * gh);
    CITY.grid = grid; CITY.gw = gw; CITY.gh = gh; CITY.gx = C.x0 - 100; CITY.gz = C.q - 500;
    const mark = (x, z, sx, sz, top) => {
      const i0 = Math.max(0, Math.floor((x - sx / 2 - CITY.gx) / cs)), i1 = Math.min(gw - 1, Math.floor((x + sx / 2 - CITY.gx) / cs));
      const j0 = Math.max(0, Math.floor((z - sz / 2 - CITY.gz) / cs)), j1 = Math.min(gh - 1, Math.floor((z + sz / 2 - CITY.gz) / cs));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (grid[j * gw + i] < top) grid[j * gw + i] = top;
    };
    const B = (x, y0, z, sx, sy, sz, c, st, solid) => { box.push(x, y0, z, sx, sy, sz, c[0], c[1], c[2], st || 0); if (solid !== false) mark(x, z, sx, sz, y0 + sy); };
    const Cy = (x, y0, z, r, h, c) => { cyl.push(x, y0, z, r * 2, h, r * 2, c[0], c[1], c[2], 0); mark(x, z, r * 2, r * 2, y0 + h); };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const h = C.h, q = C.q;

    // きしの かべ と つきだした ふとう
    B(0, -10, q - 2, C.x1 - C.x0, h + 10.6, 12, CON, 0, false);
    const piers = [-980, -420, 260, 900];
    for (const px of piers) {
      B(px, -10, q - 150, 84, h + 10.5, 300, CON, 0);
      // ふね
      if (rnd() < 0.8) { const sx = px + (rnd() < 0.5 ? -72 : 72), sz = q - 150 + (rnd() - 0.5) * 60, L = 210 + rnd() * 50;
        B(sx, -4, sz, 34, 15, L, HULL, 0); B(sx, 11, sz, 36, 2, L + 2, RED, 0, false);
        B(sx, 13, sz - L / 2 + 26, 30, 26, 22, WHITE, 1); B(sx, 39, sz - L / 2 + 22, 8, 10, 8, RED, 0);
        for (let k = 0; k < 7; k++) for (let m = 0; m < 2; m++) { const n = 1 + Math.floor(rnd() * 3); for (let y = 0; y < n; y++) B(sx - 8 + m * 16, 13 + y * 8, sz - L / 2 + 58 + k * 21, 14, 8, 19, pick(BOX), 0); } }
      // クレーン
      for (let k = 0; k < 2; k++) { const cz = q - 60 - k * 150, cx = px;
        for (const lx of [-30, 30]) for (const lz of [-11, 11]) B(cx + lx, h, cz + lz, 5, 62, 5, RED, 0);
        B(cx, h + 62, cz, 150, 7, 9, RED, 0); B(cx, h + 69, cz, 12, 26, 12, RED, 0); B(cx - 18, h + 54, cz, 14, 9, 12, WHITE, 0, false);
        B(cx, h + 40, cz - 11, 66, 4, 4, RED, 0, false); B(cx, h + 40, cz + 11, 66, 4, 4, RED, 0, false); }
    }
    // コンテナの やま
    for (let x = C.x0 + 40; x < C.x1 - 40; x += 34) {
      if (piers.some(p => Math.abs(x - p) < 26)) continue;
      const zone = Math.floor((x - C.x0) / 240), tank = zone % 4 === 2;
      if (tank) continue;
      for (let z = q + 34; z < q + 250; z += 15) {
        if (Math.floor((z - q) / 75) % 2 === 1 && rnd() < 0.5) continue;
        const n = Math.floor(rnd() * rnd() * 5.5); const col = rnd() < 0.5 ? pick(BOX) : null;
        for (let y = 0; y < n; y++) B(x, h + y * 8, z, 28, 8, 12, col || pick(BOX), 0);
      }
    }
    // しろい タンク
    for (let zn = 2; zn * 240 < C.x1 - C.x0; zn += 4) { const bx = C.x0 + zn * 240 + 50;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const r = 22 + rnd() * 6; Cy(bx + i * 60, h, q + 60 + j * 68, r, 20 + rnd() * 22, WHITE); } }
    // そうこ
    for (let x = C.x0 + 70; x < C.x1 - 60; x += 118) { const w = 86 + rnd() * 20, d = 96 + rnd() * 30, hh = 14 + rnd() * 10, z = q + 330;
      B(x, h, z, w, hh, d, pick(BLD), 0); B(x, h + hh, z, w + 3, 3, d + 3, pick(ROOFS), 2, false); }
    // まち（ごばんの め）
    const P = CITY.P, RD = CITY.ROAD, bs = P - RD, zc0 = q + CITY.PORT, nx = Math.floor((C.x1 - C.x0) / P), nz = Math.floor((C.z1 - zc0) / P);
    const dcx = 180, dcz = zc0 + P * 5;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const bx = C.x0 + i * P + RD + bs / 2, bz = zc0 + j * P + RD + bs / 2;
      const dd = Math.hypot((bx - dcx) / 1100, (bz - dcz) / 520), core = Math.max(0, 1 - dd);
      if (rnd() < 0.05 * scale) continue; // あきち
      const split = core > 0.6 && rnd() < 0.55 ? 1 : (rnd() < 0.5 ? 2 : 3);
      const lots = split === 1 ? [[0, 0, bs - 8, bs - 8]] : split === 2 ? [[-bs / 4, 0, bs / 2 - 6, bs - 8], [bs / 4, 0, bs / 2 - 6, bs - 8]] :
        [[-bs / 4, -bs / 4, bs / 2 - 6, bs / 2 - 6], [bs / 4, -bs / 4, bs / 2 - 6, bs / 2 - 6], [-bs / 4, bs / 4, bs / 2 - 6, bs / 2 - 6], [bs / 4, bs / 4, bs / 2 - 6, bs / 2 - 6]];
      for (const L of lots) {
        if (rnd() > scale) continue;
        const w = L[2] * (0.8 + rnd() * 0.2), d = L[3] * (0.8 + rnd() * 0.2);
        let hh = 10 + rnd() * 18 + core * core * (60 + rnd() * 150); if (rnd() < 0.08) hh *= 1.5; hh = Math.min(hh, 235);
        const c = pick(BLD), x = bx + L[0], z = bz + L[1];
        B(x, h, z, w, hh, d, c, 1);
        if (hh > 70 && rnd() < 0.7) { const h2 = hh * (0.18 + rnd() * 0.3); B(x, h + hh, z, w * 0.66, h2, d * 0.66, c, 1); if (rnd() < 0.5) B(x, h + hh + h2, z, 3, 16 + rnd() * 16, 3, RED, 0, false); }
        else if (rnd() < 0.6) B(x + (rnd() - 0.5) * w * 0.4, h + hh, z + (rnd() - 0.5) * d * 0.4, w * 0.3, 4 + rnd() * 3, d * 0.3, CON, 0, false);
        else if (hh < 26) B(x, h + hh, z, w + 2, 2.5, d + 2, pick(ROOFS), 2, false);
      }
    }
    return { box: new Float32Array(box), cyl: new Float32Array(cyl) };
  };
  // その ばしょの たてものの てっぺん（なければ 0）
  CITY.roof = function (x, z) {
    const G = CITY.grid; if (!G) return 0;
    const i = Math.floor((x - CITY.gx) / CITY.cell), j = Math.floor((z - CITY.gz) / CITY.cell);
    if (i < 0 || j < 0 || i >= CITY.gw || j >= CITY.gh) return 0;
    return G[j * CITY.gw + i];
  };
  CITY.clear = function () { CITY.grid = null; };
  if (typeof module !== 'undefined') module.exports = CITY; else g.CITY = CITY;
})(typeof window !== 'undefined' ? window : globalThis);
