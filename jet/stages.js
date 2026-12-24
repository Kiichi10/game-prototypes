// ばめん（いろ・しまの かたち・てきの かず）と きろく
(function () {
  const TH = {
    yuyake: { thick: true, sunDir: [0.5, 0.25, 0.83], fog: 0.00016,
      haze: ['#c4a3c6', '#f6d3a0'], sky: ['#e9b2ac', '#ffe9a8', '#b58cc0', '#f5b98e', '#6a63a6', '#4a4a8c'], sun: ['#fff0b8', '#fffbe0'],
      cloud: ['#54467c', '#7a62a0', '#c98aa8', '#f9cba0', '#f6cdc6'], sand: ['#c59562', '#e6c98a', '#f8e9b6'],
      rock: ['#372f50', '#544871', '#7a6b9b', '#a898c4', '#dccfe6'], dry: ['#7d7436', '#aba347', '#d6cc60', '#f0e890'], grass: ['#3a6a47', '#5c9247', '#96bd50', '#d0dc6c'],
      tree: ['#6e1f36', '#b3302f', '#e4563a', '#f9925a', '#84361f', '#cb6222', '#f29230', '#ffc65c', '#8c661c', '#d19f27', '#f4d146', '#fff29a', '#21503f', '#3a7a46', '#69a94b', '#aed564'],
      foam: '#ffffff', sea: ['#93e2d2', '#52b6c4', '#2a7ab6', '#1d519c', '#16367c'], glint: ['#e4f8ff', '#fff4c8'] },
    aozora: { thick: true, sunDir: [0.3, 0.75, 0.6], fog: 0.00013, kinds: [0.12, 0.42, 0.66],
      haze: ['#bcd9ee', '#eaf3f0'], sky: ['#cfeaf5', '#fff6d6', '#8fc8ee', '#bfe2f2', '#4f9be0', '#2f78c8'], sun: ['#fffbe0', '#ffffff'],
      cloud: ['#9fb6d6', '#c9d9ee', '#eef4fb', '#ffffff', '#ffffff'], sand: ['#cfa873', '#edd59a', '#fbf0c4'],
      rock: ['#4a4654', '#6b6572', '#8f8992', '#b7b1b6', '#e2dedd'], dry: ['#5f8f3f', '#86b04a', '#b4d05c', '#e0ea86'], grass: ['#2f7a45', '#4fa04a', '#86c552', '#c4e56e'],
      tree: ['#a23a6a', '#d85a8c', '#f48fb1', '#ffd0e0', '#3d7a2e', '#5fa33a', '#8fcb4b', '#c8ea78', '#5a7f22', '#86ad2e', '#b9d644', '#e9f58a', '#1c4a3a', '#2f7044', '#539c4b', '#8fca5e'],
      foam: '#ffffff', sea: ['#a8f0e0', '#5fd0d0', '#2aa0d0', '#1a70c0', '#0f4aa0'], glint: ['#ffffff', '#fffbe0'] },
    yuki: { thick: true, sunDir: [-0.4, 0.35, 0.8], fog: 0.00019, kinds: [0.34, 0.56, 0.78],
      haze: ['#d4dcec', '#f4ecec'], sky: ['#e8eef6', '#fdf3e0', '#b8c8e4', '#e6d8e0', '#8aa0cc', '#6a80b8'], sun: ['#fff6e0', '#ffffff'],
      cloud: ['#8090b4', '#a8b4d0', '#d8e0ee', '#ffffff', '#ffffff'], sand: ['#9fb8d0', '#cfe0ee', '#f2f8fc'],
      rock: ['#39405a', '#566080', '#7c88a8', '#aab6d0', '#eef4fa'], dry: ['#8fa6c8', '#b8cae2', '#dce8f4', '#ffffff'], grass: ['#9fb4d4', '#c6d6ea', '#e8f0f8', '#ffffff'],
      tree: ['#8fa6c8', '#c2d2e8', '#eaf2fa', '#ffffff', '#16382f', '#235240', '#3a7458', '#6aa07c', '#1c4038', '#2d5e4c', '#4a8468', '#dfeaf2', '#122e2a', '#1e4a3c', '#34684e', '#f4f8fc'],
      foam: '#ffffff', sea: ['#bfe6ee', '#7fb8d4', '#4a88b8', '#2e5e98', '#1e3f78'], glint: ['#ffffff', '#fff6e0'] },
    yoru: { thick: true, sunDir: [0.4, 0.5, 0.75], fog: 0.00017, stars: true, sunR: 0.07,
      haze: ['#2a3464', '#46548e'], sky: ['#3a4a86', '#5a6aa8', '#283468', '#34427e', '#161e48', '#0c1230'], sun: ['#8a98d0', '#f4f6ff'],
      cloud: ['#141a3c', '#222a58', '#3a4680', '#6878b4', '#4a5890'], sand: ['#3a4468', '#56628a', '#8490b4'],
      rock: ['#12162e', '#1e2444', '#2e3660', '#465084', '#6e7ab0'], dry: ['#1a3844', '#285458', '#3c7468', '#5c9a7c'], grass: ['#12303a', '#1c4a4c', '#2c6a5c', '#4a9070'],
      tree: ['#2a1e48', '#44306e', '#6a4c9a', '#9a7cc8', '#10283a', '#1a4050', '#2a6068', '#48888a', '#16304a', '#22486a', '#346a8e', '#5a94b8', '#0e2430', '#183c40', '#285a54', '#447e6c'],
      foam: '#aab8e8', sea: ['#5a78c0', '#34509a', '#22387a', '#16265a', '#0c1840'], glint: ['#c8d8ff', '#ffffff'] },
    kazan: { thick: true, sunDir: [0.5, 0.14, 0.85], fog: 0.00020,
      haze: ['#8a4a5a', '#f0a060'], sky: ['#f0a070', '#ffd27a', '#c05a5a', '#f08a4a', '#5a2a5a', '#2e1a40'], sun: ['#ffd890', '#fff4c0'],
      cloud: ['#2a1830', '#4a2440', '#a03c3c', '#f08a3a', '#e07050'], sand: ['#4a3a40', '#6e5a58', '#9a8478'],
      rock: ['#1e1620', '#34242e', '#523640', '#7a5258', '#b08078'], dry: ['#5a3a2a', '#84522e', '#b87a3a', '#e0aa58'], grass: ['#3a3a30', '#565a3a', '#7e8448', '#aab060'],
      tree: ['#3a1420', '#6e1c24', '#b0302a', '#f0603a', '#4a2414', '#84401c', '#c86a24', '#f8a03c', '#2a2a22', '#44442e', '#6a6a3c', '#989850', '#1e1a1e', '#322a30', '#4e4048', '#74606a'],
      foam: '#ffd8b0', sea: ['#f0a070', '#a05a6a', '#5a3a6a', '#32265a', '#1c1840'], glint: ['#ffd8a0', '#fff0c8'] }
  };
  TH.minato = Object.assign({}, TH.yuyake, { sunDir: [0.62, 0.2, 0.76], fog: 0.00015, thick: true, winLit: 0.80, kinds: [0.04, 0.10, 0.18],
    haze: ['#b48cae', '#f6c08c'], sky: ['#eba27a', '#ffd48c', '#b47a9a', '#f2a070', '#6c5c9a', '#4a4484'], sun: ['#ffe2a0', '#fff6d0'],
    cloud: ['#584c84', '#7c6ca8', '#a696c8', '#f6b890', '#dcaaba'],
    tree: ['#8a5a2a', '#b8862e', '#e0b84a', '#f8e088', '#235a3a', '#34804a', '#58a852', '#98d06a', '#2a6a44', '#429252', '#6cb85a', '#aede72', '#1c4a3a', '#2c6a44', '#4c944c', '#84c460'],
    grass: ['#35684a', '#52904c', '#86b856', '#bcd874'], sea: ['#7ed2c8', '#4294b8', '#2c62a2', '#244280', '#1b2e60'] });
  // goal=やっつける かず  spd=てきの はやさ  n=いちどに とぶ てき  boss=おおきな てき
  const STAGES = [
    { name: 'ゆうやけの しま', th: 'yuyake', off: [0, 0], mt: 1, goal: 5, spd: 92, n: 4 },
    { name: 'あおぞらの しま', th: 'aozora', off: [37.2, 11.9], mt: 0.7, goal: 6, spd: 104, n: 4 },
    { name: 'ゆきの しま', th: 'yuki', off: [81.4, 53.3], mt: 1.35, goal: 7, spd: 114, n: 5 },
    { name: 'よるの しま', th: 'yoru', off: [129.7, 23.1], mt: 1, goal: 8, spd: 124, n: 5 },
    { name: 'かざんの しま', th: 'kazan', off: [203.5, 97.6], mt: 1.5, goal: 5, spd: 112, n: 3, boss: true }
  ];
  // 6ばんめ: みなとの まち（はこの たてものが ならぶ）
  const XS = { name: 'みなとの まち', th: 'minato', off: [52.3, 88.1], mt: 0.6, goal: 6, spd: 108, n: 4, city: true, camRoll: 0.5, trail: [1, 0.93, 0.55, 1] };
  STAGES.push(XS);
  // きろく: {v:1, open:あそべる かず, clear:[...], prog:{stage,score}|null}
  const KEY = 'jet_save', SV = {};
  SV.fresh = () => ({ v: 1, open: 1, clear: STAGES.map(() => 0), prog: null });
  SV.load = function () {
    try { const d = JSON.parse(localStorage.getItem(KEY));
      if (!d || d.v !== 1 || !Array.isArray(d.clear)) return SV.fresh();
      d.open = Math.max(1, Math.min(STAGES.length, d.open | 0)); while (d.clear.length < STAGES.length) d.clear.push(0);
      if (d.prog && !(d.prog.stage >= 0 && d.prog.stage < d.open && d.prog.score >= 0 && d.prog.score < STAGES[d.prog.stage].goal)) d.prog = null;
      return d; } catch (e) { return SV.fresh(); }
  };
  SV.save = function (d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  // ---- ちゃくりく の くうこう: ox=はじめの よこずれ  wind=よこかぜ  stopAt=とまる ばしょ（かっそうろの はじから）
  const LAND = [
    { name: 'ゆうやけ くうこう', th: 'yuyake', off: [0, 0], mt: 1, ox: 0, wind: 0, stopAt: 1050 },
    { name: 'あおぞら くうこう', th: 'aozora', off: [37.2, 11.9], mt: 0.7, ox: 520, wind: 0, stopAt: 1050 },
    { name: 'ゆきの くうこう', th: 'yuki', off: [81.4, 53.3], mt: 1.35, ox: -300, wind: 9, stopAt: 1000 },
    { name: 'よるの くうこう', th: 'yoru', off: [129.7, 23.1], mt: 1, ox: 0, wind: 0, stopAt: 820 },
    { name: 'かざん くうこう', th: 'kazan', off: [203.5, 97.6], mt: 1.5, ox: 600, wind: -12, stopAt: 820 }
  ];
  // きろく: {v:1, open, best:[てんすう...]}
  const LKEY = 'jet_land_save', LSV = {};
  LSV.fresh = () => ({ v: 1, open: 1, best: LAND.map(() => 0) });
  LSV.load = function () {
    try { const d = JSON.parse(localStorage.getItem(LKEY));
      if (!d || d.v !== 1 || !Array.isArray(d.best)) return LSV.fresh();
      d.open = Math.max(1, Math.min(LAND.length, d.open | 0)); d.best = LAND.map((_, i) => Math.max(0, Math.min(100, +d.best[i] || 0)));
      return d; } catch (e) { return LSV.fresh(); }
  };
  LSV.save = function (d) { try { localStorage.setItem(LKEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  // てんすう（けいさん だけ・node でも うごく）: vs=おりる はやさ off=まんなか からの ずれ tz=ついた ばしょ err=とまる ばしょ からの ずれ
  LSV.score = function (vs, off, tz, err, over) {
    const lin = (v, good, bad, pts) => Math.round(pts * Math.max(0, Math.min(1, (bad - v) / (bad - good))));
    const soft = lin(vs, 3, 14, 40);
    const zone = tz < 150 ? 150 - tz : tz > 450 ? tz - 450 : 0;
    const center = lin(off, 6, 40, 20) + lin(zone, 0, 300, 10);
    const stop = over ? 0 : lin(Math.abs(err), 8, 150, 30);
    const total = soft + center + stop;
    return { soft, center, stop, total, stars: total >= 85 ? 3 : total >= 60 ? 2 : 1 };
  };
  window.TH = TH; window.STAGES = STAGES; window.XS = XS; window.SV = SV; window.LAND = LAND; window.LSV = LSV;
})();
