'use strict';
/* Lesson figures: a live circuit player and animated machine scenes driven by cylinder positions.
   Animation runs on setInterval (not requestAnimationFrame) so figures keep working in any tab. */
(function () {
  const esc = PL.esc;

  /* ---------- machine scenes (side views, 320 × 230) ---------- */
  // cylinder at (x,y) pointing along angle ang (0 = right, 90 = down), body length L, stroke S, position f
  function mcyl(x, y, ang, L, S, f, w = 22) {
    const ext = 14 + S * f;
    const r = ang * Math.PI / 180, tip = [x + Math.cos(r) * (L + ext), y + Math.sin(r) * (L + ext)];
    const px = 4 + (L - 10) * f;
    const svg = `<g transform="translate(${x},${y}) rotate(${ang})">` +
      `<rect class="m-body" x="0" y="${-w / 2}" width="${L}" height="${w}" rx="2"/>` +
      `<rect class="m-air" x="2" y="${-w / 2 + 2}" width="${Math.max(0, px - 2)}" height="${w - 4}"/>` +
      `<rect class="m-rod" x="${px}" y="-3" width="${L - px + ext}" height="6"/>` +
      `<rect class="m-steel" x="${px}" y="${-w / 2 + 2}" width="5" height="${w - 4}"/></g>`;
    return { svg, tip };
  }
  const lab = (x, y, t, s) => `<text class="m-lab" x="${x}" y="${y}">${t}</text>` + (s ? `<text class="m-sub" x="${x}" y="${y + 14}">${s}</text>` : '');
  const ground = (x1, x2, y) => `<line class="m-floor" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>` +
    Array.from({ length: Math.floor((x2 - x1) / 12) }, (_, i) => `<line class="m-hatch" x1="${x1 + i * 12}" y1="${y}" x2="${x1 + i * 12 - 7}" y2="${y + 7}"/>`).join('');

  const M = PL.MACHINES = {
    bending: {
      title: 'Bending machine', seq: 'A+ B+ B- A-',
      draw(p) {
        const A = p.A || 0, B = p.B || 0;
        let s = ground(20, 300, 214);
        s += `<rect class="m-frame" x="40" y="150" width="178" height="18"/><rect class="m-frame" x="50" y="168" width="14" height="46"/><rect class="m-frame" x="196" y="168" width="14" height="46"/>`;
        s += `<rect class="m-frame" x="128" y="8" width="46" height="10"/>`;
        const a = mcyl(151, 18, 90, 64, 40, A, 24);
        s += a.svg + `<rect class="m-steel" x="128" y="${a.tip[1]}" width="46" height="10"/>`;
        s += `<rect class="m-sheet" x="62" y="144" width="156" height="6"/>`;
        s += `<g transform="rotate(${-90 * Math.min(1, B * 1.05)} 218 147)"><rect class="m-sheet" x="218" y="144" width="54" height="6"/></g>`;
        const b = mcyl(262, 214, -90, 40, 36, B, 22);
        s += b.svg + `<rect class="m-steel" x="248" y="${b.tip[1] - 8}" width="28" height="8"/>`;
        s += lab(186, 30, 'A · clamp') + lab(230, 120, 'B · bend');
        return s;
      },
    },
    lift: {
      title: 'Lifting and transfer unit', seq: 'A+ B+ B- A-',
      st: null,
      draw(p, st) {
        const A = p.A || 0, B = p.B || 0;
        if (A < 0.05 && B < 0.05) st.pushed = 0;
        if (A > 0.9) st.pushed = Math.max(st.pushed || 0, B);
        let s = ground(10, 310, 218);
        s += `<rect class="m-frame" x="10" y="196" width="80" height="10"/><rect class="m-frame" x="190" y="96" width="120" height="10"/><rect class="m-frame" x="270" y="106" width="12" height="112"/>`;
        const plat = 196 - 100 * A;
        const a = mcyl(140, 218, -90, 0.1, 100, A, 18);
        s += `<rect class="m-rod" x="137" y="${plat}" width="6" height="${218 - plat}"/>`;
        s += `<rect class="m-steel" x="96" y="${plat}" width="90" height="10"/>`;
        const b = mcyl(24, 66, 0, 52, 110, B, 20);
        s += b.svg + `<rect class="m-steel" x="${b.tip[0]}" y="52" width="8" height="30"/>`;
        const pushed = st.pushed || 0, bx = 112 + 110 * pushed, by = pushed > 0.95 ? 66 : plat - 30;
        s += `<rect class="m-work" x="${bx}" y="${by}" width="44" height="30" rx="2"/>`;
        s += lab(20, 30, 'B · transfer') + lab(150, 238, 'A · lift');
        return s;
      },
    },
    door: {
      title: 'Bus door', seq: 'A+ A-',
      draw(p) {
        const A = p.A || 0;
        let s = `<rect class="m-frame" x="20" y="20" width="280" height="14"/><rect class="m-frame" x="20" y="34" width="14" height="180"/><rect class="m-frame" x="286" y="34" width="14" height="180"/>`;
        s += ground(10, 310, 214);
        const w = 124, open = 108 * A;
        s += `<rect class="m-body" x="${36 - open * 0.15}" y="38" width="${w - open}" height="170"/><rect class="m-body" x="${160 + open}" y="38" width="${w - open}" height="170"/>`;
        s += `<rect class="m-sheet" x="${54 - open * 0.15}" y="60" width="${Math.max(0, w - 36 - open)}" height="70" opacity=".6"/><rect class="m-sheet" x="${178 + open}" y="60" width="${Math.max(0, w - 36 - open)}" height="70" opacity=".6"/>`;
        s += lab(110, 236, 'A · door drive');
        return s;
      },
    },
    press: {
      title: 'Stamping press', seq: 'A+ A-',
      draw(p) {
        const A = p.A || 0;
        let s = ground(20, 300, 214);
        s += `<rect class="m-frame" x="70" y="10" width="180" height="16"/><rect class="m-frame" x="70" y="26" width="16" height="188"/><rect class="m-frame" x="234" y="26" width="16" height="188"/><rect class="m-frame" x="86" y="176" width="148" height="20"/>`;
        const a = mcyl(160, 26, 90, 66, 56, A, 30);
        s += a.svg + `<rect class="m-steel" x="138" y="${a.tip[1]}" width="44" height="14"/>`;
        s += `<rect class="m-work" x="126" y="166" width="68" height="10"/>`;
        s += lab(190, 60, 'A · punch');
        return s;
      },
    },
    marking: {
      title: 'Punching and marking station', seq: 'A+ B+ B- C+ C- A-',
      draw(p) {
        const A = p.A || 0, B = p.B || 0, C = p.C || 0;
        let s = ground(10, 310, 214);
        s += `<rect class="m-frame" x="20" y="170" width="280" height="16"/><rect class="m-frame" x="270" y="140" width="14" height="30"/>`;
        const a = mcyl(20, 150, 0, 46, 40, A, 20);
        s += a.svg + `<rect class="m-steel" x="${a.tip[0]}" y="136" width="8" height="30"/>`;
        s += `<rect class="m-work" x="${88 + 40 * A}" y="146" width="${182 - 40 * A}" height="24"/>`;
        s += `<rect class="m-frame" x="110" y="6" width="170" height="10"/>`;
        const b = mcyl(160, 16, 90, 54, 50, B, 22);
        s += b.svg + `<rect class="m-steel" x="153" y="${b.tip[1]}" width="14" height="22"/>`;
        const c = mcyl(236, 16, 90, 54, 50, C, 22);
        s += c.svg + `<rect class="m-steel" x="224" y="${c.tip[1]}" width="24" height="12"/>`;
        s += lab(20, 120, 'A · clamp') + lab(118, 44, 'B') + lab(256, 44, 'C') + `<text class="m-sub" x="98" y="58">punch</text><text class="m-sub" x="262" y="58">mark</text>`;
        return s;
      },
    },
    drill: {
      title: 'Drilling station with ejector', seq: 'A+ B+ B- A- C+ C-',
      draw(p, st) {
        const A = p.A || 0, B = p.B || 0, C = p.C || 0;
        st.spin = ((st.spin || 0) + (B > 0.02 ? 1 : 0)) % 4;
        let s = ground(10, 310, 214);
        s += `<rect class="m-frame" x="30" y="172" width="230" height="14"/><rect class="m-frame" x="200" y="140" width="12" height="32"/>`;
        const a = mcyl(30, 156, 0, 40, 34, A, 18);
        s += a.svg + `<rect class="m-steel" x="${a.tip[0]}" y="142" width="7" height="28"/>`;
        const out = st.out = C > 0.6 || (st.out && A < 0.5 && C > 0.05);
        const wx = 112 + (C > 0.05 ? 0 : 0);
        const wy = 146 - (out ? 0 : 0);
        s += out ? `<rect class="m-work" x="232" y="190" width="54" height="22" transform="rotate(14 259 201)"/>` : `<rect class="m-work" x="${wx - 4 + 4 * A}" y="${wy}" width="${200 - wx + 4 - 4 * A}" height="26"/>`;
        s += `<rect class="m-frame" x="110" y="6" width="90" height="10"/>`;
        const b = mcyl(155, 16, 90, 50, 70, B, 26);
        const dy = b.tip[1];
        s += b.svg + `<rect class="m-steel" x="143" y="${dy}" width="24" height="16"/><rect class="m-rod" x="152" y="${dy + 16}" width="6" height="22"/>`;
        s += [0, 1, 2].map(i => `<line class="kt" x1="150" y1="${dy + 20 + i * 6 + st.spin}" x2="160" y2="${dy + 24 + i * 6 + st.spin}"/>`).join('');
        const c = mcyl(298, 140, 180, 30, 40, C, 16);
        s += c.svg;
        s += lab(30, 128, 'A · clamp') + lab(178, 40, 'B · drill') + lab(240, 116, 'C · eject');
        return s;
      },
    },
    // Homework 7: A pushes a housing out of the magazine, B lowers a heavy plate onto it, C presses a bush in.
    // The four orders of the homework all run on this one drawing (PL.HW7.SEQS).
    bushpress: {
      title: 'Bush press', seq: 'A+ B+ C+ C- A- B-',
      draw(p, st) {
        const A = p.A || 0, B = p.B || 0, C = p.C || 0;
        if (C > 0.95) st.pressed = 1;
        if (A < 0.02 && B < 0.02 && C < 0.02 && st.pressed) { st.pressed = 0; st.f = 0; }
        st.f = Math.max(st.f || 0, A);
        let s = ground(10, 310, 214);
        s += `<rect class="m-frame" x="56" y="170" width="244" height="14"/><rect class="m-frame" x="70" y="184" width="12" height="30"/><rect class="m-frame" x="274" y="184" width="12" height="30"/>`;
        s += `<rect class="m-frame" x="54" y="66" width="6" height="84"/><rect class="m-frame" x="122" y="66" width="6" height="84"/>`;
        s += [0, 1, 2].map(i => `<rect class="m-work" x="62" y="${90 + i * 20}" width="58" height="18" rx="2"/>`).join('');
        if (st.f > 0.9 && A < 0.05) s += `<rect class="m-work" x="62" y="150" width="58" height="20" rx="2"/>`;
        const hx = 62 + 110 * st.f;
        s += `<rect class="m-work" x="${hx}" y="150" width="58" height="20" rx="2"/>`;
        if (st.pressed) s += `<rect class="m-steel" x="180" y="150" width="12" height="9"/>`;      // under the punch: every order feeds the housing before C presses
        const a = mcyl(4, 160, 0, 40, 110, A, 16);
        s += a.svg;
        s += `<rect class="m-frame" x="150" y="6" width="130" height="10"/>`;
        const c = mcyl(186, 16, 90, 50, 56, C, 20);
        s += c.svg + `<rect class="m-steel" x="180" y="${c.tip[1]}" width="12" height="20"/>`;
        const b = mcyl(222, 16, 90, 50, 54, B, 24);
        s += b.svg + `<rect class="m-steel" x="198" y="${b.tip[1]}" width="48" height="16"/>`;
        s += lab(4, 196, 'A · feeder') + lab(104, 34, 'C · press') + lab(244, 40, 'B', 'plate');
        return s;
      },
    },
    gate: {
      title: 'Hopper gate', seq: 'A+ A-',
      draw(p) {
        const A = p.A || 0;
        let s = `<polygon class="m-frame" points="60,20 260,20 190,120 130,120"/>`;
        s += `<polygon class="m-work" points="80,30 240,30 190,104 130,104" opacity=".55"/>`;
        s += `<rect class="m-steel" x="${130 - 64 * A}" y="120" width="64" height="8"/>`;
        const a = mcyl(300, 124, 180, 70, 64, 1 - A, 18);
        s += a.svg;
        if (A > 0.3) s += Array.from({ length: 6 }, (_, i) => `<circle class="m-work" cx="${145 + (i % 3) * 14}" cy="${140 + Math.floor(i / 3) * 18 + 20 * A}" r="5"/>`).join('');
        s += ground(20, 300, 214) + lab(196, 160, 'A · gate');
        return s;
      },
    },
  };

  // scene that plays a sequence on its own (for overviews)
  PL.machineLoop = function (el, name, seqStr) {
    const m = M[name], seq = PL.cascade.parse(seqStr || m.seq).moves, st = {};
    el.innerHTML = `<svg viewBox="0 0 320 240" role="img" aria-label="${esc(m.title)}"></svg>`;
    const svg = el.firstChild, pos = {};
    seq.forEach(q => { pos[q.c] = 0; });
    let i = 0, t = 0;
    const step = () => {
      if (!el.isConnected) { clearInterval(h); return; }
      const mv = seq[i], target = mv.d === '+' ? 1 : 0;
      t += 0.05;
      pos[mv.c] = Math.max(0, Math.min(1, pos[mv.c] + (target ? 1 : -1) * 0.05 / 0.55));
      if (pos[mv.c] === target && t > 0.75) { i = (i + 1) % seq.length; t = 0; if (i === 0) t = -0.8; }
      svg.innerHTML = m.draw(pos, st);
    };
    const h = setInterval(step, 50);
    step();
  };

  /* ---------- live circuit player ---------- */
  class Player {
    constructor(el, circ, o = {}) {
      this.o = o; this.root = el; this.circ = circ;
      el.classList.add('w', 'player', 'wide');
      if (o.machine) el.classList.add('hasm');
      el.innerHTML = `<div class="pbar"><b>${esc(o.title || circ.title || 'Circuit')}</b>
          <button class="btn sm" data-a="run">Pause</button><button class="btn sm" data-a="reset">Reset</button>
          <select class="ans" data-a="speed" aria-label="Simulation speed" style="padding:3px 6px;font-size:13px"><option value="1">1×</option><option value="0.5">0.5×</option><option value="0.25">0.25×</option><option value="0.1">0.1×</option></select>
          <button class="btn sm" data-a="big" title="Open this circuit in the full simulator">Open large</button>
          <span class="t"></span></div>
        <div class="pbody"><svg class="pc" xmlns="http://www.w3.org/2000/svg"><g class="ly-t"></g><g class="ly-c"></g><g class="ly-o"></g></svg>${o.machine ? '<div class="mach"><svg viewBox="0 0 320 240"></svg></div>' : ''}</div>
        ${o.chart ? '<canvas></canvas>' : ''}${o.hint ? `<div class="phint">${o.hint}</div>` : ''}`;
      this.svg = el.querySelector('svg.pc');
      this.el = { tubes: el.querySelector('.ly-t'), comps: el.querySelector('.ly-c'), over: el.querySelector('.ly-o') };
      this.sel = null; this.overlay = '';
      this.mach = o.machine ? el.querySelector('.mach svg') : null; this.mst = {};
      this.canvas = el.querySelector('canvas');
      this.speed = o.speed || 1;
      el.querySelector('[data-a=speed]').value = String(this.speed);
      this.reset();
      this.fit();
      el.querySelector('[data-a=run]').onclick = () => { this.running = !this.running; this.sync(); };
      el.querySelector('[data-a=reset]').onclick = () => { this.reset(); };
      el.querySelector('[data-a=speed]').onchange = e => { this.speed = +e.target.value; };
      el.querySelector('[data-a=big]').onclick = () => {
        this.running = false; this.sync();
        if (PL.openBench) PL.openBench({ title: o.title || circ.title, circuit: JSON.parse(JSON.stringify(circ)), brief: `<p>${o.hint || ''}</p><p class="cap">This is a copy: change it as much as you like. Press Simulate to run it.</p>` });
      };
      this.svg.addEventListener('pointerdown', e => this.down(e));
      window.addEventListener('pointerup', this._up = () => this.up());
      this.visible = true;
      if ('IntersectionObserver' in window) {
        this.io = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; });
        this.io.observe(el);
      }
      this.h = setInterval(() => this.tick(), 40);
      this.last = performance.now();
    }
    reset() {
      this.sim = new PL.Sim(this.circ);
      this.running = true; this.press = null;
      const rows = this.circ.comps.filter(c => c.type === 'cyl').map(c => ({ name: c.p.name, kind: 'cyl', c, v: [] }));
      this.hist = { t: [], rows, next: 0 };
      this.sync(); this.draw();
    }
    sync() { this.root.querySelector('[data-a=run]').textContent = this.running ? 'Pause' : 'Run'; }
    fit() {
      let b = [1e9, 1e9, -1e9, -1e9];
      for (const c of this.circ.comps) { const q = PL.compBox(c); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
      const pad = 18, w = b[2] - b[0] + 2 * pad, h = b[3] - b[1] + 2 * pad + 14;
      this.svg.setAttribute('viewBox', `${b[0] - pad} ${b[1] - pad - 14} ${w} ${h}`);
      const maxH = this.o.height || 420;
      this.svg.style.maxHeight = maxH + 'px';
      this.svg.style.aspectRatio = `${w} / ${h}`;
      // wide drawings get most of the width; the machine view becomes a narrow side panel
      if (w / h > 0.95) this.root.classList.add('widec');
    }
    world(e) {
      const pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(this.svg.getScreenCTM().inverse());
      return [q.x, q.y];
    }
    down(e) {
      const g = e.target.closest('[data-comp]'); if (!g) return;
      const c = this.circ.comps.find(k => k.id === g.dataset.comp), d = PL.DEFS[c.type];
      if (!d.press) return;
      e.preventDefault();
      const [wx, wy] = this.world(e), [lx] = PL.inv(c, wx, wy);
      d.press(c, this.sim.cs(c), lx, true, e.shiftKey);
      this.press = { c, t0: this.sim.t, up: null };
      if (!this.running) { this.running = true; this.sync(); }
      if (this.o.onPress) this.o.onPress(c);
    }
    up() { if (this.press && this.press.up == null) this.press.up = Math.max(this.sim.t, this.press.t0 + 0.25); }
    tick() {
      if (!this.root.isConnected) { clearInterval(this.h); window.removeEventListener('pointerup', this._up); if (this.io) this.io.disconnect(); return; }
      const now = performance.now(), real = Math.min(0.06, (now - this.last) / 1000);
      this.last = now;
      if (!this.visible) return;
      if (this.running) {
        const n = Math.max(1, Math.round(real * this.speed / PL.DT));
        for (let i = 0; i < n; i++) {
          this.sim.step(PL.DT);
          if (this.press && this.press.up != null && this.sim.t >= this.press.up) { PL.DEFS[this.press.c.type].press(this.press.c, this.sim.cs(this.press.c), 0, false); this.press = null; }
          if (this.canvas && this.sim.t >= this.hist.next) {
            this.hist.next = this.sim.t + 0.02; this.hist.t.push(this.sim.t);
            for (const r of this.hist.rows) { const s = this.sim.cs(r.c); r.v.push(s.x / s.L); }
            if (this.hist.t.length > 3000) { this.hist.t.splice(0, 500); for (const r of this.hist.rows) r.v.splice(0, 500); }
          }
        }
      }
      for (const c of this.circ.comps) { const s = this.sim.state[c.id]; if (s && s.pos != null) s.shown += (s.pos - s.shown) * Math.min(1, real * 20); }
      this.draw();
    }
    draw() {
      PL.render(this);
      this.root.querySelector('.t').textContent = `t = ${this.sim.t.toFixed(1)} s`;
      if (this.mach) {
        const pos = {};
        for (const c of this.circ.comps) if (c.type === 'cyl') { const s = this.sim.cs(c); pos[String.fromCharCode(64 + (parseInt(c.p.name) || 1))] = s.x / s.L; }
        this.mach.innerHTML = M[this.o.machine].draw(pos, this.mst);
      }
      if (this.canvas) PL.drawChart(this.canvas, this.hist);
      if (this.o.onTick) this.o.onTick(this);
    }
    pos(name) { const c = this.circ.comps.find(k => k.p && k.p.name === name); const s = this.sim.cs(c); return s.x / s.L; }
  }
  PL.Player = Player;
})();
