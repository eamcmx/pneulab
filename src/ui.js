'use strict';
/* Editor: sheet interaction, library, inspector, files. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = PL.esc, SNAP = PL.snap;
  // embedded as the tutorial's workbench, the sheet is stored apart from the student's own drawing
  const KEY = window.PL_EMBED ? 'pneulab.workbench' : 'pneulab.circuit';
  const app = PL.app = {
    circ: { v: 1, title: 'Untitled circuit', comps: [], tubes: [] },
    sim: null, running: false, speed: 1, sel: null, drag: null, overlay: '',
    view: { x: 0, y: 0, k: 1 }, undo: [], redo: [], hist: null, tab: 'props', dirty: true,
  };

  /* ---------- model helpers ---------- */
  const comp = id => app.circ.comps.find(c => c.id === id);
  const tube = id => app.circ.tubes.find(t => t.id === id);
  const uid = p => { let n = 1; const used = new Set([...app.circ.comps.map(c => c.id), ...app.circ.tubes.map(t => t.id)]); while (used.has(p + n)) n++; return p + n; };
  const strip = c => JSON.stringify({ v: 1, title: c.title, task: c.task, goal: c.goal, comps: c.comps, tubes: c.tubes.map(t => ({ id: t.id, a: t.a, b: t.b, mid: t.mid })) });
  function snapshot() { app.undo.push(strip(app.circ)); if (app.undo.length > 80) app.undo.shift(); app.redo.length = 0; }
  function commit() {
    app.dirty = true;
    try { localStorage.setItem(KEY, strip(app.circ)); } catch (e) { /* storage unavailable */ }
    PL.ui.side();
  }
  PL.ui = { commit, snapshot };
  function setCirc(json, keepView) {
    const c = typeof json === 'string' ? JSON.parse(json) : json;
    if (!c || !Array.isArray(c.comps) || !Array.isArray(c.tubes)) throw new Error('This is not a PneuLab circuit.');
    for (const k of c.comps) {
      if (!PL.DEFS[k.type]) throw new Error('Unknown component type: ' + k.type);
      k.p = Object.assign({}, PL.DEFS[k.type].dflt, k.p); k.rot = k.rot || 0; k.flip = !!k.flip;
    }
    app.circ = { v: 1, title: c.title || 'Untitled circuit', task: c.task, goal: c.goal, comps: c.comps, tubes: c.tubes };
    app.sel = null;
    if (!keepView) requestAnimationFrame(fit);
  }
  function restore(from, to) { if (!from.length) return; to.push(strip(app.circ)); setCirc(from.pop(), true); commit(); }
  const undo = () => { if (!app.sim) restore(app.undo, app.redo); };
  const redo = () => { if (!app.sim) restore(app.redo, app.undo); };

  function autoName(c) {
    const names = new Set(app.circ.comps.map(k => k.p && k.p.name));
    const pick = f => { for (let i = 1; i < 99; i++) if (!names.has(f(i))) return f(i); return ''; };
    if (c.type === 'cyl') c.p.name = pick(i => i + 'A1');
    else if (c.type === 'valve') {
      const r = ['roller', 'idler'].includes(c.p.L), cyl = app.circ.comps.find(k => k.type === 'cyl');
      if (r && cyl) c.p.cyl = cyl.p.name;
      c.p.name = pick(i => '1' + (r || c.p.L === 'push' || c.p.L === 'lever' ? 'S' : 'V') + i);
    } else if (c.type === 'timer') c.p.name = pick(i => '1V' + (i + 1));
  }
  function addComp(entry, x, y) {
    snapshot();
    const c = PL.newComp(entry.type, SNAP(x), SNAP(y), entry.preset);
    c.id = uid('c');
    if ('name' in c.p) autoName(c);
    app.circ.comps.push(c);
    app.sel = { kind: 'comp', id: c.id };
    commit();
    return c;
  }
  function delSel() {
    if (!app.sel || app.sim) return;
    snapshot();
    if (app.sel.kind === 'comp') {
      const id = app.sel.id;
      app.circ.comps = app.circ.comps.filter(c => c.id !== id);
      app.circ.tubes = app.circ.tubes.filter(t => t.a.c !== id && t.b.c !== id);
    } else app.circ.tubes = app.circ.tubes.filter(t => t.id !== app.sel.id);
    app.sel = null; commit();
  }
  function transformSel(fn) {
    if (!app.sel || app.sel.kind !== 'comp' || app.sim) return;
    snapshot(); fn(comp(app.sel.id)); commit();
  }
  const rotate = () => transformSel(c => { c.rot = (c.rot + 90) % 360; });
  const flip = () => transformSel(c => { c.flip = !c.flip; });
  function duplicate() {
    if (!app.sel || app.sel.kind !== 'comp' || app.sim) return;
    const src = comp(app.sel.id), c = JSON.parse(JSON.stringify(src));
    snapshot(); c.id = uid('c'); c.x += 40; c.y += 40;
    if ('name' in c.p) autoName(c);
    app.circ.comps.push(c); app.sel = { kind: 'comp', id: c.id }; commit();
  }
  // drop tubes whose ports vanished after a structural change
  function pruneTubes() {
    const ok = e => { const c = comp(e.c); return c && PL.ports(c).some(p => p.id === e.p); };
    app.circ.tubes = app.circ.tubes.filter(t => ok(t.a) && ok(t.b));
  }

  /* ---------- view ---------- */
  const svg = $('cv');
  app.el = { tubes: $('lyTubes'), comps: $('lyComps'), over: $('lyOver'), view: $('view') };
  function applyView() { const v = app.view; app.el.view.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`); }
  function toWorld(e) { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - app.view.x) / app.view.k, (e.clientY - r.top - app.view.y) / app.view.k]; }
  function zoomAt(f, sx, sy) {
    const v = app.view, k = Math.min(4, Math.max(0.25, v.k * f));
    v.x = sx - (sx - v.x) * k / v.k; v.y = sy - (sy - v.y) * k / v.k; v.k = k; applyView();
  }
  function fit() {
    const r = svg.getBoundingClientRect();
    if (!app.circ.comps.length || !r.width) { app.view = { x: r.width / 2, y: r.height / 2, k: 1 }; applyView(); return; }
    let b = [1e9, 1e9, -1e9, -1e9];
    for (const c of app.circ.comps) { const q = PL.compBox(c); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
    // leave room for the hint at the top and the status pills at the bottom
    const pad = 30, top = 48, bot = 48;
    const k = Math.min(1.6, Math.max(0.3, Math.min((r.width - 2 * pad) / (b[2] - b[0]), (r.height - top - bot) / (b[3] - b[1]))));
    app.view = { k, x: r.width / 2 - k * (b[0] + b[2]) / 2, y: top + (r.height - top - bot) / 2 - k * (b[1] + b[3]) / 2 };
    applyView(); app.dirty = true;
  }
  PL.ui.fit = fit;

  /* ---------- hit testing in world space ---------- */
  function nearestPort(x, y, maxD, skip) {
    let best = null, bd = maxD;
    for (const c of app.circ.comps) for (const p of PL.ports(c)) {
      if (skip && skip.c === c.id && skip.p === p.id) continue;
      const [X, Y] = PL.xf(c, p.x, p.y), d = Math.hypot(X - x, Y - y);
      if (d < bd) { bd = d; best = { c: c.id, p: p.id, x: X, y: Y }; }
    }
    return best;
  }
  function nearestSeg(x, y, maxD) {
    let best = null, bd = maxD;
    for (const t of app.circ.tubes) {
      const pts = t._r && t._r.pts; if (!pts) continue;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
        const px = ax + u * (bx - ax), py = ay + u * (by - ay), d = Math.hypot(px - x, py - y);
        if (d < bd) { bd = d; best = { t, i, px, py, horiz: ay === by, n: pts.length }; }
      }
    }
    return best;
  }
  function addTube(a, b) {
    if (a.c === b.c && a.p === b.p) return false;
    if (app.circ.tubes.some(t => (t.a.c === a.c && t.a.p === a.p && t.b.c === b.c && t.b.p === b.p) || (t.b.c === a.c && t.b.p === a.p && t.a.c === b.c && t.a.p === b.p))) return false;
    app.circ.tubes.push({ id: uid('t'), a: { c: a.c, p: a.p }, b: { c: b.c, p: b.p } });
    return true;
  }
  function junctionAt(x, y) {
    const j = PL.newComp('junction', SNAP(x), SNAP(y)); j.id = uid('c'); app.circ.comps.push(j); return { c: j.id, p: '1' };
  }

  /* ---------- pointer handling on the sheet ---------- */
  svg.addEventListener('pointerdown', e => {
    if (e.button === 1 || e.button === 2) { startPan(e); return; }
    const [wx, wy] = toWorld(e);
    const portEl = e.target.closest('[data-port]'), compEl = e.target.closest('[data-comp]'), tubeEl = e.target.closest('[data-tube]');
    svg.setPointerCapture(e.pointerId);
    if (app.sim) {
      if (compEl) {
        const c = comp(compEl.dataset.comp), d = PL.DEFS[c.type];
        app.sel = { kind: 'comp', id: c.id }; PL.ui.side();
        if (d.press) { const [lx] = PL.inv(c, wx, wy); d.press(c, app.sim.cs(c), lx, true, e.shiftKey); app.drag = { kind: 'press', c }; return; }
      }
      startPan(e); return;
    }
    if (portEl) {
      const [cid, pid] = portEl.dataset.port.split('|');
      app.drag = { kind: 'wire', from: { c: cid, p: pid }, sx: wx, sy: wy };
      return;
    }
    if (compEl) {
      const c = comp(compEl.dataset.comp);
      app.sel = { kind: 'comp', id: c.id }; PL.ui.side(); app.dirty = true;
      app.drag = { kind: 'move', c, ox: c.x, oy: c.y, sx: wx, sy: wy, moved: false };
      return;
    }
    if (tubeEl) {
      const t = tube(tubeEl.dataset.tube);
      app.sel = { kind: 'tube', id: t.id }; PL.ui.side(); app.dirty = true;
      const s = nearestSeg(wx, wy, 10);
      if (s && s.t === t && t._r.kind && s.i > 0 && s.i < s.n - 2 && s.horiz === (t._r.kind === 'h')) app.drag = { kind: 'seg', t, moved: false };
      return;
    }
    if (app.sel) { app.sel = null; PL.ui.side(); app.dirty = true; }
    startPan(e);
  });
  function startPan(e) { app.drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: app.view.x, vy: app.view.y }; try { svg.setPointerCapture(e.pointerId); } catch (_) { } }

  svg.addEventListener('pointermove', e => {
    const d = app.drag; if (!d) return;
    const [wx, wy] = toWorld(e);
    if (d.kind === 'pan') { app.view.x = d.vx + e.clientX - d.sx; app.view.y = d.vy + e.clientY - d.sy; applyView(); return; }
    if (d.kind === 'move') {
      const nx = SNAP(d.ox + wx - d.sx), ny = SNAP(d.oy + wy - d.sy);
      if (nx !== d.c.x || ny !== d.c.y) {
        if (!d.moved) { snapshot(); d.moved = true; }
        d.c.x = nx; d.c.y = ny; app.dirty = true;
      }
      return;
    }
    if (d.kind === 'seg') {
      const m = SNAP(d.t._r.kind === 'h' ? wy : wx);
      if (m !== d.t.mid) { if (!d.moved) { snapshot(); d.moved = true; } d.t.mid = m; app.dirty = true; }
      return;
    }
    if (d.kind === 'wire') {
      const from = PL.portWorld(comp(d.from.c), d.from.p), hit = nearestPort(wx, wy, 12 / app.view.k, d.from);
      const tx = hit ? hit.x : wx, ty = hit ? hit.y : wy;
      app.overlay = `<path class="rubber" d="M${from.x},${from.y}L${tx},${ty}"/>` + (hit ? `<circle class="port hot" cx="${hit.x}" cy="${hit.y}" r="4"/>` : '');
      app.dirty = true;
    }
  });

  svg.addEventListener('pointerup', e => {
    const d = app.drag; app.drag = null;
    if (!d) return;
    const [wx, wy] = toWorld(e);
    if (d.kind === 'press') { const c = d.c; PL.DEFS[c.type].press(c, app.sim ? app.sim.cs(c) : {}, 0, false); return; }
    if (d.kind === 'move' || d.kind === 'seg') { if (d.moved) commit(); return; }
    if (d.kind === 'wire') {
      app.overlay = ''; app.dirty = true;
      const hit = nearestPort(wx, wy, 12 / app.view.k, d.from);
      if (hit) { snapshot(); if (addTube(d.from, { c: hit.c, p: hit.p })) commit(); else app.undo.pop(); return; }
      if (Math.hypot(wx - d.sx, wy - d.sy) < 15) return;
      const s = nearestSeg(wx, wy, 8 / app.view.k);
      snapshot();
      if (s) {   // drop onto an existing line: split it with a T-junction
        const j = junctionAt(s.px, s.py), t = s.t;
        app.circ.tubes = app.circ.tubes.filter(q => q !== t);
        addTube(t.a, j); addTube(j, t.b); addTube(d.from, j);
      } else addTube(d.from, junctionAt(wx, wy));
      commit();
    }
  });
  svg.addEventListener('pointercancel', () => { app.drag = null; app.overlay = ''; app.dirty = true; });
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  svg.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- library ---------- */
  function buildLib(filter = '') {
    const f = filter.trim().toLowerCase(), cats = {};
    PL.LIB.forEach((it, i) => { if (!f || it.label.toLowerCase().includes(f) || it.cat.toLowerCase().includes(f)) (cats[it.cat] = cats[it.cat] || []).push([it, i]); });
    const order = ['Supply', 'Actuators', 'Directional valves', 'Flow & logic', 'Instruments', 'Lines'];
    $('libList').innerHTML = order.filter(c => cats[c]).map(c => `<div class="cat">${c}</div><div class="lib-grid">` +
      cats[c].map(([it, i]) => `<div class="lib-item" tabindex="0" role="button" data-lib="${i}" title="${esc(it.label)}">${PL.icon(it.type, it.preset)}<span>${esc(it.label)}</span></div>`).join('') + '</div>').join('') ||
      '<p class="sub">No component matches.</p>';
  }
  $('search').addEventListener('input', e => buildLib(e.target.value));
  const libList = $('libList');
  libList.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-lib]'); if (!el) return;
    e.preventDefault();
    app.libDrag = { entry: PL.LIB[+el.dataset.lib], sx: e.clientX, sy: e.clientY, moved: false };
  });
  window.addEventListener('pointermove', e => {
    const L = app.libDrag; if (!L) return;
    if (Math.hypot(e.clientX - L.sx, e.clientY - L.sy) > 6) L.moved = true;
    const r = svg.getBoundingClientRect(), inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    if (L.moved && inside && !app.sim) {
      const [wx, wy] = toWorld(e), c = PL.newComp(L.entry.type, SNAP(wx), SNAP(wy), L.entry.preset);
      const dr = PL.DEFS[c.type].draw(c, { sim: false, P: () => null, st: null, circ: null });
      app.overlay = `<g class="ghost" transform="translate(${c.x},${c.y})">${dr.svg}</g>`;
    } else app.overlay = '';
    app.dirty = true;
  });
  window.addEventListener('pointerup', e => {
    const L = app.libDrag; if (!L) return;
    app.libDrag = null; app.overlay = ''; app.dirty = true;
    if (app.sim) { toast('Switch to Edit mode to add components.'); return; }
    const r = svg.getBoundingClientRect();
    if (!L.moved) { const [wx, wy] = toWorld({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); addComp(L.entry, wx, wy); return; }
    if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { const [wx, wy] = toWorld(e); addComp(L.entry, wx, wy); }
  });
  libList.addEventListener('keydown', e => {
    const el = e.target.closest('[data-lib]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (app.sim) return; const r = svg.getBoundingClientRect(); const [wx, wy] = toWorld({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); addComp(PL.LIB[+el.dataset.lib], wx, wy); }
  });

  /* ---------- inspector ---------- */
  const body = $('sideBody');
  function field(c, prm) {
    const v = c.p[prm.k], id = `f_${prm.k}`, dis = app.sim && !prm.live ? ' disabled' : '';
    let inp;
    if (prm.type === 'sel') inp = `<select id="${id}" data-k="${prm.k}"${dis}>${prm.opts.map(([k, l]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    else if (prm.type === 'cyl') {
      const names = app.circ.comps.filter(k => k.type === 'cyl').map(k => k.p.name);
      if (v && !names.includes(v)) names.push(v);
      inp = `<select id="${id}" data-k="${prm.k}"${dis}>${names.map(n => `<option${n === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    } else if (prm.type === 'range') inp = `<div class="row"><input type="range" id="${id}" data-k="${prm.k}" min="${prm.min}" max="${prm.max}" step="${prm.step}" value="${v}"${dis}><span class="unit" id="${id}_v">${v} ${prm.unit}</span></div>`;
    else if (prm.type === 'num') inp = `<div class="row"><input type="number" id="${id}" data-k="${prm.k}" min="${prm.min}" max="${prm.max}" step="${prm.step}" value="${v}"${dis}><span class="unit">${prm.unit}</span></div>`;
    else inp = `<input type="text" id="${id}" data-k="${prm.k}" value="${esc(v)}"${dis}>`;
    return `<div class="field"><label for="${id}">${esc(prm.label)}</label>${inp}</div>`;
  }
  function readouts(c) {
    if (!app.sim) return '';
    const S = app.sim, d = PL.DEFS[c.type], rows = [];
    if (c.type === 'cyl') {
      const s = S.cs(c);
      rows.push(['Position', `${(s.x * 1000).toFixed(1)} mm`], ['Speed', `${(s.v).toFixed(3)} m/s`]);
      const pA = S.pressureAt(c.id, 'A'), pB = c.p.kind === 'double' ? S.pressureAt(c.id, 'B') : 0;
      rows.push(['Force from air', `${((pA * s.AA - pB * s.AB) * 1e5).toFixed(0)} N`]);
    }
    if (c.type === 'timer') rows.push(['Elapsed', `${Math.min(S.cs(c).el, c.p.t).toFixed(2)} s`]);
    if (c.type === 'valve' || c.type === 'timer') rows.push(['Position', `${'abc'[S.cs(c).pos]}${S.cs(c).pos === PL.normalPos(c) ? ' (normal)' : ' (operated)'}`]);
    for (const p of d.ports(c)) rows.push([`p at ${p.lbl || p.id}`, PL.fmtP(S.pressureAt(c.id, p.id))]);
    return rows.map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('');
  }
  function overviewReadouts() {
    if (!app.sim) return '';
    const S = app.sim, rows = [['Time', `${S.t.toFixed(2)} s`]];
    for (const c of app.circ.comps) if (c.type === 'cyl') rows.push([c.p.name, `${(S.cs(c).x * 1000).toFixed(0)} mm`]);
    for (const c of app.circ.comps) if (c.type === 'gauge') rows.push(['Gauge ' + c.id, PL.fmtP(S.pressureAt(c.id, '1'))]);
    return rows.map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('');
  }
  function sideProps() {
    const sel = app.sel;
    if (sel && sel.kind === 'comp' && comp(sel.id)) {
      const c = comp(sel.id), d = PL.DEFS[c.type];
      const info = typeof d.info === 'function' ? d.info(c) : d.info || '';
      const prms = (d.params || []).filter(p => !p.show || p.show(c));
      return `<h2 class="ttl">${esc(d.name)}${c.p.name ? ' · ' + esc(c.p.name) : ''}</h2><p class="sub">${esc(info)}</p>` +
        (app.sim ? `<div class="read" id="liveRead">${readouts(c)}</div>` : '') +
        prms.map(p => field(c, p)).join('') +
        (app.sim ? '' : `<div class="row" style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-act="rot">Rotate</button><button class="btn" data-act="flip">Mirror</button><button class="btn" data-act="dup">Duplicate</button><button class="btn" data-act="del">Delete</button></div>`);
    }
    if (sel && sel.kind === 'tube' && tube(sel.id)) {
      const t = tube(sel.id), a = comp(t.a.c), b = comp(t.b.c);
      const nm = (c, p) => `${c.p.name || PL.DEFS[c.type].name} port ${p}`;
      return `<h2 class="ttl">Line</h2><p class="sub">From ${esc(nm(a, t.a.p))} to ${esc(nm(b, t.b.p))}. Lines that end at a pilot port are drawn dashed as control lines. Drag the middle segment to move it.</p>` +
        (app.sim ? `<div class="read"><div><span>Pressure</span><span>${PL.fmtP(app.sim.pressureAt(t.a.c, t.a.p))}</span></div></div>` : `<button class="btn" data-act="del">Delete line</button>`);
    }
    const C = app.circ, task = C.task && C.task.length ? `<div class="note">${C.goal ? `<p><b>${esc(C.goal)}</b></p>` : ''}${C.task.map(s => `<p>${esc(s)}</p>`).join('')}</div>` : '';
    return `<div class="field"><label for="f_title">Circuit title</label><input type="text" id="f_title" value="${esc(C.title)}"${app.sim ? ' disabled' : ''}></div>` + task +
      (app.sim ? `<div class="read" id="liveRead">${overviewReadouts()}</div>` : '') +
      `<p class="sub">${C.comps.length} components, ${C.tubes.length} lines. Select a component to see what it does and to change its settings.</p>` +
      `<div class="field"><label for="f_task">Task notes for students (saved with the circuit)</label><textarea id="f_task" rows="4" style="width:100%;border:1px solid var(--line);background:var(--raise);border-radius:5px;padding:6px 8px"${app.sim ? ' disabled' : ''}>${esc((C.task || []).join('\n'))}</textarea></div>`;
  }
  function sideEx() {
    let lvl = '';
    const gen = PL.cascade ? `<div class="cat">Cascade generator</div><div class="field"><label for="f_seq">Sequence (cylinders A–D, all start retracted)</label>
      <div class="row"><input type="text" id="f_seq" value="A+ B+ B- A-" spellcheck="false"><button class="btn" data-act="gen">Draw</button></div></div>` : '';
    return '<p class="sub">Ready-made circuits with a short task. Loading one replaces the sheet; Undo brings your drawing back.</p>' + gen +
      PL.EXAMPLES.map((x, i) => (x.level !== lvl ? `<div class="cat">${esc(lvl = x.level)}</div>` : '') +
        `<button class="ex" data-ex="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(x.title)}</b><small>${esc(x.goal)}</small></button>`).join('');
  }
  function sideHelp() {
    return `<h2 class="ttl">Drawing</h2><div class="keys"><p>Drag a part from the library onto the sheet, or click it to drop it in the middle.</p>
      <p>Drag from a port (small circle) to another port to draw a line. Release on an existing line to branch off with a T-junction, or on empty sheet to start a junction there.</p>
      <p><kbd>R</kbd> rotate · <kbd>F</kbd> mirror · <kbd>Del</kbd> delete · <kbd>Ctrl</kbd>+<kbd>D</kbd> duplicate · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · drag the empty sheet to pan · wheel to zoom.</p></div>
      <h2 class="ttl" style="margin-top:14px">Simulating</h2><div class="keys"><p><kbd>Space</kbd> starts or pauses the simulation. Click a valve to operate it while you hold the button; Shift-click keeps it operated. Levers with detent stay where you put them.</p>
      <p>Dark blue lines are under pressure; pale lines are vented. A pulsing red ring marks an open port where air escapes.</p>
      <p>Roller valves are switched by the cylinder named in their settings, at the cam position (in % of the stroke). The orange marks above the piston rod show where they sit.</p></div>
      <h2 class="ttl" style="margin-top:14px">The model</h2><div class="keys"><p>Every connected set of lines is one air volume. Valves, throttles and check valves connect these volumes with a flow conductance; cylinders add their chamber volume and the air pushed out by the moving piston. Pressures and piston motion are integrated every 0.5 ms. Values are realistic in trend, not calibrated to a specific product.</p></div>`;
  }
  PL.ui.side = function () {
    const html = app.tab === 'props' ? sideProps() : app.tab === 'ex' ? sideEx() : sideHelp();
    body.innerHTML = html;
    for (const [id, t] of [['tProps', 'props'], ['tEx', 'ex'], ['tHelp', 'help']]) $(id).classList.toggle('on', app.tab === t);
    app.dirty = true;
  };
  PL.ui.live = function () {
    const el = $('liveRead'); if (!el || !app.sim) return;
    const sel = app.sel && app.sel.kind === 'comp' && comp(app.sel.id);
    el.innerHTML = sel ? readouts(sel) : overviewReadouts();
  };
  $('tProps').onclick = () => { app.tab = 'props'; PL.ui.side(); };
  $('tEx').onclick = () => { app.tab = 'ex'; PL.ui.side(); };
  $('tHelp').onclick = () => { app.tab = 'help'; PL.ui.side(); };

  let pre = null;
  body.addEventListener('focusin', () => { pre = strip(app.circ); });
  body.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'f_title') { app.circ.title = el.value; return; }
    if (el.id === 'f_task') { app.circ.task = el.value.split('\n').filter(s => s.trim()); return; }
    if (!el.dataset.k || !app.sel || app.sel.kind !== 'comp') return;
    const c = comp(app.sel.id), prm = PL.DEFS[c.type].params.find(p => p.k === el.dataset.k);
    let v = el.value;
    if (prm.type === 'num' || prm.type === 'range') { v = parseFloat(v); if (!isFinite(v)) return; v = Math.min(prm.max, Math.max(prm.min, v)); }
    if (prm.type === 'range') { const u = $(el.id + '_v'); if (u) u.textContent = v + ' ' + prm.unit; }
    if (c.type === 'cyl' && prm.k === 'name') for (const k of app.circ.comps) if (k.type === 'valve' && k.p.cyl === c.p.name) k.p.cyl = v;
    c.p[prm.k] = v; app.dirty = true;
  });
  body.addEventListener('change', e => {
    const el = e.target;
    if (pre && pre !== strip(app.circ)) { app.undo.push(pre); app.redo.length = 0; }
    pre = strip(app.circ);
    if (el.dataset.k && app.sel) {
      const c = comp(app.sel.id), prm = c && PL.DEFS[c.type].params.find(p => p.k === el.dataset.k);
      if (prm && prm.struct) { pruneTubes(); commit(); return; }
    }
    try { localStorage.setItem(KEY, strip(app.circ)); } catch (_) { }
    if (el.tagName === 'SELECT') PL.ui.side();
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-ex]'); if (!b) return;
    if (b.dataset.ex != null) { loadExample(+b.dataset.ex); return; }
    if (b.dataset.act === 'gen') { genCascade($('f_seq').value); return; }
    ({ rot: rotate, flip, dup: duplicate, del: delSel })[b.dataset.act]();
  });
  function genCascade(seq) {
    const p = PL.cascade.parse(seq);
    if (p.error) { toast(p.error); return; }
    stopSim(); snapshot();
    const plan = PL.cascade.plan(p.moves), c = PL.cascade.build(p.moves);
    c.goal = `Cascade with ${plan.n} group lines and ${plan.valves} memory valve${plan.valves === 1 ? '' : 's'}.`;
    c.task = [`Groups: ${plan.groups.map((g, k) => PL.cascade.ROMAN[k] + ': ' + g.map(i => PL.cascade.str(p.moves[i])).join(' ')).join('   ')}.`,
      'Start the simulation and press Start (0S1). The sequence runs once per press.'];
    setCirc(c); app.tab = 'props'; commit();
    toast('Cascade drawn. Press Simulate, then Start (0S1).');
  }
  // hooks used by the tutorial workbench
  PL.ui.load = c => { stopSim(); app.undo.length = 0; app.redo.length = 0; setCirc(c); commit(); };
  PL.ui.get = () => strip(app.circ);
  if (window.PL_EMBED) {
    // the tutorial talks to the workbench by messages, which work whatever the frame's origin is
    window.addEventListener('message', e => {
      if (e.source !== window.parent) return;
      const d = e.data || {};
      if (d.pl === 'load' && d.circ) PL.ui.load(typeof d.circ === 'string' ? JSON.parse(d.circ) : d.circ);
      if (d.pl === 'get') window.parent.postMessage({ pl: 'circ', id: d.id, json: PL.ui.get() }, '*');
      if (d.pl === 'theme') { if (d.theme) document.documentElement.setAttribute('data-theme', d.theme); else document.documentElement.removeAttribute('data-theme'); }
      if (d.pl === 'stop') stopSim();
    });
  }
  function loadExample(i) {
    stopSim();
    snapshot();
    const x = PL.EXAMPLES[i], c = x.build();
    c.task = x.task; c.goal = x.goal;
    setCirc(c); app.tab = 'props'; commit();
    toast(`Loaded: ${x.title}. Press Simulate to try it.`);
  }
  PL.ui.loadExample = loadExample;

  /* ---------- simulation control ---------- */
  function startSim() {
    if (!app.sim) {
      app.sim = new PL.Sim(app.circ);
      // cylinders first, then power valves, hand valves and limit valves while there is room
      const rank = c => c.type === 'timer' || c.p.L === 'pilot' ? 0 : ['push', 'lever'].includes(c.p.L) ? 1 : 2;
      const cyls = app.circ.comps.filter(c => c.type === 'cyl').map(c => ({ name: c.p.name || 'cyl', kind: 'cyl', c, v: [] }));
      const vs = app.circ.comps.filter(c => (c.type === 'valve' || c.type === 'timer') && c.p.name).sort((a, b) => rank(a) - rank(b)).map(c => ({ name: c.p.name, kind: 'valve', c, v: [] }));
      const rows = cyls.concat(vs).slice(0, Math.max(cyls.length, 6));
      app.hist = { t: [], rows, next: 0 };
      $('chartwrap').style.height = Math.max(110, Math.min(230, rows.length * 26 + 22)) + 'px';
      app.sel = null; app.drag = null;
    }
    app.running = true; syncButtons(); PL.ui.side();
  }
  function stopSim() { app.sim = null; app.running = false; syncButtons(); PL.ui.side(); }
  PL.ui.startSim = startSim; PL.ui.stopSim = stopSim;
  function syncButtons() {
    $('mEdit').classList.toggle('on', !app.sim); $('mSim').classList.toggle('on', !!app.sim);
    $('bPlay').classList.toggle('go', !!app.sim && app.running);
    svg.classList.toggle('sim', !!app.sim);
    for (const id of ['bUndo', 'bRedo', 'bRot', 'bFlip', 'bDel', 'bNew']) $(id).disabled = !!app.sim;
    $('hint').textContent = app.sim ? 'Click a valve to operate it. Shift-click keeps it operated.' : 'Drag parts onto the sheet. Drag from port to port to draw a line.';
    app.dirty = true;
  }
  PL.ui.syncButtons = syncButtons;
  $('mEdit').onclick = stopSim;
  $('mSim').onclick = startSim;
  $('bPlay').onclick = startSim;
  $('bPause').onclick = () => { if (app.sim) { app.running = false; syncButtons(); } };
  $('bStop').onclick = stopSim;
  $('speed').onchange = e => { app.speed = +e.target.value; };
  $('bUndo').onclick = undo; $('bRedo').onclick = redo; $('bRot').onclick = rotate; $('bFlip').onclick = flip; $('bDel').onclick = delSel;
  $('zIn').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1.25, r.width / 2, r.height / 2); };
  $('zOut').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(0.8, r.width / 2, r.height / 2); };
  $('zFit').onclick = fit;
  $('bChart').onclick = () => { const bar = $('chartbar'); bar.classList.toggle('closed'); $('bChart').textContent = bar.classList.contains('closed') ? 'Show' : 'Hide'; app.dirty = true; };

  /* ---------- files ---------- */
  let toastT;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200);
  }
  PL.ui.toast = toast;
  $('bNew').onclick = () => { snapshot(); setCirc({ title: 'Untitled circuit', comps: [], tubes: [] }); commit(); toast('New empty sheet. Undo brings the old one back.'); };
  $('bSave').onclick = async () => {
    const name = ((app.circ.title || 'circuit').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'circuit') + '.pneu.json';
    const data = JSON.stringify(JSON.parse(strip(app.circ)), null, 1);
    // as the course workbench, the course page saves the file on our behalf
    if (window.PL_EMBED) { window.parent.postMessage({ pl: 'save', name, data }, '*'); return; }
    // inside the claude.ai viewer the host offers the file; as a standalone file the browser does
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
    if (dl) {
      try { await dl.save({ filename: name, data }); toast('Saved ' + name); }
      catch (e) { if (e && e.code !== 'declined') toast('Could not save here. Use Share code to copy the circuit instead.'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast(`Saving ${name}. If no file appears, use Share code instead.`);
  };
  $('bOpen').onclick = () => $('file').click();
  $('file').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { stopSim(); snapshot(); setCirc(r.result); commit(); toast('Opened ' + f.name); } catch (err) { app.undo.pop(); toast(err.message); } };
    r.readAsText(f); e.target.value = '';
  };
  const modal = $('modal');
  $('bCode').onclick = () => { $('mText').value = strip(app.circ); modal.hidden = false; $('mText').select(); };
  $('mClose').onclick = () => { modal.hidden = true; };
  modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
  $('mCopy').onclick = () => {
    const ta = $('mText');
    navigator.clipboard.writeText(ta.value).then(() => toast('Circuit code copied.'), () => { ta.select(); toast('Press Ctrl+C to copy the selected code.'); });
  };
  $('mLoad').onclick = () => {
    try { stopSim(); snapshot(); setCirc($('mText').value); commit(); modal.hidden = true; toast('Circuit loaded.'); }
    catch (err) { app.undo.pop(); toast('Could not read that code: ' + err.message); }
  };

  /* ---------- keyboard ---------- */
  window.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select') || !modal.hidden) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === 'y') { e.preventDefault(); redo(); }
    else if (mod && k === 'd') { e.preventDefault(); duplicate(); }
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); delSel(); }
    else if (k === 'r' && !mod) rotate();
    else if (k === 'f' && !mod) flip();
    else if (k === 'e' && !mod) stopSim();
    else if (k === ' ') { e.preventDefault(); if (app.sim && app.running) { app.running = false; syncButtons(); } else startSim(); }
    else if (k === 'escape') { app.sel = null; PL.ui.side(); }
  });

  PL.ui.init = function () {
    buildLib();
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (_) { }
    let ok = false;
    if (saved) { try { setCirc(saved); ok = app.circ.comps.length > 0; } catch (_) { ok = false; } }
    if (!ok) { const x = PL.EXAMPLES[1], c = x.build(); c.task = x.task; c.goal = x.goal; setCirc(c); }
    syncButtons(); PL.ui.side(); applyView();
    requestAnimationFrame(fit);
    window.addEventListener('resize', () => { app.dirty = true; });
    if (window.PL_EMBED) window.parent.postMessage({ pl: 'ready' }, '*');
  };
})();
