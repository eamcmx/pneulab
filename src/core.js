'use strict';
/* PneuLab core: drawing helpers, component registry and the simple (non-valve) components.
   Units used everywhere: pressure in bar (gauge), volume in litres, flow in normal litres per
   second, conductance g in NL/(s·bar), lengths in mm on the parameter side and m in the physics. */
const PL = (typeof window !== 'undefined' ? window : globalThis).PL = { DEFS: {}, LIB: [] };
PL.G = 10;          // drawing grid
PL.VS = 40;         // size of one valve switching box
PL.gOpen = 2.5;     // conductance of an open (unconnected) port to atmosphere
PL.qn2g = qn => qn / 150;   // nominal flow [L/min] → linearised conductance

const fx = n => Math.round(n * 100) / 100;
const S_ = PL.S = {
  line: (x1, y1, x2, y2, c = 'k', st = '') => `<line class="${c}" x1="${fx(x1)}" y1="${fx(y1)}" x2="${fx(x2)}" y2="${fx(y2)}"${st ? ` style="${st}"` : ''}/>`,
  rect: (x, y, w, h, c = 'k', st = '') => `<rect class="${c}" x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}"${st ? ` style="${st}"` : ''}/>`,
  circ: (cx, cy, r, c = 'k', st = '') => `<circle class="${c}" cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}"${st ? ` style="${st}"` : ''}/>`,
  path: (d, c = 'k', st = '') => `<path class="${c}" d="${d}"${st ? ` style="${st}"` : ''}/>`,
  poly: (pts, c = 'k', st = '') => `<polygon class="${c}" points="${pts.map(p => fx(p[0]) + ',' + fx(p[1])).join(' ')}"${st ? ` style="${st}"` : ''}/>`,
  pl: (pts, c = 'k', st = '') => `<polyline class="${c}" points="${pts.map(p => fx(p[0]) + ',' + fx(p[1])).join(' ')}"${st ? ` style="${st}"` : ''}/>`,
  // line with a filled arrow head at (x2,y2)
  arrow(x1, y1, x2, y2, st = '', head = 7) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const bx = x2 - ux * head, by = y2 - uy * head, w = head * 0.42;
    const fill = st ? st.replace('stroke', 'fill') : '';
    return S_.line(x1, y1, bx, by, 'k', st) + S_.poly([[x2, y2], [bx - uy * w, by + ux * w], [bx + uy * w, by - ux * w]], 'kf', fill);
  },
  // hollow triangle with its tip at (x,y) pointing along (dx,dy)
  tri(x, y, dx, dy, size = 9, c = 'kb') {
    const bx = x - dx * size, by = y - dy * size, w = size * 0.6;
    return S_.poly([[x, y], [bx - dy * w, by + dx * w], [bx + dy * w, by - dx * w]], c);
  },
  // throttle constriction (two arcs) on a vertical line at x between y1<y2
  throttle(x, yc, adj) {
    let s = S_.path(`M${x - 7},${yc - 9} Q${x - 1},${yc} ${x - 7},${yc + 9}`) + S_.path(`M${x + 7},${yc - 9} Q${x + 1},${yc} ${x + 7},${yc + 9}`);
    if (adj) s += S_.arrow(x - 10, yc + 10, x + 11, yc - 11, '', 6);
    return s;
  },
  // ball check: free flow upwards (towards -y)
  check(x, yc, spring) {
    let s = S_.pl([[x - 8, yc - 7], [x, yc + 5], [x + 8, yc - 7]]) + S_.circ(x, yc - 3, 4.5);
    if (spring) s += S_.pl([[x - 4, yc - 9], [x + 4, yc - 11], [x - 4, yc - 13], [x + 4, yc - 15]], 'kt');
    return s;
  },
  spring(x0, yc, d, len = 20, amp = 6) {
    const p = [[x0, yc]];
    for (let i = 1; i <= 5; i++) p.push([x0 + d * (i * len / 5.5), yc + (i % 2 ? -amp : amp)]);
    p.push([x0 + d * len, yc]);
    return S_.pl(p);
  },
};

