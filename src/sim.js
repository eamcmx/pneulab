'use strict';
/* PneuLab simulation engine.
   The circuit is reduced to a lumped pneumatic network:
   - every set of ports joined by lines is one node ("net") with a volume,
   - atmosphere and pressure sources are fixed-pressure nodes,
   - component internals add conductances between nodes (valves, throttles, check valves...),
   - cylinders add chamber volume and the air displaced by the moving piston.
   Each time step solves V·dp/dt = Σ g·Δp − (p+1)·dV/dt implicitly (Gauss-Seidel),
   then moves the pistons with the new pressures. */
(function () {
  const DT = 0.0005;          // physics step [s]
  const ITER = 8;

  class Sim {
    constructor(circ) {
      this.circ = circ;
      this.t = 0;
      this.state = {};
      this.cyls = {};
      this.build();
    }
    key(cid, pid) { return cid + ':' + pid; }

    build() {
      const C = this.circ, parent = {}, find = k => { while (parent[k] !== k) { parent[k] = parent[parent[k]]; k = parent[k]; } return k; };
      const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
      const portsOf = {};
      for (const c of C.comps) {
        portsOf[c.id] = PL.ports(c);
        for (const p of portsOf[c.id]) parent[this.key(c.id, p.id)] = this.key(c.id, p.id);
      }
      const tubeCount = {};
      for (const t of C.tubes) {
        const a = this.key(t.a.c, t.a.p), b = this.key(t.b.c, t.b.p);
        if (parent[a] === undefined || parent[b] === undefined) continue;
        union(a, b);
        tubeCount[a] = (tubeCount[a] || 0) + 1; tubeCount[b] = (tubeCount[b] || 0) + 1;
      }
      const idx = {}; let n = 0;
      this.netOf = {};
      const nPorts = [], nTubes = [];
      for (const k in parent) {
        const r = find(k);
        if (idx[r] === undefined) { idx[r] = n++; nPorts.push(0); nTubes.push(0); }
        this.netOf[k] = idx[r];
        nPorts[idx[r]]++; nTubes[idx[r]] += tubeCount[k] || 0;
      }
      this.N = n;
      this.vbase = new Float64Array(n);
      this.open = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        this.vbase[i] = 0.001 * nPorts[i] + 0.0015 * nTubes[i];   // ports and tubing [L]
        this.open[i] = nPorts[i] === 1 && nTubes[i] === 0 ? 1 : 0;   // nothing attached: open to air
      }
      this.junctionOnly = new Uint8Array(n);
      this.fixedVals = [0];      // node N = atmosphere
      this.ATM = n;
      this.p = new Float64Array(n + 64);
      this.vdyn = new Float64Array(n);
      this.qm = new Float64Array(n);
      this.portsOf = portsOf;
      for (const c of C.comps) { const d = PL.DEFS[c.type]; if (d.init) d.init(c, this); }
      this.syncFixed();
    }
    // --- API used by component models ----------------------------------------------------
    cs(c) { return this.state[c.id] || (this.state[c.id] = {}); }
    n(c, pid) { const v = this.netOf[this.key(c.id, pid)]; return v === undefined ? this.ATM : v; }
    fixed(p) { this.fixedVals.push(p); this.syncFixed(); return this.N + this.fixedVals.length - 1; }
    setFixed(i, p) { this.fixedVals[i - this.N] = p; this.p[i] = p; }
    syncFixed() { for (let i = 0; i < this.fixedVals.length; i++) this.p[this.N + i] = this.fixedVals[i]; }
    addVol(net, v) { if (net < this.N) this.vbase[net] += v; }
    cam(name, at, dir) {
      const s = this.cyls[name];
      if (!s) return false;
      const pos = s.x / s.L * 100, tol = Math.max(0.5, 200 / (s.L * 1000));   // ±2 mm
      if (Math.abs(pos - at) > tol) return false;
      if (dir === '+') return s.v > 1e-4;
      if (dir === '-') return s.v < -1e-4;
      return true;
    }
    pressureAt(cid, pid) { const v = this.netOf[this.key(cid, pid)]; return v === undefined ? 0 : this.p[v]; }
    isOpen(cid, pid) { const v = this.netOf[this.key(cid, pid)]; return v !== undefined && this.open[v] === 1; }

    // --- one physics step -----------------------------------------------------------------
    step(dt = DT) {
      const C = this.circ, N = this.N, p = this.p;
      const comps = C.comps;
      for (const c of comps) { const d = PL.DEFS[c.type]; if (d.step) d.step(c, this, dt); }
      this.vdyn.fill(0); this.qm.fill(0);
      for (const c of comps) { const d = PL.DEFS[c.type]; if (d.dyn) d.dyn(c, this); }
      // collect conductances
      const ea = [], eb = [], eg = [], eo = [], ec = [];
      const E = {
        add(a, b, g) { if (g > 0 && a !== b) { ea.push(a); eb.push(b); eg.push(g); eo.push(0); ec.push(0); } },
        one(a, b, g, crack = 0.02) { if (g > 0 && a !== b) { ea.push(a); eb.push(b); eg.push(g); eo.push(1); ec.push(crack); } },
      };
      for (let i = 0; i < N; i++) if (this.open[i]) E.add(i, this.ATM, PL.gOpen);
      for (const c of comps) { const d = PL.DEFS[c.type]; if (d.edges) d.edges(c, this, E); }
      // adjacency
      const adj = this.adj || (this.adj = []);
      for (let i = 0; i < N; i++) (adj[i] || (adj[i] = [])).length = 0;
      for (let k = 0; k < ea.length; k++) { if (ea[k] < N) adj[ea[k]].push(k); if (eb[k] < N) adj[eb[k]].push(k); }
      // implicit pressure update
      const p0 = this.p0 || (this.p0 = new Float64Array(p.length));
      p0.set(p);
      const cap = new Float64Array(N);
      for (let i = 0; i < N; i++) cap[i] = (this.vbase[i] + this.vdyn[i]) / dt;
      for (let it = 0; it < ITER; it++) {
        for (let i = 0; i < N; i++) {
          let num = cap[i] * p0[i] - this.qm[i], den = cap[i];
          const L = adj[i];
          for (let j = 0; j < L.length; j++) {
            const k = L[j], o = ea[k] === i ? eb[k] : ea[k];
            if (eo[k]) {      // check valve: conducts only from ea to eb
              const from = ea[k], to = eb[k];
              if (!(p[from] > p[to] + ec[k])) continue;
            }
            num += eg[k] * p[o]; den += eg[k];
          }
          let v = num / den;
          if (v < -0.95) v = -0.95;
          p[i] = v;
        }
      }
      for (const c of comps) { const d = PL.DEFS[c.type]; if (d.after) d.after(c, this, dt); }
      this.t += dt;
    }
    // advance by `span` seconds of simulated time
    run(span) {
      const n = Math.max(1, Math.round(span / DT));
      for (let i = 0; i < n; i++) this.step(DT);
    }
  }
  PL.Sim = Sim;
  PL.DT = DT;
})();
