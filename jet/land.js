// ぴたっと ちゃくりく: わを くぐって おりる → そっと つく → とまる ばしょに とめる
(function () {
  const glc = document.getElementById('gl'), uic = document.getElementById('ui'), ckc = document.getElementById('cock');
  const ui = uic.getContext('2d'), ck = ckc.getContext('2d');
  const touch = matchMedia('(pointer: coarse)').matches, Q = new URLSearchParams(location.search);
  const GY = 2.3, BASE = -0.09, NOSE = 10;   // しゃりんの たかさ・なにも しない ときの おりる かくど・はなさき まで
  const G = window.__L = {
    state: 'load', t: 0, view: 0, stage: 0, save: LSV.load(), lowH: +(Q.get('h') || (touch ? 330 : 300)), treeFrac: 1,
    pl: { p: [0, 280, -4000], yaw: 0, pitch: 0, roll: 0, spd: 112 }, phase: 'air', vs: 0, td: null, res: null, tries: 0, hint: 0,
    rings: [], pts: [], msg: null, stick: null, slow: false, shake: 0, cam: { yaw: 0, pitch: 0, fov: 1.0 },
    I: { x: 0, y: 0, mouse: null, slow: false }, rw: null
  };
  const PAL = { a: [0.96, 0.96, 0.98], b: [0.96, 0.96, 0.98], tip: [0.16, 0.45, 0.85] };
  let CW = 0, CH = 0, dpr = 1; const B = {};
  function resize() {
    CW = innerWidth; CH = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    const lh = G.lowH, lw = Math.max(160, Math.round(lh * CW / CH / 2) * 2);
    glc.width = lw; glc.height = lh; ckc.width = lw; ckc.height = lh; uic.width = Math.round(CW * dpr); uic.height = Math.round(CH * dpr);
    const s = G.s = Math.max(0.40, Math.min(1.35, Math.min(CW / 900, CH / 430)));
    const sb = Math.max(0.72, s); B.slow = { x: CW - 104 * sb, y: CH - 104 * sb, r: 74 * sb };
    B.view = { x: CW - 82 * s, y: 46 * s, w: 130 * s, h: 60 * s };
    B.back = { x: CW - 222 * s, y: 46 * s, w: 116 * s, h: 60 * s };
    B.start = { x: CW / 2, y: CH * 0.72, w: 320 * s, h: 96 * s };
    B.again = { x: CW / 2 - 290 * s, y: CH * 0.86, w: 250 * s, h: 80 * s };
    B.next = { x: CW / 2, y: CH * 0.86, w: 250 * s, h: 80 * s };
    B.sel = { x: CW / 2 + 290 * s, y: CH * 0.86, w: 250 * s, h: 80 * s };
    const n = LAND.length, tw = Math.min(158 * s, (CW - 40 * s) / n - 10 * s), gap = tw + 10 * s;
    for (let i = 0; i < n; i++) B['st' + i] = { x: CW / 2 + (i - (n - 1) / 2) * gap, y: CH * 0.57, w: tw, h: Math.min(230 * s, CH * 0.6) };
  }
  addEventListener('resize', resize);
  const hit = (n, x, y) => { const b = B[n]; return b.w ? Math.abs(x - b.x) < b.w / 2 + 6 && Math.abs(y - b.y) < b.h / 2 + 6 : Math.hypot(x - b.x, y - b.y) < b.r + 10; };
  function say(s, big, t) { G.msg = { s, big, t: t || 2.4 }; }
  function puff(p, v, size, grow, kind, max, a) { if (G.pts.length > 500) G.pts.shift(); G.pts.push({ p: p.slice(), v: v || [0, 0, 0], size, grow, kind, life: 0, max, seed: Math.random(), a: a == null ? 1 : a }); }

  // ---------------- くうこうを よみこむ
  function loadStage(i, then) {
    G.state = 'load'; G.stage = i; drawUI();
    setTimeout(function () {
      try {
        const st = LAND[i], T = TH[st.th];
        M.off = st.off; M.mt = st.mt; M.SUN = M.norm(T.sunDir); M.flat = null;
        let coast = -2400; for (let z = -4600; z < 0; z += 20) if (M.heightRaw(0, z) > 2) { coast = z; break; }
        const z0 = coast - 500; G.rw = { x: 0, z0, z1: z0 + 1500, hw: 46, h: 10, stop: z0 + st.stopAt };
        M.flat = G.rw; M.build(); R.load(glc, T, { trees: +(Q.get('trees') || (touch ? 80000 : 150000)) });
        R.rw = [0, z0, z0 + 1500, 46]; R.stop = G.rw.stop; G.fog = T.fog; G.loaded = i; approach(); then();
      } catch (err) { console.error(err); G.err = String(err); G.state = 'err'; drawUI(); }
    }, 40);
  }
  // さいしょの いち へ（やりなおし も ここ）
  function approach() {
    const st = LAND[G.stage], rw = G.rw, pl = G.pl;
    pl.p = [st.ox, rw.h + GY + 270, rw.z0 - 2700]; pl.yaw = 0; pl.pitch = BASE; pl.roll = 0; pl.spd = 112;
    G.cam.yaw = 0; G.cam.pitch = BASE; G.phase = 'air'; G.float = 0; G.alt = 270; G.td = null; G.pts.length = 0; G.hint = 0; G.shake = 0; G.ringN = 0; G.ringT = 0;
    G.rings = []; const az = rw.z0 + 300;
    for (let k = 1; k <= 7; k++) { const q = k / 8, z = pl.p[2] + (az - pl.p[2]) * q, e = Math.min(1, q * 1.7), sm = e * e * (3 - 2 * e);
      G.rings.push({ p: [st.ox * (1 - sm), rw.h + GY + 270 * (1 - q), z], got: 0 }); }
  }
  function play(i) {
    const go = function () { approach(); G.tries = 0; G.res = null; G.state = 'play';
      say(LAND[i].wind ? 'かぜに ながされるよ。わを くぐろう' : 'わを くぐって おりよう', false, 3.5); };
    if (G.loaded === i) go(); else loadStage(i, go);
  }
  function goAround(s) { G.tries++; approach(); say(s, false, 2.6); A.tap(); }
  function finish(over) {
    const rw = G.rw, td = G.td, err = G.pl.p[2] + NOSE - rw.stop;
    const r = LSV.score(td.vs, td.off, td.z, err, over); r.err = err; r.over = over; r.vs = td.vs;
    r.newBest = r.total > G.save.best[G.stage]; if (r.newBest) G.save.best[G.stage] = r.total;
    G.save.open = Math.max(G.save.open, Math.min(LAND.length, G.stage + 2)); r.saved = LSV.save(G.save);
    const low = Math.min(r.soft / 40, r.center / 30, r.stop / 30);
    r.tip = r.total >= 85 ? 'かんぺき！ おきゃくさんも にっこり' : low === r.soft / 40 ? 'つく まえに うえへ ひくと ふわっと おりるよ' : low === r.center / 30 ? 'まんなかの しろい せんを ねらおう' : 'ブレーキを はなして すこしずつ ちかづこう';
    G.res = r; G.state = 'result'; G.view = 0; A.fanfare();
  }

  // ---------------- そうさ
  const down = {}, ptr = {};
  addEventListener('keydown', e => { if (e.repeat) return; down[e.code] = 1;
    if (e.code === 'Enter' && G.state === 'title') { A.init(); G.state = 'select'; }
    if (e.code === 'KeyV' && G.state === 'play') G.view = (G.view + 1) % 3;
    if (e.code === 'Space') e.preventDefault(); });
  addEventListener('keyup', e => { down[e.code] = 0; });
  uic.addEventListener('pointerdown', e => {
    e.preventDefault(); const x = e.clientX, y = e.clientY; A.init();
    if (G.state === 'title') { if (hit('start', x, y)) { A.tap(); G.state = 'select'; } return; }
    if (G.state === 'select') { for (let i = 0; i < LAND.length; i++) if (hit('st' + i, x, y)) { A.tap(); if (i < G.save.open) play(i); else G.shakeSel = 0.4; return; } return; }
    if (G.state === 'result') {
      if (hit('again', x, y)) { A.tap(); play(G.stage); } else if (G.stage + 1 < LAND.length && hit('next', x, y)) { A.tap(); play(G.stage + 1); } else if (hit('sel', x, y)) { A.tap(); G.state = 'select'; }
      return; }
    if (G.state !== 'play') return;
    if (hit('slow', x, y)) { ptr[e.pointerId] = 'slow'; G.I.slow = true; return; }
    if (hit('view', x, y)) { G.view = (G.view + 1) % 3; A.tap(); return; }
    if (hit('back', x, y)) { A.tap(); G.state = 'select'; G.view = 0; return; }
    if (e.pointerType !== 'mouse' && !G.stick) { ptr[e.pointerId] = 'stick'; G.stick = { ox: x, oy: y, dx: 0, dy: 0 }; }
  });
  uic.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { G.I.mouse = [e.clientX, e.clientY]; return; }
    if (ptr[e.pointerId] === 'stick' && G.stick) { let dx = e.clientX - G.stick.ox, dy = e.clientY - G.stick.oy; const l = Math.hypot(dx, dy);
      if (l > 70) { dx *= 70 / l; dy *= 70 / l; } G.stick.dx = dx; G.stick.dy = dy; }
  });
  const up = e => { const k = ptr[e.pointerId]; delete ptr[e.pointerId]; if (k === 'stick') G.stick = null; if (k === 'slow') G.I.slow = false; };
  uic.addEventListener('pointerup', up); uic.addEventListener('pointercancel', up); uic.addEventListener('contextmenu', e => e.preventDefault());
  function readInput() {
    const I = G.I; let x = 0, y = 0;
    const kx = (down.ArrowRight || down.KeyD ? 1 : 0) - (down.ArrowLeft || down.KeyA ? 1 : 0), ky = (down.ArrowUp || down.KeyW ? 1 : 0) - (down.ArrowDown || down.KeyS ? 1 : 0);
    if (kx || ky) { x = kx; y = ky; I.mouse = null; }
    else if (G.stick) { x = G.stick.dx / 70; y = -G.stick.dy / 70; }
    else if (I.mouse) { x = (I.mouse[0] - CW / 2) / (CW * 0.32); y = -(I.mouse[1] - CH / 2) / (CH * 0.32); if (Math.hypot(x, y) < 0.1) { x = 0; y = 0; } x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); }
    I.x = x; I.y = y; G.slow = I.slow || !!down.Space || !!down.ShiftLeft || !!down.ShiftRight;
  }

  // ---------------- すすめる
  function update(dt) {
    const pl = G.pl, I = G.I, rw = G.rw, st = LAND[G.stage], playing = G.state === 'play';
    if (playing) readInput(); else { I.x = 0; I.y = 1; G.slow = false; }
    if (G.phase === 'air') {
      pl.roll += (I.x * 0.6 - pl.roll) * Math.min(1, dt * 3.5); pl.yaw -= pl.roll * 0.55 * dt;
      const tp = playing ? Math.max(-0.33, Math.min(0.14, BASE + I.y * 0.24)) : 0;
      pl.pitch += (tp - pl.pitch) * Math.min(1, dt * 2.2);
      pl.spd += ((G.slow ? 78 : 112) - pl.spd) * Math.min(1, dt * 0.8);
      // ひきすぎて うかんだ ままに ならない: ひくい ところで ひきつづけると すこしずつ しずむ
      G.float = (G.alt || 999) < 60 && pl.pitch > BASE + 0.03 ? (G.float || 0) + dt : 0;
      const o = M.orient(pl.yaw, pl.pitch, pl.roll), vy = o.f[1] * pl.spd - Math.max(0, 90 - pl.spd) * 0.1 - Math.min(3, (G.float || 0) * 0.6);
      pl.p[0] += (o.f[0] * pl.spd + (playing ? st.wind : 0)) * dt; pl.p[1] += vy * dt; pl.p[2] += o.f[2] * pl.spd * dt; G.vs = -vy;
      const gh = Math.max(M.height(pl.p[0], pl.p[2]), 0), h = pl.p[1] - gh - GY; G.alt = h;
      if (!playing) { if (pl.p[2] > rw.z1 + 900) approach(); }
      else {
        for (const r of G.rings) if (!r.got && pl.p[2] >= r.p[2]) { r.got = Math.hypot(pl.p[0] - r.p[0], pl.p[1] - r.p[1]) < 52 ? 1 : -1;
          if (r.got > 0) { G.ringN = (G.ringN || 0) + 1; G.ringT = 0.6; A.chime(G.ringN - 1); } }
        if (h < 80 && G.hint < 1 && pl.p[2] > rw.z0 - 700) { G.hint = 1; say('もうすぐ じめん。うえに ひく じゅんび', false, 2.2); }
        if (h < 26 && G.hint < 2) { G.hint = 2; say('いまだ！ うえに ひこう', false, 2); A.tap(); }
        const onRw = Math.abs(pl.p[0] - rw.x) < rw.hw && pl.p[2] > rw.z0 && pl.p[2] < rw.z1;
        if (h <= 0) {
          if (onRw) { G.td = { vs: G.vs, off: Math.abs(pl.p[0] - rw.x), z: pl.p[2] - rw.z0, spd: pl.spd }; G.phase = 'roll'; pl.p[1] = rw.h + GY;
            const hard = G.vs > 9; G.shake = hard ? 0.6 : 0.15; if (hard) A.boom(); else A.tap();
            for (let k = 0; k < (hard ? 10 : 5); k++) puff([pl.p[0] + (Math.random() - 0.5) * 6, rw.h + 1, pl.p[2] - 2], [(Math.random() - 0.5) * 14, 5, -20], 2.5, 6, 0, 1.2, 0.9);
            say(hard ? 'どしん！ ブレーキで とまろう' : G.vs < 4 ? 'ふわっと ついた！ ブレーキで とまろう' : 'ついた！ ブレーキで とまろう', false, 2.6); }
          else goAround(pl.p[2] < rw.z0 ? 'てまえ すぎた。もういちど' : 'かっそうろに おりよう。もういちど');
        } else if (pl.p[2] > rw.z0 + 1000) goAround('いきすぎた。もういちど');
        else if (Math.abs(pl.p[0]) > 1700 || pl.p[1] > 900) goAround('はなれすぎた。もういちど');
      }
    } else { // じめんを はしる
      pl.pitch += (0 - pl.pitch) * Math.min(1, dt * 3); pl.roll += (0 - pl.roll) * Math.min(1, dt * 5);
      pl.yaw += (-I.x * 0.10 - pl.yaw) * Math.min(1, dt * 2);
      const dec = G.slow ? 30 : 5; pl.spd = Math.max(0, pl.spd - dec * dt);
      pl.p[0] = Math.max(-40, Math.min(40, pl.p[0] + Math.sin(pl.yaw) * pl.spd * dt)); pl.p[2] += Math.cos(pl.yaw) * pl.spd * dt; pl.p[1] = rw.h + GY; G.vs = 0; G.alt = 0;
      if (G.slow && pl.spd > 8 && Math.random() < 0.5) puff([pl.p[0] + (Math.random() < 0.5 ? -4 : 4), rw.h + 2, pl.p[2] + 1], [0, 3, pl.spd * 0.5], 2, 5, 0, 0.9, 0.8);
      if (playing) { const over = pl.p[2] + NOSE > rw.z1 - 12; if (over) pl.spd = 0; if (pl.spd <= 0.3) finish(over); }
    }
    G.o = M.orient(pl.yaw, pl.pitch, pl.roll);
    for (let i = G.pts.length - 1; i >= 0; i--) { const p = G.pts[i]; p.life += dt; if (p.life >= p.max) { G.pts.splice(i, 1); continue; }
      p.p[0] += p.v[0] * dt; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt; p.size = Math.max(0.2, p.size + p.grow * dt); }
    if (G.ringT > 0) G.ringT -= dt; if (G.msg) G.msg.t -= dt; G.shake = Math.max(0, G.shake - dt); if (G.shakeSel > 0) G.shakeSel -= dt;
    A.engine(pl.spd, G.phase === 'roll' && G.slow ? 0.8 : 0, playing);
  }

  // ---------------- かく
  function camera(dt) {
    const pl = G.pl, o = G.o, c = G.cam, k = Math.min(1, dt * 5), playing = G.state === 'play';
    c.yaw += (pl.yaw - c.yaw) * k; c.pitch += (pl.pitch - c.pitch) * k;
    let eye, tg, upv, fov = 1.0;
    if (G.view === 1 && playing) { eye = M.add(M.add(pl.p, M.mulS(o.f, 10.2)), M.mulS(o.u, 1.3)); tg = M.add(eye, o.f); upv = o.u; fov = 1.15; }
    else if (G.view === 2 && playing) { eye = M.add(pl.p, [0, 330, 0]); tg = pl.p; upv = [Math.sin(c.yaw), 0, Math.cos(c.yaw)]; fov = 0.95; }
    else { const oc = M.orient(c.yaw, c.pitch * 0.5, 0); eye = M.add(M.add(pl.p, M.mulS(oc.f, -50)), [0, 15, 0]); tg = M.add(pl.p, M.mulS(o.f, 40));
      upv = [0, 1, 0]; eye[1] = Math.max(eye[1], Math.max(M.height(eye[0], eye[2]), 0) + 6); }
    if (G.shake > 0) eye = M.add(eye, [(Math.random() - 0.5) * G.shake * 6, (Math.random() - 0.5) * G.shake * 6, 0]);
    c.fov += (fov - c.fov) * Math.min(1, dt * 4);
    const asp = glc.width / glc.height, vp = M.mul(M.persp(c.fov, asp, 2, 45000), M.lookAt(eye, tg, upv));
    const fw = M.norm(M.sub(tg, eye)), r = M.norm(M.cross(fw, upv)), u = M.cross(r, fw), th = Math.tan(c.fov / 2);
    return { eye, vp, t: G.t, fog: G.fog || 0.00016, r, u, fw, tan: [th * asp, th], treeFrac: G.treeFrac };
  }
  function draw(dt) {
    const pl = G.pl, o = G.o, f = camera(dt), cockpit = G.view === 1 && G.state === 'play';
    R.begin(f);
    if (!cockpit) R.model(R.liner, M.basis(pl.p, o.l, o.u, o.f, G.view === 2 && G.state === 'play' ? 1.7 : 1), PAL, 0, 0.16);
    const d = R.pData; let n = 0;
    for (const p of G.pts) { const q = p.life / p.max, b = n * 8; d[b] = p.p[0]; d[b + 1] = p.p[1]; d[b + 2] = p.p[2]; d[b + 3] = p.size; d[b + 4] = p.kind; d[b + 5] = p.a * (1 - q * 0.8); d[b + 6] = p.seed; d[b + 7] = q; n++; }
    if (G.state === 'play' && G.phase === 'air') for (const r of G.rings) if (!r.got) { const b = n * 8; d[b] = r.p[0]; d[b + 1] = r.p[1]; d[b + 2] = r.p[2]; d[b + 3] = 46; d[b + 4] = 3; d[b + 5] = 1; d[b + 6] = 0.3; d[b + 7] = 0; n++; }
    R.particles(n);
    drawUI();
    ckc.style.display = cockpit ? 'block' : 'none';
    if (cockpit) U.cockpit(ck, ckc.width, ckc.height, { t: G.t, roll: pl.roll, pitch: pl.pitch, yaw: pl.yaw, spd: pl.spd, alt: G.alt || 0, boostAmt: G.slow ? 0.2 : 0.6, radar: [] });
  }

  function drawUI() {
    const c = ui, W = CW, H = CH, s = G.s, txt = U.txt, rr = U.rr, star = U.star;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const box = (b, label, col, size) => { rr(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 18 * s); c.fillStyle = col; c.fill(); c.lineWidth = 5 * s; c.strokeStyle = '#fff6d8'; c.stroke(); txt(c, label, b.x, b.y + 2, (size || 40) * s, '#fff', 'center', 'rgba(30,20,40,0.6)'); };
    const dark = (b, label) => { rr(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 14 * s); c.fillStyle = 'rgba(22,18,40,0.62)'; c.fill(); txt(c, label, b.x, b.y + 1, 30 * s, '#fff'); };
    if (G.state === 'load') { txt(c, 'じゅんび ちゅう…', W / 2, H / 2, 40 * s, '#fff', 'center', '#2a2440'); return; }
    if (G.state === 'err') { txt(c, 'この きかいでは うごかせません', W / 2, H / 2, 30 * s, '#fff', 'center', '#2a2440'); return; }
    if (G.state === 'title') {
      txt(c, 'ぴたっと ちゃくりく', W / 2, H * 0.27, 80 * s, '#fff6d8', 'center', '#2a2148');
      txt(c, 'そっと おりて、ぴたっと とめよう', W / 2, H * 0.45, 34 * s, '#fff', 'center', '#2a2148');
      box(B.start, 'あそぶ', '#2f7fd0', 50);
      if (H > W) txt(c, 'よこむきに すると みやすいよ', W / 2, H * 0.86, 30 * s, '#ffe066', 'center', '#2a2148');
      if (!touch) txt(c, 'マウスで そうじゅう ・ スペースで ゆっくり／ブレーキ ・ V で みかた', W / 2, H - 22 * s, 18 * s, '#fff', 'center', '#2a2148');
      return;
    }
    if (G.state === 'select') {
      c.fillStyle = 'rgba(20,16,40,0.50)'; c.fillRect(0, 0, W, H);
      txt(c, 'どの くうこうに おりる？', W / 2, H * 0.14, 50 * s, '#fff6d8', 'center', '#2a2148');
      for (let i = 0; i < LAND.length; i++) {
        const b = B['st' + i], st = LAND[i], T = TH[st.th], open = i < G.save.open, best = G.save.best[i];
        const sh = !open && G.shakeSel > 0 ? Math.sin(G.t * 50) * 5 * s : 0, x = b.x - b.w / 2 + sh, y = b.y - b.h / 2;
        c.save(); rr(c, x, y, b.w, b.h, 16 * s); c.clip();
        const gr = c.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, T.sky[5]); gr.addColorStop(0.5, T.sky[2]); gr.addColorStop(0.66, T.sky[1]); gr.addColorStop(0.67, T.grass[1]); gr.addColorStop(1, T.grass[0]);
        c.fillStyle = gr; c.fillRect(x, y, b.w, b.h);
        c.fillStyle = '#3a3946'; c.beginPath(); c.moveTo(b.x + sh - b.w * 0.05, y + b.h * 0.67); c.lineTo(b.x + sh + b.w * 0.05, y + b.h * 0.67); c.lineTo(b.x + sh + b.w * 0.3, y + b.h); c.lineTo(b.x + sh - b.w * 0.3, y + b.h); c.fill();
        c.fillStyle = 'rgba(20,16,40,0.60)'; c.fillRect(x, y + b.h * 0.70, b.w, b.h * 0.30);
        if (!open) { c.fillStyle = 'rgba(20,16,40,0.66)'; c.fillRect(x, y, b.w, b.h); }
        c.restore();
        rr(c, x, y, b.w, b.h, 16 * s); c.lineWidth = 4 * s; c.strokeStyle = open ? '#fff6d8' : '#6a6290'; c.stroke();
        txt(c, String(i + 1), b.x + sh, y + b.h * 0.19, 56 * s, open ? '#fff' : '#8a84a8', 'center', '#2a2148');
        const nm = st.name.split(' '), fs = Math.min(26 * s, b.w / 5.2);
        txt(c, nm[0], b.x + sh, y + b.h * 0.79, fs, open ? '#fff' : '#8a84a8'); txt(c, nm[1] || '', b.x + sh, y + b.h * 0.91, fs, open ? '#fff' : '#8a84a8');
        if (!open) { const lx = b.x + sh, ly = y + b.h * 0.48, q = 15 * s; c.lineWidth = 6 * s; c.strokeStyle = '#c8c2e0'; c.beginPath(); c.arc(lx, ly - q * 0.7, q * 0.7, Math.PI, 0); c.stroke(); rr(c, lx - q, ly - q * 0.7, q * 2, q * 1.6, 4 * s); c.fillStyle = '#c8c2e0'; c.fill(); }
        else if (best > 0) { const ns = best >= 85 ? 3 : best >= 60 ? 2 : 1, q = Math.min(15 * s, b.w / 9); for (let k = 0; k < 3; k++) { c.globalAlpha = k < ns ? 1 : 0.25; star(c, b.x + (k - 1) * q * 2.3, y + b.h * 0.42, q); } c.globalAlpha = 1;
          txt(c, best + 'てん', b.x, y + b.h * 0.58, Math.min(26 * s, b.w / 5), '#ffe066', 'center', '#2a2148'); }
      }
      return;
    }
    if (G.state === 'result') {
      const r = G.res, pw = Math.min(720 * s, W - 30), px = W / 2 - pw / 2, py = H * 0.04, ph = H * 0.72;
      c.fillStyle = 'rgba(20,16,40,0.35)'; c.fillRect(0, 0, W, H);
      rr(c, px, py, pw, ph, 20 * s); c.fillStyle = 'rgba(24,20,44,0.90)'; c.fill(); c.lineWidth = 4 * s; c.strokeStyle = '#fff6d8'; c.stroke();
      for (let k = 0; k < 3; k++) { c.globalAlpha = k < r.stars ? 1 : 0.22; star(c, W / 2 + (k - 1) * 74 * s, py + ph * 0.13, 30 * s); } c.globalAlpha = 1;
      txt(c, r.total + ' てん', W / 2, py + ph * 0.32, 60 * s, '#ffe066', 'center', '#2a2148');
      if (r.newBest) txt(c, 'しんきろく！', px + pw - 110 * s, py + ph * 0.32, 26 * s, '#aef0c0');
      const rows = [['ふわっと', r.soft, 40, r.vs < 4 ? 'そっと ついた' : r.vs > 9 ? 'どしん' : 'まずまず'], ['まんなか', r.center, 30, ''], ['ぴたっと', r.stop, 30, r.over ? 'いきすぎた' : (Math.abs(r.err) < 8 ? 'ぴったり！' : (r.err < 0 ? 'てまえ ' : 'いきすぎ ') + Math.round(Math.abs(r.err) / 2))]];
      rows.forEach((w, k) => { const y = py + ph * (0.50 + k * 0.125), bx = px + 190 * s, bw = pw - 500 * s;
        txt(c, w[0], px + 30 * s, y, 30 * s, '#fff', 'left'); rr(c, bx, y - 13 * s, bw, 26 * s, 8 * s); c.fillStyle = '#3a3460'; c.fill();
        if (w[1] > 0) { rr(c, bx, y - 13 * s, Math.max(16 * s, bw * w[1] / w[2]), 26 * s, 8 * s); c.fillStyle = w[1] / w[2] > 0.8 ? '#6adf7a' : w[1] / w[2] > 0.45 ? '#ffd23a' : '#ff7a5a'; c.fill(); }
        txt(c, w[1] + '/' + w[2], bx + bw + 14 * s, y, 26 * s, '#ffe066', 'left'); txt(c, w[3], px + pw - 18 * s, y, 20 * s, '#cfc8ee', 'right'); });
      txt(c, r.tip, W / 2, py + ph * 0.90, 26 * s, '#fff6d8');
      box(B.again, 'もういちど', '#c9772a', 36); if (G.stage + 1 < LAND.length) box(B.next, 'つぎへ', '#2f7fd0', 40); box(B.sel, 'えらぶ', '#4a5a9a', 40);
      return;
    }
    // あそんで いる とき の けいき
    const pl = G.pl, rw = G.rw, roll = G.phase === 'roll';
    rr(c, 14 * s, 14 * s, 300 * s, 108 * s, 14 * s); c.fillStyle = 'rgba(22,18,40,0.70)'; c.fill();
    const rem = Math.round((rw.stop - (pl.p[2] + NOSE)) / 2);
    txt(c, roll ? (rem >= 0 ? 'とまるまで' : 'いきすぎ') : 'たかさ', 28 * s, 42 * s, 22 * s, '#cfc8ee', 'left');
    txt(c, roll ? String(Math.abs(rem)) : String(Math.max(0, Math.round((G.alt || 0) / 2))), 300 * s, 43 * s, 40 * s, roll && rem < 0 ? '#ff7a5a' : '#7dffb0', 'right');
    txt(c, 'はやさ', 28 * s, 94 * s, 22 * s, '#cfc8ee', 'left'); txt(c, String(Math.round(pl.spd * 2)), 300 * s, 95 * s, 40 * s, '#ffe066', 'right');
    if (!roll && (G.alt || 0) < 130) { // おりる はやさ の めもり（つく まえ だけ）
      const x = 30 * s, y = 144 * s, h = Math.min(150 * s, H - 144 * s - 150 * s), v = Math.max(0, Math.min(16, G.vs)), good = G.vs <= 4, bad = G.vs > 9;
      rr(c, x - 12 * s, y - 8 * s, 150 * s, h + 16 * s, 12 * s); c.fillStyle = 'rgba(22,18,40,0.62)'; c.fill();
      c.fillStyle = '#ff7a5a'; c.fillRect(x, y, 18 * s, h); c.fillStyle = '#ffd23a'; c.fillRect(x, y, 18 * s, h * 9 / 16); c.fillStyle = '#6adf7a'; c.fillRect(x, y, 18 * s, h * 4 / 16);
      const yy = y + h * v / 16; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 22 * s, yy); c.lineTo(x + 42 * s, yy - 11 * s); c.lineTo(x + 42 * s, yy + 11 * s); c.fill();
      txt(c, good ? 'そっと' : bad ? 'はやい' : 'ふつう', x + 50 * s, y + h * 0.5, 26 * s, good ? '#6adf7a' : bad ? '#ff7a5a' : '#ffd23a', 'left', '#2a2148');
    }
    const st = LAND[G.stage];
    if (st.wind && !roll) { const dx = st.wind > 0 ? -1 : 1; // がめんの みぎ = -x
      txt(c, 'かぜ', 372 * s, 40 * s, 28 * s, '#fff', 'center', '#2a2148'); c.save(); c.translate(442 * s + Math.sin(G.t * 5) * 6 * s * dx, 40 * s); c.scale(dx, 1);
      c.beginPath(); c.moveTo(34 * s, 0); c.lineTo(8 * s, -16 * s); c.lineTo(8 * s, -6 * s); c.lineTo(-26 * s, -6 * s); c.lineTo(-26 * s, 6 * s); c.lineTo(8 * s, 6 * s); c.lineTo(8 * s, 16 * s); c.closePath(); c.fillStyle = '#aee6ff'; c.fill(); c.lineWidth = 3 * s; c.strokeStyle = '#2a2148'; c.stroke(); c.restore(); }
    if (!roll && G.ringT > 0) { // わ を くぐった: きらっと ほしが ひろがる
      const q = 1 - G.ringT / 0.6, cx = W / 2, cy = H * 0.60; c.globalAlpha = Math.min(1, G.ringT * 4);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3, d = (40 + q * 90) * s; star(c, cx + Math.cos(a) * d * 1.5, cy + Math.sin(a) * d, (k % 2 ? 9 : 13) * s * (1 - q * 0.4)); }
      c.globalAlpha = 1; }
    if (!roll) { // くぐった わ の かず
      const n = G.rings.length, x0 = 28 * s, y0 = 138 * s + ((G.alt || 0) < 130 ? 1e5 : 0);
      for (let k = 0; k < n; k++) { const on = k < (G.ringN || 0), pop = on && k === G.ringN - 1 && G.ringT > 0 ? 1 + G.ringT : 1;
        c.beginPath(); c.arc(x0 + k * 26 * s, y0, 9 * s * pop, 0, 7); c.lineWidth = 4 * s; c.strokeStyle = on ? '#fff6a0' : 'rgba(255,255,255,0.35)'; c.stroke(); if (on) { c.fillStyle = '#6adf7a'; c.fill(); } }
    }
    const b = B.slow, dn = G.slow;
    c.beginPath(); c.arc(b.x, b.y + (dn ? 3 : 0), b.r, 0, 7); c.fillStyle = 'rgba(22,18,40,0.55)'; c.fill();
    c.beginPath(); c.arc(b.x, b.y + (dn ? 3 : 0), b.r - 6 * s, 0, 7); c.fillStyle = roll ? (dn ? '#ff5a48' : '#d0483e') : (dn ? '#ff9a2a' : '#c9772a'); c.globalAlpha = dn ? 1 : 0.88; c.fill(); c.globalAlpha = 1;
    txt(c, roll ? 'ブレーキ' : 'ゆっくり', b.x, b.y + (dn ? 3 : 0), 30 * Math.max(0.72, s), '#fff', 'center', 'rgba(30,20,40,0.6)');
    dark(B.view, 'みかた'); dark(B.back, 'もどる');
    if (G.stick) { c.lineWidth = 4 * s; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(G.stick.ox, G.stick.oy, 70, 0, 7); c.stroke();
      c.beginPath(); c.arc(G.stick.ox + G.stick.dx, G.stick.oy + G.stick.dy, 26, 0, 7); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill(); }
    if (G.msg && G.msg.t > 0) { c.globalAlpha = Math.min(1, G.msg.t * 2); let fs = 40 * s; c.font = '800 ' + fs + 'px sans-serif'; const lx = 330 * s, mw = W - lx - 16 * s, tw = c.measureText(G.msg.s).width * 1.12; if (tw > mw) fs *= mw / tw;
      txt(c, G.msg.s, lx + mw / 2, 108 * s, fs, '#fff6d8', 'center', '#2a2148'); c.globalAlpha = 1; }
  }

  // ---------------- まわす
  let last = 0, acc = 0, cnt = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (G.state === 'load' || G.state === 'err') { last = ms; return; }
    let dt = (ms - last) / 1000; last = ms; if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
    G.t += dt; update(dt); draw(dt);
    acc += dt; cnt++;
    if (cnt >= 90) { const avg = acc / cnt; acc = 0; cnt = 0; G.fps = Math.round(1 / avg);
      if (avg > 0.038 && !Q.get('noadapt')) { if (G.treeFrac > 0.35) G.treeFrac *= 0.72; else if (G.lowH > 240) { G.lowH = 240; resize(); } } }
  }
  resize();
  loadStage(Q.get('stage') ? +Q.get('stage') : Math.min(G.save.open, LAND.length) - 1, function () {
    G.state = 'title'; if (Q.get('play') === '1') play(G.stage);
    if (Q.get('view')) G.view = +Q.get('view');
    requestAnimationFrame(frame);
  });
})();