const clamp = PL.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// Pressure colour used for live lines and chambers (vented → pale, full pressure → deep blue)
PL.pcol = p => {
  if (p == null) return null;
  if (p < 0.15) return 'var(--p-vent)';
  return `color-mix(in oklab, var(--p-hi) ${Math.round(clamp(p / 6, 0.12, 1) * 100)}%, var(--p-lo))`;
};
PL.pst = p => { const c = PL.pcol(p); return c ? `stroke:${c}` : ''; };
PL.fmtP = p => (p == null ? '–' : (Math.abs(p) < 0.005 ? '0.00' : p.toFixed(2))) + ' bar';

/* registry ------------------------------------------------------------------------------- */
PL.def = (type, d) => { d.type = type; PL.DEFS[type] = d; return d; };
// a library entry places `type` with preset parameters
PL.lib = (cat, label, type, preset = {}, key) => PL.LIB.push({ cat, label, type, preset, key: key || label });

PL.newComp = (type, x, y, preset = {}) => {
  const d = PL.DEFS[type];
  return { id: '', type, x, y, rot: 0, flip: false, p: Object.assign({}, JSON.parse(JSON.stringify(d.dflt || {})), preset) };
};

// transform of a component's local point into sheet coordinates
PL.xf = (c, x, y) => {
  if (c.flip) x = -x;
  switch (((c.rot % 360) + 360) % 360) {
    case 90: [x, y] = [-y, x]; break;
    case 180: [x, y] = [-x, -y]; break;
    case 270: [x, y] = [y, -x]; break;
  }
  return [c.x + x, c.y + y];
};
PL.xd = (c, d) => { if (!d) return null; const a = PL.xf({ x: 0, y: 0, rot: c.rot, flip: c.flip }, d[0], d[1]); return [Math.round(a[0]), Math.round(a[1])]; };
PL.inv = (c, X, Y) => {
  let x = X - c.x, y = Y - c.y;
  switch (((c.rot % 360) + 360) % 360) {
    case 90: [x, y] = [y, -x]; break;
    case 180: [x, y] = [-x, -y]; break;
    case 270: [x, y] = [-y, x]; break;
  }
  if (c.flip) x = -x;
  return [x, y];
};
PL.ports = c => PL.DEFS[c.type].ports(c);
PL.portWorld = (c, pid) => {
  const p = PL.ports(c).find(q => q.id === pid);
  if (!p) return null;
  const [x, y] = PL.xf(c, p.x, p.y);
  return { x, y, d: PL.xd(c, p.d), def: p };
};

/* ---------------------------------------------------------------------------------------- */
/* Supply elements                                                                           */
PL.def('supply', {
  name: 'Compressed air supply', cat: 'Supply',
  info: 'Delivers compressed air at the set operating pressure. Its internal flow limit stands for the compressor and main line.',
  params: [
    { k: 'p', label: 'Operating pressure', type: 'num', min: 0, max: 10, step: 0.5, unit: 'bar', live: true },
    { k: 'qn', label: 'Max. flow', type: 'num', min: 50, max: 5000, step: 50, unit: 'L/min', live: true },
  ],
  dflt: { p: 6, qn: 1000 },
  ports: () => [{ id: '1', x: 0, y: -20, d: [0, -1] }],
  box: () => [-14, -20, 14, 14],
  draw(c, x) {
    return {
      svg: S_.circ(0, 0, 12) + S_.tri(0, -6, 0, -1, 9, 'kb') + S_.line(0, -12, 0, -20),
      labels: [{ x: 16, y: 4, t: x.sim ? PL.fmtP(x.P('1')) : c.p.p + ' bar', cls: x.sim ? 'val' : 'lbl' }],
    };
  },
  init(c, S) { S.cs(c).fx = S.fixed(c.p.p); },
  edges(c, S, E) { const s = S.cs(c); S.setFixed(s.fx, c.p.p); E.add(S.n(c, '1'), s.fx, PL.qn2g(c.p.qn)); },
});

