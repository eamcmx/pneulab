'use strict';
/* Sequence tools: parsing, signal-overlap analysis, cascade grouping, and a circuit generator
   that draws a complete cascade (or plain limit-valve) control for 1–4 cylinders. */
(function () {
  const C = PL.cascade = {};
  const ROMAN = C.ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  // "A+ B+ B- A-" → { moves:[{c:'A',d:'+'},…], cyls:['A','B'] } or { error }
  C.parse = function (str) {
    const s = String(str || '').toUpperCase().replace(/[−–—]/g, '-');
    const moves = [];
    const rest = s.replace(/([A-D])\s*([+-])/g, (m, c, d) => { moves.push({ c, d }); return ' '; });
    if (rest.replace(/[\s,;/|]/g, '')) return { error: 'Write each step as a cylinder letter A to D followed by + or −, for example A+ B+ B− A−.' };
    if (!moves.length) return { error: 'Type a sequence such as A+ B+ B− A−.' };
    const cyls = [...new Set(moves.map(m => m.c))].sort();
    for (const c of cyls) {
      const ms = moves.filter(m => m.c === c).map(m => m.d).join('');
      if (ms !== '+-') return { error: `Cylinder ${c} must extend once and retract once per cycle (${c}+ before ${c}−). All cylinders start retracted.` };
    }
    if (cyls.join('') !== 'ABCD'.slice(0, cyls.length)) return { error: 'Name the cylinders A, B, C, D in order without gaps.' };
    return { moves, cyls };
  };
  C.str = m => m.c + (m.d === '+' ? '+' : '−');
  const cylIdx = c => c.charCodeAt(0) - 65;
  // the limit valve that confirms a movement has finished
  C.sensor = m => ({ c: m.c, at: m.d === '+' ? 100 : 0, name: `${cylIdx(m.c) + 1}S${m.d === '+' ? 2 : 1}`, label: m.c.toLowerCase() + (m.d === '+' ? '1' : '0') });

  // greedy grouping: start a new group whenever a cylinder letter would repeat
  C.group = function (moves) {
    const groups = [];
    let cur = [], seen = new Set();
    moves.forEach((m, i) => {
      if (seen.has(m.c)) { groups.push(cur); cur = []; seen = new Set(); }
      cur.push(i); seen.add(m.c);
    });
    groups.push(cur);
    return groups;
  };

  // who triggers each movement in a cascade, and which sensor switches the groups
  C.plan = function (moves) {
    const groups = C.group(moves), gOf = [];
    groups.forEach((g, k) => g.forEach(i => { gOf[i] = k; }));
    const n = groups.length;
    const steps = moves.map((m, i) => {
      const g = gOf[i], first = groups[g][0] === i;
      return { i, m, g, first, by: first ? { line: g } : { sensor: C.sensor(moves[i - 1]), line: g } };
    });
    const switches = groups.map((g, k) => ({ from: k, to: (k + 1) % n, sensor: C.sensor(moves[g[g.length - 1]]), start: k === n - 1 }));
    return { groups, n, valves: n - 1, steps, switches, gOf };
  };

  // Plain limit-valve control: each movement is started by the sensor of the previous one.
  // Returns the first step where the opposite pilot of the same power valve is still pressurised.
  C.overlap = function (moves) {
    const pos = {};
    for (const m of moves) pos[m.c] = 0;
    const trig = i => C.sensor(moves[(i - 1 + moves.length) % moves.length]);
    const active = s => (s.at === 100 ? pos[s.c] === 1 : pos[s.c] === 0);
    const out = [];
    moves.forEach((m, i) => {
      const j = moves.findIndex((q, k) => k !== i && q.c === m.c);
      const s = trig(j);
      if (active(s)) out.push({ step: i, move: m, blocker: s, opposite: moves[j] });
      pos[m.c] = m.d === '+' ? 1 : 0;
    });
    return out;
  };

  /* ---- circuit generator ------------------------------------------------------------------
     Layout (top to bottom): cylinders, power valves (each with its own supply symbol), two rows
     of limit valves, the group lines, and the cascade block (memory valves in a staircase).
     A limit valve always sits directly under the pilot port it drives, so every signal line is
     a straight vertical run. */
  C.build = function (moves, opt = {}) {
    const naive = opt.mode === 'naive';
    const P = C.plan(moves), cyls = [...new Set(moves.map(m => m.c))].sort();
    const n = naive ? 1 : P.n, V = naive ? 0 : n - 1;
    const comps = [], tubes = [];
    let k = 0;
    const add = (type, x, y, p = {}, rot = 0) => { const c = PL.newComp(type, x, y, p); c.id = 'c' + (++k); c.rot = rot; comps.push(c); return c; };
    const tube = (a, pa, b, pb) => tubes.push({ id: 't' + (tubes.length + 1), a: { c: a.id, p: pa }, b: { c: b.id, p: pb } });
    const roller = (s, rot) => add('valve', 0, 0, { name: s.name, ways: '32nc', L: 'roller', R: 'spring', cyl: s.c ? `${cylIdx(s.c) + 1}A1` : '', at: s.at }, rot);
    const place = (c, x, y) => { c.x = x; c.y = y; return c; };

    const yG = g => 510 + 40 * g;
    const lineJ = cyls.length ? [] : [];
    for (let g = 0; g < n; g++) lineJ.push([]);
    const J = (g, x) => { const j = add('junction', x, yG(g)); lineJ[g].push(j); return j; };

    // cascade block geometry
    const xs = [], ys = [];
    const y1 = yG(n - 1) + 170;
    for (let i = 1; i <= V; i++) { xs[i] = (V - i) * 220; ys[i] = y1 + (i - 1) * 100; }
    const x1 = V ? xs[1] : 0;
    // the cascade block sits below the group lines, so it may share columns with the limit valves above;
    // the offset keeps its risers clear of the main section's junctions
    const X0 = naive ? 200 : x1 + 200;               // first cylinder column
    const xc = c => X0 + cylIdx(c) * 320;

    // cylinders and power valves
    const cyl = {}, pv = {};
    for (const c of cyls) {
      const i = cylIdx(c) + 1, x = xc(c);
      cyl[c] = add('cyl', x, 40, { name: `${i}A1` });
      pv[c] = add('valve', x, 170, { name: `${i}V1`, ways: '52', L: 'pilot', R: 'pilot', init: 'R' });
      const s = add('supply', x, 250);
      tube(pv[c], '4', cyl[c], 'A'); tube(pv[c], '2', cyl[c], 'B'); tube(s, '1', pv[c], '1');
    }
    // one pilot slot per movement: extend (14) on the left, retract (12) on the right
    P.steps.forEach(st => {
      const { m, g } = st, x = xc(m.c), plus = m.d === '+';
      const jx = plus ? x - 100 : x + 100, pin = plus ? '14' : '12', lg = naive ? 0 : g;
      if (!naive && st.first) { tube(J(lg, jx), '1', pv[m.c], pin); return; }
      const s = naive ? C.sensor(moves[(st.i - 1 + moves.length) % moves.length]) : st.by.sensor;
      const lv = place(roller(s), plus ? x - 90 : x + 110, plus ? 330 : 420);
      tube(lv, '2', pv[m.c], pin);
      if (naive && st.i === 0) {       // start button in series with the last sensor
        const sb = add('valve', x - 90, 420, { name: '0S1', ways: '32nc', L: 'push', R: 'spring' });
        tube(sb, '2', lv, '1'); tube(J(0, jx), '1', sb, '1');
      } else tube(J(lg, jx), '1', lv, '1');
    });

    if (naive) {
      const s = add('supply', 40, yG(0) + 40);
      lineJ[0].push(s);
    } else {
      // memory valves M1..MV: port 2 = "up" (feeds the valve above, or line I), port 4 = own group line
      const M = [];
      for (let i = 1; i <= V; i++) M[i] = add('valve', xs[i], ys[i], { name: `0V${i}`, ways: '52', L: 'pilot', R: 'pilot', init: i === V ? 'L' : 'R' });
      for (let i = 1; i <= V; i++) {
        tube(M[i], '4', J(i, xs[i] - 10), '1');
        if (i === 1) tube(M[1], '2', J(0, xs[1] + 10), '1'); else tube(M[i], '2', M[i - 1], '1');
        // the sensor that ends group i switches this valve to group i+1
        const sw = P.switches[i - 1];
        const lv = place(roller(sw.sensor, 180), xs[i] - 110, ys[i] - 100);
        tube(J(i - 1, xs[i] - 100), '1', lv, '1'); tube(lv, '2', M[i], '14');
      }
      const main = add('supply', xs[V], ys[V] + 150);
      tube(main, '1', M[V], '1');
      // the last group's sensor in series with Start resets every memory valve → line I
      const last = P.switches[n - 1];
      const lvn = place(roller(last.sensor, 180), x1 + 260, y1 - 100);
      const sb = add('valve', x1 + 260, y1 + 30, { name: '0S1', ways: '32nc', L: 'push', R: 'spring' }, 180);
      tube(J(n - 1, x1 + 270), '1', lvn, '1'); tube(lvn, '2', sb, '1');
      const yBus = ys[V] + 80;
      let prev = sb, prevPort = '2';
      for (let i = 1; i <= V; i++) {
        const j = add('junction', xs[i] + 100, yBus);
        tube(prev, prevPort, j, '1'); tube(j, '1', M[i], '12');
        prev = j; prevPort = '1';
      }
      add('text', x1 + 360, y1 + 36, { t: 'Start', size: 13 });
    }
    // group lines: chain the junctions on each line from left to right, then label them
    lineJ.forEach((js, g) => {
      js.sort((a, b) => a.x - b.x);
      for (let i = 1; i < js.length; i++) tube(js[i - 1], js[i].type === 'supply' ? '1' : '1', js[i], '1');
      const x = Math.min(...js.map(j => j.x));
      if (!naive) add('text', x - 70, yG(g) + 5, { t: 'Line ' + ROMAN[g], size: 13 });
    });
    return { v: 1, title: (naive ? 'Limit valves only: ' : 'Cascade: ') + moves.map(C.str).join(' '), comps, tubes };
  };

  // Headless test: press Start once and report the order in which movements happen.
  C.verify = function (circ, maxT = 12) {
    const S = new PL.Sim(circ);
    const cy = circ.comps.filter(c => c.type === 'cyl'), sb = circ.comps.find(c => c.p.name === '0S1');
    S.run(0.4);
    const st = PL.DEFS.valve;
    st.press(sb, S.cs(sb), 1000, true); st.press(sb, S.cs(sb), -1000, true);
    const log = [], state = {};
    cy.forEach(c => { state[c.p.name] = 0; });
    let t = 0, lastChange = 0;
    while (t < maxT) {
      S.run(0.01); t += 0.01;
      if (t > 0.3) st.press(sb, S.cs(sb), 0, false);
      for (const c of cy) {
        const f = S.cs(c).x / S.cs(c).L, was = state[c.p.name];
        if (was === 0 && f > 0.97) { state[c.p.name] = 1; log.push(String.fromCharCode(64 + parseInt(c.p.name)) + '+'); }
        if (was === 1 && f < 0.03) { state[c.p.name] = 0; log.push(String.fromCharCode(64 + parseInt(c.p.name)) + '-'); }
        if (Math.abs(S.cs(c).v) > 1e-4) lastChange = t;
      }
      // finished (or stuck) once nothing has moved for a second
      if (log.length && t - lastChange > 1) break;
    }
    return { log, t: lastChange, done: Object.values(state).every(v => v === 0) };
  };
})();
