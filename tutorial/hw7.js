'use strict';
/* Homework 7 (Robot Details and Mechanisms, Topic 7; one homework per topic, together 30 % of the grade): the control
   and the cylinders of a bush press. His rules of 2026-11-04: harder than the class work, so that it needs real
   thinking, and easy to grade or autograded in Moodle. The student's two digits choose one of four orders of the same
   three cylinders and set the loads, the strokes and the compressor's share. The student draws the cascade on the
   workbench, sizes the three Festo DSBC cylinders, works out the free air per cycle and the cycle rate the compressor
   allows, and answers a what-if. The page checks the circuit and the two numbers; the bores and the what-if are scored
   without feedback. The code carries all of it under a check sum, so the teacher's marking panel
   (dist/PneuLab-Teacher.html) gives the mark out of 10 at once. Hand-in: the code, pasted as online text on e.tsi.
   test/hw7test.js proves every digit pair can pass. Festo's forces: PL.DSBC in widgets6.js (catalogue 2012/09, p. 7). */
(function () {
  const C = PL.cascade, G = 9.81, P0 = 6, FR = 0.9, K = ['A', 'B', 'C'];
  const H = PL.HW7 = {
    // A feeds the housing, B lowers the plate, C presses; none of the four is a class exercise
    SEQS: ['A+ B+ C+ C- A- B-', 'A+ A- B+ C+ C- B-', 'A+ B+ A- C+ C- B-', 'A+ B+ C+ A- C- B-'],
    WHY: [
      'The feeder holds the housing against its stop until the press is back up. Then it goes back, and only then does the plate lift.',
      'The feeder pushes the housing under the press and goes straight back, so that the next housing can drop while the plate holds this one.',
      'The feeder goes back as soon as the plate holds the housing, before the press comes down.',
      'The feeder goes back while the press is still down on the bush, to save time.',
    ],
    BORES: Object.keys(PL.DSBC).map(Number),
    // the stroke that does each cylinder's work: A pushes (+), B lifts its plate as it retracts (−), C presses (+)
    WORK: { A: '+', B: '-', C: '+' },
    TOL: 0.01, P: P0, PLOW: 5,
    digits: () => { const v = PL.store && PL.store.get('academy.hw7.digits', null); return v == null ? null : +v; },
    variant: d => (Math.floor(d / 10) + 3 * (d % 10)) % 4,
    target(d) {
      const a = Math.floor(d / 10), b = d % 10, v = H.variant(d), mB = 45 + 8 * a;
      return { a, b, v, seq: H.SEQS[v], FA: 240 + 45 * b, mB, FB: mB * G, FC: 650 + 120 * ((a + 2 * b) % 10),
        s: { A: 60 + 10 * b, B: 80 + 10 * a, C: 20 + 5 * ((a + b) % 8) }, Q: 60 + 10 * ((a + b) % 10) };
    },
    need: t => ({ A: t.FA, B: t.FB, C: t.FC }),
    // the force a DSBC gives on its working stroke after 10 % seal friction, at p bar (Festo's table is for 6 bar)
    gives: (k, D, p = P0) => FR * PL.DSBC[D][H.WORK[k] === '+' ? 0 : 1] * p / 6,
    bore: (t, k) => H.BORES.find(D => H.gives(k, D) >= H.need(t)[k]) || null,
    bores(d) { const t = H.target(d); return { A: H.bore(t, 'A'), B: H.bore(t, 'B'), C: H.bore(t, 'C') }; },
    full: b => !!b && K.every(k => H.BORES.includes(+b[k])),
    // free air per cycle in litres: both chambers fill once, rods ignored (module 1), times the absolute pressure ratio
    air(d, b) { const t = H.target(d); return K.reduce((s, k) => s + 2 * Math.PI / 4 * b[k] * b[k] * t.s[k] / 1e6 * (P0 + 1), 0); },
    cycles(d, b) { return Math.floor(H.target(d).Q / H.air(d, b) + 1e-9); },
    // rounded down from Q over the exact free air, or over the student's own free air when that one is within the 1 %
    // (as the code holds it, 4 significant figures): a rounded air may move the whole number by one near a step
    cyclesOk(d, b, got, airTyped) {
      if (got == null || got === '' || !isFinite(+got)) return false;
      const Q = H.target(d).Q, a = H.air(d, b), ok = [Math.floor(Q / a + 1e-9)];
      if (H.numOk(a, airTyped)) ok.push(Math.floor(Q / +H.sig(airTyped) + 1e-9));
      return ok.includes(+got);
    },
    whatif(d, b) { const n = H.need(H.target(d)), f = K.filter(k => H.gives(k, +b[k], H.PLOW) < n[k]); return f.length ? f.join('') : 'none'; },
    WHATIF_Q: 'A second machine joins the same air supply, and the pressure at your press drops to 5 bar. With the bores you chose, which cylinders can no longer do their work?',
    WHATIF_OPTS: [['none', 'none of them'], ['A', 'A only'], ['B', 'B only'], ['C', 'C only'], ['AB', 'A and B'], ['AC', 'A and C'], ['BC', 'B and C'], ['ABC', 'all three']],
    // the workbench exercise for these digits: the power section, the roller valves, the memory valves and Start are drawn
    exercise(d) {
      const t = H.target(d), seq = t.seq, mv = C.parse(seq).moves, V = C.plan(mv).valves;
      return {
        id: 'hw7v' + t.v, title: 'Homework 7: your bush press',
        brief: `<p>Your order: <span class="seq">${seq.replace(/-/g, '−')}</span>. The cylinders, their power valves, the roller valves, the memory valve${V > 1 ? 's' : ''} and Start are drawn. <b>You draw the group lines and every signal line.</b></p>`,
        steps: ['On paper first: split the order into groups and write the signal table.', 'Draw the group lines from the memory valves\' outputs. Drop a line on the empty sheet to start a junction.', 'Wire each movement as your signal table says, then the group switches, then Start.', 'Test it with Simulate, then press Check my circuit.'],
        start: () => PL.benchKit.stripCascade(C.build(mv), { keepLines: false }),
        check: c => PL.benchKit.checkCascade(c, seq),
      };
    },
    // the circuit, run on a copy: solved, or how many steps ran in the right order before it went wrong
    circuit(d, circ) {
      const seq = H.target(d).seq, want = C.parse(seq).moves.map(m => m.c + m.d), n = want.length;
      if (!circ || !circ.comps) return { solved: false, k: 0, n };
      let r;
      try { r = PL.benchKit.checkCascade(JSON.parse(JSON.stringify(circ)), seq); } catch (_) { return { solved: false, k: 0, n }; }
      if (r.every(x => x.ok)) return { solved: true, k: n, n };
      if (r.length < 2 || !r[0].ok) return { solved: false, k: 0, n };
      const log = C.verify(JSON.parse(JSON.stringify(circ)), 16).log;
      let k = 0; while (k < n && log[k] === want[k]) k++;
      return { solved: false, k: Math.min(k, n - 1), n };
    },
    numOk: (want, got) => got != null && got !== '' && isFinite(+got) && want != null && isFinite(want) && Math.abs(+got - want) <= H.TOL * Math.abs(want) + 1e-9,
    // the marks out of 10 from what the code holds: f = { b: {A, B, C}, air, cyc, wi, c }, c = 'S' or the steps that ran
    mark(d, f) {
      const n = H.target(d).seq.split(' ').length, right = H.bores(d), full = H.full(f.b);
      const circuit = f.c === 'S' ? 4 : Math.floor(3 * Math.min(+f.c || 0, n - 1) / n);
      const bores = K.map(k => (f.b && +f.b[k] === right[k] ? 1 : 0));
      const air = full && H.numOk(H.air(d, f.b), f.air) ? 1 : 0;
      const cyc = full && H.cyclesOk(d, f.b, f.cyc, f.air) ? 1 : 0;
      const wi = full && f.wi === H.whatif(d, f.b) ? 1 : 0;
      return { circuit, bores, air, cyc, wi, total: circuit + bores.reduce((x, y) => x + y, 0) + air + cyc + wi };
    },
    sig: v => (v == null || v === '' || !isFinite(+v) ? 'x' : String(+(+v).toPrecision(4))),
    code(d, f) {
      const b = K.map(k => (f.b && H.BORES.includes(+f.b[k]) ? +f.b[k] : 'x')).join('-');
      const cyc = f.cyc == null || f.cyc === '' || !isFinite(+f.cyc) ? 'x' : String(Math.max(0, Math.round(+f.cyc)));
      const wi = H.WHATIF_OPTS.some(([k]) => k === f.wi) ? f.wi : 'x', c = f.c === 'S' ? 'S' : String(Math.max(0, Math.min(9, Math.round(+f.c || 0))));
      const s = `HW7.${String(d).padStart(2, '0')}.${b}.${H.sig(f.air)}_${cyc}.w${wi}.c${c}`;
      let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return s + '.' + (h % 46649).toString(36);
    },
    decode(code) {
      const c = String(code).trim(), m = c.match(/^HW7\.(\d{2})\.(\d+|x)-(\d+|x)-(\d+|x)\.([0-9.e+-]+|x)_(\d+|x)\.w(none|[ABC]{1,3}|x)\.c(S|\d)\.([0-9a-z]+)$/);
      if (!m) throw new Error('Not a Homework 7 code: it starts with HW7., then the digits, the three bores, the two numbers, the what-if and the circuit.');
      const d = +m[1], num = x => (x === 'x' ? null : +x);
      const f = { b: { A: num(m[2]), B: num(m[3]), C: num(m[4]) }, air: num(m[5]), cyc: num(m[6]), wi: m[7] === 'x' ? null : m[7], c: m[8] === 'S' ? 'S' : +m[8] };
      if (H.code(d, f) !== c) throw new Error('The code was changed or cut short.');
      return { d, f };
    },
  };

  /* ---------- the page (browser only) ---------- */
  const W = PL.W, Kit = PL.wkit, esc = PL.esc;
  if (!W || !Kit) return;
  const ANS = 'academy.hw7.ans';
  const onDigits = (el, fn) => { const h = () => { if (!el.isConnected) document.removeEventListener('hw7digits', h); else fn(); }; document.addEventListener('hw7digits', h); };

  W.hw7num = function (el) {
    const d0 = H.digits();
    el.innerHTML = Kit.head('Your press') + `<div class="row"><label for="hw7d">Last two digits of your student number</label>
      <input id="hw7d" class="ans" type="number" min="0" max="99" step="1" style="width:80px" value="${d0 == null ? '' : d0}"><button class="btn sm pri" data-a="set">Set</button></div>
      <div class="grid2" style="margin-top:10px"><div data-out></div><div><div data-m></div><p class="cap">Your order, running. The drawing is not to scale.</p></div></div><div data-tab></div>`;
    const show = () => {
      const d = H.digits(), o = el.querySelector('[data-out]'), tab = el.querySelector('[data-tab]'), box = document.createElement('div');
      box.style.cssText = 'background:var(--sheet);border-radius:8px;padding:4px';
      el.querySelector('[data-m]').replaceChildren(box);
      if (d == null) { o.innerHTML = '<p>Type your two digits and press Set.</p>'; tab.innerHTML = ''; PL.machineLoop(box, 'bushpress'); return; }
      const t = H.target(d);
      o.innerHTML = `<p style="margin-top:0">Digits <b>${String(d).padStart(2, '0')}</b>. Your order: <span class="seq">${t.seq.replace(/-/g, '−')}</span></p><p>${esc(H.WHY[t.v])}</p>
        <p>The compressor can spare <b>${t.Q} l/min</b> of free air for this press.</p>`;
      tab.innerHTML = `<div class="tw"><table class="t"><tr><th>Cylinder</th><th>Its job</th><th>Load</th><th>Stroke</th></tr>
        <tr><td>A, feeder</td><td>pushes the housing out from under the stack in the magazine</td><td>${t.FA} N</td><td>${t.s.A} mm</td></tr>
        <tr><td>B, plate</td><td>lowers a plate onto the housing to hold it, and lifts it again</td><td>a ${t.mB} kg plate</td><td>${t.s.B} mm</td></tr>
        <tr><td>C, press</td><td>presses the bush into the housing</td><td>${t.FC} N</td><td>${t.s.C} mm</td></tr></table></div>`;
      PL.machineLoop(box, 'bushpress', t.seq);
    };
    el.querySelector('[data-a=set]').onclick = () => {
      const v = Math.round(+el.querySelector('#hw7d').value);
      if (el.querySelector('#hw7d').value === '' || !(v >= 0 && v <= 99)) { PL.toast('Two digits, 00 to 99.'); return; }
      PL.store.set('academy.hw7.digits', v); show(); document.dispatchEvent(new Event('hw7digits')); PL.toast('Saved. Now draw your control on the workbench.');
    };
    show();
  };

  W.hw7bench = function (el) {
    el.classList.add('wide');
    const draw = () => {
      const d = H.digits();
      if (d == null) { el.innerHTML = Kit.head('Workbench: your cascade') + '<p style="margin:0">Set your two digits above first.</p>'; return; }
      const ex = H.exercise(d), done = PL.progress.get('wb:' + ex.id);
      el.innerHTML = Kit.head('Workbench: your cascade', `<span class="mono" style="font-size:13px;color:${done ? 'var(--ok)' : 'var(--muted)'}">${done ? 'solved ✓' : 'not solved yet'}</span>`) +
        `${ex.brief}<ol style="font-size:15px">${ex.steps.map(s => `<li>${s}</li>`).join('')}</ol><button class="btn pri" data-open>Open the workbench</button>`;
      el.querySelector('[data-open]').onclick = () => PL.openBench(ex);
    };
    draw(); onDigits(el, draw);
  };

  W.hw7ans = function (el) {
    const saved = PL.store.get(ANS, {}) || {}, sb = saved.b || {};
    const sel = k => `<select id="hw7b${k}"><option value="">choose</option>${H.BORES.map(D => `<option${+sb[k] === D ? ' selected' : ''}>${D}</option>`).join('')}</select>`;
    const row = (id, label, inner) => `<div class="row"><label for="${id}" style="min-width:min(330px,100%)">${label}</label>${inner}</div>`;
    el.innerHTML = Kit.head('Your answers') +
      row('hw7bA', 'Bore of A, the feeder (mm)', sel('A')) + row('hw7bB', 'Bore of B, the plate (mm)', sel('B')) + row('hw7bC', 'Bore of C, the press (mm)', sel('C')) +
      row('hw7air', 'Free air per cycle (litres)', `<input id="hw7air" class="ans num" type="number" step="any" style="width:130px" value="${saved.air == null ? '' : saved.air}"><span data-ok="air"></span>`) +
      row('hw7cyc', 'Most cycles per minute the compressor allows', `<input id="hw7cyc" class="ans num" type="number" step="1" style="width:130px" value="${saved.cyc == null ? '' : saved.cyc}"><span data-ok="cyc"></span>`) +
      `<div class="row" style="margin-top:8px"><label for="hw7wi" style="min-width:min(330px,100%)">${esc(H.WHATIF_Q)}</label>
        <select id="hw7wi"><option value="">choose</option>${H.WHATIF_OPTS.map(([k, t]) => `<option value="${k}"${saved.wi === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-a="chk">Check my numbers</button><button class="btn sm pri" data-a="mk">Make my code</button></div><div class="fb" data-o></div>`;
    const read = () => {
      const v = id => el.querySelector('#' + id).value;
      const a = { b: { A: v('hw7bA') ? +v('hw7bA') : null, B: v('hw7bB') ? +v('hw7bB') : null, C: v('hw7bC') ? +v('hw7bC') : null },
        air: v('hw7air') === '' ? null : +v('hw7air'), cyc: v('hw7cyc') === '' ? null : +v('hw7cyc'), wi: v('hw7wi') || null };
      PL.store.set(ANS, a); return a;
    };
    const tick = (k, ok, a) => { el.querySelector(`[data-ok="${k}"]`).innerHTML = a == null ? '' : ok ? ' <b style="color:var(--ok)">✓</b>' : ' <b style="color:var(--warn)">✗</b>'; };
    el.querySelectorAll('select, input').forEach(x => x.addEventListener('input', () => { tick('air', 0, null); tick('cyc', 0, null); }));
    el.querySelector('[data-a=chk]').onclick = () => {
      const o = el.querySelector('[data-o]'), d = H.digits(), a = read();
      if (d == null) { o.className = 'fb no'; o.textContent = 'Set your two digits first.'; return; }
      if (!H.full(a.b)) { o.className = 'fb no'; o.textContent = 'Choose the three bores first: both numbers are worked out for the bores you chose.'; return; }
      const okA = H.numOk(H.air(d, a.b), a.air), okC = H.cyclesOk(d, a.b, a.cyc, a.air);
      tick('air', okA, a.air); tick('cyc', okC, a.cyc);
      o.className = 'fb ' + (okA && okC ? 'ok' : 'no');
      o.textContent = okA && okC ? 'Both numbers are right for the bores you chose. The bores and the what-if are marked by your teacher.' : 'A cross: work that number out again, for the bores you chose.';
    };
    el.querySelector('[data-a=mk]').onclick = () => {
      const o = el.querySelector('[data-o]'), d = H.digits(), a = read();
      if (d == null) { o.className = 'fb no'; o.textContent = 'Set your two digits first.'; return; }
      const ex = H.exercise(d), r = H.circuit(d, PL.store.get('academy.wb.' + ex.id, null));
      const code = H.code(d, Object.assign({}, a, { c: r.solved ? 'S' : r.k }));
      o.className = 'fb ' + (r.solved ? 'ok' : 'no');
      o.innerHTML = `<div class="mono" style="font-size:14px;user-select:all;word-break:break-all">${esc(code)}</div>${r.solved ? 'Paste this line into the homework on e.tsi.' : 'Your circuit does not run your order yet. The code still works, but it will not get the full 4 points for the circuit.'}`;
    };
  };

  const dsbc = Object.entries(PL.DSBC).map(([D, [fa, fr]]) => `<tr><td>DSBC-${D}</td><td>${fa}</td><td>${fr}</td></tr>`).join('');
  (PL.LESSONS = PL.LESSONS || []).push({
    id: 'hw7-1', mod: 7, title: 'Homework 7: the control and the cylinders of a bush press', min: 90, you: 'design the cascade control for a three-cylinder machine, size its cylinders from the maker\'s table, and work out the air it uses',
    html: `<p class="lead">A press fits a bronze bush into a steel housing. A feeder A pushes the housing out of a magazine, a heavy plate B comes down to hold it, and the press C pushes the bush in. Your digits choose the order they move in, the loads and the strokes. Design the control and the cylinders.</p>
<div data-w="num"></div>
<h2>What you are given</h2>
<ul>
<li><b>The cylinders:</b> Festo DSBC double-acting cylinders, at 6 bar. Allow 10 % for seal friction: a cylinder gives 0.9 of the force in Festo's table.</li>
<li><b>The plate:</b> its weight is m · g, with g = 9.81 m/s².</li>
<li><b>The air:</b> each cycle fills both chambers of every cylinder once. Leave the rods out, and turn compressed air into free air with the absolute pressure ratio (p + 1), as in lesson 1.2.</li>
</ul>
<div class="tw"><table class="t"><tr><th>Cylinder</th><th>Advancing force at 6 bar (N)</th><th>Retracting force at 6 bar (N)</th></tr>${dsbc}</table></div>
<p class="cap">Festo DSBC catalogue 2012/09, p. 7. The retracting force is smaller because the rod takes up part of the piston's area.</p>
<h2>1. Draw the control on the workbench</h2>
<p>Use the cascade method of module 5. The workbench checks your circuit: one press of Start must run your order once and stop at rest.</p>
<div data-w="bench"></div>
<h2>2. Size the three cylinders</h2>
<p>For each cylinder, choose the smallest DSBC whose force, after the 10 % for friction, is at least its load <b>on the stroke that does the work</b>. Think about each one: which way does it move when it carries its load? This page does not check the bores.</p>
<h2>3. The air</h2>
<p>Work out the free air your press uses in one cycle, in litres, with the bores you chose. Then the largest whole number of cycles per minute that the compressor's share allows.</p>
<h2>4. The what-if</h2>
<p>Work it out with your bores, then choose your answer in the box below. It is not checked on this page.</p>
<div data-w="ans"></div>
<h2>5. Hand it in</h2>
<p>Press <b>Make my code</b> and paste the line into the homework's text box on e.tsi. The code holds your digits, your circuit's result, your bores, your two numbers and your what-if, so nothing else is needed.</p>
<h2>How it is marked (10 points)</h2>
<div class="tw"><table class="t"><tr><th>Criterion</th><th>Full</th><th>Part</th><th>None</th></tr>
<tr><td>The circuit</td><td>4: one press of Start runs your order once and it stops at rest</td><td>3 · k / n, rounded down: the first k of your n movements run in the right order</td><td>0: something moves before Start, or nothing runs</td></tr>
<tr><td>The bores</td><td>3: one point for each right bore</td><td></td><td>0</td></tr>
<tr><td>Free air per cycle</td><td>1: within 1 % for the bores you chose</td><td></td><td>0</td></tr>
<tr><td>Cycles per minute</td><td>1: the right whole number for the bores you chose</td><td></td><td>0</td></tr>
<tr><td>The what-if</td><td>1: the right cylinders for the bores you chose</td><td></td><td>0</td></tr></table></div>
<p class="cap">The marking panel reads your code and gives each point. Two students with the same digits get the same press.</p>`,
    w: { num: ['hw7num', {}], bench: ['hw7bench', {}], ans: ['hw7ans', {}] },
  });
})();
