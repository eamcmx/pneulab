'use strict';
/* Drawing of the sheet: line routing, components, labels, ports, and the state diagram. */
(function () {
  const S_ = PL.S;
  const SNAP = PL.snap = v => Math.round(v / PL.G) * PL.G;

  function autoDir(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
  }
  function simplify(p) {
    let out = p.slice(), changed = true;
    while (changed) {
      changed = false;
      for (let i = 1; i < out.length; i++) if (out[i][0] === out[i - 1][0] && out[i][1] === out[i - 1][1]) { out.splice(i, 1); changed = true; break; }
      if (changed) continue;
      for (let i = 1; i < out.length - 1; i++) {
        const a = out[i - 1], b = out[i], c = out[i + 1];
        if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) { out.splice(i, 1); changed = true; break; }
      }
    }
    return out;
  }
  // orthogonal route between two ports; `mid` moves the middle segment of a Z-shaped route
  PL.route = function (A, B, mid) {
    const da = A.d || autoDir(A, B), db = B.d || autoDir(B, A);
    const sa = A.d ? 10 : 0, sb = B.d ? 10 : 0;
    const a1 = [A.x + da[0] * sa, A.y + da[1] * sa], b1 = [B.x + db[0] * sb, B.y + db[1] * sb];
    const pts = [[A.x, A.y], a1];
    const av = da[1] !== 0, bv = db[1] !== 0;
    let kind = null;
    if (av && bv) {
      const m = mid != null ? mid : da[1] === db[1] ? (da[1] < 0 ? Math.min(a1[1], b1[1]) : Math.max(a1[1], b1[1])) : SNAP((a1[1] + b1[1]) / 2);
      pts.push([a1[0], m], [b1[0], m]); kind = 'h';
    } else if (!av && !bv) {
      const m = mid != null ? mid : da[0] === db[0] ? (da[0] < 0 ? Math.min(a1[0], b1[0]) : Math.max(a1[0], b1[0])) : SNAP((a1[0] + b1[0]) / 2);
      pts.push([m, a1[1]], [m, b1[1]]); kind = 'v';
    } else if (av) pts.push([a1[0], b1[1]]);
    else pts.push([b1[0], a1[1]]);
    pts.push(b1, [B.x, B.y]);
    return { pts: simplify(pts), kind };
  };

  const fakeCtx = { sim: false, P: () => null, open: () => false, st: null, circ: null };
  PL.icon = function (type, preset) {
    const d = PL.DEFS[type], c = PL.newComp(type, 0, 0, preset);
    const r = d.draw(c, fakeCtx), b = d.box(c), pad = 6;
    let lab = '';
    for (const L of r.labels || []) if (L.cls === 'txt') lab += `<text x="${L.x}" y="${L.y}" class="txt">${esc(L.t)}</text>`;
    let ex = '';
    for (const p of d.ports(c)) if (p.exh) ex += S_.tri(p.x + p.d[0] * 8, p.y + p.d[1] * 8, p.d[0], p.d[1], 8, 'kb');
    return `<svg viewBox="${b[0] - pad} ${b[1] - pad} ${b[2] - b[0] + 2 * pad} ${b[3] - b[1] + 2 * pad}" aria-hidden="true">${r.svg}${ex}${lab}</svg>`;
  };
  const esc = PL.esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // world-space bounding box of a component
  PL.compBox = c => {
    const b = PL.DEFS[c.type].box(c), pts = [PL.xf(c, b[0], b[1]), PL.xf(c, b[2], b[1]), PL.xf(c, b[0], b[3]), PL.xf(c, b[2], b[3])];
    return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
  };

  PL.render = function (app) {
    const C = app.circ, sim = app.sim, on = !!sim, byId = {};
    for (const c of C.comps) byId[c.id] = c;
    const tubesAt = {};
    for (const t of C.tubes) for (const e of [t.a, t.b]) { const k = e.c + ':' + e.p; tubesAt[k] = (tubesAt[k] || 0) + 1; }
    // lines
    let th = '';
    for (const t of C.tubes) {
      const ca = byId[t.a.c], cb = byId[t.b.c];
      if (!ca || !cb) continue;
      const A = PL.portWorld(ca, t.a.p), B = PL.portWorld(cb, t.b.p);
      if (!A || !B) continue;
      const r = t._r = PL.route(A, B, t.mid);
      const d = 'M' + r.pts.map(p => p[0] + ',' + p[1]).join('L');
      const ctl = A.def.pilot || B.def.pilot || t.ctl;
      const sel = app.sel && app.sel.kind === 'tube' && app.sel.id === t.id;
      let st = '';
      if (on && !sel) { const p = sim.pressureAt(t.a.c, t.a.p); st = ` style="stroke:${PL.pcol(p)};stroke-width:${p > 0.15 ? 2.6 : 1.6}"`; }
      th += `<path class="tube${ctl ? ' ctl' : ''}${sel ? ' sel' : ''}" d="${d}"${st}/><path class="tubehit" data-tube="${t.id}" d="${d}"/>`;
    }
    // components
    let ch = '', lh = '', ph = '';
    for (const c of C.comps) {
      const d = PL.DEFS[c.type];
      const ctx = { sim: on, P: pid => (on ? sim.pressureAt(c.id, pid) : null), st: on ? sim.state[c.id] : null, circ: C };
      const r = d.draw(c, ctx), b = d.box(c);
      ch += `<g data-comp="${c.id}" transform="translate(${c.x},${c.y}) rotate(${c.rot}) scale(${c.flip ? -1 : 1},1)">` +
        `<rect class="hit" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/>${r.svg}</g>`;
      const ux = PL.xd(c, [1, 0]);
      for (const L of r.labels || []) {
        if (L.t === '' || L.t == null) continue;
        const [X, Y] = PL.xf(c, L.x, L.y);
        let a = L.a || 'start';
        if (ux[0] === -1 && a !== 'middle') a = a === 'start' ? 'end' : 'start';
        if (ux[0] === 0 && L.cls !== 'txt') a = 'middle';
        const sz = L.size ? ` style="font-size:${L.size}px"` : '';
        lh += `<text x="${X}" y="${Y}" text-anchor="${a}" class="${L.cls || 'lbl'}"${sz}>${esc(L.t)}</text>`;
      }
      for (const p of d.ports(c)) {
        const [X, Y] = PL.xf(c, p.x, p.y), dd = PL.xd(c, p.d), n = tubesAt[c.id + ':' + p.id] || 0;
        if (p.lbl && c.type !== 'junction') {
          if (dd[1] !== 0) lh += `<text x="${X + 3}" y="${Y - dd[1] * 6 + 3}" class="pnum">${p.lbl}</text>`;
          else lh += `<text x="${X - dd[0] * 2}" y="${Y - 4}" text-anchor="${dd[0] > 0 ? 'start' : 'end'}" class="pnum">${p.lbl}</text>`;
        }
        if (!n && p.exh) ph += S_.tri(X + dd[0] * 8, Y + dd[1] * 8, dd[0], dd[1], 8, 'kb');
        if (n >= 2 && c.type !== 'junction') ph += S_.circ(X, Y, 2.6, 'dot');
        if (!on && !n && !p.exh) ph += `<circle class="port" cx="${X}" cy="${Y}" r="3"/>`;
        if (on && !n && !p.exh && !p.pilot && c.type !== 'junction' && sim.pressureAt(c.id, p.id) > 0.2) ph += `<circle class="leak" cx="${X}" cy="${Y}" r="7"/>`;
        if (!on) ph += `<circle class="port-hit" data-port="${c.id}|${p.id}" cx="${X}" cy="${Y}" r="7" fill="transparent"/>`;
      }
    }
    // selection
    let sh = '';
    if (app.sel && app.sel.kind === 'comp' && byId[app.sel.id]) {
      const bb = PL.compBox(byId[app.sel.id]);
      sh = `<rect class="selbox" x="${bb[0] - 4}" y="${bb[1] - 4}" width="${bb[2] - bb[0] + 8}" height="${bb[3] - bb[1] + 8}"/>`;
    }
    app.el.tubes.innerHTML = th;
    app.el.comps.innerHTML = ch + `<g pointer-events="none">${lh}</g>` + ph;
    app.el.over.innerHTML = sh + (app.overlay || '');
  };

  /* state diagram ------------------------------------------------------------------------- */
  PL.drawChart = function (cv, hist) {
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'), cs = getComputedStyle(document.documentElement);
    const col = n => cs.getPropertyValue(n).trim();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const ink = col('--ink'), muted = col('--muted'), line = col('--line'), hi = col('--p-hi'), sel = col('--sel');
    g.font = '11px ' + col('--font-mono');
    if (!hist || !hist.rows.length) {
      g.fillStyle = muted; g.fillText('Start the simulation to record the cylinder movements and valve positions here.', 8, 20);
      return;
    }
    const LG = 64, top = 4, bot = 16, n = hist.rows.length, rh = (H - top - bot) / n;
    const tEnd = Math.max(hist.t[hist.t.length - 1] || 0, 10), tStart = tEnd - 10;
    const X = t => LG + (t - tStart) / 10 * (W - LG - 8);
    g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = muted;
    for (let s = Math.ceil(tStart); s <= tEnd; s++) {
      const x = Math.round(X(s)) + 0.5;
      g.beginPath(); g.moveTo(x, top); g.lineTo(x, H - bot); g.stroke();
      g.fillText(s + ' s', x - 8, H - 3);
    }
    let i0 = 0;
    while (i0 < hist.t.length && hist.t[i0] < tStart) i0++;
    hist.rows.forEach((r, k) => {
      const y0 = top + k * rh, yb = y0 + rh - 4, yt = y0 + 5;
      g.strokeStyle = line; g.beginPath(); g.moveTo(LG, yb + 0.5); g.lineTo(W - 8, yb + 0.5); g.stroke();
      g.fillStyle = ink; g.fillText(r.name, 6, y0 + rh / 2 + 4);
      g.strokeStyle = r.kind === 'cyl' ? hi : sel; g.lineWidth = r.kind === 'cyl' ? 2 : 1.6;
      g.beginPath();
      for (let i = Math.max(0, i0 - 1); i < hist.t.length; i++) {
        const x = Math.max(LG, X(hist.t[i])), y = yb - (yb - yt) * r.v[i];
        if (i === Math.max(0, i0 - 1)) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke(); g.lineWidth = 1;
    });
  };
})();
