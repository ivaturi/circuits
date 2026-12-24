// Session 2: double the resistor. The current halves, the LED's voltage hardly moves, and your eye tells its own story.
const Session2 = (() => {
const { tap, pick, prep, bench, breadboard, draw } = typeof Kit !== "undefined" ? Kit : require("./kit.js");
const Solver = typeof Sim !== "undefined" ? Sim : require("./sim.js");

// One LED and one resistor on the 6 V battery, from the same solver as the practice board.
function loop(ohms) {
  const { amps, volts } = Solver.solve({ on: true, parts: [{ id: 1, kind: "wire", a: "+3", b: "a3" }, { id: 2, kind: "res", a: "c3", b: "c8", value: ohms }, { id: 3, kind: "led", a: "d8", b: "d9", color: "red" }, { id: 4, kind: "wire", a: "a9", b: "-9" }] });
  return { mA: amps[3] * 1000, res: volts("a3") - volts("a8"), led: volts("a8") - volts("a9") };
}
// An LED straight across a supply of v volts, in mA: the solver's own red LED, found by halving.
const { AT, NVT, RS } = Solver.LED;
function ledFlow(v) {
  let lo = 1e-12, hi = .2;
  for (let i = 0; i < 60; i++) { const i2 = Math.sqrt(lo * hi); if (Solver.LEDS.red.v + NVT * Math.log(i2 / AT) + RS * (i2 - AT) < v) lo = i2; else hi = i2; }
  return lo * 1000;
}
const one = x => x.toFixed(1), two = x => x.toFixed(2);

// ---- The schematic: battery, one or two 470 Ω resistors in line, one LED. ----
function schematic(o) {
  const g = Math.min(1, (o.mA || 0) / 10), seen = o.seen || {}, box = x => `<rect x="${x}" y="36" width="80" height="28" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><text x="${x + 40}" y="90" text-anchor="middle">470 Ω</text>`;
  const spot = (id, x, y, w, h, name) => o.tap ? `<g role="button" tabindex="0" data-p="${id}" aria-label="measure ${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="var(--accent)" fill-opacity="${seen[id] ? 0 : .08}" stroke="var(--accent)" stroke-opacity="${seen[id] ? .25 : .7}" stroke-dasharray="3 5"/></g>` : "";
  const v = (id, x, y, a) => seen[id] ? `<text class="big" x="${x}" y="${y}" text-anchor="${a}">${seen[id]}</text>` : "";
  return `<svg viewBox="0 0 460 330" role="${o.tap ? "group" : "img"}" aria-label="A battery, ${o.double ? "two resistors" : "a resistor"} and one LED in one loop">
    <path d="M70 150V50H390V280H70V180" stroke="var(--ink)" stroke-width="2"/><path d="M46 150H94M57 180H83" stroke="var(--ink)" stroke-width="2.6"/><rect x="66" y="152" width="8" height="26" fill="var(--paper)"/><text x="100" y="146">+</text><text x="100" y="172">6 V</text>
    ${o.double ? box(130) + box(250) : box(190)}
    <circle cx="390" cy="165" r="36" fill="var(--glow)" opacity="${o.mA ? .1 + g * .45 : 0}"/><path d="M374 151H406L390 179Z" fill="${o.mA ? "var(--lit)" : "var(--paper)"}" stroke="var(--ink)" stroke-width="2"/><path d="M374 179H406" stroke="var(--ink)" stroke-width="2.6"/><text x="344" y="171" text-anchor="end">LED</text>
    ${spot("res", 116, 24, 228, 74, "the voltage across the resistance")}${spot("led", 300, 132, 136, 66, "the voltage across the LED")}${spot("mA", 190, 254, 80, 52, "the current")}${o.tap ? `<circle cx="230" cy="280" r="9" fill="${seen.mA ? "var(--accent)" : "var(--paper)"}" stroke="var(--accent)" stroke-width="2" pointer-events="none"/>` : ""}
    ${v("res", 230, 18, "middle")}${v("led", 290, 146, "end")}${v("mA", 230, 326, "middle")}</svg>`;
}

// ---- A graph of current against push. line is the curve so far, at is where you are now. ----
function graph(o) {
  const X = v => 52 + v / o.volts * 380, Y = i => 268 - i / o.mA * 236, path = pts => pts.map(([v, i], k) => `${k ? "L" : "M"}${X(v).toFixed(1)} ${Y(i).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 460 320" role="img" aria-label="${o.label || `Current against push, at ${two(o.at[0])} volts and ${one(o.at[1])} milliamps`}">
    ${o.ys.map(i => `<path d="M52 ${Y(i)}H432" stroke="var(--rule)"/><text x="44" y="${Y(i) + 5}" text-anchor="end" style="font-size:14px">${i}</text>`).join("")}${o.xs.map(v => `<text x="${X(v)}" y="290" text-anchor="middle" style="font-size:14px">${v}</text>`).join("")}
    <text x="52" y="20" style="font-size:14px">mA</text><text x="432" y="312" text-anchor="end" style="font-size:14px">volts across it</text>
    ${o.lines.map(l => `<path d="${path(l.pts)}" stroke="${l.color || "var(--accent)"}" stroke-width="2.5"/>${l.name ? `<text x="${X(l.pts.at(-1)[0]) - 8}" y="${Y(l.pts.at(-1)[1]) - 10}" text-anchor="end" style="font-size:14px">${l.name}</text>` : ""}`).join("")}
    ${o.at ? `<circle cx="${X(o.at[0])}" cy="${Y(o.at[1])}" r="7" fill="var(--accent)"/>` : ""}</svg>`;
}

// ---- At the bench ----
const STEPS = [
  ["Switch the battery box off. Push its red wire into the + rail and its black wire into the − rail.", "Off first, every time you change something."],
  ["Run a wire from the + rail to column 7.", "It starts in the middle of the board, to leave room for a second resistor."],
  ["Push a 470 Ω resistor into columns 7 and 12.", "Yellow, violet, brown, or yellow, violet, black, black."],
  ["Push in the LED: long leg in column 12, short leg in column 13.", "The long leg goes towards the +."],
  ["Run a wire from column 13 to the − rail, and switch on.", "Measure the volts across the resistor and across the LED, and write both down. The next page asks for them."],
  ["Switch off. Move the red wire from column 7 to column 2, and push a second 470 Ω resistor into columns 2 and 7.", "The current now goes through both, one after the other. That makes 940 Ω."],
  ["Switch on, and look at the LED before you measure.", "Then measure across both resistors together, column 2 to column 12, and across the LED again."]
];
function board(step) {
  const twice = step >= 5, lit = step === 4 ? 1 : step === 6 ? .6 : 0;
  return breadboard(`The breadboard after step ${step + 1}`, [[], [7], [7, 12], [7, 12, 13], [7, 12, 13], [2, 7, 12, 13], [2, 7, 12, 13]][step],
    (step >= 1 ? draw.plus(twice ? 2 : 7) : "") + (step >= 2 ? draw.res(7, 12) : "") + (step >= 3 ? draw.led(12, 4, "", lit) : "") + (step >= 4 ? draw.minus(13) : "") + (twice ? draw.res(2, 7) : ""));
}

const KIT = [
  ["meter", "a multimeter", "it must measure DC volts"], ["board", "a breadboard", "830 points is the usual size"], ["wires", "2 jumper wires", "for the breadboard"],
  ["box", "a battery box for 4 AA, with a switch", "its two wires need bare ends"], ["cells", "4 AA batteries", "fresh ones, 1.5 V each"],
  ["set", "a set of resistors", "or two of 470 Ω and one of 390 Ω"], ["leds", "a red LED", "one of the two from session 1"], ["paper", "pen and paper", "for the working"]
];
const GUESS = ["about half as bright", "dimmer, but more than half", "just as bright"];

const pages = [
  prep(KIT, "Leave them unticked. You'll build it on the practice board, and the real one will wait for you on the home page."),

  { left: `<div class="pic">${schematic({ double: false })}</div>`,
    right: `<h1>Double the resistor. Will the LED look half as bright?</h1><p class="soft">Now there's one 470 Ω resistor. You'll add a second one right after it, so the current has to get through both.</p>
      <div class="choices part">${GUESS.map((g, i) => `<button data-g="${i}">${g}</button>`).join("")}</div><p class="found" aria-live="polite"></p>`,
    wire({ $, all, memory, ready, keep }) {
      const mark = () => { all("[data-g]").forEach(b => b.className = memory.guess == null ? "" : Number(b.dataset.g) === memory.guess ? "right" : "out"); if (memory.guess != null) { $(".found").textContent = "Hold on to it. First the meter's answer, then your eye's."; ready(); } };
      all("[data-g]").forEach(b => b.onclick = () => { memory.guess = Number(b.dataset.g); keep(); mark(); });
      mark();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2 id="say">Measure it with one resistor. Tap all three places.</h2><table class="part"><thead><tr><th></th><th>470 Ω</th><th>940 Ω</th></tr></thead><tbody>${[["mA", "current"], ["res", "across the resistance"], ["led", "across the LED"]].map(([k, t]) => `<tr><td class="soft">${t}</td><td data-c="${k}0"></td><td data-c="${k}1"></td></tr>`).join("")}</tbody></table>
      <button class="do" id="add" hidden>add the second resistor</button><div class="part" id="q" hidden></div>`,
    wire({ $, all, ready }) {
      const at = [loop(470), loop(940)], seen = [{}, {}], text = (k, d) => k === "mA" ? one(at[d].mA) + " mA" : two(at[d][k]) + " V";
      let d = 0;
      const show = () => { $(".pic").innerHTML = schematic({ double: d, mA: at[d].mA, tap: true, seen: seen[d] }); tap({ $, all }, "p", k => {
        seen[d][k] = text(k, d); $(`[data-c="${k}${d}"]`).textContent = seen[d][k]; show();
        if (Object.keys(seen[d]).length < 3) return;
        if (!d) { $("#add").hidden = false; return; }
        if (!$("#q").hidden) return;
        $("#q").hidden = false;
        pick($("#q"), { ask: "Compare the two columns. What halved?", right: "only the current", text: "Twice the resistance let half the current through. Yet both voltages are almost where they were.",
          others: [["the LED's voltage", `Is ${text("led", 1)} half of ${text("led", 0)}?`], ["everything", "Look at the two voltages again. Did they halve?"]] }, ready);
      }); };
      $("#add").onclick = () => { d = 1; $("#add").hidden = true; $("#say").textContent = "Now with both. Say each number before you tap."; show(); };
      show();
    } },

  { left: `<div class="lamps"><i></i><i></i></div>`,
    right: `<h2>Now your eye. Turn the right one down until it looks half as bright as the left.</h2><p class="soft">There's no right answer. Trust what you see.</p>
      <label class="part">the light on the right<input id="dim" type="range" min="2" max="100" value="100" aria-label="the light on the right"></label><button class="do" id="set">that's half</button><p class="found" aria-live="polite"></p><button class="link" id="half" hidden>show me half the light</button>`,
    wire({ $, all, memory, ready, keep }) {
      // Screens don't show light in step with their numbers, so convert the share of light into a colour value.
      const shade = f => { const c = x => Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)); return `rgb(${c(f)},${c(f * .06)},${c(f * .035)})`; };
      const [a, b] = all(".lamps i"), put = f => { b.style.background = shade(f); };
      const tell = () => {
        const n = memory.half;
        $(".found").textContent = `The right one now gives about ${n}% of the light. ` + (n < 42 ? "So half the light doesn't look half as bright. Your eye squeezes big differences, which is how it copes with both noon and moonlight." : n <= 58 ? "You split the light itself almost evenly. Most people go lower, because the eye squeezes big differences." : "Most people go much lower, because the eye squeezes big differences. Try again, comparing only the two discs.")
          + " An LED's light follows its current closely, so half the current gives about half the light. To you it looks dimmer, but not by half.";
        $("#half").hidden = false; ready();
      };
      a.style.background = shade(1); put(1);
      $("#dim").oninput = e => put(e.target.value / 100);
      $("#set").onclick = () => { memory.half = Number($("#dim").value); keep(); tell(); };
      $("#half").onclick = () => { $("#dim").value = 50; put(.5); };
      if (memory.half) { $("#dim").value = memory.half; put(memory.half / 100); tell(); }
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>Take the LED away. How does a resistor answer to a push?</h2><p class="soft">Only the resistor is across the supply now. Turn the push up and watch the current.</p>
      <label class="part">push<output id="v-out"></output><input id="v" type="range" min="0" max="9" step="0.1" value="0"></label><p class="soft" id="now" aria-live="polite"></p><div class="part" id="q" hidden></div>`,
    wire({ $, ready }) {
      let most = 0, both = false;
      const show = () => {
        const v = Number($("#v").value), i = v / 470 * 1000; most = Math.max(most, v);
        $("#v-out").textContent = one(v) + " V"; $("#now").textContent = v ? `${one(v)} V drives ${one(i)} mA.` : "No push, no current.";
        $(".pic").innerHTML = graph({ volts: 9.5, mA: 21, xs: [0, 3, 6, 9], ys: [0, 5, 10, 15, 20], at: [v, i], lines: [{ pts: [[0, 0], [most, most / 470 * 1000]], name: both ? "470 Ω" : "" }, ...(both ? [{ pts: [[0, 0], [9, 9 / 940 * 1000]], name: "940 Ω", color: "var(--faint)" }] : [])] });
        if (most >= 6 && $("#q").hidden) { $("#q").hidden = false; pick($("#q"), { ask: "Go from 3 V to 6 V. What does the current do?", right: "it doubles", text: "Twice the push, twice the current. Divide the volts by the amps anywhere on the line and you get the same number: 470. The lower line is 940 Ω.",
          others: [["it goes up a little", "Read it at 3 V, then at 6 V. How many times bigger is it?"], ["it goes up by 3 mA", "The push went up by 3 V. Read the current at both ends. How much did that go up?"]] }, () => { both = true; show(); ready(); }); }
      };
      $("#v").oninput = show; show();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>Now only the LED, with no resistor. Will it make a straight line too?</h2><p class="soft">Say your guess, then turn the push up slowly.</p>
      <label class="part">push<output id="v-out"></output><input id="v" type="range" min="0" max="2.2" step="0.01" value="0"></label><p class="soft" id="now" aria-live="polite"></p><div class="part" id="q" hidden></div>`,
    wire({ $, ready }) {
      let most = 0;
      const show = () => {
        const v = Number($("#v").value), i = v ? ledFlow(v) : 0; most = Math.max(most, v);
        const pts = Array.from({ length: 121 }, (_, k) => most * k / 120).map(x => [x, x ? ledFlow(x) : 0]);
        $("#v-out").textContent = two(v) + " V";
        $("#now").textContent = i < .05 ? (v > .5 ? `${two(v)} V, and still almost nothing flows.` : "Nothing flows.") : `${two(v)} V drives ${one(i)} mA.${i > 20 ? " That's more than a small LED can stand for long." : ""}`;
        $(".pic").innerHTML = graph({ volts: 2.35, mA: 27, xs: [0, .5, 1, 1.5, 2], ys: [0, 5, 10, 15, 20, 25], at: [v, i], lines: [{ pts }] });
        if (most >= 2.1 && $("#q").hidden) { $("#q").hidden = false; pick($("#q"), { ask: `From 2.00 to 2.10 V the current goes from ${one(ledFlow(2))} to ${one(ledFlow(2.1))} mA. So what does an LED need beside it?`, right: "something to hold the current back", text: "A tenth of a volt too much and the current runs away. Turn that round: whatever current you allow, the LED takes close to 2 V. That's why its voltage hardly moved when you doubled the resistor.",
          others: [["a stronger battery", "What would a little more push do to the current here?"], ["nothing, if the push is exactly 2 V", "Batteries sag and LEDs warm up. What would a push that's a tenth of a volt too high do?"]] }, ready); }
      };
      $("#v").oninput = show; show();
    } },

  { left: `<h1>Your turn, on paper.</h1><p>You want 10 mA through the LED, from the 6 V battery.</p><p>The LED will take its 2 V. For the resistor, volts divided by amps gives ohms, and 10 mA is 0.010 A.</p><p class="b">Which resistor do you need?</p>
      <div class="part"><button class="link">show me how to start</button><p class="soft" id="hint" hidden>The pushes round a loop add up to the battery's. The LED takes 2 of the 6 volts. How many are left for the resistor?</p></div>`,
    right: `<div id="q"><p class="soft">Take your time. The page will wait.</p><button class="do">I have a number</button></div>`,
    wire({ $, ready }) {
      $(".link").onclick = e => { $("#hint").hidden = false; e.currentTarget.hidden = true; };
      $(".do").onclick = () => pick($("#q"), { ask: "What did you get?", right: "400 Ω", text: "",
        others: [["600 Ω", "That gives the resistor all 6 V. Doesn't the LED take some?"], ["200 Ω", "That's the LED's 2 V. How many volts does the resistor get?"], ["0.4 Ω", "Were your amps in milliamps? 10 mA is 0.010 A."]] },
        () => {
          $("#q").innerHTML = `<h2>Yes, 400 Ω. Compare it line by line.</h2><table style="margin-top:1rem"><tbody>
            <tr><td class="soft">the battery's push</td><td>6 V</td></tr><tr><td class="soft">the LED takes</td><td>2 V</td></tr><tr><td class="soft">left for the resistor</td><td>6 − 2 = 4 V</td></tr><tr><td class="soft">the current you want</td><td>0.010 A</td></tr><tr><td class="soft">the resistor</td><td class="hot b">4 ÷ 0.010 = 400 Ω</td></tr></tbody></table>
            <p class="found">This is how a resistor gets chosen for any LED. You need what's left of the push, and the current you want.</p>`;
          ready();
        });
    } },

  { left: `<p class="soft">You used it before it had a name:</p><p class="named">resistance</p><p>How much push it takes to get a current through. One ohm is one volt for every amp.</p>
      <p class="soft part">When a part's current follows the push in a straight line, people say it obeys Ohm's law. A resistor does. An LED doesn't.</p>`,
    right: `<p class="soft">Yours, written down:</p><p class="formula" style="margin-top:.8rem"><span class="hot">4 V</span> = 0.010 A × 400 Ω</p>
      <p class="soft part">In letters, V = I × R. For the resistor only:</p><dl class="meaning"><dt>V</dt><dd>the push across it, not the whole battery's</dd><dt>I</dt><dd>the current through it, in amps</dd><dt>R</dt><dd>its resistance, in ohms</dd></dl>
      <p class="soft part">Know any two and you have the third. So a voltmeter across a known resistor also tells you the current.</p>` },

  { left: `<div class="lab"></div>`,
    right: `<div class="side"><h2>Try it on the practice board.</h2><p class="soft">Pick a resistor and choose its value under the board. The current meter goes in the loop, like any other part.</p>
      <ul class="finds part"><li data-f="one">light one LED through 470 Ω, with the current meter in the loop</li><li data-f="two">halve that current, using only 470 Ω resistors</li><li data-f="ten">get within 1 mA of 10. There's no 400 Ω here, so what can you combine?</li></ul><p class="found" aria-live="polite"></p><button class="link" id="skip">skip this page</button></div>`,
    wire({ $, all, memory, ready, keep }) {
      const ok = f => { $(`[data-f=${f}]`).className = "ok"; };
      Board.create($(".lab"), { id: "s2", tools: ["wire", "res", "led", "amm", "volt"], values: true, saved: memory.lab, save: x => { memory.lab = x; keep(); }, change({ parts, on, sol }) {
        const leds = parts.filter(p => p.kind === "led"), res = parts.filter(p => p.kind === "res"), amm = parts.find(p => p.kind === "amm");
        const mA = leds.length === 1 && !leds[0].burnt ? (sol.amps[leds[0].id] || 0) * 1000 : 0, all470 = res.length && res.every(p => p.value === 470);
        if (!on || !amm || !mA || Math.abs(Math.abs(sol.amps[amm.id]) * 1000 - mA) > .05) return;
        if (all470 && res.length === 1 && mA > 7.5 && mA < 9.2) ok("one");
        if (all470 && mA > 3.8 && mA < 4.6) ok("two");
        if (Math.abs(mA - 10) <= 1) ok("ten");
        if (all(".finds .ok").length === 3) { $(".found").textContent = "In line, resistances add. Side by side, they give the current two ways through, and session 4 is about that."; $("#skip").hidden = true; ready(); }
      } });
      $("#skip").onclick = () => { $("#skip").hidden = true; ready(); };
    } },

  bench("breadboard, battery box, two 470 Ω resistors, a red LED, wires", STEPS, board, "dimmer, but it glows", "Was it half as bright, to your eye?",
    ["Is the LED the wrong way round? Turn it.", "Do the two resistors share column 7?", "Is the red wire in column 2, and nowhere near column 7?", "Is the battery really giving 6 V? Measure across the rails."]),

  { left: `<h1>What did your own parts do?</h1><p>Fill in the voltages you wrote down. The current comes from the resistor: volts divided by ohms.</p><p class="soft">Resistors like these are good to 1% or 5%, so expect to be close, not exact.</p>`,
    right: `<div class="read">${[["b", "the battery, across the rails"], ["r1", "across one 470 Ω"], ["l1", "across the LED, with one"], ["r2", "across both, 940 Ω"], ["l2", "across the LED, with both"]].map(([id, t]) => `<label for="r-${id}">${t}<span><input id="r-${id}" data-r="${id}" inputmode="decimal" autocomplete="off">V</span></label>`).join("")}</div><p class="found" id="sum" aria-live="polite"></p><button class="link" id="skip">skip for now</button>`,
    wire({ $, all, memory, ready, keep, onward }) {
      const reads = memory.reads ??= {};
      const sum = () => {
        const [b, r1, l1, r2, l2] = ["b", "r1", "l1", "r2", "l2"].map(k => parseFloat((reads[k] || "").replace(",", ".")));
        if (![b, r1, l1, r2, l2].every(x => x > 0)) { $("#sum").textContent = ""; return; }
        const i1 = r1 / .47, i2 = r2 / .94, share = i2 / i1, fits = share > .42 && share < .58;
        $("#sum").textContent = `${one(i1)} mA, then ${one(i2)} mA. ` + (fits ? `Close to half, while the LED only went from ${two(l1)} to ${two(l2)} V. For 10 mA your battery and your LED need about ${Math.round((b - l1) / .1) * 10} Ω. Put in the nearest you have, say what the resistor's voltage will be, and check.` : "That's far from half. Were the probes across both resistors the second time, with the LED lit?");
        if (fits) { $("#skip").hidden = true; ready(); }
      };
      all("[data-r]").forEach(i => { i.value = reads[i.dataset.r] || ""; i.oninput = () => { reads[i.dataset.r] = i.value; keep(); sum(); }; });
      $("#skip").onclick = onward;
      sum();
    } },

  { left: `<h1>Twice the resistance, half the current, and the LED still takes 2 volts.</h1><p>Say it aloud, as you would to a friend: why does the resistor decide the current, and not the LED?</p><button class="do">I've said it</button>`,
    right: `<div id="own" hidden><p class="soft">Something like:</p><p>The LED takes about 2 volts whatever flows, so the rest of the battery's push lands on the resistor. A resistor's current goes in step with its push, so its size sets the current for the whole loop.</p>
      <div class="part"><p class="soft">If you keep one thing from today:</p><h2 class="hot">The LED takes its 2 volts. The resistor sets the current.</h2></div>
      <p class="soft part">Next time: why does a battery's voltage drop when it works?</p></div>`,
    wire({ $, ready }) { $(".do").onclick = e => { $("#own").hidden = false; e.currentTarget.hidden = true; ready(); }; } }
];

return {
  title: "How much flows?", about: "double the resistor and see what halves, about 30 minutes", keep: "The LED takes its 2 volts. The resistor sets the current.",
  idea: ["resistance", "Resistance is how much push it takes to get a current through: volts divided by amps. A resistor's current goes in step with the push across it. An LED's doesn't. It takes about 2 volts whatever flows, so something beside it has to hold the current back."],
  readings: [["Ohm's law, and parts that don't follow it", "https://ibiblio.org/kuphaldt/electricCircuits/DC/DC_2.html", "chapter 2 of a free textbook"],
    ["How your eye squeezes brightness", "https://www.cis.rit.edu/people/faculty/montag/vandplite/pages/chap_6/ch6p10.html", "one page, with numbers for other senses"],
    ["How an LED makes light, and why blue was so hard", "https://nobelprize.org/prizes/physics/2014/popular-information", "from the Nobel Prize of 2014"],
    ["Did Cavendish get there before Ohm, with shocks to himself?", "https://arxiv.org/pdf/1504.07437", "a historian has doubts, 17 pages"]],
  bench: [9, 10], parts: KIT.map(k => k[0]).filter(k => k !== "paper"), pages, graph, ledFlow
};
})();
if (typeof module !== "undefined") module.exports = Session2;
