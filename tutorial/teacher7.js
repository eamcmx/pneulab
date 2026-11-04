'use strict';
/* The teacher's page for Topic 7: the answers for one digit pair, and the marking panel for Homework 7 codes (one code
   gives the detail, several give a table and a CSV). All the maths is PL.HW7 in hw7.js, the same file the students run. */
(function () {
  const H = PL.HW7, C = PL.cascade, esc = PL.esc, $ = id => document.getElementById(id), K = ['A', 'B', 'C'];
  const f2 = (v, n = 2) => (v == null ? 'n/a' : Number(v).toFixed(n));
  const wiTxt = k => (k == null ? 'not answered' : (H.WHATIF_OPTS.find(o => o[0] === k) || [k, k])[1]);
  const groups = seq => { const mv = C.parse(seq).moves; return C.group(mv).map(g => g.map(i => C.str(mv[i])).join(' ')).join(' | '); };

  function answers(d) {
    const t = H.target(d), b = H.bores(d), n = H.need(t), air = H.air(d, b), mv = C.parse(t.seq).moves, P = C.plan(mv);
    const row = (k, job) => `<tr><td>${k}</td><td>${job}</td><td>${f2(n[k], 1)} N on ${H.WORK[k] === '+' ? 'advancing' : 'retracting'}</td><td>${t.s[k]} mm</td><td><b>DSBC-${b[k]}</b>: ${f2(H.gives(k, b[k]), 1)} N</td><td>${f2(H.gives(k, b[k], H.PLOW), 1)} N</td></tr>`;
    return `<p style="margin-top:0">Order <span class="seq">${t.seq.replace(/-/g, '−')}</span>: groups ${esc(groups(t.seq)).replace(/-/g, '−')}, so ${P.n} group lines and ${P.valves} memory valve${P.valves > 1 ? 's' : ''}.</p>
      <div class="tw"><table class="t"><tr><th>Cylinder</th><th>Load</th><th>Needs</th><th>Stroke</th><th>Right bore, 0.9 of Festo at 6 bar</th><th>At 5 bar</th></tr>
      ${row('A', 'pushes the housing')}${row('B', 'lifts the ' + t.mB + ' kg plate')}${row('C', 'presses the bush')}</table></div>
      <div class="out" style="margin-top:8px"><div><span>Free air per cycle, 2 · (π/4) D² s · 7, summed</span><span>${f2(air, 3)} l</span></div>
      <div><span>Compressor's share</span><span>${t.Q} l/min</span></div><div><span>Most cycles per minute, ${t.Q} / ${f2(air, 3)} rounded down</span><span>${H.cycles(d, b)}</span></div>
      <div><span>What-if at 5 bar</span><span>${wiTxt(H.whatif(d, b))}</span></div></div>
      <p class="cap">${esc(H.WHY[t.v])} The machine: PneuLab's bush press, ${t.seq.replace(/-/g, '−')}.</p>`;
  }
  $('ansGo').onclick = () => {
    const v = Math.round(+$('ansD').value);
    $('ansOut').innerHTML = $('ansD').value !== '' && v >= 0 && v <= 99 ? answers(v) : '<p>Two digits, 00 to 99.</p>';
  };
  $('ansGo').onclick();

  function detail(code) {
    const { d, f } = H.decode(code), m = H.mark(d, f), t = H.target(d), b = H.bores(d), full = H.full(f.b);
    const air = full ? H.air(d, f.b) : null, cyc = full ? H.cycles(d, f.b) : null, wi = full ? H.whatif(d, f.b) : null;
    const pt = (p, of = 1) => `<b style="color:${p === of ? 'var(--ok)' : p ? 'var(--warn)' : 'var(--bad, #b3261e)'}">${p} / ${of}</b>`;
    return `<p style="margin-top:0">Digits <b>${String(d).padStart(2, '0')}</b>, order <span class="seq">${t.seq.replace(/-/g, '−')}</span>: <b>${m.total} / 10</b></p>
      <div class="tw"><table class="t"><tr><th>Criterion</th><th>Student</th><th>Right</th><th>Points</th></tr>
      <tr><td>The circuit</td><td>${f.c === 'S' ? 'runs the order and stops at rest' : `${f.c} of ${t.seq.split(' ').length} movements in order`}</td><td>runs the order once per Start</td><td>${pt(m.circuit, 4)}</td></tr>
      ${K.map((k, i) => `<tr><td>Bore of ${k}</td><td>${f.b[k] == null ? 'not chosen' : f.b[k] + ' mm'}</td><td>${b[k]} mm</td><td>${pt(m.bores[i])}</td></tr>`).join('')}
      <tr><td>Free air per cycle</td><td>${f.air == null ? 'not given' : f.air + ' l'}</td><td>${air == null ? 'needs three bores' : f2(air, 3) + ' l, for the student\'s bores'}</td><td>${pt(m.air)}</td></tr>
      <tr><td>Cycles per minute</td><td>${f.cyc == null ? 'not given' : f.cyc}</td><td>${cyc == null ? 'needs three bores' : cyc + ', for the student\'s bores'}</td><td>${pt(m.cyc)}</td></tr>
      <tr><td>What-if at 5 bar</td><td>${wiTxt(f.wi)}</td><td>${wi == null ? 'needs three bores' : wiTxt(wi) + ', for the student\'s bores'}</td><td>${pt(m.wi)}</td></tr></table></div>`;
  }
  let csv = '';
  $('mkGo').onclick = () => {
    const codes = $('mkIn').value.split(/\s+/).filter(Boolean), o = $('mkOut');
    $('mkCsv').hidden = true;
    if (!codes.length) { o.innerHTML = '<p>Paste at least one code.</p>'; return; }
    if (codes.length === 1) {
      try { o.innerHTML = detail(codes[0]); } catch (e) { o.innerHTML = `<div class="fb no">${esc(e.message)}</div>`; }
      return;
    }
    const rows = [['code', 'digits', 'order', 'circuit', 'bore A', 'bore B', 'bore C', 'air', 'cycles', 'what-if', 'total']];
    const html = codes.map(c => {
      try {
        const { d, f } = H.decode(c), m = H.mark(d, f);
        rows.push([c, String(d).padStart(2, '0'), H.target(d).seq, m.circuit, ...m.bores, m.air, m.cyc, m.wi, m.total]);
        return `<tr><td class="mono" style="font-size:12px;word-break:break-all">${esc(c)}</td><td>${String(d).padStart(2, '0')}</td><td>${m.circuit}</td><td>${m.bores.join(' ')}</td><td>${m.air}</td><td>${m.cyc}</td><td>${m.wi}</td><td><b>${m.total}</b></td></tr>`;
      } catch (e) {
        rows.push([c, '', '', '', '', '', '', '', '', '', 'refused']);
        return `<tr><td class="mono" style="font-size:12px;word-break:break-all">${esc(c)}</td><td colspan="7" style="color:var(--bad, #b3261e)">${esc(e.message)}</td></tr>`;
      }
    }).join('');
    o.innerHTML = `<div class="tw"><table class="t"><tr><th>Code</th><th>Digits</th><th>Circuit /4</th><th>Bores A B C</th><th>Air</th><th>Cycles</th><th>What-if</th><th>Total /10</th></tr>${html}</table></div>`;
    csv = rows.map(r => r.join(',')).join('\n');
    $('mkCsv').hidden = false;
  };
  $('mkCsv').onclick = () => {
    const done = () => { $('mkCsv').textContent = 'Copied'; };
    if (navigator.clipboard) navigator.clipboard.writeText(csv).then(done, () => { $('mkOut').insertAdjacentHTML('beforeend', `<pre>${esc(csv)}</pre>`); });
    else $('mkOut').insertAdjacentHTML('beforeend', `<pre>${esc(csv)}</pre>`);
  };
})();
