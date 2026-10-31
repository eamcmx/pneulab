'use strict';
/* Cascade method widgets: line ladder animation, designer, grouping trainer, signal table. */
(function () {
  const W = PL.W, C = PL.cascade, R = C.ROMAN, esc = PL.esc;
  const head = (t, extra = '') => `<div class="wh"><b>${esc(t)}</b><span class="spacer"></span>${extra}</div>`;
  const sq = m => `<span class="seq">${C.str(m)}</span>`;
  const KNOWN = { 'A+ B+ B− A−': 'bending', 'A+ B+ B− C+ C− A−': 'marking', 'A+ B+ B− A− C+ C−': 'drill' };

  /* ---------- the ladder: which line is live, what happens next ---------- */
  function events(moves) {
    const P = C.plan(moves), ev = [];
    P.groups.forEach((g, k) => {
      ev.push({ k, kind: 'line' });
      g.forEach((i, j) => {
        ev.push({ k, kind: 'move', i });
        ev.push({ k, kind: 'sensor', i, sw: j === g.length - 1 });
      });
      ev.push({ k, kind: 'switch', to: (k + 1) % P.n });
    });
    return { P, ev };
  }
  function explain(moves, P, e) {
    const L = k => 'line ' + R[k];
    if (e.kind === 'line') {
      const f = moves[P.groups[e.k][0]];
      return `<b>${L(e.k).replace('l', 'L')} has air</b>; every other line is vented. The first movement of this group, ${sq(f)}, is fed straight from ${L(e.k)}.`;
    }
    if (e.kind === 'move') {
      const m = moves[e.i], st = P.steps[e.i], j = moves.findIndex((q, x) => x !== e.i && q.c === m.c), og = P.gOf[j];
      const by = st.first ? `directly by ${L(st.g)}` : `by roller valve ${st.by.sensor.label}, which takes its air from ${L(st.g)}`;
      return `${sq(m)} runs, started ${by}. Its opposite command ${sq(moves[j])} belongs to ${L(og)}, which is vented, so it cannot block the power valve.`;
    }
    if (e.kind === 'sensor') {
      const s = C.sensor(moves[e.i]);
      if (!e.sw) return `Roller valve <b>${s.label}</b> is pressed: ${moves[e.i].c} has reached its end. It is fed from ${L(e.k)}, so its signal starts ${sq(moves[e.i + 1])}.`;
      const last = e.k === P.n - 1;
      return `Roller valve <b>${s.label}</b> is pressed. It is the last sensor of group ${R[e.k]}, so its signal goes to the memory valves${last ? ' <b>through the Start button</b>' : ''} instead of a cylinder.`;
    }
    if (e.kind === 'switch') {
      return e.to === 0 ? `With Start pressed, the memory valves switch back: <b>Line I</b> gets air, ${L(e.k)} is vented. A new cycle begins. Without Start the machine waits here, at rest.`
        : `The memory valve switches: <b>Line ${R[e.to]}</b> gets air and ${L(e.k)} is vented. The roller valves on ${L(e.k)} lose their air, so any signal they still give simply disappears.`;
    }
  }
  W.ladder = function (el, cfg) {
    const moves = cfg.moves || C.parse(cfg.seq).moves, { P, ev } = events(moves);
    const maxItems = Math.max(...P.groups.map(g => g.length)) * 2, dx = 86, X0 = 104;
    const Wd = X0 + maxItems * dx + 90, rowH = 84, Hd = 34 + P.n * rowH;
    el.classList.add('wide');
    el.innerHTML = (cfg.noHead ? '' : head(cfg.title || 'Group lines in action', `<span class="seq">${moves.map(C.str).join(' ')}</span>`)) +
      `<div class="tw"><svg class="ladder" viewBox="0 0 ${Wd} ${Hd}" style="min-width:${Math.min(Wd, 620)}px" role="img" aria-label="Cascade group lines"></svg></div>
      <div class="row" style="margin:8px 0"><button class="btn sm" data-a="back">Back</button><button class="btn sm pri" data-a="play">Play</button><button class="btn sm" data-a="step">Step</button><button class="btn sm" data-a="reset">Reset</button><span class="cap" style="margin:0" data-n></span></div>
      <div class="fb info" data-say style="min-height:48px"></div>`;
    const svg = el.querySelector('svg'), say = el.querySelector('[data-say]');
    let e = 0, timer = null;
    const pos = {}; // x of each item, keyed 'm'+i / 's'+i
    P.groups.forEach(g => g.forEach((i, j) => { pos['m' + i] = X0 + j * 2 * dx; pos['s' + i] = X0 + (j * 2 + 1) * dx; }));
    function draw() {
      const cur = ev[e], live = cur.k, doneM = new Set(), doneS = new Set();
      ev.slice(0, e).forEach(x => { if (x.kind === 'move') doneM.add(x.i); if (x.kind === 'sensor') doneS.add(x.i); });
      let s = '';
      P.groups.forEach((g, k) => {
        const y = 30 + k * rowH + 26, on = k === live;
        s += `<text class="ld-h" x="8" y="${y + 5}">Line ${R[k]}</text>`;
        s += `<line class="ld-line" x1="${X0 - 30}" y1="${y}" x2="${Wd - 20}" y2="${y}" style="stroke:${on ? 'var(--p-hi)' : 'var(--p-vent)'};opacity:${on ? 1 : .45}"/>`;
        s += `<text class="ld-s" x="8" y="${y + 21}" style="fill:${on ? 'var(--p-hi)' : 'var(--muted)'};font-weight:600">${on ? 'has air' : 'vented'}</text>`;
        g.forEach((i, j) => {
          const m = moves[i], xm = pos['m' + i], xs = pos['s' + i], sn = C.sensor(m);
          const isCur = (cur.kind === 'move' && cur.i === i), isS = cur.kind === 'sensor' && cur.i === i;
          s += `<line x1="${xm}" y1="${y}" x2="${xm}" y2="${y - 4}" style="stroke:var(--ink)"/>`;
          s += `<rect x="${xm - 26}" y="${y - 32}" width="52" height="26" rx="6" class="chip g${k % 4}" style="${isCur ? 'stroke:var(--sel);stroke-width:3' : 'stroke-width:1'};opacity:${doneM.has(i) || isCur ? 1 : .55}"/>`;
          s += `<text class="ld-t" x="${xm}" y="${y - 14}" text-anchor="middle">${C.str(m)}${doneM.has(i) ? ' ✓' : ''}</text>`;
          const last = j === g.length - 1;
          s += `<rect x="${xs - 18}" y="${y - 11}" width="36" height="22" rx="11" style="fill:var(--raise);stroke:${isS ? 'var(--sel)' : 'var(--ink)'};stroke-width:${isS ? 2.5 : 1}"/><text class="ld-t" x="${xs}" y="${y + 4}" text-anchor="middle" style="font-size:12px">${sn.label}</text>`;
          s += PL.S.arrow(xm + 27, y - 19, xs - 4, y - 8, '', 6);
          if (!last) s += PL.S.arrow(xs + 18, y - 4, moves[g[j + 1]] && pos['m' + g[j + 1]] - 28, y - 19, '', 6);
          else {
            const to = (k + 1) % P.n, sw = cur.kind === 'switch' && cur.k === k;
            s += `<path d="M${xs + 18},${y} H${xs + 44}" style="stroke:${sw ? 'var(--sel)' : 'var(--ink)'};stroke-width:${sw ? 2.5 : 1.2};fill:none"/>`;
            s += `<rect x="${xs + 44}" y="${y - 12}" width="${to === 0 ? 92 : 62}" height="24" rx="5" style="fill:${sw ? 'var(--sel)' : 'var(--chip)'};stroke:none"/>` +
              `<text class="ld-t" x="${xs + 50}" y="${y + 4}" style="font-size:12px;fill:${sw ? 'var(--sheet)' : 'var(--ink)'}">→ ${R[to]}${to === 0 ? ' + Start' : ''}</text>`;
          }
        });
      });
      svg.innerHTML = s;
      say.innerHTML = explain(moves, P, cur);
      el.querySelector('[data-n]').textContent = `step ${e + 1} of ${ev.length}`;
      if (cfg.onStep) cfg.onStep(cur, ev, e);
    }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', x => {
      const a = x.target.dataset.a; if (!a) return;
      if (a === 'step') { stop(); e = (e + 1) % ev.length; }
      if (a === 'back') { stop(); e = (e - 1 + ev.length) % ev.length; }
      if (a === 'reset') { stop(); e = 0; }
      if (a === 'play') {
        if (timer) stop();
        else { timer = setInterval(() => { if (!el.isConnected) return stop(); e = (e + 1) % ev.length; draw(); }, cfg.ms || 1700); x.target.textContent = 'Pause'; }
      }
      draw();
    });
    draw();
  };

  /* ---------- signal table (answer key) ---------- */
  function tableHtml(moves, P) {
    const L = k => `line ${R[k]}`;
    let rows = P.steps.map(st => `<tr><td>${sq(st.m)}</td><td><span class="chip g${st.g % 4}" style="padding:2px 7px;font-size:13px">${R[st.g]}</span></td>
      <td>${st.first ? `<b>${L(st.g)}</b> directly` : `roller valve <b>${st.by.sensor.label}</b> (${st.by.sensor.name}) ← ${L(st.g)}`}</td><td class="mono">${C.sensor(st.m).label}</td></tr>`).join('');
    rows += P.switches.map(sw => `<tr style="background:var(--chip)"><td colspan="2">switch ${R[sw.from]} → ${R[sw.to]}</td><td>roller valve <b>${sw.sensor.label}</b> ← ${L(sw.from)}${sw.start ? ' <b>in series with Start</b>' : ''}, to memory valve${P.valves > 1 && sw.to === 0 ? 's (reset)' : ''}</td><td></td></tr>`).join('');
    return `<div class="tw"><table class="t"><tr><th>Movement</th><th>Group</th><th>Started by</th><th>Confirmed by</th></tr>${rows}</table></div>`;
  }

  W.sigkey = function (el, cfg) {
    const mv = C.parse(cfg.seq).moves;
    el.innerHTML = head(cfg.title || 'Signal table', `<span class="seq">${mv.map(C.str).join(' ')}</span>`) + tableHtml(mv, C.plan(mv)) + (cfg.cap ? `<p class="cap">${cfg.cap}</p>` : '');
  };
  W.groups = function (el, cfg) {
    const mv = C.parse(cfg.seq).moves, P = C.plan(mv);
    el.innerHTML = head(cfg.title || 'Groups') + `<div class="chips" style="justify-content:center;margin:8px 0">${P.groups.map((g, k) => `<span class="gtag">${R[k]}</span>` + g.map(i => `<span class="chip g${k % 4}">${C.str(mv[i])}</span>`).join('')).join('<span style="width:18px;border-left:3px solid var(--sel);height:34px;margin-left:8px"></span>')}</div>` + (cfg.cap ? `<p class="cap" style="text-align:center">${cfg.cap}</p>` : '');
  };

  /* ---------- cascade designer ---------- */
  W.designer = function (el, cfg) {
    el.classList.add('wide');
    const presets = cfg.presets || ['A+ B+ B- A-', 'A+ B+ B- C+ C- A-', 'A+ B+ B- A- C+ C-', 'A+ B+ C+ C- B- A-', 'A+ A- B+ B-', 'A+ B+ B- C+ C- D+ D- A-'];
    el.innerHTML = head('Cascade designer') + `<div class="row"><input class="ans wide" value="${esc(cfg.seq || presets[0])}" spellcheck="false" aria-label="Sequence"><button class="btn sm pri" data-a="go">Design</button></div>
      <div class="row" style="margin:8px 0 4px">${presets.map(p => `<button class="btn sm" data-p="${esc(p)}">${esc(p.replace(/-/g, '−'))}</button>`).join('')}</div><div data-out></div>`;
    const out = el.querySelector('[data-out]'), inp = el.querySelector('input');
    function run() {
      const p = C.parse(inp.value);
      if (p.error) { out.innerHTML = `<div class="fb no">${esc(p.error)}</div>`; return; }
      const mv = p.moves, P = C.plan(mv), key = mv.map(C.str).join(' ');
      const nS = mv.length;
      const chips = P.groups.map((g, k) => `<span class="gtag">${R[k]}</span>` + g.map(i => `<span class="chip g${k % 4}">${C.str(mv[i])}</span>`).join('')).join('<span style="width:14px"></span>');
      const ov = C.overlap(mv);
      out.innerHTML = `
        <h3 style="margin-top:14px">1 · Sequence and groups</h3>
        <div class="chips">${chips}</div>
        <p class="cap">Cut the sequence wherever a cylinder letter would repeat. ${ov.length ? `Without a cascade this sequence has signal overlap at ${ov.map(o => C.str(o.move)).join(' and ')}.` : 'This sequence has no signal overlap, so a cascade is not strictly needed, but it still works.'}</p>
        ${PL.stepDiagram(mv, { groups: P.groups })}
        <h3>2 · What you need</h3>
        <div class="out"><div><span>Group lines</span><span>${P.n} (${R.slice(0, P.n).join(', ')})</span></div><div><span>Memory valves (5/2 impulse)</span><span>${P.valves}</span></div>
          <div><span>Roller limit valves</span><span>${nS}</span></div><div><span>Power valves (5/2 impulse)</span><span>${new Set(mv.map(m => m.c)).size}</span></div><div><span>Start button</span><span>1, in series with ${P.switches[P.n - 1].sensor.label}</span></div></div>
        <h3>3 · Signal table</h3>${tableHtml(mv, P)}
        <h3>4 · Watch the lines</h3><div data-lad></div>
        <h3>5 · The circuit</h3><p style="margin-top:0">Generated automatically from the table above. Press <b>0S1 (Start)</b> in the drawing.</p>
        <div class="row"><button class="btn sm pri" data-a="sim">Draw and simulate</button><button class="btn sm" data-a="wb">Open it in the workbench</button></div><div data-pl></div>`;
      W.ladder(out.querySelector('[data-lad]'), { moves: mv, noHead: true });
      out.querySelector('[data-lad]').classList.add('w');
      out.querySelector('[data-a=sim]').onclick = () => {
        const host = out.querySelector('[data-pl]');
        host.innerHTML = '<div></div>';
        new PL.Player(host.firstChild, C.build(mv), { title: 'Cascade ' + key, chart: true, machine: cfg.machine || KNOWN[key], height: 620, hint: 'Click 0S1 (Start). Blue lines carry air. Watch which group line is dark: there is only ever one.' });
      };
      out.querySelector('[data-a=wb]').onclick = () => PL.openBench && PL.openBench({ title: 'Cascade ' + key, circuit: C.build(mv), brief: `<p>Generated cascade for <span class="seq">${key}</span>. Explore it, change it, break it.</p>` });
      if (cfg.id) PL.done('d:' + cfg.id);
    }
    el.addEventListener('click', e => { if (e.target.dataset.p) { inp.value = e.target.dataset.p; run(); } if (e.target.dataset.a === 'go') run(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
    run();
  };

  /* ---------- grouping trainer ---------- */
  W.grouping = function (el, cfg) {
    let qi = 0, cuts = new Set();
    el.innerHTML = head(cfg.title || 'Practice: split into groups', '<span class="cap" style="margin:0" data-k></span>') +
      `<p style="margin-top:0">Click the gaps to place or remove cuts. Use as few groups as possible, and never let a cylinder letter appear twice in one group.</p>
      <div class="chips" data-c style="margin:12px 0"></div><div class="row"><button class="btn sm pri" data-a="chk">Check</button><button class="btn sm" data-a="next">Next sequence</button></div><div class="fb"></div>`;
    const box = el.querySelector('[data-c]'), fb = el.querySelector('.fb');
    let solved = 0;
    function draw() {
      const mv = C.parse(cfg.seqs[qi]).moves;
      const groups = [], g = [];
      let k = 0;
      box.innerHTML = mv.map((m, i) => (i ? `<button class="cut${cuts.has(i) ? ' on' : ''}" data-cut="${i}" aria-label="Cut before step ${i + 1}"></button>` : '') + `<span class="chip g${(k = i === 0 ? 0 : k + (cuts.has(i) ? 1 : 0)) % 4}">${C.str(m)}</span>`).join('');
      el.querySelector('[data-k]').textContent = `sequence ${qi + 1} of ${cfg.seqs.length}`;
    }
    el.addEventListener('click', e => {
      const c = e.target.closest('[data-cut]');
      if (c) { const i = +c.dataset.cut; cuts.has(i) ? cuts.delete(i) : cuts.add(i); fb.className = 'fb'; fb.textContent = ''; draw(); return; }
      const a = e.target.dataset.a;
      if (a === 'next') { qi = (qi + 1) % cfg.seqs.length; cuts = new Set(); fb.className = 'fb'; fb.textContent = ''; draw(); }
      if (a === 'chk') {
        const mv = C.parse(cfg.seqs[qi]).moves, groups = [[]];
        mv.forEach((m, i) => { if (cuts.has(i)) groups.push([]); groups[groups.length - 1].push(m); });
        const bad = groups.findIndex(g => new Set(g.map(m => m.c)).size !== g.length), best = C.group(mv).length;
        if (bad >= 0) {
          const g = groups[bad], c = g.find((m, i) => g.findIndex(q => q.c === m.c) !== i).c;
          fb.className = 'fb no'; fb.innerHTML = `Group ${R[bad] || bad + 1} contains cylinder ${c} twice (${g.filter(m => m.c === c).map(sq).join(' and ')}). Both commands would share one live line, so the overlap comes back.`;
        } else if (groups.length > best) {
          fb.className = 'fb no'; fb.textContent = `This works, but uses ${groups.length} groups. You can do it with ${best}. Every extra group costs another memory valve and slows the machine down.`;
        } else {
          fb.className = 'fb ok'; fb.textContent = `Correct: ${best} group${best > 1 ? 's' : ''}, so ${best} line${best > 1 ? 's' : ''} and ${best - 1} memory valve${best === 2 ? '' : 's'}.`;
          solved++; if (cfg.id && solved >= Math.min(3, cfg.seqs.length)) PL.done('g:' + cfg.id);
        }
      }
    });
    draw();
  };

  /* ---------- signal table exercise ---------- */
  W.sigtable = function (el, cfg) {
    const mv = C.parse(cfg.seq).moves, P = C.plan(mv), sensors = [];
    for (const c of [...new Set(mv.map(m => m.c))].sort()) sensors.push(c.toLowerCase() + '0', c.toLowerCase() + '1');
    const lines = R.slice(0, P.n);
    const selBy = id => `<select class="ans" data-id="${id}"><option value="">choose…</option><option value="line">its line directly</option>${sensors.map(s => `<option value="${s}">roller valve ${s}</option>`).join('')}</select>`;
    const selLn = id => `<select class="ans" data-id="${id}"><option value="">choose…</option>${lines.map((l, k) => `<option value="${k}">line ${l}</option>`).join('')}</select>`;
    const selS = id => `<select class="ans" data-id="${id}"><option value="">choose…</option>${sensors.map(s => `<option value="${s}">${s}</option>`).join('')}</select>`;
    el.innerHTML = head(cfg.title || 'Practice: complete the signal table', `<span class="seq">${mv.map(C.str).join(' ')}</span>`) +
      `<p style="margin-top:0">Groups: ${P.groups.map((g, k) => `<b>${R[k]}</b>: ${g.map(i => C.str(mv[i])).join(' ')}`).join(' &nbsp;·&nbsp; ')}</p>
      <div class="tw"><table class="t"><tr><th>Movement</th><th>Started by</th><th>Air from</th><th></th></tr>
      ${P.steps.map(st => `<tr data-r="${st.i}"><td>${sq(st.m)}</td><td>${selBy('b' + st.i)}</td><td>${selLn('l' + st.i)}</td><td data-mk></td></tr>`).join('')}
      ${P.switches.map((sw, k) => `<tr data-sw="${k}" style="background:var(--chip)"><td>switch ${R[sw.from]} → ${R[sw.to]}${sw.start ? ' (+ Start)' : ''}</td><td>${selS('s' + k)}</td><td>${selLn('w' + k)}</td><td data-mk></td></tr>`).join('')}
      </table></div><div class="row"><button class="btn sm pri" data-a="chk">Check</button><button class="btn sm" data-a="show">Show the answer</button></div><div class="fb"></div><div data-key></div>`;
    const v = id => el.querySelector(`[data-id="${id}"]`).value;
    el.querySelector('[data-a=chk]').onclick = () => {
      let wrong = 0;
      P.steps.forEach(st => {
        const want = st.first ? 'line' : st.by.sensor.label, ok = v('b' + st.i) === want && +v('l' + st.i) === st.g && v('l' + st.i) !== '';
        el.querySelector(`[data-r="${st.i}"] [data-mk]`).innerHTML = ok ? '<span style="color:var(--ok)">✓</span>' : '<span style="color:var(--warn)">✗</span>'; if (!ok) wrong++;
      });
      P.switches.forEach((sw, k) => {
        const ok = v('s' + k) === sw.sensor.label && v('w' + k) !== '' && +v('w' + k) === sw.from;
        el.querySelector(`[data-sw="${k}"] [data-mk]`).innerHTML = ok ? '<span style="color:var(--ok)">✓</span>' : '<span style="color:var(--warn)">✗</span>'; if (!ok) wrong++;
      });
      const fb = el.querySelector('.fb');
      fb.className = 'fb ' + (wrong ? 'no' : 'ok');
      fb.textContent = wrong ? `${wrong} row${wrong > 1 ? 's' : ''} to fix. Remember: the first movement of a group comes straight from its line; every other movement comes from the sensor of the movement before it, fed from the same line.` : 'All correct. This table is the whole circuit: each row is one line in the drawing.';
      if (!wrong && cfg.id) PL.done('t:' + cfg.id);
    };
    el.querySelector('[data-a=show]').onclick = () => { el.querySelector('[data-key]').innerHTML = tableHtml(mv, P); };
  };
})();