PL.def('service', {
  name: 'Service unit (filter + regulator)', cat: 'Supply',
  info: 'Filter, water separator and pressure regulator in one. The outlet is held at the set pressure as long as the inlet pressure is higher.',
  params: [
    { k: 'p', label: 'Regulated pressure', type: 'num', min: 0, max: 10, step: 0.5, unit: 'bar', live: true },
    { k: 'qn', label: 'Nominal flow', type: 'num', min: 50, max: 5000, step: 50, unit: 'L/min', live: true },
  ],
  dflt: { p: 6, qn: 750 },
  ports: () => [{ id: '1', x: -30, y: 0, d: [-1, 0] }, { id: '2', x: 30, y: 0, d: [1, 0] }],
  box: () => [-30, -18, 30, 22],
  draw(c, x) {
    let s = S_.line(-30, 0, -18, 0) + S_.line(18, 0, 30, 0) + S_.rect(-18, -14, 36, 28);
    s += S_.circ(0, 0, 8) + S_.arrow(-5, 5, 6, -6, '', 5) + S_.line(-12, 14, -12, 20) + S_.tri(-12, 22, 0, 1, 4, 'kf');
    return { svg: s, labels: [{ x: 0, y: 30, t: x.sim ? PL.fmtP(x.P('2')) : c.p.p + ' bar', a: 'middle', cls: x.sim ? 'val' : 'lbl' }] };
  },
  init(c, S) { S.cs(c).fx = S.fixed(0); },
  edges(c, S, E) {
    const s = S.cs(c), n1 = S.n(c, '1'), n2 = S.n(c, '2'), pin = S.p[n1];
    S.setFixed(s.fx, Math.max(0, Math.min(c.p.p, pin - 0.05)));
    if (pin > 0.05) E.add(n2, s.fx, PL.qn2g(c.p.qn));
    // the regulator draws its air from the inlet line
    E.add(n1, S.ATM, 0.0);
  },
});

PL.def('reservoir', {
  name: 'Air reservoir', cat: 'Supply',
  info: 'A storage volume. Combined with a throttle it slows down pressure changes, which is how pneumatic time delays work.',
  params: [{ k: 'v', label: 'Volume', type: 'num', min: 0.01, max: 20, step: 0.05, unit: 'L' }],
  dflt: { v: 0.4 },
  ports: () => [{ id: '1', x: 0, y: -30, d: [0, -1] }],
  box: () => [-13, -30, 13, 22],
  draw(c) { return { svg: S_.line(0, -30, 0, -20) + S_.rect(-12, -20, 24, 40, 'k') .replace('/>', ' rx="12"/>'), labels: [{ x: 16, y: 4, t: c.p.v + ' L', cls: 'lbl' }] }; },
  init(c, S) { S.addVol(S.n(c, '1'), c.p.v); },
});

PL.def('gauge', {
  name: 'Pressure gauge', cat: 'Instruments',
  info: 'Shows the pressure in the line it is connected to.',
  params: [], dflt: {},
  ports: () => [{ id: '1', x: 0, y: 20, d: [0, 1] }],
  box: () => [-14, -14, 14, 20],
  draw(c, x) {
    const p = x.sim ? x.P('1') : 0, a = (-135 + clamp(p / 10, 0, 1) * 270) * Math.PI / 180;
    let s = S_.circ(0, 0, 12, 'kb') + S_.line(0, 12, 0, 20);
    s += x.sim ? S_.arrow(0, 0, Math.sin(a) * 10, -Math.cos(a) * 10, PL.pst(p), 4) : S_.arrow(-6, 6, 7, -7, '', 5);
    return { svg: s, labels: [{ x: 16, y: 4, t: x.sim ? PL.fmtP(p) : '', cls: 'val' }] };
  },
});

