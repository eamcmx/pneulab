'use strict';
/* Boot and frame loop. */
(function () {
  const app = PL.app, hud = document.getElementById('hud'), chart = document.getElementById('chart');
  let last = performance.now(), liveT = 0, chartDirty = true;

  function record() {
    const S = app.sim, H = app.hist;
    if (S.t < H.next) return;
    H.next = S.t + 0.02;
    H.t.push(S.t);
    for (const r of H.rows) {
      const s = S.cs(r.c);
      r.v.push(r.kind === 'cyl' ? s.x / s.L : (s.pos !== PL.normalPos(r.c) ? 1 : 0));
    }
    if (H.t.length > 4000) { H.t.splice(0, 1000); for (const r of H.rows) r.v.splice(0, 1000); }
    chartDirty = true;
  }

  function hudText() {
    if (!app.sim) return `<span class="pill">Edit mode</span>`;
    const S = app.sim;
    let leaks = 0;
    for (const c of app.circ.comps) for (const p of PL.ports(c)) {
      if (p.exh || p.pilot || c.type === 'junction') continue;
      if (S.isOpen(c.id, p.id) && S.pressureAt(c.id, p.id) > 0.2) leaks++;
    }
    return `<span class="pill ${app.running ? 'run' : ''}">${app.running ? 'Running' : 'Paused'} · t = ${S.t.toFixed(2)} s${app.speed !== 1 ? ' · ' + app.speed + '×' : ''}</span>` +
      (leaks ? `<span class="pill warn">Air escapes at ${leaks} open port${leaks > 1 ? 's' : ''}</span>` : '');
  }

  function frame(now) {
    const real = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (app.sim) {
      if (app.running) {
        const span = real * app.speed, sub = Math.max(1, Math.round(span / PL.DT));
        for (let i = 0; i < sub; i++) { app.sim.step(PL.DT); record(); }
      }
      // let valve bodies slide into their new position instead of jumping
      for (const c of app.circ.comps) {
        const s = app.sim.state[c.id];
        if (s && s.pos != null) s.shown += (s.pos - s.shown) * Math.min(1, real * 22);
      }
      app.dirty = true;
      liveT += real;
      if (liveT > 0.12) { liveT = 0; PL.ui.live(); hud.innerHTML = hudText(); }
    }
    if (app.dirty) {
      app.dirty = false;
      PL.render(app);
      if (!app.sim) { hud.innerHTML = hudText(); chartDirty = true; }
    }
    if (chartDirty) {
      chartDirty = false;
      if (!document.getElementById('chartbar').classList.contains('closed')) PL.drawChart(chart, app.sim ? app.hist : null);
    }
    requestAnimationFrame(frame);
  }

  PL.ui.init();
  requestAnimationFrame(frame);
})();
