// おと・ボタン・そうじゅうせき の え
(function () {
  // ---------------- おと
  const A = { ac: null };
  A.init = function () {
    if (A.ac) { A.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = A.ac = new AC();
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    A.nb = nb;
    A.master = ac.createGain(); A.master.gain.value = 0.8; A.master.connect(ac.destination);
    const src = ac.createBufferSource(); src.buffer = nb; src.loop = true;
    A.ef = ac.createBiquadFilter(); A.ef.type = 'lowpass'; A.ef.frequency.value = 400;
    A.eg = ac.createGain(); A.eg.gain.value = 0.0;
    src.connect(A.ef); A.ef.connect(A.eg); A.eg.connect(A.master); src.start();
    A.osc = ac.createOscillator(); A.osc.type = 'sawtooth'; A.osc.frequency.value = 60;
    A.og = ac.createGain(); A.og.gain.value = 0.0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
    A.osc.connect(lp); lp.connect(A.og); A.og.connect(A.master); A.osc.start();
  };
  A.engine = function (spd, boost, on) {
    if (!A.ac) return; const t = A.ac.currentTime;
    A.eg.gain.setTargetAtTime(on ? 0.22 + boost * 0.3 : 0, t, 0.2);
    A.ef.frequency.setTargetAtTime(350 + spd * 2.2 + boost * 900, t, 0.2);
    A.og.gain.setTargetAtTime(on ? 0.035 : 0, t, 0.2);
    A.osc.frequency.setTargetAtTime(48 + spd * 0.16, t, 0.2);
  };
  function burst(dur, type, f0, f1, vol) {
    const ac = A.ac; if (!ac) return; const t = ac.currentTime;
    const s = ac.createBufferSource(); s.buffer = A.nb; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t); s.stop(t + dur + 0.05);
  }
  function tone(f0, f1, dur, type, vol, at) {
    const ac = A.ac; if (!ac) return; const t = ac.currentTime + (at || 0);
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dur + 0.05);
  }
  A.shot = () => { burst(0.7, 'bandpass', 2600, 500, 0.9); tone(700, 180, 0.35, 'sawtooth', 0.08); };
  A.boom = () => { burst(1.3, 'lowpass', 1400, 70, 1.6); tone(130, 38, 0.8, 'sine', 0.5); };
  A.chime = n => { const f = [523, 587, 659, 698, 784, 880, 988][Math.max(0, Math.min(6, n))]; tone(f, f, 0.16, 'triangle', 0.15); tone(f * 2, f * 2, 0.22, 'sine', 0.07, 0.05); };
  A.beep = () => tone(1040, 1040, 0.07, 'square', 0.05);
  A.tap = () => tone(520, 760, 0.09, 'triangle', 0.12);
  A.fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.16, i * 0.11));

  // ---------------- ボタン と もじ
  const U = { btn: {} };
  const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic",sans-serif';
  U.layout = function (W, H) {
    const s = Math.max(0.40, Math.min(1.35, Math.min(W / 900, H / 430))), sb = Math.max(0.72, s); // sb = おす ボタンは ちいさく しすぎない
    U.s = s; U.W = W; U.H = H;
    U.btn.fire = { x: W - 96 * sb, y: H - 100 * sb, r: 66 * sb };
    U.btn.boost = { x: W - 236 * sb, y: H - 70 * sb, r: 48 * sb };
    U.btn.view = { x: W - 82 * s, y: 46 * s, r: 40 * s, w: 130 * s, h: 60 * s };
    U.btn.start = { x: W / 2, y: H * 0.70, r: 0, w: 320 * s, h: 96 * s };
    U.btn.back = { x: 384 * s, y: 46 * s, w: 116 * s, h: 56 * s };
    U.btn.next = { x: W / 2 - 150 * s, y: H * 0.72, w: 260 * s, h: 92 * s };
    U.btn.sel = { x: W / 2 + 150 * s, y: H * 0.72, w: 260 * s, h: 92 * s };
    const n = STAGES.length, tw = Math.min(158 * s, (W - 40 * s) / n - 10 * s), gap = tw + 10 * s;
    for (let i = 0; i < n; i++) U.btn['st' + i] = { x: W / 2 + (i - (n - 1) / 2) * gap, y: H * 0.57, w: tw, h: Math.min(230 * s, H * 0.6) };
  };
  U.hit = function (name, x, y) {
    const b = U.btn[name];
    if (b.w) return Math.abs(x - b.x) < b.w / 2 + 6 && Math.abs(y - b.y) < b.h / 2 + 6;
    return Math.hypot(x - b.x, y - b.y) < b.r + 10;
  };
  function txt(c, s, x, y, size, col, align, edge) {
    c.font = '800 ' + size + 'px ' + FONT; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (edge) { c.lineWidth = Math.max(3, size * 0.16); c.strokeStyle = edge; c.lineJoin = 'round'; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = '#ffe066'; c.fill(); c.lineWidth = Math.max(2, r * 0.12); c.strokeStyle = '#7a5a10'; c.lineJoin = 'round'; c.stroke(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function round(c, b, col, label, size, down, ring) {
    c.beginPath(); c.arc(b.x, b.y + (down ? 3 : 0), b.r, 0, 7); c.fillStyle = 'rgba(22,18,40,0.55)'; c.fill();
    c.beginPath(); c.arc(b.x, b.y + (down ? 3 : 0), b.r - 6 * U.s, 0, 7); c.fillStyle = col; c.globalAlpha = down ? 1 : 0.86; c.fill(); c.globalAlpha = 1;
    if (ring) { c.lineWidth = 5 * U.s; c.strokeStyle = ring; c.beginPath(); c.arc(b.x, b.y, b.r + 5 * U.s, 0, 7); c.stroke(); }
    txt(c, label, b.x, b.y + (down ? 3 : 0), size * Math.max(0.72, U.s), '#fff', 'center', 'rgba(30,20,40,0.6)');
  }

  // g = げーむの ようす
  U.draw = function (c, g) {
    const W = U.W, H = U.H, s = U.s;
    c.clearRect(0, 0, W, H);
    if (g.state === 'load') { txt(c, 'じゅんび ちゅう…', W / 2, H / 2, 40 * s, '#fff', 'center', '#2a2440'); return; }
    if (g.state === 'title') {
      txt(c, 'そらの たたかい', W / 2, H * 0.27, 84 * s, '#fff6d8', 'center', '#2a2148');
      txt(c, 'てきの ひこうきを やっつけよう', W / 2, H * 0.45, 34 * s, '#ffffff', 'center', '#2a2148');
      if (H > W) txt(c, 'よこむきに すると みやすいよ', W / 2, H * 0.86, 30 * s, '#ffe066', 'center', '#2a2148');
      const b = U.btn.start, pulse = 1 + Math.sin(g.t * 4) * 0.03;
      c.save(); c.translate(b.x, b.y); c.scale(pulse, pulse);
      rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 22 * s); c.fillStyle = '#e2483a'; c.fill(); c.lineWidth = 6 * s; c.strokeStyle = '#fff6d8'; c.stroke();
      txt(c, 'あそぶ', 0, 2, 50 * s, '#fff', 'center', '#7a1f1a'); c.restore();
      if (!g.touch) txt(c, 'マウスで まがる ・ クリックで うつ ・ シフトで はやく ・ スペースで みかた', W / 2, H - 22 * s, 18 * s, '#fff', 'center', '#2a2148');
      return;
    }
    if (g.state === 'select') {
      c.fillStyle = 'rgba(20,16,40,0.50)'; c.fillRect(0, 0, W, H);
      txt(c, 'どこで あそぶ？', W / 2, H * 0.14, 52 * s, '#fff6d8', 'center', '#2a2148');
      const sv = g.save;
      for (let i = 0; i < STAGES.length; i++) {
        const b = U.btn['st' + i], st = STAGES[i], T = TH[st.th], open = i < sv.open, pr = sv.prog && sv.prog.stage === i ? sv.prog : null;
        const sh = !open && g.shakeSel > 0 ? Math.sin(g.t * 50) * 5 * s : 0, x = b.x - b.w / 2 + sh, y = b.y - b.h / 2;
        c.save(); rr(c, x, y, b.w, b.h, 16 * s); c.clip();
        const gr = c.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, T.sky[5]); gr.addColorStop(0.45, T.sky[2]); gr.addColorStop(0.62, T.sky[1]); gr.addColorStop(0.63, T.sea[2]); gr.addColorStop(1, T.sea[4]);
        c.fillStyle = gr; c.fillRect(x, y, b.w, b.h);
        c.fillStyle = T.grass[1]; c.beginPath(); c.ellipse(x + b.w * 0.5, y + b.h * 0.64, b.w * 0.42, b.h * 0.07, 0, 0, 7); c.fill();
        c.fillStyle = T.rock[2]; c.beginPath(); c.moveTo(x + b.w * 0.3, y + b.h * 0.63); c.lineTo(x + b.w * 0.5, y + b.h * 0.47); c.lineTo(x + b.w * 0.7, y + b.h * 0.63); c.fill();
        c.fillStyle = 'rgba(20,16,40,0.60)'; c.fillRect(x, y + b.h * 0.70, b.w, b.h * 0.30);
        if (!open) { c.fillStyle = 'rgba(20,16,40,0.66)'; c.fillRect(x, y, b.w, b.h); }
        c.restore();
        rr(c, x, y, b.w, b.h, 16 * s); c.lineWidth = (pr ? 6 : 4) * s; c.strokeStyle = pr ? '#ffe066' : (open ? '#fff6d8' : '#6a6290'); c.stroke();
        txt(c, String(i + 1), b.x + sh, y + b.h * 0.20, 60 * s, open ? '#fff' : '#8a84a8', 'center', '#2a2148');
        const nm = st.name.split(' '), fs = Math.min(26 * s, b.w / 5.2);
        txt(c, nm[0], b.x + sh, y + b.h * 0.79, fs, open ? '#fff' : '#8a84a8'); txt(c, nm[1] || '', b.x + sh, y + b.h * 0.91, fs, open ? '#fff' : '#8a84a8');
        if (!open) { const lx = b.x + sh, ly = y + b.h * 0.48, q = 15 * s; c.lineWidth = 6 * s; c.strokeStyle = '#c8c2e0'; c.beginPath(); c.arc(lx, ly - q * 0.7, q * 0.7, Math.PI, 0); c.stroke(); rr(c, lx - q, ly - q * 0.7, q * 2, q * 1.6, 4 * s); c.fillStyle = '#c8c2e0'; c.fill(); }
        else if (pr) txt(c, 'つづき ' + pr.score + '/' + st.goal, b.x, y + b.h * 0.50, Math.min(26 * s, b.w / 5.4), '#ffe066', 'center', '#2a2148');
        else if (sv.clear[i]) star(c, b.x, y + b.h * 0.47, 24 * s);
      }
      return;
    }
    if (g.state === 'clear') {
      c.fillStyle = 'rgba(20,16,40,0.35)'; c.fillRect(0, 0, W, H);
      const last = g.stage + 1 >= STAGES.length;
      for (let i = 0; i < 3; i++) star(c, W / 2 + (i - 1) * 90 * s, H * 0.17 + Math.sin(g.t * 3 + i) * 5 * s, 34 * s);
      txt(c, last ? 'ぜんぶ やっつけた！' : 'やったね！', W / 2, H * 0.36, 76 * s, '#fff6d8', 'center', '#2a2148');
      txt(c, last ? 'おめでとう！' : STAGES[g.stage].name + ' を まもった', W / 2, H * 0.52, 34 * s, '#fff', 'center', '#2a2148');
      const bt = (b, label, col) => { rr(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 20 * s); c.fillStyle = col; c.fill(); c.lineWidth = 5 * s; c.strokeStyle = '#fff6d8'; c.stroke(); txt(c, label, b.x, b.y + 2, 44 * s, '#fff', 'center', 'rgba(30,20,40,0.6)'); };
      if (!last) bt(U.btn.next, 'つぎへ', '#e2483a');
      bt(U.btn.sel, 'えらぶ', '#4a5a9a');
      return;
    }
    // てきの しるし
    for (const m of g.marks) {
      if (m.on) {
        const z = (m.lock ? 30 * s + Math.sin(g.t * 14) * 3 * s : 20 * s) * (m.boss ? 1.8 : 1), k = z * 0.45;
        c.lineWidth = (m.lock ? 5 : 3) * s; c.strokeStyle = m.lock ? '#ff4a3a' : '#fff2a8';
        c.beginPath();
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(m.x + sx * z, m.y + sy * (z - k)); c.lineTo(m.x + sx * z, m.y + sy * z); c.lineTo(m.x + sx * (z - k), m.y + sy * z); }
        c.stroke();
        if (m.lock && !(g.msg && g.msg.t > 0 && m.y - z < Math.max(H * 0.24, 118 * s) + 60 * s)) { const ty = m.y - z - 20 * s; rr(c, m.x - 52 * s, ty - 14 * s, 104 * s, 28 * s, 6 * s); c.fillStyle = '#6adf7a'; c.fill(); c.lineWidth = 3 * s; c.strokeStyle = '#1d3a2a'; c.stroke();
          txt(c, 'ねらった', m.x, ty + 1 * s, 20 * s, '#12301f', 'center');
          if (m.d) { const by = m.y + z + 18 * s; rr(c, m.x - 40 * s, by - 12 * s, 80 * s, 24 * s, 6 * s); c.fillStyle = 'rgba(22,18,40,0.75)'; c.fill(); txt(c, Math.round(m.d / 10) * 10 + ' m', m.x, by + 1 * s, 17 * s, '#aef0c0', 'center'); } }
      } else {
        c.save(); c.translate(m.x, m.y); c.rotate(m.a);
        c.beginPath(); c.moveTo(26 * s, 0); c.lineTo(-14 * s, -18 * s); c.lineTo(-6 * s, 0); c.lineTo(-14 * s, 18 * s); c.closePath();
        c.fillStyle = '#ff5a48'; c.fill(); c.lineWidth = 3 * s; c.strokeStyle = '#fff'; c.stroke(); c.restore();
      }
    }
    // かず
    rr(c, 14 * s, 14 * s, 300 * s, 64 * s, 14 * s); c.fillStyle = 'rgba(22,18,40,0.62)'; c.fill();
    if (g.bossHp >= 0) { txt(c, 'おおきな てき', 28 * s, 47 * s, 24 * s, '#fff', 'left');
      for (let i = 0; i < g.goal; i++) { c.beginPath(); c.arc((196 + i * 22) * s, 46 * s, 8 * s, 0, 7); c.fillStyle = i < g.bossHp ? '#ff5a48' : '#4a4468'; c.fill(); } }
    else { txt(c, 'やっつけた', 28 * s, 47 * s, 28 * s, '#fff', 'left'); txt(c, g.score + ' / ' + g.goal, 300 * s, 47 * s, 40 * s, '#ffe066', 'right'); }
    if (g.saved > 0) { c.globalAlpha = Math.min(1, g.saved * 2); txt(c, 'きろく したよ', 28 * s, 100 * s, 24 * s, '#aef0c0', 'left', '#2a2148'); c.globalAlpha = 1; }
    const bk = U.btn.back; rr(c, bk.x - bk.w / 2, bk.y - bk.h / 2, bk.w, bk.h, 14 * s); c.fillStyle = 'rgba(22,18,40,0.62)'; c.fill(); txt(c, 'もどる', bk.x, bk.y + 1, 28 * s, '#fff');
    // ボタン
    const locked = g.marks.some(m => m.lock);
    round(c, U.btn.fire, locked ? '#f0402e' : '#b8463e', 'うつ', 46, g.fireFlash > 0, locked ? (Math.sin(g.t * 14) > 0 ? '#fff2a8' : '#ff4a3a') : null);
    round(c, U.btn.boost, g.boost ? '#ff9a2a' : '#c9772a', 'はやく', 26, g.boost);
    const v = U.btn.view; rr(c, v.x - v.w / 2, v.y - v.h / 2, v.w, v.h, 14 * s); c.fillStyle = 'rgba(22,18,40,0.62)'; c.fill();
    txt(c, 'みかた', v.x, v.y + 1, 30 * s, '#fff');
    if (locked) txt(c, 'いまだ！', U.btn.fire.x, U.btn.fire.y - U.btn.fire.r - 30 * Math.max(0.72, s), 36 * Math.max(0.72, s), '#fff2a8', 'center', '#7a1f1a');
    // そうじゅうの わ
    if (g.stick) { c.lineWidth = 4 * s; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(g.stick.ox, g.stick.oy, 70, 0, 7); c.stroke();
      c.beginPath(); c.arc(g.stick.ox + g.stick.dx, g.stick.oy + g.stick.dy, 26, 0, 7); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill(); }
    // おしらせ
    if (g.msg && g.msg.t > 0) { c.globalAlpha = Math.min(1, g.msg.t * 2); let fs = (g.msg.big ? 64 : 42) * s; c.font = '800 ' + fs + 'px sans-serif'; const tw = c.measureText(g.msg.s).width * 1.12; if (tw > W - 24) fs *= (W - 24) / tw;
      txt(c, g.msg.s, W / 2, Math.max(H * 0.24, 118 * s), fs, '#fff6d8', 'center', '#2a2148'); c.globalAlpha = 1; }
  };

  // ---------------- そうじゅうせき（ひくい かいぞうど の え）
  U.cockpit = function (c, w, h, g) {
    c.clearRect(0, 0, w, h); c.imageSmoothingEnabled = false;
    const cx = w / 2, cy = h * 0.36, GR = '#7dffb0';
    // まえの ひょうじ
    c.save(); c.beginPath(); c.rect(w * 0.37, h * 0.06, w * 0.26, h * 0.58); c.clip();
    c.translate(cx, cy); c.rotate(-g.roll); c.strokeStyle = GR; c.fillStyle = GR; c.lineWidth = 1; c.font = '7px monospace'; c.textAlign = 'center';
    for (let k = -3; k <= 3; k++) { const y = Math.round((g.pitch * 57.3 - k * 10) * 2.2); const hw = k === 0 ? 34 : 16;
      c.beginPath(); c.moveTo(-hw, y + 0.5); c.lineTo(-6, y + 0.5); c.moveTo(6, y + 0.5); c.lineTo(hw, y + 0.5); c.stroke();
      if (k) c.fillText(String(Math.abs(k * 10)), hw + 8, y + 3); }
    c.restore();
    c.strokeStyle = GR; c.fillStyle = GR; c.lineWidth = 1; c.font = '8px monospace'; c.textAlign = 'center';
    c.strokeRect(Math.round(w * 0.385) + 0.5, Math.round(cy - 6) + 0.5, 26, 12); c.fillText(String(Math.round(g.spd * 3.2)), w * 0.385 + 13, cy + 3);
    c.strokeRect(Math.round(w * 0.615 - 26) + 0.5, Math.round(cy - 6) + 0.5, 26, 12); c.fillText(String(Math.round(g.alt * 3)), w * 0.615 - 13, cy + 3);
    c.beginPath(); c.moveTo(cx - 5, cy + 0.5); c.lineTo(cx - 2, cy + 0.5); c.moveTo(cx + 2, cy + 0.5); c.lineTo(cx + 5, cy + 0.5); c.moveTo(cx + 0.5, cy - 4); c.lineTo(cx + 0.5, cy - 1); c.stroke();
    // まどわく
    c.strokeStyle = '#1d1930'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.01, h * 0.70); c.quadraticCurveTo(w * 0.02, h * 0.20, w * 0.10, -4); c.stroke();
    c.beginPath(); c.moveTo(w * 0.99, h * 0.70); c.quadraticCurveTo(w * 0.98, h * 0.20, w * 0.90, -4); c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#2a2444';
    c.beginPath(); c.moveTo(w * 0.37, h * 0.66); c.lineTo(w * 0.37, h * 0.08); c.lineTo(w * 0.40, h * 0.05); c.lineTo(w * 0.60, h * 0.05); c.lineTo(w * 0.63, h * 0.08); c.lineTo(w * 0.63, h * 0.66); c.stroke();
    // けいきばん
    const py = Math.round(h * 0.66);
    c.fillStyle = '#1b1830'; c.fillRect(0, py, w, h - py);
    c.fillStyle = '#3a3358'; c.fillRect(0, py, w, 2); c.fillStyle = '#0f0d1c'; c.fillRect(0, py + 2, w, 1);
    const panel = (x, y, ww, hh) => { c.fillStyle = '#262240'; c.fillRect(x, y, ww, hh); c.fillStyle = '#48406a'; c.fillRect(x, y, ww, 1); c.fillRect(x, y, 1, hh); c.fillStyle = '#100e1e'; c.fillRect(x, y + hh - 1, ww, 1); c.fillRect(x + ww - 1, y, 1, hh); };
    const dial = (x, y, r, ang, col) => { c.fillStyle = '#0c0b16'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#6a6290'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      c.fillStyle = '#d8d2f0'; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; c.fillRect(Math.round(x + Math.cos(a) * (r - 2)), Math.round(y + Math.sin(a) * (r - 2)), 1, 1); }
      c.strokeStyle = col || '#fff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * (r - 2), y + Math.sin(ang) * (r - 2)); c.stroke(); };
    const ph = h - py - 8, r = Math.max(7, Math.floor(ph / 4) - 2);
    // ひだり の ボタンれつ
    panel(4, py + 5, Math.round(w * 0.15), ph);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { c.fillStyle = (i * 7 + j * 3 + Math.floor(g.t)) % 11 === 0 ? '#ffb347' : '#5a5380'; c.fillRect(10 + i * Math.round(w * 0.019), py + 11 + j * Math.round(ph / 6), 2, 2); }
    // まんなか の けいき
    const mx = Math.round(w * 0.18), mw = Math.round(w * 0.30); panel(mx, py + 5, mw, ph);
    const dx = mw / 3, y1 = py + 5 + ph * 0.27, y2 = py + 5 + ph * 0.75;
    dial(mx + dx * 0.5, y1, r, -2.4 + g.spd / 300 * 4.2);
    // すいへいぎ
    const ax = mx + dx * 1.5; c.save(); c.beginPath(); c.arc(ax, y1, r, 0, 7); c.clip(); c.translate(ax, y1); c.rotate(-g.roll);
    c.fillStyle = '#6fa8dc'; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); c.fillStyle = '#9a6a42'; c.fillRect(-r * 2, g.pitch * 16, r * 4, r * 4); c.fillStyle = '#fff'; c.fillRect(-r * 2, g.pitch * 16, r * 4, 1); c.restore();
    c.strokeStyle = '#6a6290'; c.beginPath(); c.arc(ax, y1, r, 0, 7); c.stroke(); c.fillStyle = '#ffb347'; c.fillRect(ax - 4, y1, 3, 1); c.fillRect(ax + 2, y1, 3, 1);
    dial(mx + dx * 2.5, y1, r, -1.57 + g.alt / 1500 * 6.283);
    dial(mx + dx * 0.5, y2, r, -1.57 + g.roll, '#ffb347');
    dial(mx + dx * 1.5, y2, r, -1.57 - g.yaw, '#7dffb0');
    dial(mx + dx * 2.5, y2, r, -2.4 + g.boostAmt * 4.2, '#ff6a4a');
    // レーダー
    const rx = Math.round(w * 0.50), rw = Math.round(w * 0.17); panel(rx, py + 5, rw, ph);
    c.fillStyle = '#1a0f08'; c.fillRect(rx + 3, py + 8, rw - 6, ph - 6);
    const rcx = rx + rw / 2, rcy = py + 5 + ph - 6, rr2 = Math.min(rw / 2 - 4, ph - 10);
    c.strokeStyle = '#a8601c'; for (const q of [0.5, 1]) { c.beginPath(); c.arc(rcx, rcy, rr2 * q, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    c.beginPath(); c.moveTo(rcx, rcy); c.lineTo(rcx + Math.cos(Math.PI * 1.15) * rr2, rcy + Math.sin(Math.PI * 1.15) * rr2); c.moveTo(rcx, rcy); c.lineTo(rcx + Math.cos(Math.PI * 1.85) * rr2, rcy + Math.sin(Math.PI * 1.85) * rr2); c.stroke();
    const sw = Math.PI * (1.15 + 0.7 * ((g.t * 0.7) % 1)); c.strokeStyle = '#ffb347'; c.beginPath(); c.moveTo(rcx, rcy); c.lineTo(rcx + Math.cos(sw) * rr2, rcy + Math.sin(sw) * rr2); c.stroke();
    for (const e of g.radar) { const d = Math.min(1, e.d / 3000); if (Math.abs(e.a) > 1.1) continue; c.fillStyle = '#ffe066'; c.fillRect(Math.round(rcx + Math.sin(e.a) * d * rr2) - 1, Math.round(rcy - Math.cos(e.a) * d * rr2) - 1, 2, 2); }
    // みぎ の けいき
    const qx = Math.round(w * 0.69), qw = Math.round(w * 0.14); panel(qx, py + 5, qw, ph);
    dial(qx + qw * 0.28, y1, r - 2, g.t * 0.3); dial(qx + qw * 0.72, y1, r - 2, 1 + Math.sin(g.t) * 0.2);
    c.fillStyle = '#0c0b16'; c.fillRect(qx + 4, y2 - 5, qw - 8, 10); c.fillStyle = '#7dffb0'; for (let i = 0; i < 12; i++) if (i < 4 + g.boostAmt * 8) c.fillRect(qx + 6 + i * Math.floor((qw - 12) / 12), y2 - 3, Math.max(1, Math.floor((qw - 12) / 12) - 1), 6);
    panel(Math.round(w * 0.845), py + 5, w - Math.round(w * 0.845) - 4, ph);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { c.fillStyle = (i * 5 + j * 9 + Math.floor(g.t * 0.7)) % 13 === 0 ? '#7dffb0' : '#5a5380'; c.fillRect(Math.round(w * 0.86) + i * Math.round(w * 0.018), py + 11 + j * Math.round(ph / 6), 2, 2); }
  };

  U.txt = txt; U.rr = rr; U.star = star;
  window.A = A; window.U = U;
})();
