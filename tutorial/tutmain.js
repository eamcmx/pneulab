'use strict';
/* Course runner: lesson list, progress, routing and the workbench overlay. */
(function () {
  const $ = id => document.getElementById(id), esc = PL.esc;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* storage unavailable */ } },
  };
  PL.store = store;
  const prog = store.get('academy.progress', {});
  PL.progress = { get: k => prog[k], set(k, v) { prog[k] = v; store.set('academy.progress', prog); updateProg(); } };
  const L = PL.LESSONS, MODS = PL.MODULES;
  L.forEach(l => { const m = L.filter(x => x.mod === l.mod); l.num = `${l.mod}.${m.indexOf(l) + 1}`; });

  let toastT;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
  }
  PL.toast = toast;

  function updateProg() {
    const n = L.filter(l => prog['l:' + l.id]).length;
    $('progBar').style.width = (100 * n / L.length) + '%';
    $('progTxt').textContent = `${n}/${L.length} lessons`;
    document.querySelectorAll('.toc a').forEach(a => a.classList.toggle('done', !!prog['l:' + a.dataset.id]));
  }
  function buildToc() {
    $('toc').innerHTML = MODS.map(m => `<h3>${m.id} · ${esc(m.title)}</h3>` + L.filter(l => l.mod === m.id).map(l =>
      `<a href="#l${l.id}" data-id="${l.id}"><span class="n">${l.num}</span><span>${esc(l.title)}</span><span class="ck" aria-label="done">✓</span></a>`).join('')).join('');
  }

  let current = null;
  function show(id, scroll = true) {
    const les = L.find(l => l.id === id) || L[0], i = L.indexOf(les), mod = MODS.find(m => m.id === les.mod);
    current = les;
    const prev = L[i - 1], next = L[i + 1];
    const art = $('lesson');
    art.innerHTML = `<div class="eyebrow">Module ${mod.id} · ${esc(mod.title)} · Lesson ${les.num}</div><h1>${esc(les.title)}</h1>
      <div class="meta"><span>About ${les.min} min</span>${les.you ? `<span>You will: ${esc(les.you)}</span>` : ''}</div>${les.html}
      <div class="lfoot">${prev ? `<a class="btn" href="#l${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}
        <button class="btn ${prog['l:' + les.id] ? '' : 'go'}" data-done>${prog['l:' + les.id] ? 'Done ✓' : next ? 'Mark as done and continue' : 'Mark the course as done'}</button>
        ${next ? `<a class="btn" href="#l${next.id}">${esc(next.title)} →</a>` : '<span></span>'}</div>`;
    art.querySelectorAll('[data-w]').forEach(el => {
      const spec = les.w && les.w[el.dataset.w];
      if (!spec) return;
      const [type, cfg] = spec;
      if (type !== 'player') el.classList.add('w');
      if (cfg && cfg.wide) el.classList.add('wide');
      try { PL.W[type](el, cfg || {}); } catch (err) { el.innerHTML = `<div class="fb no">This figure could not be shown: ${esc(err.message)}</div>`; console.error(err); }
    });
    art.querySelector('[data-done]').onclick = () => {
      PL.progress.set('l:' + les.id, true);
      if (next) location.hash = 'l' + next.id; else { toast('Course complete. Well done!'); show(les.id, false); }
    };
    document.querySelectorAll('.toc a').forEach(a => a.classList.toggle('on', a.dataset.id === les.id));
    document.body.classList.remove('menu');
    if (scroll) window.scrollTo(0, 0);
    document.title = `${les.title} · PneuLab Academy`;
    store.set('academy.last', les.id);
  }
  const route = () => { const h = location.hash.replace(/^#l/, ''); show(L.some(l => l.id === h) ? h : store.get('academy.last', L[0].id)); };
  window.addEventListener('hashchange', route);
  $('menuBtn').onclick = () => document.body.classList.toggle('menu');

  /* ---------- workbench ---------- */
  let frame = null, ready = false, queue = [], cur = null;
  const pending = {};
  function ensureFrame() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.title = 'PneuLab workbench';
    frame.srcdoc = PL.PNEULAB_HTML;
    $('wbFrame').appendChild(frame);
  }
  window.addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow) return;
    const d = e.data || {};
    if (d.pl === 'ready') { ready = true; post({ pl: 'theme', theme: document.documentElement.getAttribute('data-theme') }); queue.splice(0).forEach(post); }
    if (d.pl === 'circ' && pending[d.id]) { pending[d.id](d.json); delete pending[d.id]; }
    if (d.pl === 'save' && d.name && d.data) saveFile(d.name, d.data);
  });
  async function saveFile(name, data) {
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
    if (dl) {
      try { await dl.save({ filename: name, data }); toast('Saved ' + name); }
      catch (e) { if (e && e.code !== 'declined') toast('Could not save here. Use Share code in the workbench to copy the circuit instead.'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast(`Saving ${name}.`);
  }
  function post(m) { if (!ready) { queue.push(m); return; } frame.contentWindow.postMessage(m, '*'); }
  function getCirc() {
    return new Promise(res => {
      const id = Math.random().toString(36).slice(2);
      pending[id] = res; post({ pl: 'get', id });
      setTimeout(() => { if (pending[id]) { delete pending[id]; res(null); } }, 4000);
    });
  }
  function side(o, results) {
    const done = o.id && prog['wb:' + o.id];
    $('wbSide').innerHTML = `${o.brief || ''}${o.steps ? `<h4>Steps</h4><ol>${o.steps.map(s => `<li>${s}</li>`).join('')}</ol>` : ''}
      ${o.check ? `<h4>Result</h4>${results ? `<ul class="res">${results.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✓' : '✗'} ${esc(r.msg)}</li>`).join('')}</ul>` : `<p class="cap">${done ? 'You have already solved this one. ' : ''}Draw the circuit, test it with Simulate, then press <b>Check my circuit</b>.</p>`}` : ''}
      <h4>How to draw</h4><ul class="cap" style="margin-top:0"><li>Drag from a port to another port to draw a line.</li><li>Drop a line onto another line to branch off with a T-junction.</li><li>Select and press Delete to remove; R rotates, F mirrors.</li><li>Your work is kept in this browser.</li></ul>`;
  }
  PL.openBench = function (o) {
    cur = o; ensureFrame();
    $('wb').hidden = false; document.body.style.overflow = 'hidden';
    $('wbTitle').textContent = o.title || 'Workbench';
    $('wbCheck').hidden = !o.check; $('wbReset').hidden = !o.start;
    side(o);
    const saved = o.id ? store.get('academy.wb.' + o.id, null) : null;
    const circ = saved || o.circuit || (o.start && o.start());
    if (circ) post({ pl: 'load', circ });
  };
  async function save() { if (!cur || !cur.id) return null; const j = await getCirc(); if (j) store.set('academy.wb.' + cur.id, JSON.parse(j)); return j; }
  $('wbClose').onclick = async () => { post({ pl: 'stop' }); await save(); $('wb').hidden = true; document.body.style.overflow = ''; if (current) show(current.id, false); };
  $('wbReset').onclick = () => { if (!cur || !cur.start) return; store.set('academy.wb.' + cur.id, null); post({ pl: 'load', circ: cur.start() }); side(cur); toast('Exercise reset.'); };
  $('wbCheck').onclick = async () => {
    if (!cur || !cur.check) return;
    const j = await save() || await getCirc();
    if (!j) { toast('The workbench did not answer. Close it and open it again.'); return; }
    let results;
    try { results = cur.check(JSON.parse(j)); } catch (err) { results = [{ ok: false, msg: 'The circuit could not be tested: ' + err.message }]; }
    side(cur, results);
    if (results.every(r => r.ok)) { if (cur.id) PL.progress.set('wb:' + cur.id, true); toast('All checks passed. Exercise solved!'); }
  };
  $('openSim').onclick = () => PL.openBench({ title: 'Simulator', brief: '<p>The full PneuLab simulator. Exercises tab: ready-made circuits and a cascade generator.</p>' });

  /* workbench exercise card */
  PL.W.bench = function (el, cfg) {
    const ex = PL.EXERCISES[cfg.id];
    el.classList.add('wide');
    el.innerHTML = `<div class="wh"><b>Workbench exercise</b><span class="spacer"></span><span class="mono" style="font-size:13px;color:${prog['wb:' + cfg.id] ? 'var(--ok)' : 'var(--muted)'}">${prog['wb:' + cfg.id] ? 'solved ✓' : 'not solved yet'}</span></div>
      <div class="grid2"><div><h3 style="margin:0 0 6px;font:700 22px/1.2 var(--font-disp)">${esc(ex.title)}</h3>${ex.brief}
        <ol style="font-size:15px">${ex.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        <button class="btn pri" data-open>Open the workbench</button></div><div data-m style="background:var(--sheet);border-radius:8px;padding:4px"></div></div>`;
    PL.machineLoop(el.querySelector('[data-m]'), ex.machine, ex.seq);
    el.querySelector('[data-open]').onclick = () => PL.openBench({ id: cfg.id, title: ex.title, brief: ex.brief, steps: ex.steps, start: ex.start, check: ex.check });
  };

  buildToc(); updateProg(); route();
})();
