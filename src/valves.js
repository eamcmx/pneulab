'use strict';
/* Directional control valves, the pneumatic timer and cylinders. */
(function () {
  const S_ = PL.S, VS = PL.VS, clamp = PL.clamp;

  // Port layout per valve type: id → [x offset in the box, 1 = bottom / 0 = top].
  // B lists the switching boxes from left (position a, operated by the left actuator) to right.
  const P3 = { '1': [-10, 1], '2': [-10, 0], '3': [10, 1] };
  const P5 = { '4': [-10, 0], '2': [10, 0], '5': [-10, 1], '1': [0, 1], '3': [10, 1] };
  const P2 = { '1': [0, 1], '2': [0, 0] };
  const WAYS = PL.WAYS = {
    '22nc': { label: '2/2 normally closed', P: P2, B: [[['1', '2']], []] },
    '22no': { label: '2/2 normally open', P: P2, B: [[], [['1', '2']]] },
    '32nc': { label: '3/2 normally closed', P: P3, B: [[['1', '2']], [['2', '3']]] },
    '32no': { label: '3/2 normally open', P: P3, B: [[['2', '3']], [['1', '2']]] },
    '52': { label: '5/2', P: P5, B: [[['1', '4'], ['2', '3']], [['1', '2'], ['4', '5']]] },
    '53c': { label: '5/3 mid-position closed', P: P5, B: [[['1', '4'], ['2', '3']], [], [['1', '2'], ['4', '5']]] },
    '53e': { label: '5/3 mid-position exhausted', P: P5, B: [[['1', '4'], ['2', '3']], [['4', '5'], ['2', '3']], [['1', '2'], ['4', '5']]] },
  };
  const EXH = { '3': 1, '5': 1 };
  const ACT = { push: 'Pushbutton', lever: 'Lever with detent', roller: 'Roller lever', idler: 'Idle-return roller', pilot: 'Air pilot', spring: 'Spring return', none: 'None' };
  const ACT_OPTS = Object.entries(ACT);

  const nBox = c => WAYS[c.p.ways].B.length;
  const manual = t => t !== 'spring' && t !== 'none';
  PL.normalPos = c => {
    const n = nBox(c);
    if (n === 3) return 1;
    if (c.p.R === 'spring') return 1;
    if (c.p.L === 'spring') return 0;
    return c.p.init === 'L' ? 0 : 1;
  };
  // pilot port numbering follows ISO 5599: 1 + the port that 1 is connected to in that position (0 = closed)
  const pilotId = PL.pilotId = (ways, side) => {
    const W = WAYS[ways], box = side === 'L' ? W.B[0] : W.B[W.B.length - 1];
    const con = box.find(p => p[0] === '1' || p[1] === '1');
    return '1' + (con ? (con[0] === '1' ? con[1] : con[0]) : '0');
  };
  const ext = n => 20 + (n - 1) * VS + 30;      // x of the pilot ports
  const actY = n => (n === 3 ? -10 : 0);        // 3-position valves stack actuator over centring spring

  function valvePorts(c) {
    const W = WAYS[c.p.ways], n = W.B.length, out = [];
    for (const id in W.P) { const [x, bot] = W.P[id]; out.push({ id, x, y: bot ? 30 : -30, d: [0, bot ? 1 : -1], lbl: id, exh: !!EXH[id] }); }
    const e = ext(n), y = actY(n);
    if (c.p.L === 'pilot') { const id = pilotId(c.p.ways, 'L'); out.push({ id, x: -e, y, d: [-1, 0], lbl: id, pilot: true }); }
    if (c.p.R === 'pilot') { const id = pilotId(c.p.ways, 'R'); out.push({ id, x: e, y, d: [1, 0], lbl: id, pilot: true }); }
    return out;
  }

  function drawAct(t, x0, d, y) {
    switch (t) {
      case 'spring': return S_.spring(x0, y, d, 20, 5);
      case 'push': { const a = x0 + d * 13; return S_.line(x0, y, a, y) + S_.line(a, y - 6, a, y + 6) + S_.path(`M${a},${y - 6} A6 6 0 0 ${d > 0 ? 1 : 0} ${a},${y + 6}`); }
      case 'lever': { const a = x0 + d * 12; return S_.line(x0, y, a, y) + S_.line(a, y, a + d * 7, y - 12) + S_.circ(a, y, 1.6, 'kf') + S_.pl([[x0 + d * 3, y + 6], [x0 + d * 5.5, y + 2], [x0 + d * 8, y + 6]], 'kt'); }
      case 'roller': return S_.line(x0, y, x0 + d * 13, y) + S_.circ(x0 + d * 18, y, 5);
      case 'idler': return S_.line(x0, y, x0 + d * 9, y) + S_.line(x0 + d * 9, y, x0 + d * 13, y - 5) + S_.circ(x0 + d * 13, y - 5, 1.4, 'kf') + S_.circ(x0 + d * 18, y - 5, 4.5) + S_.line(x0 + d * 6, y + 3, x0 + d * 12, y + 3, 'kt');
      case 'pilot': return S_.tri(x0 + d * 2, y, -d, 0, 9, 'kb');
      default: return '';
    }
  }

  // shared drawing for valves and the timer
  function drawValve(c, x, extra = '') {
    const W = WAYS[c.p.ways], n = W.B.length;
    const pos = x.st ? x.st.pos : PL.normalPos(c);
    const cur = x.st && x.st.shown != null ? x.st.shown : pos;
    const x0 = -20 - cur * VS;
    let s = '';
    for (const id in W.P) { const [px, bot] = W.P[id]; s += S_.line(px, bot ? 20 : -20, px, bot ? 30 : -30, 'k', x.sim ? PL.pst(x.P(id)) : ''); }
    for (let i = 0; i < n; i++) {
      const bx = x0 + i * VS, used = {}, live = x.sim && i === pos;
      s += S_.rect(bx, -20, VS, VS, 'kb');
      for (const [a, b] of W.B[i]) {
        used[a] = used[b] = 1;
        const [ax, ab] = W.P[a], [bxp, bb] = W.P[b];
        s += S_.arrow(bx + 20 + ax, ab ? 18 : -18, bx + 20 + bxp, bb ? 18 : -18, live ? PL.pst(Math.max(x.P(a), x.P(b))) : '', 7);
      }
      for (const id in W.P) if (!used[id]) {
        const [px, bot] = W.P[id], X = bx + 20 + px, y = bot ? 20 : -20, yi = bot ? 12 : -12;
        s += S_.line(X, y, X, yi) + S_.line(X - 5, yi, X + 5, yi);
      }
    }
    const L = x0, R = x0 + n * VS, y = actY(n), e = ext(n);
    if (n === 3) s += S_.spring(L, 10, -1, 18, 4) + S_.spring(R, 10, 1, 18, 4);
    s += drawAct(c.p.L, L, -1, y) + drawAct(c.p.R, R, 1, y);
    if (c.p.L === 'pilot') s += S_.line(-e, y, L - 11, y, 'dash', x.sim ? PL.pst(x.P(pilotId(c.p.ways, 'L'))) : '');
    if (c.p.R === 'pilot') s += S_.line(R + 11, y, e, y, 'dash', x.sim ? PL.pst(x.P(pilotId(c.p.ways, 'R'))) : '');
    const xn = -20 - PL.normalPos(c) * VS;
    return { svg: s + extra, labels: c.p.name ? [{ x: xn, y: -25, t: c.p.name, cls: 'name' }] : [] };
  }

  function valveEdges(c, S, E) {
    const W = WAYS[c.p.ways], g = PL.qn2g(c.p.qn);
    for (const [a, b] of W.B[S.cs(c).pos]) E.add(S.n(c, a), S.n(c, b), g);
  }

  function sideActive(c, S, s, side) {
    const t = c.p[side];
    if (s.man[side] || s.latch[side]) return manual(t) || nBox(c) === 3;
    if (t === 'pilot') {
      const p = S.p[S.n(c, pilotId(c.p.ways, side))];
      s.pil[side] = s.pil[side] ? p > c.p.thr * 0.7 : p > c.p.thr;
      return s.pil[side];
    }
    if (t === 'roller' || t === 'idler') return S.cam(c.p.cyl, c.p.at, t === 'idler' ? c.p.dir : null);
    return false;
  }
  function decide(c, s, La, Ra) {
    if (nBox(c) === 3) return La && !Ra ? 0 : Ra && !La ? 2 : 1;
    const Ls = c.p.L === 'spring', Rs = c.p.R === 'spring';
    if (Rs && !Ls) return La ? 0 : 1;
    if (Ls && !Rs) return Ra ? 1 : 0;
    if (Ls && Rs) return 1;
    if (La && !Ra) return 0;
    if (Ra && !La) return 1;
    return s.pos;      // impulse valve: keeps its last position
  }

  const hasRoller = c => ['roller', 'idler'].includes(c.p.L) || ['roller', 'idler'].includes(c.p.R);
  const bistable = c => nBox(c) === 2 && c.p.L !== 'spring' && c.p.R !== 'spring';

  PL.def('valve', {
    name: 'Directional control valve', cat: 'Directional valves',
    info(c) {
      const W = WAYS[c.p.ways], n = W.B.length;
      const conn = i => W.B[i].length ? W.B[i].map(p => p.join('→')).join(', ') : 'all ports closed';
      let t = `${W.label} way valve. Left box (a): ${conn(0)}. Right box (b): ${conn(n - 1)}.`;
      if (n === 3) t += ` Centre position: ${conn(1)}.`;
      t += ` Left: ${ACT[c.p.L].toLowerCase()}; right: ${ACT[c.p.R].toLowerCase()}.`;
      if (bistable(c)) t += ' With no spring it is a memory (impulse) valve: it stays where the last signal put it.';
      if (hasRoller(c)) t += ` It is switched by the cam on cylinder ${c.p.cyl || '?'} at ${c.p.at}% of the stroke.`;
      return t + ' During simulation, click it to operate it by hand; Shift-click keeps it operated.';
    },
    params: [
      { k: 'name', label: 'Label', type: 'text' },
      { k: 'ways', label: 'Valve type', type: 'sel', opts: Object.entries(WAYS).map(([k, w]) => [k, w.label]), struct: true },
      { k: 'L', label: 'Left actuation (box a)', type: 'sel', opts: ACT_OPTS, struct: true },
      { k: 'R', label: 'Right actuation (box b)', type: 'sel', opts: ACT_OPTS, struct: true },
      { k: 'init', label: 'Starting position', type: 'sel', opts: [['R', 'b (right box)'], ['L', 'a (left box)']], show: bistable, struct: true },
      { k: 'cyl', label: 'Operated by cylinder', type: 'cyl', show: hasRoller, live: true },
      { k: 'at', label: 'Cam position', type: 'num', min: 0, max: 100, step: 1, unit: '% stroke', show: hasRoller, live: true },
      { k: 'dir', label: 'Idle roller reacts while', type: 'sel', opts: [['+', 'extending'], ['-', 'retracting']], show: c => c.p.L === 'idler' || c.p.R === 'idler', live: true },
      { k: 'thr', label: 'Pilot switching pressure', type: 'num', min: 0.2, max: 8, step: 0.1, unit: 'bar', show: c => c.p.L === 'pilot' || c.p.R === 'pilot', live: true },
      { k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 3000, step: 10, unit: 'L/min', live: true },
    ],
    dflt: { name: '', ways: '32nc', L: 'push', R: 'spring', init: 'R', cyl: '1A1', at: 100, dir: '+', thr: 1.5, qn: 60 },
    ports: valvePorts,
    box: c => { const e = ext(nBox(c)) - 4; return [-e, -32, e, 32]; },
    draw: (c, x) => drawValve(c, x),
    init(c, S) { const s = S.cs(c); s.pos = s.shown = PL.normalPos(c); s.man = { L: false, R: false }; s.latch = { L: false, R: false }; s.pil = { L: false, R: false }; },
    step(c, S) { const s = S.cs(c); s.pos = decide(c, s, sideActive(c, S, s, 'L'), sideActive(c, S, s, 'R')); },
    edges: valveEdges,
    // manual operation in simulation; lx = local x of the pointer
    press(c, s, lx, down, shift) {
      if (!down) { s.man.L = s.man.R = false; return; }
      const n = nBox(c), Lm = manual(c.p.L), Rm = manual(c.p.R);
      const mid = -20 - s.shown * VS + n * VS / 2;
      const side = Lm && !Rm ? 'L' : Rm && !Lm ? 'R' : lx < mid ? 'L' : 'R';
      if (c.p[side] === 'lever' || shift) {
        s.latch[side] = !s.latch[side];
        if (s.latch[side]) s.latch[side === 'L' ? 'R' : 'L'] = false;
      } else s.man[side] = true;
    },
  });

  /* pneumatic timer (time delay valve) -------------------------------------------------- */
  PL.def('timer', {
    name: 'Time delay valve', cat: 'Directional valves',
    info: c => `A pilot signal at ${c.p.ways === '32nc' ? '12' : '10'} starts the timer. After the set delay the 3/2 valve switches${c.p.ways === '32nc' ? ' and air flows from 1 to 2' : ' and closes 1'}. It resets as soon as the signal is removed. Inside, a throttle slowly fills a small reservoir until its pressure is high enough to switch the valve.`,
    params: [
      { k: 'name', label: 'Label', type: 'text' },
      { k: 'ways', label: 'Type', type: 'sel', opts: [['32nc', 'Normally closed'], ['32no', 'Normally open']], struct: true },
      { k: 't', label: 'Delay time', type: 'num', min: 0.1, max: 100, step: 0.1, unit: 's', live: true },
      { k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min', live: true },
    ],
    dflt: { name: '', ways: '32nc', L: 'pilot', R: 'spring', t: 3, qn: 50, thr: 1.6 },
    ports: valvePorts,
    box: () => [-96, -36, 86, 32],
    draw(c, x) {
      const el = x.st ? x.st.el : 0, f = clamp(el / Math.max(0.1, c.p.t), 0, 1);
      let k = S_.rect(-88, -32, 170, 64, 'dash') + S_.circ(-78, -18, 6) + S_.line(-78, -18, -78, -22) + S_.line(-78, -18, -75, -16);
      if (x.sim && f > 0) {
        const a = f * 2 * Math.PI, ex = -78 + 9 * Math.sin(a), ey = -18 - 9 * Math.cos(a);
        k += f >= 1 ? S_.circ(-78, -18, 9, 'k', 'stroke:var(--sel)') : S_.path(`M-78,-27 A9 9 0 ${a > Math.PI ? 1 : 0} 1 ${ex.toFixed(2)},${ey.toFixed(2)}`, 'k', 'stroke:var(--sel)');
      }
      const r = drawValve(c, x, k);
      r.labels.push({ x: -66, y: -16, t: x.sim ? `${Math.min(el, c.p.t).toFixed(1)}/${c.p.t} s` : `t = ${c.p.t} s`, cls: x.sim ? 'val' : 'lbl' });
      return r;
    },
    init(c, S) { const s = S.cs(c); s.pos = s.shown = 1; s.el = 0; s.man = { L: false, R: false }; s.latch = { L: false, R: false }; },
    step(c, S, dt) {
      const s = S.cs(c), p = S.p[S.n(c, pilotId(c.p.ways, 'L'))];
      if (p > c.p.thr || s.man.L || s.latch.L) s.el += dt; else if (p < c.p.thr * 0.75) s.el = 0;
      s.pos = s.el >= c.p.t ? 0 : 1;
    },
    edges: valveEdges,
    press(c, s, lx, down, shift) { if (!down) { s.man.L = false; return; } if (shift) s.latch.L = !s.latch.L; else s.man.L = true; },
  });

  /* cylinders ------------------------------------------------------------------------- */
  const PX0 = -54, PTRAVEL = 100, ROD = 120;   // drawing: piston travel and rod length in px
  PL.def('cyl', {
    name: 'Cylinder', cat: 'Actuators',
    info: c => c.p.kind === 'single'
      ? 'Single-acting cylinder: air at port A pushes the piston out, the built-in spring pushes it back when A is vented.'
      : 'Double-acting cylinder: air at A (cap end) extends the piston, air at B (rod end) retracts it. The rod side has a smaller area, so the return force is lower.',
    params: [
      { k: 'name', label: 'Label', type: 'text' },
      { k: 'kind', label: 'Type', type: 'sel', opts: [['double', 'Double-acting'], ['single', 'Single-acting, spring return']], struct: true },
      { k: 'bore', label: 'Piston diameter', type: 'num', min: 8, max: 200, step: 1, unit: 'mm', struct: true },
      { k: 'rod', label: 'Rod diameter', type: 'num', min: 3, max: 100, step: 1, unit: 'mm', struct: true },
      { k: 'stroke', label: 'Stroke', type: 'num', min: 10, max: 1000, step: 10, unit: 'mm', struct: true },
      { k: 'load', label: 'Load force (against extension)', type: 'num', min: -2000, max: 5000, step: 10, unit: 'N', live: true },
      { k: 'x0', label: 'Starting position', type: 'num', min: 0, max: 100, step: 5, unit: '% stroke', struct: true },
    ],
    dflt: { name: '1A1', kind: 'double', bore: 32, rod: 12, stroke: 100, load: 0, x0: 0 },
    ports: c => c.p.kind === 'single'
      ? [{ id: 'A', x: -50, y: 30, d: [0, 1], lbl: 'A' }]
      : [{ id: 'A', x: -50, y: 30, d: [0, 1], lbl: 'A' }, { id: 'B', x: 50, y: 30, d: [0, 1], lbl: 'B' }],
    box: () => [-62, -34, 172, 32],
    draw(c, x) {
      const s = x.st, frac = s ? s.x / s.L : clamp(c.p.x0 / 100, 0, 1);
      const xp = PX0 + PTRAVEL * frac;
      let g = '';
      if (x.sim) {
        g += S_.rect(-59, -13, xp - 3 + 59, 26, 'fillair', `fill:${PL.pcol(x.P('A'))};opacity:.45`);
        if (c.p.kind === 'double') g += S_.rect(xp + 3, -13, 59 - xp - 3, 26, 'fillair', `fill:${PL.pcol(x.P('B'))};opacity:.45`);
      }
      g += S_.rect(-60, -14, 120, 28) + S_.line(-50, 14, -50, 30, 'k', x.sim ? PL.pst(x.P('A')) : '');
      if (c.p.kind === 'double') g += S_.line(50, 14, 50, 30, 'k', x.sim ? PL.pst(x.P('B')) : '');
      else g += S_.spring(xp + 3, 0, 1, 57 - xp, 9);
      g += S_.rect(xp + 3, -3, ROD, 6, 'kb') + S_.rect(xp - 3, -13, 6, 26, 'kf');
      g += S_.line(xp + 3 + ROD, -7, xp + 3 + ROD, 7);
      // cams of the roller valves that reference this cylinder (a distance rule, as on a real machine)
      const labels = [{ x: -60, y: -21, t: c.p.name, cls: 'name' }];
      if (x.circ && c.p.name) {
        const cams = x.circ.comps.filter(v => v.type === 'valve' && hasRoller(v) && v.p.cyl === c.p.name);
        if (cams.length) g += S_.line(PX0 + 3 + ROD, -24, PX0 + 3 + ROD + PTRAVEL, -24, 'kt');
        for (const v of cams) {
          const cx = PX0 + 3 + ROD + PTRAVEL * clamp(v.p.at / 100, 0, 1);
          g += S_.line(cx, -28, cx, -20, 'cam');
          labels.push({ x: cx, y: -31, t: v.p.name || '?', a: 'middle', cls: 'camt' });
        }
      }
      if (x.sim) labels.push({ x: 0, y: 46, t: `${(s.x * 1000).toFixed(0)} mm`, a: 'middle', cls: 'val' });
      return { svg: g, labels };
    },
    init(c, S) {
      const s = S.cs(c), D = c.p.bore / 1000, d = Math.min(c.p.rod, c.p.bore - 1) / 1000;
      s.AA = Math.PI / 4 * D * D;
      s.AB = c.p.kind === 'double' ? Math.PI / 4 * (D * D - d * d) : 0;
      s.L = c.p.stroke / 1000; s.x = s.L * clamp(c.p.x0 / 100, 0, 1); s.v = 0;
      s.m = 0.5 + 2000 * s.AA;                 // moving mass [kg]
      s.visc = 100 + 2e5 * s.AA;               // viscous friction [N·s/m]
      s.nA = S.n(c, 'A'); s.nB = c.p.kind === 'double' ? S.n(c, 'B') : -1;
      if (c.p.name) S.cyls[c.p.name] = s;
    },
    // chamber volumes and the air displaced by the moving piston
    dyn(c, S) {
      const s = S.cs(c);
      S.vdyn[s.nA] += s.AA * s.x * 1000 + 0.002;
      S.qm[s.nA] += (S.p[s.nA] + 1) * s.AA * s.v * 1000;
      if (s.nB >= 0) { S.vdyn[s.nB] += s.AB * (s.L - s.x) * 1000 + 0.002; S.qm[s.nB] -= (S.p[s.nB] + 1) * s.AB * s.v * 1000; }
    },
    after(c, S, dt) {
      const s = S.cs(c), pA = S.p[s.nA], pB = s.nB >= 0 ? S.p[s.nB] : 0;
      const Fmax = s.AA * 6e5, Fp = (pA * s.AA - pB * s.AB) * 1e5;
      const Fs = c.p.kind === 'single' ? Fmax * (0.08 + 0.14 * s.x / s.L) : 0;
      const F = Fp - Fs - (+c.p.load || 0), Fc = 3 + 0.015 * Fmax;
      let v = s.v, a = 0;
      if (v !== 0 || Math.abs(F) > Fc) a = (F - (v !== 0 ? Math.sign(v) : Math.sign(F)) * Fc - s.visc * v) / s.m;
      let vn = v + a * dt;
      if (v !== 0 && Math.sign(vn) !== Math.sign(v)) vn = 0;
      s.x += vn * dt;
      if (s.x <= 0) { s.x = 0; if (vn < 0) vn = 0; }
      if (s.x >= s.L) { s.x = s.L; if (vn > 0) vn = 0; }
      s.v = vn;
    },
  });

  /* library ---------------------------------------------------------------------------- */
  const V = (label, p) => PL.lib('Directional valves', label, 'valve', p);
  PL.lib('Actuators', 'Single-acting cylinder', 'cyl', { kind: 'single', bore: 25, rod: 8, stroke: 50 });
  PL.lib('Actuators', 'Double-acting cylinder', 'cyl', { kind: 'double' });
  V('3/2 pushbutton, NC', { ways: '32nc', L: 'push', R: 'spring' });
  V('3/2 pushbutton, NO', { ways: '32no', L: 'push', R: 'spring' });
  V('3/2 lever with detent', { ways: '32nc', L: 'lever', R: 'spring' });
  V('3/2 roller lever', { ways: '32nc', L: 'roller', R: 'spring' });
  V('3/2 idle-return roller', { ways: '32nc', L: 'idler', R: 'spring', at: 95 });
  V('3/2 air-piloted, NC', { ways: '32nc', L: 'pilot', R: 'spring' });
  V('3/2 air-piloted, NO', { ways: '32no', L: 'pilot', R: 'spring' });
  V('5/2 pushbutton', { ways: '52', L: 'push', R: 'spring' });
  V('5/2 lever with detent', { ways: '52', L: 'lever', R: 'spring' });
  V('5/2 air-piloted', { ways: '52', L: 'pilot', R: 'spring' });
  V('5/2 impulse (memory)', { ways: '52', L: 'pilot', R: 'pilot' });
  V('5/3 air-piloted, closed centre', { ways: '53c', L: 'pilot', R: 'pilot' });
  V('5/3 lever, exhausted centre', { ways: '53e', L: 'lever', R: 'lever' });
  V('2/2 pushbutton, NC', { ways: '22nc', L: 'push', R: 'spring' });
  PL.lib('Directional valves', 'Time delay, NC', 'timer', { ways: '32nc' });
  PL.lib('Directional valves', 'Time delay, NO', 'timer', { ways: '32no' });
})();
