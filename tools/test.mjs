// Checks the solver against circuits worked out by hand, the course, and how progress is merged and carried over.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), Sim = require("../js/sim.js"), { list, stages, place } = require("../js/lessons.js"), { merge, convert } = require("../js/store.js");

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

// What session 3 finds: a battery loses volts in step with its current, and what it hides follows from two readings
const across = (battery, value) => { const r = res("+3", "-3", value), s = Sim.solve({ on: true, battery, parts: [r] }); return [s.volts("+1") - s.volts("-1"), s.amps[r.id]]; };
near("a tired battery at work", across("tired", 100)[0], 5.2 * 100 / 112, .001);
near("what it hides", (5.2 - across("tired", 100)[0]) / across("tired", 100)[1], 12, .01);
near("heat in 47 ohms", across("fresh", 47)[0] * across("fresh", 47)[1], (6 / 47.8) ** 2 * 47, .001);

const drawn = require("../js/session3.js").schematic;
assert.ok(drawn({ on: true }).includes("100 Ω") && drawn({ on: true, ohms: "a lamp" }).includes("a lamp") && drawn({ wire: true }).includes("M340 60V270"), "the drawing shows what's connected to the battery");

// The course
assert.deepEqual(stages.map(s => s[4].length), [6, 4, 4, 4]);
assert.deepEqual([1, 6, 7, 18].map(n => place(n).call), ["session 1", "session 6", "build 1", "build 12"]);
list.forEach((l, i) => {
  assert.equal(l.title, place(i + 1).title, "the course page and the session use one title");
  assert.ok(l.about && l.keep && l.idea.length === 2 && l.pages.every(p => p.left && p.right), l.title);
  assert.ok(l.pages[0].right.includes('class="kit"'), `${l.title}: opens with what to put on the table`);
  assert.ok(l.pages[l.bench[0]].right.includes("At the bench"), `${l.title}: bench points at the real build`);
  assert.ok(l.pages.at(-1).right.includes(l.keep), `${l.title}: ends with the sentence worth keeping`);
  assert.ok(l.pages.at(-1).right.includes('id="own"'), `${l.title}: has room for the readings at its end`);
  assert.ok(l.readings.length && l.readings.every(([name, url, kind]) => name && kind && new URL(url).protocol === "https:"), `${l.title}: has something to read after it`);
});

// The quizzes: three steps for every session, each question with its facts, a way back from every wrong answer, and one for pen and paper
const Questions = require("../js/questions.js"), Quizzes = require("../js/quizzes.js");
assert.equal(Questions.sessions.length, list.length, "every session has its quizzes");
for (let n = 3; n <= list.length; n += 3) assert.ok(Questions.tests[n], `a quiz on everything up to session ${n}`);
Quizzes.list.forEach(({ key, steps }) => {
  assert.equal(steps.length, 3, key);
  steps.flat().forEach(q => {
    assert.ok(q.show && q.ask && q.text, `${key}: ${q.ask}`);
    if (q.kind === "aloud") return assert.ok(q.again, q.ask);
    if (q.kind === "spot") return assert.ok(q.show.includes(`data-s="${q.right}"`) && [...q.show.matchAll(/data-s="(\w+)"/g)].every(([, k]) => k === q.right || q.miss[k]), q.ask);
    assert.ok(q.others.length >= 2 && q.others.every(o => o[0] && o[1].includes("?")), `${q.ask} asks back after each wrong answer`);
    assert.equal(new Set([q.right, ...q.others.map(o => o[0])]).size, q.others.length + 1, q.ask);
  });
  assert.ok(steps[1].some(q => q.paper), `${key}: try has a question for pen and paper`);
  assert.ok(steps[2].some(q => q.kind === "aloud"), `${key}: explain has something to say aloud`);
});
let taking = Quizzes.answer(Quizzes.answer(Quizzes.start([0, 0]), false), true);
assert.deepEqual(taking, { left: [0], again: [0], clean: false }, "a missed question returns at the end");
assert.deepEqual(Quizzes.answer(taking, true).left, []);

// Two devices: the earliest finish, every day, each tick's latest state and the latest place and board survive, whichever way round they meet
const pad = { finished: { 1: "2027-01-12" }, built: {}, days: { "2027-01-11": [1], "2027-01-12": [1] }, place: { lesson: 2, page: 3, memory: {}, at: 20 }, owned: { meter: { on: true, at: 5 }, res: { on: false, at: 9 } }, bench: { parts: [1], battery: "fresh", at: 8 }, beaten: { "lesson-1.1": "2027-01-12" }, perfect: {} };
const phone = { finished: { 1: "2027-01-13" }, built: { 1: "2027-01-13" }, days: { "2027-01-12": [2] }, place: { lesson: 1, page: 1, memory: {}, at: 10 }, owned: { res: { on: true, at: 7 }, leds: { on: true, at: 6 } }, bench: { parts: [2], battery: "tired", at: 9 }, beaten: { "lesson-1.1": "2027-01-13", "lesson-1.2": "2027-01-13" }, perfect: { "lesson-1.1": "2027-01-13" } };
const both = { finished: { 1: "2027-01-12" }, built: { 1: "2027-01-13" }, days: { "2027-01-11": [1], "2027-01-12": [1, 2] }, place: pad.place, owned: { meter: { on: true, at: 5 }, res: { on: false, at: 9 }, leds: { on: true, at: 6 } }, bench: phone.bench, beaten: { "lesson-1.1": "2027-01-12", "lesson-1.2": "2027-01-13" }, perfect: { "lesson-1.1": "2027-01-13" } };
assert.deepEqual(merge(pad, phone), both);
assert.deepEqual(merge(phone, pad), both);
assert.deepEqual(merge(null, pad), pad);

// Progress from 0.1: finished, halfway, and only looked at
assert.deepEqual(convert({ v: 2, at: -1, guess: 0, step: 0, have: ["paper"] }).finished, { 1: "2026-12-22" });
assert.equal(convert({ v: 2, at: 6, guess: 0, step: -1 }).place.page, 7);
assert.equal(convert({ at: 6, guess: 0, step: 2 }).place.page, 8);
assert.deepEqual(convert({ v: 2, at: -1, guess: null, step: -1 }).finished, {});

const version = readFileSync(new URL("../js/app.js", import.meta.url), "utf8").match(/VERSION = "(.+?)"/)[1];
assert.equal(readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8").match(/^## (\S+)/m)[1], version, "the release notes start with this version");
for (const [, v] of readFileSync(new URL("../index.html", import.meta.url), "utf8").matchAll(/\?v=([\d.]+)/g)) assert.equal(v, version, "index.html loads this version");
console.log(`${list.length} sessions, ${list.reduce((n, l) => n + l.pages.length, 0)} pages, ${Quizzes.list.flatMap(s => s.steps.flat()).length} quiz questions, all good`);
