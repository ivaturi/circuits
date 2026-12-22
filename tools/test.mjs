// Checks the solver against circuits worked out by hand.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const Sim = createRequire(import.meta.url)("../sim.js");

let id = 0;
const wire = (a, b) => ({ id: ++id, kind: "wire", a, b }), res = (a, b, value) => ({ id: ++id, kind: "res", a, b, value });
const led = (a, b, color = "red") => ({ id: ++id, kind: "led", a, b, color }), cap = (a, b, value) => ({ id: ++id, kind: "cap", a, b, value });
const near = (name, got, want, by) => { assert.ok(Math.abs(got - want) <= by, `${name}: ${got}, expected ${want}`); console.log("ok", name); };

const A = led("e8", "e9"), B = led("d9", "d10"), loop = { on: true, parts: [wire("+3", "a3"), res("c3", "c8", 470), A, B, wire("a10", "-10")] };
const s = Sim.solve(loop);
near("two LEDs, mA", s.amps[A.id] * 1000, 2 / 470 * 1000, .03);
near("the same current in both", s.amps[A.id], s.amps[B.id], 1e-8);
near("three shares make 6 V", (s.volts("a3") - s.volts("a8")) + (s.volts("a8") - s.volts("a9")) + (s.volts("a9") - s.volts("a10")), 6, .01);

const one = led("e8", "e9");
near("one LED, mA", Sim.solve({ on: true, parts: [wire("+3", "a3"), res("c3", "c8", 470), one, wire("a9", "-9")] }).amps[one.id] * 1000, 8.5, .15);
const back = led("e9", "e8");
near("a reversed LED blocks", Sim.solve({ on: true, parts: [wire("+3", "a3"), res("c3", "c8", 470), back, wire("a9", "-9")] }).amps[back.id], 0, 1e-9);
near("a divider", Sim.solve({ on: true, parts: [res("+3", "a3", 1000), res("b3", "-3", 1000)] }).volts("c3"), 3, .01);
near("ohms in series", Sim.ohms({ parts: [res("a1", "a5", 470), res("b5", "b9", 1000)], probes: ["c1", "c9"] }), 1470, 1);
assert.equal(Sim.ohms({ parts: [], probes: ["a1", "a5"] }), Infinity);
assert.ok(Sim.solve({ on: true, parts: [wire("+2", "-2")] }).short);

// 470 µF through 100 kΩ, with the voltmeter's own 10 MΩ alongside.
const C = cap("b3", "-3", 470), drain = { on: true, probes: ["c3", "-1"], parts: [wire("+3", "a3"), C, res("d3", "d8", 1e5), wire("a8", "-8")] }, mem = {};
for (let i = 0; i < 400; i++) Sim.solve(drain, mem, .02);
drain.on = false;
const half = mem.cap[C.id] / 2;
let t = 0;
while (mem.cap[C.id] > half) { Sim.solve(drain, mem, .02); t += .02; }
near("half its voltage, seconds", t, 470e-6 * Math.LN2 / (1 / 1e5 + 1 / 1e7), .1);
