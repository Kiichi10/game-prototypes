// え を かく しくみ（そのままの WebGL2・ついかの ぶひん なし）
(function () {
  const R = {};
  let gl;
  const P = {};

  function prog(vs, fs) {
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) + '\n' + s.split('\n').slice(0, 6).join('\n')); return sh; };
    const p = gl.createProgram(); RES.p.push(p); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, inf.name); }
    return { p, u, a: name => gl.getAttribLocation(p, name) };
  }
  const RES = { b: [], v: [], t: [], p: [] };
  function buf(data, target, usage) { const b = gl.createBuffer(); RES.b.push(b); target = target || gl.ARRAY_BUFFER; gl.bindBuffer(target, b); gl.bufferData(target, data, usage || gl.STATIC_DRAW); return b; }
  function vao_() { const v = gl.createVertexArray(); RES.v.push(v); return v; }
  function attr(pr, name, size, stride, off, div) {
    const l = pr.a(name); if (l < 0) return;
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4);
    if (div) gl.vertexAttribDivisor(l, div);
  }

  // ---- かたち を くむ どうぐ（ひこうき・ミサイル）
  function Mesh() { this.v = []; }
  Mesh.prototype.tri = function (a, b, c, mat, inside) {
    let n = M.norm(M.cross(M.sub(b, a), M.sub(c, a)));
    const ce = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (M.dot(n, M.sub(ce, inside)) < 0) { const t = b; b = c; c = t; n = M.mulS(n, -1); }
    for (const p of [a, b, c]) this.v.push({ p, n, mat });
  };
  Mesh.prototype.quad = function (a, b, c, d, mat, inside) { this.tri(a, b, c, mat, inside); this.tri(a, c, d, mat, inside); };
  // わ を つないだ どうたい: secs=[z,w,h,y]  cx=よこ いち
  Mesh.prototype.loft = function (secs, mat, cx, capMat) {
    cx = cx || 0; const K = 8, rings = [];
    for (const s of secs) { const r = []; for (let k = 0; k < K; k++) { const a = (k + 0.5) / K * Math.PI * 2; r.push([cx + s[1] * Math.cos(a), s[3] + s[2] * Math.sin(a), s[0]]); } rings.push(r); }
    for (let i = 0; i < rings.length - 1; i++) {
      const inside = [cx, (secs[i][3] + secs[i + 1][3]) / 2, (secs[i][0] + secs[i + 1][0]) / 2];
      const m = typeof mat === 'function' ? mat(i) : mat;
      for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; this.quad(rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k], m, inside); }
    }
    const cap = (ri, dz) => { const s = secs[ri], c = [cx, s[3], s[0]], inside = [cx, s[3], s[0] + dz];
      for (let k = 0; k < K; k++) this.tri(c, rings[ri][k], rings[ri][(k + 1) % K], capMat == null ? (typeof mat === 'function' ? mat(ri) : mat) : capMat, inside); };
    const dir = Math.sign(secs[1][0] - secs[0][0]);
    cap(0, 0.5 * dir); cap(rings.length - 1, -0.5 * dir);
  };
  // うすい いた: pts=3じげんの かど, th=あつみ の むき
  Mesh.prototype.plate = function (pts, th, mat) {
    const top = pts.map(p => M.add(p, th)), bot = pts.map(p => M.sub(p, th));
    const c = pts.reduce((s, p) => M.add(s, p), [0, 0, 0]).map(x => x / pts.length);
    for (let i = 1; i < pts.length - 1; i++) { this.tri(top[0], top[i], top[i + 1], mat, c); this.tri(bot[0], bot[i], bot[i + 1], mat, c); }
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; this.quad(top[i], top[j], bot[j], bot[i], mat, c); }
  };
  Mesh.prototype.finish = function () {
    // ふちどり ようの なめらかな むき
    const map = new Map(), key = p => p.map(x => Math.round(x * 50)).join(',');
    for (const v of this.v) { const k = key(v.p); const s = map.get(k) || [0, 0, 0]; map.set(k, M.add(s, v.n)); }
    const out = new Float32Array(this.v.length * 10);
    this.v.forEach((v, i) => { const s = M.norm(map.get(key(v.p))); out.set([v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], s[0], s[1], s[2], v.mat], i * 10); });
    return out;
  };

  function jetMesh() {
    const m = new Mesh();
    // どうたい（mat 0=めいさい 1=さき 2=まど 3=くろがね 4=ひかる）
    m.loft([[9.2, 0.04, 0.04, -0.05], [7.2, 0.42, 0.36, 0], [4.4, 0.78, 0.72, 0.05], [1.2, 1.15, 0.92, 0.1], [-3.0, 1.55, 0.86, 0.05], [-6.4, 1.5, 0.74, 0], [-7.4, 1.25, 0.6, 0]], i => i === 0 ? 3 : 0);
    // まど
    m.loft([[5.0, 0.04, 0.04, 0.62], [3.9, 0.40, 0.42, 0.80], [2.4, 0.50, 0.56, 0.92], [0.8, 0.42, 0.40, 0.90], [-0.5, 0.05, 0.05, 0.86]], 2);
    // くうきの くち
    for (const sx of [-1, 1]) m.loft([[2.6, 0.42, 0.40, -0.25], [-1.0, 0.5, 0.45, -0.2]], 0, sx * 1.25, 3);
    for (const sx of [-1, 1]) {
      const X = x => sx * x;
      // つばさ
      m.plate([[X(1.0), 0, 1.8], [X(5.3), 0, -2.5], [X(5.3), 0, -4.65], [X(1.0), 0, -5.0]], [0, 0.11, 0], 0);
      m.plate([[X(5.3), 0, -2.5], [X(6.3), 0, -3.5], [X(6.3), 0, -4.55], [X(5.3), 0, -4.65]], [0, 0.11, 0], 1);
      // うしろの はね
      m.plate([[X(1.0), 0, -5.3], [X(3.5), 0, -7.5], [X(3.5), 0, -8.4], [X(1.0), 0, -7.9]], [0, 0.09, 0], 0);
      // たての はね（そとへ かたむく）
      const c = 0.30, T = [sx * 0.10, -0.03 * 0, 0];
      const F = (z, h) => [X(1.05 + h * c), 0.55 + h, z];
      m.plate([F(-3.9, 0), F(-6.3, 2.0), F(-7.5, 2.0), F(-7.3, 0)], T, 0);
      m.plate([F(-6.3, 2.0), F(-6.9, 2.7), F(-7.6, 2.7), F(-7.5, 2.0)], T, 1);
      // ふきだしぐち
      m.loft([[-7.2, 0.62, 0.58, 0], [-8.5, 0.50, 0.48, 0]], 3, sx * 0.72, 4);
      // つばさの した の たま
      m.loft([[-1.2, 0.03, 0.03, -0.38], [-1.8, 0.16, 0.16, -0.38], [-4.4, 0.16, 0.16, -0.38]], i => i === 0 ? 1 : 3, sx * 3.4);
    }
    return m.finish();
  }
  function linerMesh() {
    const m = new Mesh();
    m.loft([[11, 0.05, 0.05, -0.2], [9.5, 0.9, 0.85, 0], [7, 1.25, 1.25, 0.1], [-5, 1.25, 1.25, 0.1], [-9, 0.7, 0.8, 0.5], [-11.5, 0.15, 0.2, 0.9]], 0);
    m.loft([[9.75, 0.05, 0.05, 0.50], [9.1, 0.66, 0.30, 0.74], [8.3, 0.05, 0.05, 1.02]], 2);
    m.plate([[0, 1.2, -7.4], [0, 4.8, -10.6], [0, 4.8, -11.9], [0, 1.2, -11.0]], [0.11, 0, 0], 1);
    m.loft([[8.0, 0.22, 0.4, -1.75], [7.0, 0.22, 0.4, -1.75]], 3, 0);
    for (const sx of [-1, 1]) {
      const X = x => sx * x;
      m.plate([[X(1.29), 0.50, 6.6], [X(1.29), 0.50, -4.6], [X(1.29), 0.22, -4.6], [X(1.29), 0.22, 6.6]], [sx * 0.03, 0, 0], 2);
      m.plate([[X(1.27), -0.02, 7.2], [X(1.27), -0.02, -5.2], [X(1.27), -0.30, -5.2], [X(1.27), -0.30, 7.2]], [sx * 0.03, 0, 0], 1);
      m.plate([[X(1.1), -0.4, 3.0], [X(10), 0.3, -3.2], [X(10), 0.3, -4.6], [X(1.1), -0.4, -2.2]], [0, 0.13, 0], 0);
      m.plate([[X(10), 0.3, -3.2], [X(10.35), 1.6, -4.4], [X(10.35), 1.6, -4.9], [X(10), 0.3, -4.6]], [sx * 0.09, 0, 0], 1);
      m.loft([[2.0, 0.58, 0.58, -1.15], [-1.2, 0.5, 0.5, -1.15]], 3, sx * 4);
      m.plate([[X(0.7), 0.7, -8.6], [X(4), 0.9, -10.6], [X(4), 0.9, -11.4], [X(0.7), 0.7, -10.8]], [0, 0.1, 0], 0);
      m.loft([[-0.4, 0.26, 0.45, -1.75], [-1.5, 0.26, 0.45, -1.75]], 3, sx * 1.9);
    }
    return m.finish();
  }
  function missileMesh() {
    const m = new Mesh();
    m.loft([[2.4, 0.03, 0.03, 0], [1.7, 0.26, 0.26, 0], [-2.2, 0.26, 0.26, 0]], i => i === 0 ? 1 : 0, 0, 4);
    m.plate([[-0.9, 0, -1.2], [0.9, 0, -1.2], [0.9, 0, -2.2], [-0.9, 0, -2.2]], [0, 0.05, 0], 1);
    m.plate([[0, -0.9, -1.2], [0, 0.9, -1.2], [0, 0.9, -2.2], [0, -0.9, -2.2]], [0.05, 0, 0], 1);
    return m.finish();
  }

  // ばめんを よみこむ（まえの ぶんは すてる）
  R.load = function (canvas, T, opt) {
    if (!gl) { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2'); R.gl = gl; }
    RES.b.forEach(x => gl.deleteBuffer(x)); RES.v.forEach(x => gl.deleteVertexArray(x)); RES.t.forEach(x => gl.deleteTexture(x)); RES.p.forEach(x => gl.deleteProgram(x));
    RES.b.length = RES.v.length = RES.t.length = RES.p.length = 0;
    S.build(T);
    for (const k of ['sky', 'ter', 'tree', 'sea', 'jet', 'pt', 'line', 'box']) P[k] = prog(S[k + 'V'], S[k + 'F']);

    // そら
    R.skyVao = vao_(); gl.bindVertexArray(R.skyVao);
    buf(new Float32Array([-1, -1, 3, -1, -1, 3])); attr(P.sky, 'aP', 2, 2, 0);

    // じめん
    const N = M.GRID, W = M.WORLD, c = W / N, H = M.H, s = N + 1;
    const tv = new Float32Array(s * s * 6);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const o = (j * s + i) * 6, x = -W / 2 + i * c, z = -W / 2 + j * c;
      const hl = H[j * s + Math.max(0, i - 1)], hr = H[j * s + Math.min(N, i + 1)], hd = H[Math.max(0, j - 1) * s + i], hu = H[Math.min(N, j + 1) * s + i];
      const n = M.norm([hl - hr, 2 * c, hd - hu]);
      tv.set([x, H[j * s + i], z, n[0], n[1], n[2]], o);
    }
    const ti = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * s + i, b = a + 1, d = a + s, e = d + 1;
      if (Math.max(H[a], H[b], H[d], H[e]) < -14) continue;
      ti.push(a, d, b, b, d, e);
    }
    R.terVao = vao_(); gl.bindVertexArray(R.terVao);
    buf(tv); attr(P.ter, 'aP', 3, 6, 0); attr(P.ter, 'aN', 3, 6, 3);
    buf(new Uint32Array(ti), gl.ELEMENT_ARRAY_BUFFER); R.terCount = ti.length;

    // たかさ の ず（うみの ふかさ よう）
    const TS = 512, px = new Uint8Array(TS * TS * 4);
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const h = M.height(-W / 2 + (i + 0.5) / TS * W, -W / 2 + (j + 0.5) / TS * W);
      px[(j * TS + i) * 4] = Math.max(0, Math.min(255, (h + 120) / 240 * 255));
    }
    R.hTex = gl.createTexture(); RES.t.push(R.hTex); gl.bindTexture(gl.TEXTURE_2D, R.hTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TS, TS, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // うみ
    R.seaVao = vao_(); gl.bindVertexArray(R.seaVao);
    const E = 60000; buf(new Float32Array([-E, -E, E, -E, -E, E, E, -E, E, E, -E, E])); attr(P.sea, 'aP', 2, 2, 0);

    // き
    const trees = M.trees(opt.trees, T.kinds); R.treeN = trees.length / 5;
    R.treeVao = vao_(); gl.bindVertexArray(R.treeVao);
    buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1])); attr(P.tree, 'aC', 2, 2, 0);
    buf(trees); attr(P.tree, 'aI', 4, 5, 0, 1); attr(P.tree, 'aK', 1, 5, 4, 1);

    // まち（はこ と つつ）
    R.boxN = 0; R.cylN = 0; R.city = null;
    if (M.city && window.CITY) {
      const data = CITY.gen(M.city, opt.city || 1), C = M.city; R.city = [C.x0, C.x1, C.q, C.z1];
      const unit = (sides) => { const v = [], P = (a, n) => v.push(a[0], a[1], a[2], n[0], n[1], n[2]);
        const ring = []; for (let k = 0; k < sides; k++) { const a = (k + 0.5) / sides * Math.PI * 2, r = sides === 4 ? Math.SQRT1_2 : 0.5; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
        for (let k = 0; k < sides; k++) { const a = ring[k], b = ring[(k + 1) % sides], n = M.norm([a[0] + b[0], 0, a[1] + b[1]]);
          P([a[0], 0, a[1]], n); P([a[0], 1, a[1]], n); P([b[0], 1, b[1]], n); P([a[0], 0, a[1]], n); P([b[0], 1, b[1]], n); P([b[0], 0, b[1]], n);
          if (k > 0 && k < sides - 1) { P([ring[0][0], 1, ring[0][1]], [0, 1, 0]); P([a[0], 1, a[1]], [0, 1, 0]); P([b[0], 1, b[1]], [0, 1, 0]); } }
        return new Float32Array(v); };
      const mkc = (sides, inst) => { const vao = vao_(); gl.bindVertexArray(vao); const u = unit(sides); buf(u); attr(P.box, 'aP', 3, 6, 0); attr(P.box, 'aN', 3, 6, 3);
        buf(inst); attr(P.box, 'aI', 3, 10, 0, 1); attr(P.box, 'aS', 3, 10, 3, 1); attr(P.box, 'aC', 4, 10, 6, 1); return { vao, n: u.length / 6, k: inst.length / 10 }; };
      R.boxM = mkc(4, data.box); R.cylM = mkc(12, data.cyl); R.boxN = R.boxM.k; R.cylN = R.cylM.k;
    } else if (window.CITY) CITY.clear();

    // ひこうき・ミサイル
    const mk = data => { const vao = vao_(); gl.bindVertexArray(vao); buf(data);
      attr(P.jet, 'aP', 3, 10, 0); attr(P.jet, 'aN', 3, 10, 3); attr(P.jet, 'aS', 3, 10, 6); attr(P.jet, 'aMat', 1, 10, 9); return { vao, n: data.length / 10 }; };
    R.jet = mk(jetMesh()); R.mis = mk(missileMesh()); R.liner = mk(linerMesh());

    // つぶ
    R.PMAX = 1800; R.pData = new Float32Array(R.PMAX * 8);
    R.ptVao = vao_(); gl.bindVertexArray(R.ptVao);
    buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1])); attr(P.pt, 'aC', 2, 2, 0);
    R.pBuf = buf(R.pData, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(P.pt, 'aP', 4, 8, 0, 1); attr(P.pt, 'aQ', 4, 8, 4, 1);

    // せん
    R.lData = new Float32Array(3 * 256);
    R.lineVao = vao_(); gl.bindVertexArray(R.lineVao);
    R.lBuf = buf(R.lData, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(P.line, 'aP', 3, 3, 0);
    gl.bindVertexArray(null);
  };

  function common(pr, f) {
    gl.useProgram(pr.p);
    if (pr.u.uSun) gl.uniform3fv(pr.u.uSun, M.SUN);
    if (pr.u.uCam) gl.uniform3fv(pr.u.uCam, f.eye);
    if (pr.u.uT) gl.uniform1f(pr.u.uT, f.t);
    if (pr.u.uFog) gl.uniform1f(pr.u.uFog, f.fog);
    if (pr.u.uVP) gl.uniformMatrix4fv(pr.u.uVP, false, f.vp);
  }

  // f = {eye, vp, t, fog, r,u,fw, tan:[x,y], treeFrac}
  R.begin = function (f) {
    R.f = f;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    common(P.sky, f); gl.uniform3fv(P.sky.u.uR, f.r); gl.uniform3fv(P.sky.u.uU, f.u); gl.uniform3fv(P.sky.u.uF, f.fw); gl.uniform2fv(P.sky.u.uTan, f.tan);
    gl.bindVertexArray(R.skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    common(P.ter, f); gl.uniform4fv(P.ter.u.uRw, R.rw || [0, 0, 0, 0]); gl.uniform4fv(P.ter.u.uCity, R.city || [0, 0, 0, 0]); gl.uniform1f(P.ter.u.uStop, R.stop || 0); gl.bindVertexArray(R.terVao); gl.drawElements(gl.TRIANGLES, R.terCount, gl.UNSIGNED_INT, 0);

    if (R.boxN) { common(P.box, f);
      gl.bindVertexArray(R.boxM.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, R.boxM.n, R.boxN);
      if (R.cylN) { gl.bindVertexArray(R.cylM.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, R.cylM.n, R.cylN); }
    }

    common(P.tree, f); gl.uniform3fv(P.tree.u.uR, f.r); gl.uniform3fv(P.tree.u.uU, f.u); gl.uniform3fv(P.tree.u.uF, f.fw);
    gl.bindVertexArray(R.treeVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.floor(R.treeN * (f.treeFrac || 1)));

    common(P.sea, f); gl.uniform3fv(P.sea.u.uC, [Math.round(f.eye[0] / 64) * 64, 0, Math.round(f.eye[2] / 64) * 64]);
    gl.uniform1f(P.sea.u.uWorld, M.WORLD); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.hTex); gl.uniform1i(P.sea.u.uH, 0);
    gl.bindVertexArray(R.seaVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  // pal = {a,b,tip}  glow 0..1
  R.model = function (mesh, mat, pal, glow, outline) {
    const f = R.f; common(P.jet, f);
    gl.uniformMatrix4fv(P.jet.u.uM, false, mat);
    gl.uniform3fv(P.jet.u.uBodyA, pal.a); gl.uniform3fv(P.jet.u.uBodyB, pal.b); gl.uniform3fv(P.jet.u.uTip, pal.tip); gl.uniform1f(P.jet.u.uGlow, glow || 0);
    gl.bindVertexArray(mesh.vao); gl.enable(gl.CULL_FACE);
    if (outline) { gl.cullFace(gl.FRONT); gl.uniform1f(P.jet.u.uOut, outline); gl.drawArrays(gl.TRIANGLES, 0, mesh.n); }
    gl.cullFace(gl.BACK); gl.uniform1f(P.jet.u.uOut, 0); gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    gl.disable(gl.CULL_FACE);
  };

  R.lines = function (pts, n, col) {
    if (n < 2) return; const f = R.f; common(P.line, f);
    gl.uniform4fv(P.line.u.uCol, col); gl.bindVertexArray(R.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.lBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts, 0, n * 3);
    gl.drawArrays(gl.LINE_STRIP, 0, n);
  };

  R.particles = function (n) {
    if (!n) return; const f = R.f; common(P.pt, f);
    gl.uniform3fv(P.pt.u.uR, f.r); gl.uniform3fv(P.pt.u.uU, f.u);
    gl.bindVertexArray(R.ptVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.pBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.pData, 0, n * 8);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
  };

  window.R = R;
})();