PL.def('junction', {
  name: 'T-junction', cat: 'Lines',
  info: 'Joins several lines into one pressure point. Dropping a new line onto an existing line creates one automatically.',
  params: [], dflt: {},
  ports: () => [{ id: '1', x: 0, y: 0, d: null }],
  box: () => [-5, -5, 5, 5],
  draw() { return { svg: S_.circ(0, 0, 3, 'kf') }; },
});

PL.def('text', {
  name: 'Text label', cat: 'Lines',
  info: 'A free text note on the drawing, for task numbers or instructions.',
  params: [{ k: 't', label: 'Text', type: 'text' }, { k: 'size', label: 'Size', type: 'num', min: 9, max: 40, step: 1, unit: 'px' }],
  dflt: { t: 'Text', size: 14 },
  ports: () => [],
  box: c => [-4, -c.p.size, Math.max(20, String(c.p.t).length * c.p.size * 0.56), 6],
  draw(c) { return { svg: '', labels: [{ x: 0, y: 0, t: c.p.t, cls: 'txt', size: c.p.size }] }; },
});

/* ---------------------------------------------------------------------------------------- */
/* Shut-off and flow control valves                                                          */
PL.def('check', {
  name: 'Check valve', cat: 'Flow & logic',
  info: 'Lets air pass from 1 to 2 only. Flow from 2 back to 1 pushes the ball onto its seat and is blocked.',
  params: [{ k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min', live: true }],
  dflt: { qn: 108 },
  ports: () => [{ id: '1', x: 0, y: 20, d: [0, 1], lbl: '1' }, { id: '2', x: 0, y: -20, d: [0, -1], lbl: '2' }],
  box: () => [-10, -20, 10, 20],
  draw(c, x) {
    return { svg: S_.line(0, 20, 0, 5, 'k', x.sim ? PL.pst(x.P('1')) : '') + S_.line(0, -8, 0, -20, 'k', x.sim ? PL.pst(x.P('2')) : '') + S_.check(0, 2) };
  },
  edges(c, S, E) { E.one(S.n(c, '1'), S.n(c, '2'), PL.qn2g(c.p.qn), 0.05); },
});

PL.def('throttle', {
  name: 'Throttle valve', cat: 'Flow & logic',
  info: 'An adjustable restriction. It limits flow in both directions. Change the opening during simulation to see the effect.',
  params: [
    { k: 'open', label: 'Opening', type: 'range', min: 0, max: 100, step: 1, unit: '%', live: true },
    { k: 'qn', label: 'Nominal flow at 100 %', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min', live: true },
  ],
  dflt: { open: 50, qn: 100 },
  ports: () => [{ id: '1', x: 0, y: 20, d: [0, 1], lbl: '1' }, { id: '2', x: 0, y: -20, d: [0, -1], lbl: '2' }],
  box: () => [-12, -20, 12, 20],
  draw(c, x) {
    return {
      svg: S_.line(0, 20, 0, 9, 'k', x.sim ? PL.pst(x.P('1')) : '') + S_.line(0, -9, 0, -20, 'k', x.sim ? PL.pst(x.P('2')) : '') + S_.throttle(0, 0, true),
      labels: [{ x: 14, y: 4, t: c.p.open + '%', cls: 'lbl' }],
    };
  },
  edges(c, S, E) { E.add(S.n(c, '1'), S.n(c, '2'), PL.qn2g(c.p.qn) * clamp(c.p.open, 0, 100) / 100); },
});

PL.def('fcv', {
  name: 'One-way flow control valve', cat: 'Flow & logic',
  info: 'Throttle and check valve in parallel. Air flows freely from 1 to 2 and is throttled from 2 to 1. Fit it between valve (1) and cylinder (2) to throttle the exhaust air (meter-out), or flip it for meter-in.',
  params: [
    { k: 'open', label: 'Opening', type: 'range', min: 0, max: 100, step: 1, unit: '%', live: true },
    { k: 'qn', label: 'Nominal flow at 100 %', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min', live: true },
  ],
  dflt: { open: 30, qn: 100 },
  ports: () => [{ id: '1', x: 0, y: 30, d: [0, 1], lbl: '1' }, { id: '2', x: 0, y: -30, d: [0, -1], lbl: '2' }],
  box: () => [-22, -30, 24, 30],
  draw(c, x) {
    const a = x.sim ? PL.pst(x.P('1')) : '', b = x.sim ? PL.pst(x.P('2')) : '';
    let s = S_.line(0, 30, 0, 16, 'k', a) + S_.line(-10, 16, 10, 16, 'k', a) + S_.line(0, -30, 0, -16, 'k', b) + S_.line(-10, -16, 10, -16, 'k', b);
    s += S_.line(-10, 16, -10, 9) + S_.line(-10, -9, -10, -16) + S_.throttle(-10, 0, true);
    s += S_.line(10, 16, 10, 7) + S_.line(10, -4, 10, -16) + S_.check(10, 2);
    s += S_.rect(-21, -22, 42, 44, 'dash');
    return { svg: s, labels: [{ x: 25, y: 4, t: c.p.open + '%', cls: 'lbl' }] };
  },
  edges(c, S, E) {
    const n1 = S.n(c, '1'), n2 = S.n(c, '2');
    E.add(n1, n2, PL.qn2g(c.p.qn) * clamp(c.p.open, 0, 100) / 100);
    E.one(n1, n2, PL.qn2g(160), 0.05);
  },
});

// shuttle (OR) and dual-pressure (AND) share a body; ports x and y are both labelled "1"
const logicPorts = () => [{ id: 'x', x: -30, y: 0, d: [-1, 0], lbl: '1' }, { id: 'y', x: 30, y: 0, d: [1, 0], lbl: '1' }, { id: '2', x: 0, y: -20, d: [0, -1], lbl: '2' }];
function logicEdges(pickHigh) {
  return function (c, S, E) {
    const s = S.cs(c), nx = S.n(c, 'x'), ny = S.n(c, 'y'), n2 = S.n(c, '2');
    const px = S.p[nx], py = S.p[ny];
    if (s.side == null) s.side = 'x';
    // switch the ball only on a clear pressure difference (avoids chatter)
    if (pickHigh ? py > px + 0.05 : py < px - 0.05) s.side = 'y';
    else if (pickHigh ? px > py + 0.05 : px < py - 0.05) s.side = 'x';
    E.add(n2, s.side === 'x' ? nx : ny, PL.qn2g(c.p.qn));
  };
}
function logicDraw(and) {
  return function (c, x) {
    const s = x.st && x.st.side;
    // ball position: OR valve ball sits on the side that is NOT selected; AND ball on the selected (low) side
    const ballX = and ? (s === 'y' ? 8 : -8) : (s === 'y' ? -8 : 8);
    let g = S_.line(-30, 0, -20, 0, 'k', x.sim ? PL.pst(x.P('x')) : '') + S_.line(20, 0, 30, 0, 'k', x.sim ? PL.pst(x.P('y')) : '');
    g += S_.line(0, -10, 0, -20, 'k', x.sim ? PL.pst(x.P('2')) : '') + S_.rect(-20, -10, 40, 20);
    if (and) {
      g += S_.rect(-14, -5, 9, 10, 'kb') + S_.rect(5, -5, 9, 10, 'kb') + S_.line(-5, 0, 5, 0);
      g += S_.line(-16, -6, -16, 6) + S_.line(16, -6, 16, 6);
      if (x.sim) g += S_.circ(ballX > 0 ? 9.5 : -9.5, 0, 2, 'kf');
    } else {
      g += S_.pl([[-17, -7], [-12, 0], [-17, 7]]) + S_.pl([[17, -7], [12, 0], [17, 7]]);
      g += S_.circ(x.sim ? ballX : 0, 0, 4.5, 'kb');
    }
    return { svg: g };
  };
}
PL.def('or', {
  name: 'Shuttle valve (OR)', cat: 'Flow & logic',
  info: 'Output 2 receives air if input 1 (left) OR input 1 (right) is pressurised. The ball closes the input that is not in use, so air cannot escape through it.',
  params: [{ k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min' }],
  dflt: { qn: 500 }, ports: logicPorts, box: () => [-30, -20, 30, 12],
  draw: logicDraw(false), edges: logicEdges(true),
});
PL.def('and', {
  name: 'Dual-pressure valve (AND)', cat: 'Flow & logic',
  info: 'Output 2 receives air only if BOTH inputs are pressurised. The lower of the two pressures passes through.',
  params: [{ k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min' }],
  dflt: { qn: 550 }, ports: logicPorts, box: () => [-30, -20, 30, 12],
  draw: logicDraw(true), edges: logicEdges(false),
});

PL.def('qev', {
  name: 'Quick exhaust valve', cat: 'Flow & logic',
  info: 'Air passes from 1 to 2. When pressure at 1 drops, the air from 2 escapes directly through the large exhaust 3, close to the cylinder. Used to make a cylinder return faster.',
  params: [{ k: 'qn', label: 'Nominal flow', type: 'num', min: 10, max: 2000, step: 10, unit: 'L/min' }],
  dflt: { qn: 550 },
  ports: () => [{ id: '1', x: -30, y: 0, d: [-1, 0], lbl: '1' }, { id: '2', x: 0, y: -20, d: [0, -1], lbl: '2' }, { id: '3', x: 30, y: 0, d: [1, 0], lbl: '3', exh: true }],
  box: () => [-30, -20, 30, 12],
  draw(c, x) {
    const ex = x.st && x.st.ex;
    let g = S_.line(-30, 0, -20, 0, 'k', x.sim ? PL.pst(x.P('1')) : '') + S_.line(0, -10, 0, -20, 'k', x.sim ? PL.pst(x.P('2')) : '') + S_.line(20, 0, 30, 0);
    g += S_.rect(-20, -10, 40, 20) + S_.pl([[-17, -7], [-12, 0], [-17, 7]]) + S_.pl([[17, -7], [12, 0], [17, 7]]);
    g += S_.circ(ex ? -8 : 8, 0, 4.5, 'kb');
    return { svg: g };
  },
  edges(c, S, E) {
    const s = S.cs(c), n1 = S.n(c, '1'), n2 = S.n(c, '2'), n3 = S.n(c, '3');
    if (S.p[n2] > S.p[n1] + 0.1) s.ex = true; else if (S.p[n1] > S.p[n2] + 0.02) s.ex = false;
    if (s.ex) E.add(n2, n3, PL.qn2g(c.p.qn) * 2); else E.one(n1, n2, PL.qn2g(c.p.qn), 0.02);
  },
});

/* library entries for the simple parts (valves and cylinders register theirs in valves.js) */
PL.lib('Supply', 'Air supply', 'supply');
PL.lib('Supply', 'Service unit', 'service');
PL.lib('Supply', 'Reservoir', 'reservoir');
PL.lib('Flow & logic', 'Check valve', 'check');
PL.lib('Flow & logic', 'Throttle', 'throttle');
PL.lib('Flow & logic', 'One-way flow control', 'fcv');
PL.lib('Flow & logic', 'Shuttle valve (OR)', 'or');
PL.lib('Flow & logic', 'Dual-pressure (AND)', 'and');
PL.lib('Flow & logic', 'Quick exhaust', 'qev');
PL.lib('Instruments', 'Pressure gauge', 'gauge');
PL.lib('Lines', 'T-junction', 'junction');
PL.lib('Lines', 'Text label', 'text');
