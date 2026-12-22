// The circuit solver behind the practice board. No drawing in here.
// Holes: "+5" and "-5" on the rails, "a5" to "j5" on the board. A part has two legs, a and b.
// Method: every joined strip is a node; the currents into each node must cancel; repeat until the LEDs agree.
const Sim = (() => {
  const LEDS = { red: { v: 2.0, hex: "#e2402f" }, yellow: { v: 2.1, hex: "#e0a800" }, green: { v: 2.2, hex: "#3f9a4c" } };
  const NVT = .0517, RS = 5, AT = .004255;            // each LED drops its v at 4.3 mA, and a little more as current rises
  const LEAK = 1e-9, METER = 1e7, AMMETER = 1;        // siemens, ohms, ohms
  const BATTERY = { fresh: { emf: 6, r: .8 }, tired: { emf: 5.2, r: 12 } };

  const net = h => h[0] === "+" ? "P" : h[0] === "-" ? "N" : ("abcde".includes(h[0]) ? "t" : "b") + h.slice(1);
  const works = p => !p.bad && !p.burnt;

  // Which strips do the wires join?
  function joined(parts) {
    const up = {};
    const find = n => { while (up[n] && up[n] !== n) n = up[n]; return n; };
    for (const p of parts) if (p.kind === "wire" && works(p)) { const a = find(net(p.a)), b = find(net(p.b)); if (a !== b) up[a] = b; }
    return h => find(h.length === 1 ? h : net(h));
  }

  function gauss(G, I) {
    const n = I.length;
    for (let c = 0; c < n; c++) {
      let m = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[m][c])) m = r;
      [G[c], G[m]] = [G[m], G[c]]; [I[c], I[m]] = [I[m], I[c]];
      for (let r = c + 1; r < n; r++) {
        const f = G[r][c] / G[c][c];
        if (f) { for (let k = c; k < n; k++) G[r][k] -= f * G[c][k]; I[r] -= f * I[c]; }
      }
    }
    for (let c = n - 1; c >= 0; c--) { for (let k = c + 1; k < n; k++) I[c] -= G[c][k] * I[k]; I[c] /= G[c][c]; }
    return I;
  }

  // One moment. c: { parts, on, battery, probes: [red, black] }. mem keeps capacitor voltages and LED guesses. dt in seconds.
  function solve(c, mem = {}, dt = 1e-4, probe = null) {
    mem.cap ??= {}; mem.led ??= {};
    const root = joined(c.parts), idx = new Map(), ground = root(probe ? c.probes[1] : "N");
    const node = n => n === ground ? -1 : (idx.has(n) || idx.set(n, idx.size), idx.get(n));
    const bat = BATTERY[c.battery || "fresh"], live = c.on && !probe, short = live && root("P") === root("N");
    const fixed = [], leds = [], caps = [], inner = new Set();
    const add = (a, b, g, i = 0) => fixed.push([a, b, g, i]);  // conductance g from a to b, and a source pushing i into a
    if (live && !short) add(node(root("P")), node(root("N")), 1 / bat.r, bat.emf / bat.r);
    if (probe) add(node(root(c.probes[0])), -1, 1e-4, .4e-4);
    else if (c.probes?.[0] && c.probes[1]) add(node(root(c.probes[0])), node(root(c.probes[1])), 1 / METER);
    for (const p of c.parts) {
      if (!works(p) || p.kind === "wire") continue;
      const a = node(root(p.a)), b = node(root(p.b));
      if (p.kind === "res") add(a, b, 1 / p.value);
      if (p.kind === "amm") add(a, b, 1 / AMMETER);
      if (p.kind === "cap" && !probe) { const g = p.value * 1e-6 / dt, v = mem.cap[p.id] || 0; add(a, b, g, g * v); caps.push([p, a, b]); }
      if (p.kind === "led") { const m = node("in" + p.id); inner.add(m); add(m, b, 1 / RS); leds.push({ p, a, m, is: AT / Math.exp((LEDS[p.color].v - AT * RS) / NVT), v: mem.led[p.id] ?? 0 }); }
    }
    const n = idx.size;
    let x = [], ok = false;
    const at = i => i < 0 ? 0 : x[i];
    for (let round = 0; round < 300 && !ok; round++) {
      const G = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = inner.has(i) ? 0 : LEAK; return r; }), I = new Array(n).fill(0);
      const stamp = (a, b, g, i) => { if (a >= 0) { G[a][a] += g; I[a] += i; } if (b >= 0) { G[b][b] += g; I[b] -= i; } if (a >= 0 && b >= 0) { G[a][b] -= g; G[b][a] -= g; } };
      fixed.forEach(f => stamp(...f));
      for (const d of leds) { const e = d.is * Math.exp(d.v / NVT), g = e / NVT + 1e-12, i = e - d.is; stamp(d.a, d.m, g, g * d.v - i); }
      x = gauss(G, I);
      ok = true;
      for (const d of leds) {
        let v = at(d.a) - at(d.m);
        const crit = NVT * Math.log(NVT / (Math.SQRT2 * d.is));
        if (Math.abs(v - d.v) > 1e-7) ok = false;
        // An exponential runs away if you jump straight to the new guess, so climb it in steps.
        if (v > crit && Math.abs(v - d.v) > 2 * NVT) v = d.v > 0 ? (1 + (v - d.v) / NVT > 0 ? d.v + NVT * Math.log(1 + (v - d.v) / NVT) : crit) : NVT * Math.log(v / NVT);
        d.v = v;
      }
    }
    const volts = h => { const r = root(h); return r === ground ? 0 : idx.has(r) ? x[idx.get(r)] : 0; };
    const amps = {};
    for (const p of c.parts) if (p.kind === "res" && works(p)) amps[p.id] = (volts(p.a) - volts(p.b)) / p.value; else if (p.kind === "amm" && works(p)) amps[p.id] = (volts(p.a) - volts(p.b)) / AMMETER;
    for (const d of leds) { mem.led[d.p.id] = d.v; amps[d.p.id] = (at(d.m) - volts(d.p.b)) / RS; }
    for (const [p, a, b] of caps) { const v = at(a) - at(b); amps[p.id] = p.value * 1e-6 / dt * (v - (mem.cap[p.id] || 0)); mem.cap[p.id] = v; }
    return { volts, amps, ok, short, root, drain: short ? bat.emf / bat.r : live ? (bat.emf - volts("+1") + volts("-1")) / bat.r : 0 };
  }

  // The ohmmeter: battery off, a gentle 0.4 V, too weak to light an LED.
  function ohms(c) {
    const root = joined(c.parts);
    if (root(c.probes[0]) === root(c.probes[1])) return 0;
    const v = solve({ ...c, on: false }, {}, 1, true).volts(c.probes[0]), r = v / ((.4 - v) * 1e-4);
    return r > 2e7 || r < 0 ? Infinity : r;
  }
  return { LEDS, LED: { NVT, RS, AT }, BATTERY, net, joined, solve, ohms, works };
})();
if (typeof module !== "undefined") module.exports = Sim;
