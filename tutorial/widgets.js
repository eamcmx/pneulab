'use strict';
/* Lesson widgets. Each widget is W[type](element, config). */
(function () {
  const W = PL.W = {}, S_ = PL.S, esc = PL.esc;
  const head = (t, extra = '') => `<div class="wh"><b>${esc(t)}</b><span class="spacer"></span>${extra}</div>`;
  const fmt = (v, d = 0) => Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  PL.done = (id, v = true) => PL.progress && PL.progress.set(id, v);

  /* ---- multiple choice ---- */
  W.mcq = function (el, cfg) {
    const id = cfg.id || '';
    el.innerHTML = head(cfg.title || 'Check yourself', `<span class="mono" style="font-size:13px;color:var(--muted)" data-score></span>`) +
      cfg.qs.map((q, i) => `<div class="q" data-i="${i}"><div class="qt">${i + 1}. ${q.q}</div>${q.fig ? `<div class="fig">${typeof q.fig === 'function' ? q.fig() : q.fig}</div>` : ''}
        <div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}"><span class="k">${'ABCDE'[j]}</span><span>${o}</span></button>`).join('')}</div><div class="ex" hidden></div></div>`).join('');
    const got = {};
    el.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b) return;
      const qd = b.closest('.q'), i = +qd.dataset.i, j = +b.dataset.j, q = cfg.qs[i];
      if (got[i] != null) return;
      got[i] = j === q.a;
      qd.querySelectorAll('.opt').forEach((o, k) => { if (k === q.a) o.classList.add('right'); else if (k === j) o.classList.add('wrong'); });
      const ex = qd.querySelector('.ex'); ex.hidden = false; ex.innerHTML = (got[i] ? '<b style="color:var(--ok)">Correct.</b> ' : '<b style="color:var(--warn)">Not quite.</b> ') + (q.ex || '');
      const n = Object.keys(got).length, r = Object.values(got).filter(Boolean).length;
      el.querySelector('[data-score]').textContent = `${r}/${cfg.qs.length} correct`;
      if (n === cfg.qs.length && id) PL.done('q:' + id, r === n ? 'all' : 'some');
    });
  };

  /* ---- numeric answer with worked solution ---- */
  W.num = function (el, cfg) {
    el.innerHTML = head(cfg.title || 'Calculate') + (cfg.ctx ? `<p style="margin-top:0">${cfg.ctx}</p>` : '') +
      `<p style="font-weight:600;margin:6px 0">${cfg.q}</p><div class="row"><input class="ans" type="number" step="any" aria-label="Your answer"> <span class="mono">${esc(cfg.unit || '')}</span>
       <button class="btn sm" data-a="chk">Check</button><button class="btn sm" data-a="hint">Hint</button><button class="btn sm" data-a="sol">Show solution</button></div>
       <div class="fb"></div><div class="sol" hidden>${cfg.sol || ''}</div>`;
    const fb = el.querySelector('.fb'), inp = el.querySelector('input');
    const check = () => {
      const v = parseFloat(inp.value);
      if (!isFinite(v)) { fb.className = 'fb info'; fb.textContent = 'Type a number first.'; return; }
      const ok = Math.abs(v - cfg.ans) <= Math.abs(cfg.ans) * (cfg.tol || 0.03);
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
      fb.textContent = ok ? `Correct: about ${fmt(cfg.ans, cfg.dp || 0)} ${cfg.unit || ''}.` : (v > cfg.ans ? 'Too high. ' : 'Too low. ') + 'Check your units: bar to Pa, mm to m.';
      if (ok && cfg.id) PL.done('n:' + cfg.id);
    };
    el.querySelector('[data-a=chk]').onclick = check;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    el.querySelector('[data-a=hint]').onclick = () => { fb.className = 'fb info'; fb.innerHTML = cfg.hint || ''; };
    el.querySelector('[data-a=sol]').onclick = () => { el.querySelector('.sol').hidden = false; };
  };

  /* ---- slider helper ---- */
  const slider = (k, label, min, max, step, v, unit) => `<label class="sl"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"><output data-o="${k}">${v} ${unit}</output></label>`;
  function bindSliders(el, units, update) {
    const vals = {};
    el.querySelectorAll('input[type=range]').forEach(r => { vals[r.dataset.k] = +r.value; r.addEventListener('input', () => { vals[r.dataset.k] = +r.value; el.querySelector(`[data-o=${r.dataset.k}]`).textContent = r.value + ' ' + units[r.dataset.k]; update(vals); }); });
    update(vals);
  }

  /* ---- cylinder force calculator ---- */
  PL.wkit = { head, fmt, slider, bindSliders };      // for the widgets of module 6 and Homework 7 (widgets6.js)
  W.force = function (el) {
    el.innerHTML = head('Cylinder force calculator') + `<div class="grid2"><div>
      ${slider('D', 'Piston diameter D', 10, 100, 2, 32, 'mm')}${slider('d', 'Rod diameter d', 4, 40, 1, 12, 'mm')}${slider('p', 'Pressure p', 1, 10, 0.5, 6, 'bar')}
      <div class="out" data-out></div></div><div><svg viewBox="0 0 340 170" data-fig role="img" aria-label="Cylinder with force arrows"></svg>
      <p class="cap">Arrow lengths are to scale. Real cylinders lose roughly 10 % to seal friction, so the effective force is shown too.</p></div></div>`;
    bindSliders(el, { D: 'mm', d: 'mm', p: 'bar' }, v => {
      const d = Math.min(v.d, v.D - 2), A = Math.PI / 4 * (v.D / 1000) ** 2, Ar = Math.PI / 4 * ((v.D / 1000) ** 2 - (d / 1000) ** 2);
      const Fe = v.p * 1e5 * A, Fr = v.p * 1e5 * Ar;
      el.querySelector('[data-out]').innerHTML = `<div><span>Piston area A</span><span>${fmt(A * 1e6, 0)} mm²</span></div><div><span>Extend force p·A</span><span>${fmt(Fe)} N</span></div>
        <div><span>Retract force p·(A − a)</span><span>${fmt(Fr)} N</span></div><div><span>Effective (≈ 90 %)</span><span>${fmt(Fe * 0.9)} / ${fmt(Fr * 0.9)} N</span></div>
        <div><span>Could hold a mass of</span><span>${fmt(Fe * 0.9 / 9.81)} kg</span></div>`;
      const sc = 230 / (10 * 1e5 * Math.PI / 4 * 0.1 ** 2), h = Math.max(10, v.D * 0.9), y = 70;
      el.querySelector('[data-fig]').innerHTML = `<rect class="kb" x="20" y="${y - h / 2}" width="130" height="${h}"/><rect class="kf" x="96" y="${y - h / 2 + 1}" width="7" height="${h - 2}"/>
        <rect class="kb" x="103" y="${y - Math.max(2, d * 0.45)}" width="110" height="${Math.max(4, d * 0.9)}"/>
        <rect class="fillair" x="21" y="${y - h / 2 + 1}" width="74" height="${h - 2}" style="fill:var(--p-hi);opacity:.18"/>
        ${S_.arrow(214, y, 214 + Math.max(8, Fe * sc), y, 'stroke:var(--p-hi);stroke-width:3', 10)}
        <text class="lbl" x="220" y="${y - 10}">extend ${fmt(Fe)} N</text>
        ${S_.arrow(330, y + 48, 330 - Math.max(8, Fr * sc), y + 48, 'stroke:var(--sel);stroke-width:3', 10)}
        <text class="lbl" x="330" y="${y + 66}" text-anchor="end">retract ${fmt(Fr)} N</text>`;
    });
  };

  /* ---- air consumption ---- */
  W.air = function (el) {
    el.innerHTML = head('Air consumption calculator') +
      slider('D', 'Piston diameter', 10, 100, 2, 50, 'mm') + slider('s', 'Stroke', 10, 500, 10, 200, 'mm') + slider('p', 'Working pressure', 1, 10, 0.5, 6, 'bar') + slider('n', 'Cycles per minute', 1, 60, 1, 10, '/min') +
      `<div class="out" data-out></div><p class="cap">A double-acting cylinder fills both chambers once per cycle (rod volume ignored here for simplicity). Compressor output is quoted as free air at atmospheric pressure, so the compressed volume is multiplied by the absolute pressure ratio (p + 1).</p>`;
    bindSliders(el, { D: 'mm', s: 'mm', p: 'bar', n: '/min' }, v => {
      const A = Math.PI / 4 * (v.D / 100) ** 2, Vs = A * (v.s / 100) / 1000 * 1000;   // dm³ = L
      const free = 2 * Vs * (v.p + 1);
      el.querySelector('[data-out]').innerHTML = `<div><span>Swept volume per stroke</span><span>${fmt(Vs, 3)} L</span></div><div><span>Compressed air per cycle (2 strokes)</span><span>${fmt(2 * Vs, 3)} L</span></div>
        <div><span>Free air per cycle × (p + 1)</span><span>${fmt(free, 2)} L</span></div><div><span>Free air consumption</span><span class="big">${fmt(free * v.n, 1)} L/min</span></div>`;
    });
  };

  /* ---- compressed air supply chain ---- */
  W.supply = function (el) {
    const N = [
      ['Compressor', 'Draws in atmospheric air and compresses it, typically to 7 to 10 bar. Piston compressors suit small workshops; screw compressors run continuously in factories.', g => S_.circ(0, 0, 16) + S_.tri(0, -7, 0, -1, 10, 'kb')],
      ['Aftercooler', 'Compression heats the air. Cooling it straight away condenses most of the water vapour so it can be drained.', g => S_.poly([[0, -16], [16, 0], [0, 16], [-16, 0]], 'kb') + S_.arrow(0, -8, 0, 8, '', 5) + S_.arrow(0, 8, 0, -8, '', 5)],
      ['Receiver', 'A pressure tank. It stores energy, smooths pressure pulses and lets the compressor switch off between demand peaks. Condensate collects at the bottom.', g => S_.rect(-11, -18, 22, 36).replace('/>', ' rx="11"/>')],
      ['Dryer', 'Removes the remaining moisture so that pipes do not corrode and valves do not freeze or stick.', g => S_.poly([[0, -16], [16, 0], [0, 16], [-16, 0]], 'kb') + S_.line(-16, 0, 16, 0) + S_.line(-6, 8, 6, 8, 'kt')],
      ['Ring main', 'The distribution pipe. It slopes 1 to 2 % towards drain points, and branches are taken off the top so that water stays in the pipe.', g => S_.rect(-18, -10, 36, 20) + S_.line(-18, 0, 18, 0, 'dash')],
      ['Service unit', 'Filter, pressure regulator and gauge at the machine. The regulator holds a steady working pressure, for example 6 bar, whatever the line pressure does.', g => S_.rect(-18, -14, 36, 28) + S_.circ(0, 0, 8) + S_.arrow(-5, 5, 6, -6, '', 5)],
      ['Valves', 'Directional control valves decide where the air goes: into the cylinder or out to the exhaust.', g => S_.rect(-18, -10, 18, 20) + S_.rect(0, -10, 18, 20) + S_.arrow(-13, 8, -13, -8, '', 5) + S_.arrow(5, -8, 13, 8, '', 5)],
      ['Actuators', 'Cylinders and motors turn the stored pressure energy back into motion and force.', g => S_.rect(-20, -9, 32, 18) + S_.rect(-2, -9, 4, 18, 'kf') + S_.rect(2, -2, 20, 4, 'kb')],
    ];
    const x = i => 50 + i * 96;
    let g = `<path d="M${x(0)},60 H${x(N.length - 1)}" style="stroke:var(--p-hi);stroke-width:4;fill:none;stroke-dasharray:8 8;opacity:.55"><animate attributeName="stroke-dashoffset" from="16" to="0" dur=".6s" repeatCount="indefinite"/></path>`;
    N.forEach((n, i) => {
      g += `<g data-i="${i}" style="cursor:pointer" tabindex="0" role="button" aria-label="${n[0]}"><rect x="${x(i) - 34}" y="22" width="68" height="76" rx="9" style="fill:var(--raise);stroke:var(--line)"/>` +
        `<g transform="translate(${x(i)},55)">${n[2]()}</g><text class="lbl" x="${x(i)}" y="114" text-anchor="middle">${n[0]}</text></g>`;
    });
    el.innerHTML = head('From the air around us to the cylinder', '<span class="cap" style="margin:0">Click a stage</span>') +
      `<div class="tw"><svg viewBox="0 0 ${x(N.length - 1) + 50} 128" style="min-width:640px;width:100%" data-s>${g}</svg></div><div class="fb info" data-info></div>`;
    const info = el.querySelector('[data-info]'), svg = el.querySelector('[data-s]');
    const show = i => {
      info.innerHTML = `<b>${N[i][0]}.</b> ${N[i][1]}`;
      svg.querySelectorAll('[data-i] rect').forEach((r, k) => { r.style.stroke = k === i ? 'var(--sel)' : 'var(--line)'; r.style.strokeWidth = k === i ? 2 : 1; });
    };
    svg.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) show(+t.dataset.i); });
    svg.addEventListener('keydown', e => { const t = e.target.closest('[data-i]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(+t.dataset.i); } });
    show(0);
  };

  /* ---- valve symbol decoder ---- */
  const ACTS = { push: 'pushbutton', lever: 'lever with detent', roller: 'roller lever', idler: 'idle-return roller', pilot: 'air pilot', spring: 'spring', none: 'nothing' };
  function valveSvg(p, pos, scale = 1) {
    const c = PL.newComp('valve', 0, 0, p), W2 = PL.WAYS[p.ways], box = W2.B[pos], live = {};
    live['1'] = 6;
    for (const [a, b] of box) { if (a === '1') live[b] = 6; if (b === '1') live[a] = 6; }
    const ctx = { sim: true, P: id => live[id] || 0, st: { pos, shown: pos }, circ: null };
    const r = PL.DEFS.valve.draw(c, ctx), b = PL.DEFS.valve.box(c);
    let extra = '';
    for (const pt of PL.ports(c)) {
      if (pt.exh) extra += S_.tri(pt.x + pt.d[0] * 8, pt.y + pt.d[1] * 8, pt.d[0], pt.d[1], 8, 'kb');
      const tx = pt.d[1] ? pt.x + 4 : pt.x - pt.d[0] * 2, ty = pt.d[1] ? pt.y - pt.d[1] * 6 + 3 : pt.y - 4;
      extra += `<text class="pnum" style="font-size:10px;fill:var(--ink)" x="${tx}" y="${ty}" text-anchor="${pt.d[0] < 0 ? 'end' : 'start'}">${pt.lbl}</text>`;
    }
    return `<svg viewBox="${b[0] - 26} ${b[1] - 12} ${b[2] - b[0] + 52} ${b[3] - b[1] + 24}" style="width:100%;max-width:${420 * scale}px;display:block;margin:auto">${r.svg}${extra}</svg>`;
  }
  PL.valveSvg = valveSvg;
  W.decoder = function (el) {
    const sel = (k, opts, v) => `<select class="ans" data-k="${k}">${opts.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
    const st = { ways: '52', L: 'pilot', R: 'spring', pos: 1 };
    el.innerHTML = head('Valve symbol decoder') + `<div class="row" style="margin-bottom:8px">${sel('ways', Object.entries(PL.WAYS).map(([k, w]) => [k, w.label]), st.ways)}
      <span class="cap" style="margin:0">left:</span>${sel('L', Object.entries(ACTS), st.L)}<span class="cap" style="margin:0">right:</span>${sel('R', Object.entries(ACTS), st.R)}</div>
      <div data-fig style="background:var(--sheet);border-radius:8px;padding:10px"></div>
      <div class="row" style="margin:10px 0"><button class="btn sm" data-a="L">Operate left side</button><button class="btn sm" data-a="R">Operate right side</button><button class="btn sm" data-a="N">Release</button></div>
      <div class="out" data-out style="font-family:var(--font-ui);line-height:1.55"></div>`;
    const draw = () => {
      const n = PL.WAYS[st.ways].B.length, c = PL.newComp('valve', 0, 0, st);
      if (st.pos >= n) st.pos = PL.normalPos(c);
      el.querySelector('[data-fig]').innerHTML = valveSvg(st, st.pos);
      const W2 = PL.WAYS[st.ways], box = W2.B[st.pos], ports = Object.keys(W2.P);
      const used = new Set(box.flat()), closed = ports.filter(p => !used.has(p));
      const [m, k] = W2.label.split(' ')[0].split('/');
      const normal = PL.normalPos(c);
      el.querySelector('[data-out]').innerHTML = `<div style="display:block"><b>${W2.label} way valve:</b> ${m} ports (the first number) and ${k} switching positions (the second number, one box each).</div>
        <div style="display:block">Now in box <b>${'abc'[st.pos]}</b>${st.pos === normal ? ' (the normal, unoperated position)' : ' (operated)'}: ${box.length ? box.map(([a, b]) => `${a} → ${b}`).join(', ') : 'every port blocked'}${closed.length ? `; closed: ${closed.join(', ')}` : ''}.</div>
        <div style="display:block">Port numbers: 1 = supply, 2 and 4 = outputs to the actuator, 3 and 5 = exhaust, 12 / 14 = pilot ports (a signal at 14 connects 1 to 4).</div>
        <div style="display:block">Left: ${ACTS[st.L]}; right: ${ACTS[st.R]}.${st.L !== 'spring' && st.R !== 'spring' && n === 2 ? ' No spring: this is a memory (impulse) valve. It stays where the last signal put it.' : ''}</div>`;
    };
    el.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; st[k] = e.target.value; st.pos = PL.normalPos(PL.newComp('valve', 0, 0, st)); draw(); });
    el.addEventListener('click', e => {
      const a = e.target.dataset.a; if (!a) return;
      const n = PL.WAYS[st.ways].B.length, c = PL.newComp('valve', 0, 0, st), normal = PL.normalPos(c);
      const memory = n === 2 && st.L !== 'spring' && st.R !== 'spring';
      if (a === 'L' && st.L !== 'spring' && st.L !== 'none') st.pos = 0;
      if (a === 'R' && st.R !== 'spring' && st.R !== 'none') st.pos = n - 1;
      if (a === 'N' && !memory) st.pos = normal;
      draw();
    });
    draw();
  };

  /* ---- truth table exercise for OR / AND ---- */
  W.truth = function (el, cfg) {
    const and = cfg.gate === 'and', want = r => (and ? r[0] && r[1] : r[0] || r[1]) ? 1 : 0;
    const rows = [[0, 0], [0, 1], [1, 0], [1, 1]], ans = [null, null, null, null];
    el.innerHTML = head(`Truth table: ${and ? 'dual-pressure valve (AND)' : 'shuttle valve (OR)'}`) +
      `<p style="margin-top:0">Click each output cell to set it to 0 (no air) or 1 (air). Then check.</p><div class="tw"><table class="t" style="max-width:420px"><tr><th>Input 1 (left)</th><th>Input 1 (right)</th><th>Output 2</th></tr>
      ${rows.map((r, i) => `<tr><td class="mono">${r[0]}</td><td class="mono">${r[1]}</td><td><button class="btn sm" data-i="${i}" style="min-width:52px">?</button></td></tr>`).join('')}</table></div>
      <button class="btn sm" data-a="chk">Check</button><div class="fb"></div>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (b) { const i = +b.dataset.i; ans[i] = ans[i] === 1 ? 0 : 1; b.textContent = ans[i]; return; }
      if (e.target.dataset.a !== 'chk') return;
      const fb = el.querySelector('.fb'), wrong = rows.filter((r, i) => ans[i] !== want(r)).length;
      fb.className = 'fb ' + (wrong ? 'no' : 'ok');
      fb.textContent = wrong ? `${wrong} cell${wrong > 1 ? 's are' : ' is'} not right yet.${ans.includes(null) ? ' Fill every cell.' : ''}` :
        and ? 'Correct. Air comes out only when both inputs have air. If the pressures differ, the lower one passes.' : 'Correct. Either input is enough. The ball seals the unused input so the signal cannot escape through it.';
      if (!wrong && cfg.id) PL.done('t:' + cfg.id);
    });
  };

  /* ---- displacement-step diagram ---- */
  PL.stepDiagram = function (moves, o = {}) {
    const cyls = [...new Set(moves.map(m => m.c))].sort(), n = moves.length;
    const L = 64, cw = Math.min(90, 620 / (n + 1)), rh = 64, W2 = L + cw * n + 30, H = cyls.length * rh + 34;
    let s = '';
    for (let i = 0; i <= n; i++) {
      const x = L + i * cw;
      s += `<line x1="${x}" y1="10" x2="${x}" y2="${H - 22}" style="stroke:var(--line)"/><text class="ld-s" x="${x}" y="${H - 6}" text-anchor="middle">${i + 1 > n ? 1 : i + 1}</text>`;
    }
    cyls.forEach((c, k) => {
      const y0 = 20 + k * rh, y1 = y0 + 34;
      s += `<text class="ld-h" x="6" y="${y0 + 22}">${c}</text><text class="ld-s" x="30" y="${y0 + 4}">1</text><text class="ld-s" x="30" y="${y1 + 4}">0</text>`;
      s += `<line x1="${L}" y1="${y1}" x2="${L + n * cw}" y2="${y1}" style="stroke:var(--line);stroke-dasharray:3 3"/>`;
      let st = 0, pts = [[L, y1]];
      moves.forEach((m, i) => {
        const x = L + i * cw;
        if (m.c === c) { st = m.d === '+' ? 1 : 0; pts.push([x, pts[pts.length - 1][1]], [x + cw, st ? y0 : y1]); }
      });
      pts.push([L + n * cw, st ? y0 : y1]);
      s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" style="fill:none;stroke:var(--p-hi);stroke-width:2.5;stroke-linejoin:round"/>`;
    });
    if (o.groups) o.groups.forEach((g, k) => {
      const x0 = L + g[0] * cw, x1 = L + (g[g.length - 1] + 1) * cw;
      s += `<rect x="${x0 + 2}" y="2" width="${x1 - x0 - 4}" height="10" rx="3" class="chip g${k % 4}" style="stroke-width:1"/><text class="ld-s" x="${(x0 + x1) / 2}" y="11" text-anchor="middle" style="font-weight:600;fill:var(--ink)">${PL.cascade.ROMAN[k]}</text>`;
    });
    return `<svg viewBox="0 0 ${W2} ${H}" style="width:100%;max-width:${W2 * 1.15}px;display:block" role="img" aria-label="Displacement-step diagram">${s}</svg>`;
  };
  W.seqdiag = function (el, cfg) {
    el.innerHTML = head(cfg.title || 'Displacement-step diagram') + (cfg.edit === false ? '' : `<div class="row" style="margin-bottom:8px"><input class="ans wide" value="${esc(cfg.seq)}" aria-label="Sequence" spellcheck="false"><button class="btn sm">Draw</button></div>`) +
      `<div data-fig></div><div class="fb"></div>${cfg.cap ? `<p class="cap">${cfg.cap}</p>` : ''}`;
    const draw = s => {
      const p = PL.cascade.parse(s), fb = el.querySelector('.fb');
      if (p.error) { fb.className = 'fb no'; fb.textContent = p.error; return; }
      fb.className = 'fb'; fb.textContent = '';
      el.querySelector('[data-fig]').innerHTML = PL.stepDiagram(p.moves, { groups: cfg.groups ? PL.cascade.group(p.moves) : null });
    };
    const inp = el.querySelector('input');
    if (inp) { el.querySelector('button').onclick = () => draw(inp.value); inp.addEventListener('keydown', e => { if (e.key === 'Enter') draw(inp.value); }); }
    draw(cfg.seq);
  };

  /* ---- write the sequence for a described machine ---- */
  W.seqwrite = function (el, cfg) {
    el.innerHTML = head(cfg.title || 'Write the sequence') + `<div class="grid2"><div class="mach-s" style="background:var(--sheet);border-radius:8px"></div><div>${cfg.story}</div></div>
      <div class="row" style="margin-top:10px"><input class="ans wide" placeholder="for example A+ B+ …" aria-label="Your sequence" spellcheck="false"><button class="btn sm" data-a="chk">Check</button><button class="btn sm" data-a="show">Show answer</button></div><div class="fb"></div>`;
    const m = PL.MACHINES[cfg.machine];
    el.querySelector('.mach-s').innerHTML = `<svg viewBox="0 0 320 240">${m.draw({}, {})}</svg>`;
    const inp = el.querySelector('input'), fb = el.querySelector('.fb');
    const norm = s => { const p = PL.cascade.parse(s); return p.error ? null : p.moves.map(PL.cascade.str).join(' '); };
    const check = () => {
      const got = norm(inp.value), want = norm(cfg.ans);
      if (got == null) { fb.className = 'fb no'; fb.textContent = PL.cascade.parse(inp.value).error; return; }
      fb.className = 'fb ' + (got === want ? 'ok' : 'no');
      fb.textContent = got === want ? `Correct: ${want}. Press Show answer to watch the machine run.` : 'Not yet. Read the description again and list each movement in the order it happens.';
      if (got === want && cfg.id) PL.done('s:' + cfg.id);
    };
    el.querySelector('[data-a=chk]').onclick = check;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    el.querySelector('[data-a=show]').onclick = () => { fb.className = 'fb info'; fb.textContent = norm(cfg.ans); PL.machineLoop(el.querySelector('.mach-s'), cfg.machine, cfg.ans); };
  };

  /* ---- gallery of machines ---- */
  W.gallery = function (el, cfg) {
    el.classList.add('wide');
    el.innerHTML = head(cfg.title || 'Pneumatics at work') + `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">` +
      cfg.items.map(([m, cap]) => `<figure style="margin:0"><div data-m="${m}" style="background:var(--sheet);border-radius:8px;padding:4px"></div><figcaption class="cap"><b style="color:var(--ink)">${PL.MACHINES[m].title}.</b> ${cap}</figcaption></figure>`).join('') + '</div>';
    el.querySelectorAll('[data-m]').forEach(d => PL.machineLoop(d, d.dataset.m));
  };

  /* ---- makers' photos of real parts (tutorial/photos, inlined by build.js as PL.IMG); one photo sits beside its caption ---- */
  W.photo = function (el, cfg) {
    const items = cfg.items || [[cfg.name, cfg.cap]];
    for (const [n] of items) if (!(PL.IMG || {})[n]) throw new Error('missing photo ' + n);
    el.innerHTML = (cfg.title ? head(cfg.title) : '') + `<div class="photos ${items.length > 1 ? 'two' : 'one'}">` + items.map(([n, cap]) =>
      `<figure><img src="${PL.IMG[n]}" alt="${esc(cap.replace(/<[^>]+>/g, ''))}" loading="lazy"><figcaption class="cap">${cap}</figcaption></figure>`).join('') + '</div>';
  };

  /* ---- live player ---- */
  W.player = function (el, cfg) {
    const circ = typeof cfg.circ === 'function' ? cfg.circ() : JSON.parse(JSON.stringify(cfg.circ));
    new PL.Player(el, circ, cfg);
  };

  /* ---- machine illustration that plays its own sequence ---- */
  W.machine = function (el, cfg) {
    el.innerHTML = head(PL.MACHINES[cfg.m].title, `<span class="seq">${esc(cfg.seq || PL.MACHINES[cfg.m].seq).replace(/-/g, '−')}</span>`) + `<div data-m style="max-width:420px;margin:auto"></div>${cfg.cap ? `<p class="cap">${cfg.cap}</p>` : ''}`;
    PL.machineLoop(el.querySelector('[data-m]'), cfg.m, cfg.seq);
  };

  /* ---- signal overlap analyser ---- */
  W.overlap = function (el, cfg) {
    el.innerHTML = head('Signal overlap check') + `<p style="margin-top:0">Each movement is started by the limit valve that confirms the previous one. Is the <i>opposite</i> command still on when a movement should start?</p>
      <div class="row"><input class="ans wide" value="${esc(cfg.seq || 'A+ B+ B- A-')}" spellcheck="false" aria-label="Sequence"><button class="btn sm" data-a="go">Analyse</button></div><div data-res></div>`;
    const run = () => {
      const p = PL.cascade.parse(el.querySelector('input').value), res = el.querySelector('[data-res]');
      if (p.error) { res.innerHTML = `<div class="fb no">${esc(p.error)}</div>`; return; }
      const C = PL.cascade, mv = p.moves, ov = C.overlap(mv), bad = new Set(ov.map(o => o.step));
      const trig = i => C.sensor(mv[(i - 1 + mv.length) % mv.length]).label + (i === 0 ? ' + Start' : '');
      res.innerHTML = `<div class="tw"><table class="t"><tr><th>Step</th><th>Movement</th><th>Started by</th><th>Opposite command comes from</th><th>Result</th></tr>${mv.map((m, i) => {
        const j = mv.findIndex((q, k) => k !== i && q.c === m.c);
        return `<tr><td class="mono">${i + 1}</td><td><span class="seq">${C.str(m)}</span></td><td class="mono">${trig(i)}</td><td class="mono">${C.str(mv[j])} ← ${C.sensor(mv[(j - 1 + mv.length) % mv.length]).label}</td>
          <td>${bad.has(i) ? `<b style="color:var(--warn)">Blocked</b>: ${C.sensor(mv[(j - 1 + mv.length) % mv.length]).label} is still pressed` : '<span style="color:var(--ok)">OK</span>'}</td></tr>`;
      }).join('')}</table></div><div class="fb ${ov.length ? 'no' : 'ok'}">${ov.length ? `Signal overlap at ${ov.map(o => C.str(o.move)).join(' and ')}. With plain roller valves this machine stops. The impulse valve receives two opposite signals and simply stays where it is.` : 'No signal overlap: plain roller valves can run this sequence.'}</div>`;
    };
    el.querySelector('[data-a=go]').onclick = run;
    el.querySelector('input').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
    run();
  };
})();
