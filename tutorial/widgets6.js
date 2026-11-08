'use strict';
/* Widgets for module 6 (oil and electricity, choosing a drive): a hydraulic cylinder beside an air cylinder of the same
   bore, running, and a drive chooser over three real products. The numbers are the makers': Bosch Rexroth CDT3
   (RE 17049/07.17, pp. 2 and 6), Festo DSBC (catalogue 2012/09, p. 7), Festo EPCO-40-150-5P-ST-E (data sheet 1472505,
   2 Feb 2024). */
(function () {
  const W = PL.W, K = PL.wkit, esc = PL.esc;
  // Rexroth CDT3, piston and the smallest rod for each bore (p. 6); Festo DSBC forces at 6 bar (p. 7)
  PL.CDT3 = { 25: 12, 32: 14, 40: 18, 50: 22, 63: 28, 80: 36, 100: 45, 125: 56, 160: 70, 200: 90 };
  PL.DSBC = { 32: [483, 415], 40: [754, 633], 50: [1178, 990], 63: [1870, 1682], 80: [3016, 2721], 100: [4712, 4418] };
  PL.EPCO40 = { F: 650, v: 0.18, rep: 0.02 };

  W.hyd = function (el) {
    const bores = Object.keys(PL.CDT3).map(Number);
    el.innerHTML = K.head('Oil against air, the same bore') + `<div class="grid2"><div>
      <label class="sl"><span>Piston diameter</span><select data-b>${bores.map(b => `<option${b === 50 ? ' selected' : ''}>${b}</option>`).join('')}</select><output>mm</output></label>
      ${K.slider('p', 'Oil pressure', 10, 210, 10, 160, 'bar')}${K.slider('v', 'Piston speed', 0.02, 0.5, 0.02, 0.1, 'm/s')}
      <div class="out" data-out></div></div><div><svg viewBox="0 0 340 190" data-fig role="img" aria-label="A hydraulic and an air cylinder, running"></svg>
      <p class="cap">The upper cylinder runs on oil, the lower one on air at 6 bar: the arrows are their pushing forces, to one scale. Rexroth CDT3 (rods from its table) and Festo DSBC.</p></div></div>`;
    let D = 50, vals = { p: 160, v: 0.1 }, t0 = null, raf = 0;
    const upd = () => {
      // areas in mm², rounded to whole mm² (0.01 cm²) as Rexroth's table does, so the forces match it: 31.41 kN, not 31.42
      const d = PL.CDT3[D], cm2 = a => Math.round(a), p = vals.p / 10;       // N/mm²
      const A1 = cm2(Math.PI / 4 * D * D), A3 = cm2(Math.PI / 4 * (D * D - d * d));
      const F1 = p * A1, F3 = p * A3, Q = A1 * vals.v * 1000 * 60 / 1e6, P = vals.p * 1e5 * (A1 / 1e6) * vals.v;     // l/min, W
      const air = PL.DSBC[D];
      el.querySelector('[data-out]').innerHTML = `<div><span>Piston area A₁</span><span>${K.fmt(A1 / 100, 2)} cm²</span></div><div><span>Pushing force p · A₁</span><span>${K.fmt(F1 / 1000, 2)} kN</span></div>
        <div><span>Pulling force p · A₃ (rod ${d} mm)</span><span>${K.fmt(F3 / 1000, 2)} kN</span></div><div><span>Oil flow Q = A₁ · v</span><span>${K.fmt(Q, 1)} l/min</span></div>
        <div><span>Power P = p · Q</span><span>${K.fmt(P / 1000, 2)} kW</span></div><div><span>Air at 6 bar, the same bore</span><span>${air ? K.fmt(air[0]) + ' N (Festo DSBC)' : 'no DSBC of this bore'}</span></div>`;
      return { F1, air: air ? air[0] : 0 };
    };
    const draw = (x) => {
      const f = upd(), sc = 150 / Math.max(f.F1, 1), w = Math.max(8, f.F1 * sc), wa = Math.max(2, f.air * sc);
      el.querySelector('[data-fig]').innerHTML =
        `<rect class="kb" x="20" y="30" width="120" height="44"/><rect class="kf" x="${30 + x}" y="31" width="7" height="42"/><rect class="kb" x="${37 + x}" y="47" width="110" height="10"/>
        <rect x="21" y="31" width="${9 + x}" height="42" style="fill:var(--p-hi);opacity:.25"/>
        ${PL.S.arrow(150 + x, 52, 150 + x + w, 52, 'stroke:var(--p-hi);stroke-width:3', 9)}<text class="lbl" x="20" y="22">oil, ${vals.p} bar</text>
        <rect class="kb" x="20" y="120" width="120" height="44"/><rect class="kf" x="${30 + x}" y="121" width="7" height="42"/><rect class="kb" x="${37 + x}" y="137" width="110" height="10"/>
        <rect x="21" y="121" width="${9 + x}" height="42" style="fill:var(--sel);opacity:.18"/>
        ${PL.S.arrow(150 + x, 142, 150 + x + wa, 142, 'stroke:var(--sel);stroke-width:3', 9)}<text class="lbl" x="20" y="112">air, 6 bar</text>`;
    };
    const tick = ts => {
      raf = 0; if (!el.isConnected) return;
      if (t0 == null) t0 = ts;
      const ph = ((ts - t0) / 1000) * vals.v * 4, x = 40 * (0.5 - 0.5 * Math.cos(ph));
      draw(x); raf = requestAnimationFrame(tick);
    };
    el.querySelector('[data-b]').onchange = e => { D = +e.target.value; upd(); };
    K.bindSliders(el, { p: 'bar', v: 'm/s' }, v => { vals = v; upd(); });
    draw(0);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) raf = requestAnimationFrame(tick);
  };

  /* three products against a job: which one can do it, and why not the others */
  W.drivepick = function (el) {
    el.innerHTML = K.head('Which drive for this job?') + `<div class="grid2"><div>
      ${K.slider('F', 'Force needed', 100, 40000, 100, 500, 'N')}${K.slider('n', 'Positions it must stop at', 2, 10, 1, 2, '')}
      ${K.slider('e', 'Allowed position error', 0.01, 2, 0.01, 1, 'mm')}<p class="cap">Air cylinders stop only at their two end stops, so with more positions, or a small error, they drop out. The forces allow for 10 % of seal friction on the air cylinders.</p></div>
      <div data-out></div></div>`;
    K.bindSliders(el, { F: 'N', n: '', e: 'mm' }, v => {
      const air = Object.entries(PL.DSBC).find(([, f]) => f[0] * 0.9 >= v.F);
      const rows = [
        ['Festo DSBC air cylinder, 6 bar', v.n > 2 ? false : !!air, v.n > 2 ? 'stops only at its two end stops' : air ? `the ${air[0]} mm bore: ${air[1][0]} N, ${K.fmt(air[1][0] * 0.9)} N after friction` : 'even the 100 mm bore gives 4712 N, 4241 N after friction'],
        ['Festo EPCO-40 electric cylinder', v.F <= PL.EPCO40.F && v.e >= PL.EPCO40.rep, v.F > PL.EPCO40.F ? `feed force ${PL.EPCO40.F} N at most` : v.e < PL.EPCO40.rep ? `repeats to ±${PL.EPCO40.rep} mm` : `${PL.EPCO40.F} N, any position, ±${PL.EPCO40.rep} mm`],
        ['Rexroth CDT3 hydraulic, 160 bar', v.F <= Math.PI / 4 * 200 * 200 * 16, `the ${Object.keys(PL.CDT3).find(b => Math.PI / 4 * b * b * 16 >= v.F) || 200} mm bore: ${K.fmt(Math.PI / 4 * (+(Object.keys(PL.CDT3).find(b => Math.PI / 4 * b * b * 16 >= v.F) || 200)) ** 2 * 16 / 1000, 1)} kN; a pump and a tank to run`],
      ];
      el.querySelector('[data-out]').innerHTML = `<div class="out">${rows.map(([n, ok, why]) => `<div><span style="color:${ok ? 'var(--ok)' : 'var(--bad, #b3261e)'}">${ok ? '✓' : '✗'} ${esc(n)}</span><span>${esc(why)}</span></div>`).join('')}</div>`;
    });
  };
})();
