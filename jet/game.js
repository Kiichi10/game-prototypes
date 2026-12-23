// そらの たたかい: うごき と すすみかた
(function () {
  const glc = document.getElementById('gl'), uic = document.getElementById('ui'), ckc = document.getElementById('cock');
  const ui = uic.getContext('2d'), ck = ckc.getContext('2d');
  const touch = matchMedia('(pointer: coarse)').matches;
  const Q = new URLSearchParams(location.search);
  const G = window.__J = {
    state: 'load', t: 0, view: 0, score: 0, stage: 0, goal: 5, save: SV.load(), saved: 0, clearT: 0, touch, marks: [], radar: [], msg: null, stick: null, fireFlash: 0, boost: false,
    lowH: +(Q.get('h') || (touch ? 240 : 270)), treeFrac: 1, auto: Q.get('auto') === '1',
    pl: { p: [0, 330, -3300], yaw: 0, pitch: 0, roll: 0, spd: 150, boostAmt: 0 },
    en: [], mis: [], pts: [], trail: [new Float32Array(3 * 48), new Float32Array(3 * 48)], trailN: 0, cool: 0,
    cam: { yaw: 0, pitch: 0, fov: 1.08 }, I: { x: 0, y: 0, kx: 0, ky: 0, mouse: null, boost: false, kboost: false }
  };
  const rnd = M.rng(77);
  const ST = i => i === 9 ? XS : STAGES[i];
  const ground = (x, z) => Math.max(M.height(x, z), 0, CITY.roof(x, z));
  const PAL = { me: { a: [0.80, 0.81, 0.86], b: [0.55, 0.57, 0.66], tip: [0.86, 0.22, 0.20] },
    en: { a: [0.36, 0.30, 0.36], b: [0.22, 0.19, 0.27], tip: [1.0, 0.80, 0.20] },
    boss: { a: [0.55, 0.16, 0.20], b: [0.30, 0.10, 0.16], tip: [1.0, 0.85, 0.25] },
    mis: { a: [0.95, 0.95, 0.98], b: [0.95, 0.95, 0.98], tip: [0.86, 0.22, 0.20] } };

  // ---------------- がめんの おおきさ
  let CW = 0, CH = 0, dpr = 1;
  function resize() {
    CW = innerWidth; CH = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    const lh = G.lowH, lw = Math.max(160, Math.round(lh * CW / CH / 2) * 2);
    glc.width = lw; glc.height = lh; ckc.width = lw; ckc.height = lh;
    uic.width = Math.round(CW * dpr); uic.height = Math.round(CH * dpr);
    U.layout(CW, CH);
  }
  addEventListener('resize', resize);

  // ---------------- てき
  function placeEnemy(e, first) {
    const st = ST(G.stage); e.spd = st.spd * (e.boss ? 0.8 : 1);
    const a = rnd() * 6.283, d = first ? 0 : 600 + rnd() * 1700;
    e.cx = first ? 0 : Math.cos(a) * d; e.cz = first ? -1700 : Math.sin(a) * d;
    e.rad = first ? 520 : 650 + rnd() * 900; if (e.boss) { e.cx = 0; e.cz = 0; e.rad = 1500; } e.ang = first ? -1.57 : rnd() * 6.283; e.dir = rnd() < 0.5 ? 1 : -1;
    e.alt = first ? 250 : 260 + rnd() * 330; e.ph = rnd() * 6; e.alive = true; e.re = 0; e.p = [0, 0, 0]; e.yaw = 0; e.roll = 0;
    moveEnemy(e, 0);
  }
  function moveEnemy(e, dt) {
    e.ang += e.dir * e.spd / e.rad * dt;
    const x = e.cx + e.rad * Math.cos(e.ang), z = e.cz + e.rad * Math.sin(e.ang);
    const y = Math.max(e.alt + Math.sin(G.t * 0.5 + e.ph) * 45, ground(x, z) + (e.boss ? 260 : 170));
    e.p = [x, y, z]; e.yaw = Math.atan2(-Math.sin(e.ang) * e.dir, Math.cos(e.ang) * e.dir); e.roll = e.dir * 0.45;
  }

  // ---------------- つぶ
  function puff(p, v, size, grow, kind, max, a) {
    if (G.pts.length > R.PMAX - 222) G.pts.shift();
    G.pts.push({ p: p.slice(), v: v || [0, 0, 0], size, grow, kind, life: 0, max, seed: Math.random(), a: a == null ? 1 : a });
  }
  function explode(p) {
    puff(p, [0, 0, 0], 26, 90, 1, 0.5);
    for (let i = 0; i < 16; i++) { const v = [(Math.random() - 0.5) * 150, (Math.random() - 0.3) * 120, (Math.random() - 0.5) * 150]; puff(p, v, 9 + Math.random() * 9, 16, 1, 0.6 + Math.random() * 0.6); }
    puff(p, [0, 0, 0], 12, 170, 2, 0.7); puff(p, [0, 0, 0], 4, 110, 2, 0.9);
    for (let i = 0; i < 14; i++) { const v = [(Math.random() - 0.5) * 70, Math.random() * 45, (Math.random() - 0.5) * 70]; puff(M.add(p, M.mulS(v, 0.2)), v, 12 + Math.random() * 10, 14, 0, 1.6 + Math.random() * 1.4); }
    for (let i = 0; i < 7; i++) { const v = [(Math.random() - 0.5) * 40, 10 + Math.random() * 30, (Math.random() - 0.5) * 40]; puff(p, v, 10 + Math.random() * 8, 10, 4, 1.8 + Math.random() * 1.6); }
    A.boom(); G.shake = 0.5;
  }

  // そらに うかぶ くも（うごかない つぶ）
  const CLOUDS = [];
  (function () { const r = M.rng(5);
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 600 + r() * 4200, c = [Math.cos(a) * d, 520 + r() * 520, Math.sin(a) * d], n = 5 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) CLOUDS.push({ p: [c[0] + (r() - 0.5) * 330, c[1] + (r() - 0.5) * 70, c[2] + (r() - 0.5) * 330], size: 70 + r() * 80, seed: r() }); } })();

  function say(s, big, t) { G.msg = { s, big, t: t || 2.2 }; }

  function persist() { if (SV.save(G.save)) G.saved = 1.6; }
  function resetPlayer() {
    const pl = G.pl; pl.p = [0, 210, -3300]; pl.yaw = 0; pl.pitch = 0; pl.roll = 0; pl.spd = 150; G.cam.yaw = 0; G.cam.pitch = 0;
    G.mis.length = 0; G.pts.length = 0; G.trailN = 0;
  }
  function setEnemies() {
    const st = ST(G.stage); G.en.length = 0;
    for (let i = 0; i < st.n; i++) { const e = {}; G.en.push(e); placeEnemy(e, i === 0 && !st.boss); }
    if (st.boss) { const e = { boss: true }; G.en.push(e); placeEnemy(e, false); e.cx = 0; e.cz = 0; e.rad = 1500; e.ang = -1.57; e.alt = 420; moveEnemy(e, 0); }
  }
  // ばめんの けしきを よみこむ
  function loadStage(i, then) {
    G.state = 'load'; G.stage = i; ui.setTransform(dpr, 0, 0, dpr, 0, 0); U.draw(ui, { state: 'load', t: 0, marks: [] });
    setTimeout(function () {
      try {
        const st = ST(i), T = TH[st.th];
        M.off = st.off; M.mt = st.mt; M.city = st.city ? CITY.place() : null; M.SUN = M.norm(T.sunDir); G.fogK = T.fog / 0.00016;
        M.build(); R.load(glc, T, { trees: +(Q.get('trees') || (touch ? 90000 : 170000)), city: touch ? 0.8 : 1 });
        G.loaded = i; G.o = M.orient(0, 0, 0); resetPlayer(); setEnemies(); then();
      } catch (err) { fail(err); }
    }, 40);
  }
  function fail(err) {
    console.error(err); G.err = String(err); G.state = 'err';
    ui.setTransform(dpr, 0, 0, dpr, 0, 0); ui.clearRect(0, 0, CW, CH); ui.fillStyle = '#fff'; ui.font = '24px sans-serif'; ui.textAlign = 'center';
    ui.fillText('この きかいでは うごかせません', CW / 2, CH / 2);
  }
  function play(i, score) {
    const go = function () {
      resetPlayer(); G.goal = ST(i).goal; G.score = score || 0; setEnemies(); G.clearT = 0; G.state = 'play';
      const boss = G.en.find(e => e.boss); if (boss) boss.hp = G.goal - G.score;
      if (!ST(i).x) { G.save.prog = { stage: i, score: G.score }; SV.save(G.save); }
      say(ST(i).boss ? 'おおきな てきを たおそう' : (G.score ? 'つづきから いくよ' : (touch && i === 0 ? 'ゆびを うごかして とぼう' : 'てきを ' + G.goal + 'き やっつけよう')), false, 3.5);
    };
    if (G.loaded === i) go(); else loadStage(i, go);
  }
  function startStage(i) { // えらぶ がめん から
    if (i !== 9 && i >= G.save.open) { A.tap(); G.shakeSel = 0.4; return; }
    A.init(); A.tap();
    const pr = G.save.prog; play(i, pr && pr.stage === i ? pr.score : 0);
  }
  function markClear() { G.clearT = 0; if (ST(G.stage).x) return; const sv = G.save; sv.clear[G.stage] = 1; sv.open = Math.max(sv.open, Math.min(STAGES.length, G.stage + 2)); sv.prog = null; persist(); G.clearT = 0; }
  function toSelect() { A.tap(); if (G.clearT > 0) markClear(); G.state = 'select'; G.view = 0; }
  function cleared() { markClear(); G.state = 'clear'; G.view = 0; A.fanfare(); }
  function fire() {
    if (G.state !== 'play' || G.cool > 0 || G.mis.length >= 3) return;
    const o = M.orient(G.pl.yaw, G.pl.pitch, G.pl.roll), lock = G.lock;
    G.mis.push({ p: M.add(G.pl.p, M.mulS(o.u, -1.6)), d: o.f.slice(), t: 0, tg: lock || null, spd: G.pl.spd + 120 });
    G.cool = 0.45; G.fireFlash = 0.15; A.shot();
  }

  // ---------------- そうさ
  const down = {};
  addEventListener('keydown', e => {
    if (e.repeat) return; down[e.code] = 1;
    if (e.code === 'Space') { e.preventDefault(); if (G.state === 'title') toSelect(); else if (G.state === 'play') nextView(); }
    if (e.code === 'KeyF' || e.code === 'Enter') { if (G.state === 'title') toSelect(); else fire(); }
    if (e.code === 'Escape' && G.state === 'play') toSelect();
  });
  addEventListener('keyup', e => { down[e.code] = 0; });
  function nextView() { G.view = (G.view + 1) % 3; A.tap(); }
  const ptr = {};
  uic.addEventListener('pointerdown', e => {
    e.preventDefault(); const x = e.clientX, y = e.clientY;
    if (G.state === 'title') { if (U.hit('start', x, y)) { A.init(); toSelect(); } return; }
    if (G.state === 'select') { for (let i = 0; i < STAGES.length; i++) if (U.hit('st' + i, x, y)) { startStage(i); return; } return; }
    if (G.state === 'clear') {
      if (G.stage + 1 < STAGES.length && U.hit('next', x, y)) { A.tap(); play(G.stage + 1, 0); } else if (U.hit('sel', x, y)) toSelect();
      return; }
    if (G.state !== 'play') return;
    A.init();
    if (U.hit('fire', x, y)) { fire(); return; }
    if (U.hit('boost', x, y)) { ptr[e.pointerId] = 'boost'; G.I.boost = true; return; }
    if (U.hit('view', x, y)) { nextView(); return; }
    if (U.hit('back', x, y)) { toSelect(); return; }
    if (e.pointerType === 'mouse') { fire(); return; }
    if (!G.stick) { ptr[e.pointerId] = 'stick'; G.stick = { ox: x, oy: y, dx: 0, dy: 0 }; }
  });
  uic.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { G.I.mouse = [e.clientX, e.clientY]; return; }
    if (ptr[e.pointerId] === 'stick' && G.stick) {
      let dx = e.clientX - G.stick.ox, dy = e.clientY - G.stick.oy; const l = Math.hypot(dx, dy), mx = 70;
      if (l > mx) { dx *= mx / l; dy *= mx / l; } G.stick.dx = dx; G.stick.dy = dy;
    }
  });
  const up = e => { const k = ptr[e.pointerId]; delete ptr[e.pointerId]; if (k === 'stick') G.stick = null; if (k === 'boost') G.I.boost = false; };
  uic.addEventListener('pointerup', up); uic.addEventListener('pointercancel', up);
  uic.addEventListener('contextmenu', e => e.preventDefault());

  function readInput() {
    const I = G.I; let x = 0, y = 0;
    const kx = (down.ArrowRight || down.KeyD ? 1 : 0) - (down.ArrowLeft || down.KeyA ? 1 : 0);
    const ky = (down.ArrowUp || down.KeyW ? 1 : 0) - (down.ArrowDown || down.KeyS ? 1 : 0);
    if (kx || ky) { x = kx; y = ky; I.mouse = null; }
    else if (G.stick) { x = G.stick.dx / 70; y = -G.stick.dy / 70; }
    else if (I.mouse) { x = (I.mouse[0] - CW / 2) / (CW * 0.32); y = -(I.mouse[1] - CH / 2) / (CH * 0.32);
      const l = Math.hypot(x, y); if (l < 0.1) { x = 0; y = 0; } x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); }
    I.x = x; I.y = y; G.boost = I.boost || !!down.ShiftLeft || !!down.ShiftRight;
  }

  // ---------------- すすめる
  function update(dt) {
    const pl = G.pl, I = G.I;
    if (G.state !== 'play' || G.auto) { I.x = 0.32; I.y = (230 - pl.p[1]) * 0.004; G.boost = false; if (Math.hypot(pl.p[0], pl.p[2]) > 3400) I.x = 0.6; }
    else readInput();
    // しまから はなれすぎたら もどす
    const far = Math.hypot(pl.p[0], pl.p[2]);
    if (far > 5600 && G.state === 'play') {
      const want = Math.atan2(-pl.p[0], -pl.p[2]); let d = want - pl.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      if (Math.abs(d) > 0.3) { I.x = d > 0 ? -1 : 1; if (!G.msg || G.msg.t <= 0) say('しまへ もどるよ', false, 1.5); }
    }
    pl.roll += (I.x * 1.15 - pl.roll) * Math.min(1, dt * 4.5);
    pl.yaw -= pl.roll * 0.95 * dt;
    let tp = I.y * 0.72;
    const o0 = M.orient(pl.yaw, pl.pitch, 0), ahead = M.add(pl.p, M.mulS(o0.f, 190));
    const gh = ground(pl.p[0], pl.p[2]), gha = ground(ahead[0], ahead[2]);
    if (pl.p[1] < gha + 70) tp = Math.max(tp, 0.55);
    if (pl.p[1] < gh + 60) tp = Math.max(tp, 0.25);
    if (pl.p[1] > 1500) tp = Math.min(tp, -0.2);
    pl.pitch += (tp - pl.pitch) * Math.min(1, dt * 2.6);
    pl.boostAmt += ((G.boost ? 1 : 0) - pl.boostAmt) * Math.min(1, dt * 3);
    pl.spd += ((150 + pl.boostAmt * 130) - pl.spd) * Math.min(1, dt * 2);
    const o = M.orient(pl.yaw, pl.pitch, pl.roll);
    pl.p = M.add(pl.p, M.mulS(o.f, pl.spd * dt));
    if (pl.p[1] < gh + 24) pl.p[1] = gh + 24;
    G.o = o;

    // ひこうきぐも と けむり
    G.trailTick = (G.trailTick || 0) + 1;
    if (G.trailTick % 2 === 0) {
      for (let s = 0; s < 2; s++) { const tr = G.trail[s]; tr.copyWithin(3, 0, 3 * 47);
        const w = M.add(M.add(pl.p, M.mulS(o.l, s ? -6.3 : 6.3)), M.mulS(o.f, -4.2)); tr[0] = w[0]; tr[1] = w[1]; tr[2] = w[2]; }
      G.trailN = Math.min(48, G.trailN + 1);
    }
    if (pl.boostAmt > 0.15) for (let s = -1; s <= 1; s += 2) {
      const nz = M.add(M.add(pl.p, M.mulS(o.l, s * 0.72)), M.mulS(o.f, -9.5));
      puff(nz, M.mulS(o.f, pl.spd * 0.55), 1.3, -1.5, 1, 0.16);
      if (Math.random() < 0.55) puff(M.add(nz, M.mulS(o.f, -5)), [(Math.random() - 0.5) * 8, 4 + Math.random() * 6, (Math.random() - 0.5) * 8], 2.2, 7, 0, 1.5 + Math.random(), 0.95);
    }

    // てき
    for (const e of G.en) {
      if (e.alive) moveEnemy(e, dt);
      else if (e.fall > 0) { e.fall -= dt; const fo = M.orient(e.yaw, -0.25, 0), k = 2.6 - e.fall;
        e.p = M.add(e.p, M.mulS(fo.f, e.spd * 0.85 * dt)); e.p[1] -= (20 + k * 55) * dt; e.roll += dt * 3.2;
        puff(e.p, [(Math.random() - 0.5) * 10, 14 + Math.random() * 10, (Math.random() - 0.5) * 10], 7 + Math.random() * 4, 9, 4, 2.2 + Math.random() * 1.2, 0.95);
        if (Math.random() < 0.3) puff(e.p, [0, 6, 0], 4, 4, 1, 0.3);
        if (e.p[1] < ground(e.p[0], e.p[2]) + 6 || e.fall <= 0) { e.fall = 0; puff(e.p, [0, 0, 0], 20, 70, 1, 0.45); for (let i = 0; i < 8; i++) puff(e.p, [(Math.random() - 0.5) * 50, 20 + Math.random() * 40, (Math.random() - 0.5) * 50], 12 + Math.random() * 8, 12, 4, 2 + Math.random() * 2); A.boom(); } }
      else if ((e.re -= dt) <= 0 && G.state === 'play') placeEnemy(e, false);
    }
    // ねらい
    G.lock = null; let best = 0.42;
    if (G.state === 'play') for (const e of G.en) { if (!e.alive) continue;
      const v = M.sub(e.p, pl.p), d = Math.hypot(v[0], v[1], v[2]); if (d > 2400) continue;
      const a = Math.acos(Math.min(1, M.dot(v, o.f) / d)); if (a < best) { best = a; G.lock = e; } }
    if (G.lock && !G.hadLock) A.beep(); G.hadLock = !!G.lock;
    // ミサイル
    G.cool -= dt; G.fireFlash -= dt;
    for (let i = G.mis.length - 1; i >= 0; i--) {
      const m = G.mis[i]; m.t += dt; m.spd = Math.min(560, m.spd + 500 * dt);
      if (m.tg && m.tg.alive && m.t > 0.12) { const to = M.norm(M.sub(m.tg.p, m.p)); const k = Math.min(1, dt * (3 + m.t * 5)); m.d = M.norm(M.add(M.mulS(m.d, 1 - k), M.mulS(to, k))); }
      m.p = M.add(m.p, M.mulS(m.d, m.spd * dt));
      puff(M.add(m.p, M.mulS(m.d, -3)), [(Math.random() - 0.5) * 5, 3, (Math.random() - 0.5) * 5], 2.0, 5.5, 0, 1.1 + Math.random() * 0.5, 0.95);
      puff(M.add(m.p, M.mulS(m.d, -2.6)), M.mulS(m.d, m.spd * 0.6), 1.2, -2, 1, 0.12);
      let hit = false;
      for (const e of G.en) if (!hit && e.alive && Math.hypot(e.p[0] - m.p[0], e.p[1] - m.p[1], e.p[2] - m.p[2]) < (e.boss ? 80 : 34)) {
        hit = true; explode(e.p);
        const st = ST(G.stage); let count = !st.boss;
        if (e.boss) { e.hp--; count = true; if (e.hp > 0) say('あたった！ あと ' + e.hp + 'かい', true, 1.6); else { e.alive = false; e.re = 1e9; explode(M.add(e.p, [30, 10, 0])); explode(M.add(e.p, [-30, -10, 20])); } }
        else { e.alive = false; e.re = 5; e.fall = 2.6; }
        if (count && G.clearT <= 0) { G.score++;
          if (G.score >= G.goal) { G.clearT = 1.8; G.save.prog = null; say('やったね！', true, 2.5); }
          else { if (!st.x) { G.save.prog = { stage: G.stage, score: G.score }; persist(); } if (!e.boss) say('やった！ あと ' + (G.goal - G.score) + 'き', true, 1.6); } }
        else if (!count) say('やった！', true, 1.2);
      }
      const gm = ground(m.p[0], m.p[2]);
      if (hit || m.t > 5 || m.p[1] < gm) { if (!hit) puff(m.p, [0, 8, 0], 6, 14, 0, 1.2); G.mis.splice(i, 1); }
    }
    // つぶ
    for (let i = G.pts.length - 1; i >= 0; i--) { const p = G.pts[i]; p.life += dt; if (p.life >= p.max) { G.pts.splice(i, 1); continue; }
      p.p[0] += p.v[0] * dt; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt; const dr = Math.exp(-dt * 1.8); p.v[0] *= dr; p.v[1] *= dr; p.v[2] *= dr; p.size = Math.max(0.2, p.size + p.grow * dt); }
    if (G.msg) G.msg.t -= dt;
    G.saved -= dt; if (G.shakeSel > 0) G.shakeSel -= dt;
    if (G.clearT > 0 && G.state === 'play' && (G.clearT -= dt) <= 0) cleared();
    G.shake = Math.max(0, (G.shake || 0) - dt);
    A.engine(pl.spd, pl.boostAmt, G.state === 'play');
  }

  // ---------------- かく
  function camera(dt) {
    const pl = G.pl, o = G.o, c = G.cam, k = Math.min(1, dt * 5);
    let dy = pl.yaw - c.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283;
    c.yaw += dy * k; c.pitch += (pl.pitch - c.pitch) * k;
    let eye, tg, upv, fov = 1.08 + pl.boostAmt * 0.16;
    if (G.view === 1 && G.state === 'play') { eye = M.add(M.add(pl.p, M.mulS(o.f, 3.4)), M.mulS(o.u, 1.2)); tg = M.add(eye, o.f); upv = o.u; fov = 1.2 + pl.boostAmt * 0.12; }
    else if (G.view === 2 && G.state === 'play') { eye = M.add(pl.p, [0, 270, 0]); tg = pl.p; upv = [Math.sin(c.yaw), 0, Math.cos(c.yaw)]; fov = 0.95; }
    else {
      const oc = M.orient(c.yaw, c.pitch * 0.55, 0), back = 29 + pl.boostAmt * 8;
      eye = M.add(M.add(pl.p, M.mulS(oc.f, -back)), [0, 8, 0]); tg = M.add(pl.p, M.mulS(o.f, 26));
      const r0 = M.norm(M.cross(oc.f, [0, 1, 0])); upv = M.norm(M.add([0, 1, 0], M.mulS(r0, Math.sin(pl.roll) * (ST(G.stage).camRoll || 0.22))));
      eye[1] = Math.max(eye[1], ground(eye[0], eye[2]) + 7);
    }
    if (G.shake > 0) { eye = M.add(eye, [(Math.random() - 0.5) * G.shake * 5, (Math.random() - 0.5) * G.shake * 5, 0]); }
    c.fov += (fov - c.fov) * Math.min(1, dt * 4);
    const asp = glc.width / glc.height, view = M.lookAt(eye, tg, upv), vp = M.mul(M.persp(c.fov, asp, 2, 45000), view);
    const fw = M.norm(M.sub(tg, eye)), r = M.norm(M.cross(fw, upv)), u = M.cross(r, fw), th = Math.tan(c.fov / 2);
    return { eye, vp, t: G.t, fog: (G.view === 2 && G.state === 'play' ? 0.00006 : 0.00016) * (G.fogK || 1), r, u, fw, tan: [th * asp, th], treeFrac: G.treeFrac };
  }

  function draw(dt) {
    const pl = G.pl, o = G.o, f = camera(dt);
    R.begin(f);
    const cockpit = G.view === 1 && G.state === 'play';
    if (!cockpit) R.model(R.jet, M.basis(pl.p, o.l, o.u, o.f, G.view === 2 ? 2 : 1), PAL.me, pl.boostAmt, 0.16);
    for (const e of G.en) if (e.alive || e.fall > 0) { const eo = M.orient(e.yaw, e.alive ? 0 : -0.25, e.roll);
      const d = Math.hypot(e.p[0] - f.eye[0], e.p[1] - f.eye[1], e.p[2] - f.eye[2]);
      R.model(R.jet, M.basis(e.p, eo.l, eo.u, eo.f, e.boss ? 5 + Math.min(3, d / 900) : 1.5 + Math.min(2.5, d / 900)), e.boss ? PAL.boss : PAL.en, 0.6, e.boss ? 0.06 : 0.14); }
    for (const m of G.mis) { const fw = m.d, l = M.norm(M.cross([0, 1, 0.001], fw)), u = M.cross(fw, l); R.model(R.mis, M.basis(m.p, l, u, fw, 1.6), PAL.mis, 1, 0.1); }
    if (!cockpit && G.trailN > 1) { const tc = ST(G.stage).x ? [1, 0.93, 0.55, 1] : [1, 1, 1, 1]; R.lines(G.trail[0], G.trailN, tc); R.lines(G.trail[1], G.trailN, tc); }
    const n = Math.min(G.pts.length, R.PMAX - 220), d = R.pData;
    for (let i = 0; i < n; i++) { const p = G.pts[i], q = p.life / p.max, b = i * 8;
      d[b] = p.p[0]; d[b + 1] = p.p[1]; d[b + 2] = p.p[2]; d[b + 3] = p.size; d[b + 4] = p.kind; d[b + 5] = p.a * (p.kind === 0 || p.kind === 4 ? 1 - q * q : 1 - q * 0.8); d[b + 6] = p.seed; d[b + 7] = q; }
    let nn = n;
    if (!TH[ST(G.stage).th].thick) for (const c of CLOUDS) { if (nn >= R.PMAX) break; const b = nn * 8; d[b] = c.p[0]; d[b + 1] = c.p[1]; d[b + 2] = c.p[2]; d[b + 3] = c.size; d[b + 4] = 0; d[b + 5] = 0.93; d[b + 6] = c.seed; d[b + 7] = 0; nn++; }
    R.particles(nn);

    // てきの しるし
    G.marks.length = 0; G.radar.length = 0;
    if (G.state === 'play') for (const e of G.en) { if (!e.alive) continue;
      const pr = M.project(f.vp, e.p), on = pr[2] > 0 && Math.abs(pr[0]) < 0.96 && Math.abs(pr[1]) < 0.92;
      const v = M.sub(e.p, pl.p), dist = Math.hypot(v[0], v[1], v[2]);
      G.radar.push({ d: dist, a: Math.atan2(M.dot(v, M.mulS(o.l, -1)), M.dot(v, o.f)) });
      if (on) G.marks.push({ on: true, boss: !!e.boss, lock: e === G.lock, d: dist, x: (pr[0] * 0.5 + 0.5) * CW, y: (0.5 - pr[1] * 0.5) * CH });
      else { let x = pr[0], y = pr[1]; if (pr[2] <= 0) { x = -x; y = -y; } const l = Math.hypot(x, y) || 1; x /= l; y /= l;
        const mx = CW / 2 - 60, my = CH / 2 - 60, sc = Math.min(mx / Math.abs(x * CW / 2 || 1e-6), my / Math.abs(y * CH / 2 || 1e-6));
        G.marks.push({ on: false, x: CW / 2 + x * CW / 2 * sc, y: CH / 2 - y * CH / 2 * sc, a: Math.atan2(-y, x) }); }
    }
    ui.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bs = G.en.find(e => e.boss);
    U.draw(ui, { state: G.state, t: G.t, touch, marks: G.marks, score: G.score, goal: G.goal, stage: G.stage, save: G.save, saved: G.saved, shakeSel: G.shakeSel || 0, bossHp: bs ? Math.max(0, bs.hp) : -1, boost: G.boost, fireFlash: G.fireFlash, stick: G.stick, msg: G.msg });
    ckc.style.display = cockpit ? 'block' : 'none';
    if (cockpit) U.cockpit(ck, ckc.width, ckc.height, { t: G.t, roll: pl.roll, pitch: pl.pitch, yaw: pl.yaw, spd: pl.spd, alt: pl.p[1], boostAmt: pl.boostAmt, radar: G.radar });
  }

  // ---------------- まわす
  let last = 0, acc = 0, cnt = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (G.state === 'load' || G.state === 'err') { last = ms; return; }
    let dt = (ms - last) / 1000; last = ms; if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
    G.t += dt;
    update(dt); draw(dt);
    // おもい ときは き を へらす
    acc += dt; cnt++;
    if (cnt >= 90) { const avg = acc / cnt; acc = 0; cnt = 0; G.fps = Math.round(1 / avg);
      if (avg > 0.038 && !Q.get('noadapt')) { if (G.treeFrac > 0.35) G.treeFrac *= 0.72; else if (G.lowH > 200) { G.lowH = 200; resize(); } } }
  }

  resize();
  ui.setTransform(dpr, 0, 0, dpr, 0, 0); U.draw(ui, { state: 'load', t: 0, marks: [] });
  const first = G.save.prog ? G.save.prog.stage : Math.min(G.save.open, STAGES.length) - 1;
  loadStage(Q.get('stage') ? +Q.get('stage') : first, function () {
    G.state = 'title';
    if (Q.get('play') === '1') play(G.stage, 0);
    if (Q.get('view')) G.view = +Q.get('view');
    if (Q.get('p')) { const a = Q.get('p').split(',').map(Number); G.pl.p = [a[0], a[1], a[2]]; G.pl.yaw = G.cam.yaw = a[3] || 0; }
    if (!G.running) { G.running = true; requestAnimationFrame(frame); }
  });
})();
