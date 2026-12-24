// Session 3: put a battery to work and its voltage drops. A resistance hides inside it, and what that takes turns into heat.
const Session3 = (() => {
const { tap, pick, prep, bench, breadboard, draw } = typeof Kit !== "undefined" ? Kit : require("./kit.js");
const Solver = typeof Sim !== "undefined" ? Sim : require("./sim.js");

// A battery with one resistor across it, or nothing: the volts at its ends and the amps, from the same solver as the practice board.
function load(battery, ohms) {
  const { amps, volts } = Solver.solve({ on: true, battery, parts: ohms ? [{ id: 1, kind: "res", a: "+3", b: "-3", value: ohms }] : [] });
  return { v: volts("+1") - volts("-1"), a: ohms ? amps[1] : 0 };
}
const { fresh, tired } = Solver.BATTERY, one = x => x.toFixed(1), two = x => x.toFixed(2);
const LOAD = 100, old = load("tired", LOAD), lost = tired.emf - old.v;

// ---- The battery, with a meter across its ends and a resistor you can connect. open shows what hides inside: a push and a resistance. ----
function schematic(o) {
  const outside = o.wire ? `<path d="M340 60V270" stroke="var(--ink)" stroke-width="2"/>` : `<path d="M340 60V120M340 210V270" stroke="var(--ink)" stroke-width="2"/><rect x="326" y="120" width="28" height="90" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><text x="366" y="171">${o.ohms || LOAD + " Ω"}</text>`;
  const cells = y => `<path d="M86 ${y}H134M97 ${y + 30}H123" stroke="var(--ink)" stroke-width="2.6"/><text x="142" y="${y + 5}">+</text>`;
  return `<svg class="loop" viewBox="0 0 460 330" role="img" aria-label="${o.label || `A battery${o.open ? " with a resistance hidden inside it" : ""}, ${o.wire ? "its two ends joined by a wire" : o.on ? "with a resistor connected" : "with nothing connected"}${o.meter ? `. A meter across its ends reads ${o.meter}` : ""}`}">
    ${o.open ? `<rect x="52" y="78" width="168" height="174" rx="10" stroke="var(--accent)" stroke-dasharray="4 6" stroke-width="1.6"/><path d="M110 60V96M110 146V180M110 210V270" stroke="var(--ink)" stroke-width="2"/><rect x="96" y="96" width="28" height="50" fill="${o.wire ? "var(--glow)" : "var(--paper)"}" stroke="var(--accent)" stroke-width="2"/><text class="big" x="134" y="127">${o.open}</text>${cells(180)}<text x="142" y="215">${o.push || ""}</text>`
      : `<path d="M110 60V150M110 180V270" stroke="var(--ink)" stroke-width="2"/>${cells(150)}<text x="142" y="185">${o.push || ""}</text>`}
    <path d="${o.on || o.wire ? "M110 60H340M110 270H340" : "M110 60H270M110 270H340"}" stroke="var(--ink)" stroke-width="2"/>${outside}${o.on || o.wire ? "" : `<path d="M270 60L322 34" stroke="var(--ink)" stroke-width="2"/><circle cx="270" cy="60" r="4" fill="var(--ink)"/><circle cx="340" cy="60" r="4" fill="var(--ink)"/>`}
    ${o.meter ? `<path d="M230 60V139M230 191V270" stroke="var(--faint)" stroke-width="1.6"/><rect x="190" y="139" width="80" height="52" rx="8" fill="var(--paper)" stroke="var(--accent)" stroke-width="2"/><text class="big" x="230" y="171" text-anchor="middle">${o.meter}</text>` : ""}
    ${o.amps ? `<circle cx="285" cy="270" r="9" fill="var(--accent)"/><text class="big" x="285" y="304" text-anchor="middle">${o.amps}</text>` : ""}</svg>`;
}

// ---- Volts at the battery's ends against the current it gives. lines: [name, volts with no current, ohms hidden, color] ----
function sag(o) {
  const X = i => 52 + i / 210 * 380, Y = v => 268 - v / 6.6 * 236;
  return `<svg viewBox="0 0 460 320" role="img" aria-label="${o.label}">
    ${[0, 2, 4, 6].map(v => `<path d="M52 ${Y(v)}H432" stroke="var(--rule)"/><text x="44" y="${Y(v) + 5}" text-anchor="end" style="font-size:14px">${v}</text>`).join("")}${[0, 50, 100, 150, 200].map(i => `<text x="${X(i)}" y="290" text-anchor="middle" style="font-size:14px">${i}</text>`).join("")}
    <text x="52" y="20" style="font-size:14px">volts at its ends</text><text x="432" y="312" text-anchor="end" style="font-size:14px">mA flowing</text>
    ${o.lines.map(([name, e, r, color]) => { const y = i => Y(e - i / 1000 * r); return `<path d="M52 ${y(0)}L${X(o.upTo)} ${y(o.upTo)}" stroke="${color || "var(--accent)"}" stroke-width="2.5"/>${o.upTo > 60 ? `<text x="${X(o.upTo) - 6}" y="${y(o.upTo) + 22}" text-anchor="end" style="font-size:14px">${name}</text>` : ""}${o.at == null ? "" : `<circle cx="${X(o.at)}" cy="${y(o.at)}" r="6" fill="${color || "var(--accent)"}"/>`}`; }).join("")}</svg>`;
}

// ---- One small resistor across a fresh battery, as warm as it would get. ----
function heater(ohms, v, watts) {
  const g = Math.min(1, Math.sqrt(watts)), over = watts > .25, bar = Math.min(1, watts) * 340;
  return `<svg viewBox="0 0 460 300" role="img" aria-label="A ${ohms} ohm resistor turning ${two(watts)} watts into heat">
    <ellipse cx="230" cy="105" rx="${90 + 60 * g}" ry="${34 + 40 * g}" fill="var(--glow)" opacity="${.05 + .5 * g}"/><path d="M60 105H400" stroke="var(--ink)" stroke-width="2.5"/><rect x="160" y="80" width="140" height="50" rx="18" fill="#e6d3ae" stroke="var(--ink)" stroke-width="1.5"/><text x="230" y="111" text-anchor="middle" style="fill:#1b1b1b">${ohms} Ω</text>
    <text x="60" y="206" style="font-size:14px">heat</text><path d="M60 226H400" stroke="var(--rule)" stroke-width="12"/><path d="M60 226H${60 + bar}" stroke="${over ? "var(--lit)" : "var(--accent)"}" stroke-width="12"/><path d="M145 212V242" stroke="var(--ink)" stroke-width="2"/><text x="145" y="262" text-anchor="middle" style="font-size:14px">its limit, 0.25 W</text><text class="big" x="400" y="206" text-anchor="end">${two(watts)} W</text></svg>`;
}

// ---- At the bench ----
const STEPS = [
  ["Switch the battery box off. Push its red wire into the + rail and its black wire into the − rail.", "Nothing else is on the board yet."],
  ["Switch on, and measure from the + rail to the − rail. Write it down to the last digit.", "The meter lets almost no current through, so this is the battery at rest."],
  ["Switch off. Run a wire from the + rail to column 3, and push a 47 Ω resistor into columns 3 and 8.", "Yellow, violet, black, or yellow, violet, black, gold. Check it with the ohmmeter if you like."],
  ["Push a second 47 Ω resistor into columns 8 and 13, and run a wire from column 13 to the − rail.", "In line they make 94 Ω and share the heat. One alone would go far over its limit."],
  ["Switch on, measure from rail to rail again, write it down, and switch off.", "A few seconds is enough. The resistors get warm, so don't hold them."]
];
const board = step => breadboard(`The breadboard after step ${step + 1}`, [[], [], [3, 8], [3, 8, 13], [3, 8, 13]][step],
  (step >= 2 ? draw.plus(3) + draw.res(3, 8, "#1b1b1b") : "") + (step >= 3 ? draw.res(8, 13, "#1b1b1b") + draw.minus(13) : ""));

const KIT = [
  ["meter", "a multimeter", "it must show hundredths of a volt"], ["board", "a breadboard", "830 points is the usual size"], ["wires", "2 jumper wires", "for the breadboard"],
  ["box", "a battery box for 4 AA, with a switch", "its two wires need bare ends"], ["cells", "4 AA batteries", "old ones too, if you have them: they show it best"],
  ["set", "a set of resistors", "or two of 47 Ω"], ["paper", "pen and paper", "for the working"]
];
const GUESS = ["both stay where they are", "both drop by the same amount", "the old one drops much more"];

const pages = [
  prep(KIT, "Leave them unticked. The practice board has a fresh battery and a tired one, and the real thing will wait for you on the home page."),

  { left: `<h1>Why does a battery's voltage drop when it works?</h1><p>Here are two boxes of four AA batteries. With only a meter across them, the fresh one reads ${two(fresh.emf)} V and the old one ${two(tired.emf)} V.</p><p>That doesn't look like much of a difference.</p>`,
    right: `<h2>Now each of them has to push a current through a ${LOAD} Ω resistor. What will the meter show?</h2><div class="choices part">${GUESS.map((g, i) => `<button data-g="${i}">${g}</button>`).join("")}</div><p class="found" aria-live="polite"></p>`,
    wire({ $, all, memory, ready, keep }) {
      const mark = () => { all("[data-g]").forEach(b => b.className = memory.guess == null ? "" : Number(b.dataset.g) === memory.guess ? "right" : "out"); if (memory.guess != null) { $(".found").textContent = "Hold on to it. The meter goes next."; ready(); } };
      all("[data-g]").forEach(b => b.onclick = () => { memory.guess = Number(b.dataset.g); keep(); mark(); });
      mark();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>Read all four. Connect the resistor, then swap the battery.</h2><button class="do" id="load"></button><button class="do" id="swap"></button>
      <table class="part"><thead><tr><th></th><th>fresh</th><th>old</th></tr></thead><tbody><tr><td class="soft">nothing connected</td><td data-c="fresh0"></td><td data-c="tired0"></td></tr><tr><td class="soft">${LOAD} Ω connected</td><td data-c="fresh1"></td><td data-c="tired1"></td></tr></tbody></table><div class="part" id="q" hidden></div>`,
    wire({ $, all, ready }) {
      let battery = "fresh", on = 0;
      const show = () => {
        const v = two(load(battery, on && LOAD).v) + " V";
        $(".pic").innerHTML = schematic({ on, meter: v, push: battery === "fresh" ? "fresh" : "old" });
        $(`[data-c="${battery}${on}"]`).textContent = v;
        $("#load").textContent = on ? "disconnect it" : "connect the resistor"; $("#swap").textContent = battery === "fresh" ? "use the old one" : "use the fresh one";
        if ($("#q").hidden && all("[data-c]").every(c => c.textContent)) { $("#q").hidden = false; pick($("#q"), { ask: `The old battery lost ${two(lost)} V the moment current flowed. Where could they be?`, right: "something inside the battery takes them", text: "The pushes round a loop still add up. So if the resistor gets less, something else takes a share, and the only other thing in this loop is the battery itself.",
          others: [["they're used up, the battery went flat", "Disconnect the resistor and look again. What does the meter go back to?"], ["the wires take them", "The wires are the same for both batteries. How much did the fresh one lose?"]] }, ready); }
      };
      $("#load").onclick = () => { on = 1 - on; show(); };
      $("#swap").onclick = () => { battery = battery === "fresh" ? "tired" : "fresh"; show(); };
      show();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>Make them work harder. How do the lost volts grow?</h2><label class="part">Turn up the current<output id="i-out"></output><input id="i" type="range" min="0" max="200" step="10" value="0"></label>
      <table class="part"><thead><tr><th></th><th>fresh</th><th>old</th></tr></thead><tbody><tr><td class="soft">at its ends</td><td id="vf"></td><td id="vo"></td></tr><tr><td class="soft">lost</td><td id="lf"></td><td id="lo"></td></tr></tbody></table><div class="part" id="q" hidden></div>`,
    wire({ $, ready }) {
      let most = 0;
      const show = () => {
        const i = Number($("#i").value), f = i / 1000 * fresh.r, o = i / 1000 * tired.r; most = Math.max(most, i);
        $("#i-out").textContent = i + " mA"; $("#vf").textContent = two(fresh.emf - f) + " V"; $("#vo").textContent = two(tired.emf - o) + " V"; $("#lf").textContent = two(f) + " V"; $("#lo").textContent = two(o) + " V";
        $(".pic").innerHTML = sag({ label: `Volts at the ends of both batteries at ${i} milliamps: fresh ${two(fresh.emf - f)}, old ${two(tired.emf - o)}`, upTo: most, at: i, lines: [["fresh", fresh.emf, fresh.r, "var(--faint)"], ["old", tired.emf, tired.r]] });
        if (most === 200 && $("#q").hidden) { $("#q").hidden = false; pick($("#q"), { ask: "On the old one, go from 100 to 200 mA. What happens to the volts it loses?", right: "they double", text: "Twice the current, twice the volts, in a straight line. You've met a part that behaves like that.",
          others: [["they stay the same", "Read the bottom row at 100, then at 200. Are they equal?"], ["they go up a little", "Read the bottom row at both. How many times bigger is it?"]] }, ready); }
      };
      $("#i").oninput = show; show();
    } },

  { left: `<div class="pic">${schematic({ on: true, open: "? Ω", push: "the push" })}</div>`,
    right: `<p class="soft">It behaves as if a resistor were hiding inside. People call that</p><p class="named">internal resistance</p>
      <p>There's no real resistor in there. The metal and the chemicals hold the current back a little, and from outside that looks the same.</p>
      <p class="part">This is also how a battery runs flat. The current all comes back, but the chemicals that do the pushing get used up. The push sinks, and the hidden resistance grows.</p>` },

  { left: `<h1>Your turn, on paper.</h1><table><tbody><tr><td class="soft">the old battery at rest</td><td>${two(tired.emf)} V</td></tr><tr><td class="soft">with ${LOAD} Ω connected</td><td>${two(old.v)} V</td></tr></tbody></table><p class="b part">How much resistance is hiding inside?</p>
      <div class="part"><button class="link">show me how to start</button><p class="soft" id="hint" hidden>It's one loop, so the hidden resistance carries the same current as the ${LOAD} Ω. How much is that, with ${two(old.v)} V across it?</p></div>`,
    right: `<div id="q"><p class="soft">Take your time. The page will wait.</p><button class="do">I have a number</button></div>`,
    wire({ $, ready }) {
      $(".link").onclick = e => { $("#hint").hidden = false; e.currentTarget.hidden = true; };
      $(".do").onclick = () => pick($("#q"), { ask: "What did you get?", right: "about 12 Ω", text: "",
        others: [[`about ${LOAD} Ω`, "That's the resistor outside. Which volts belong to the hidden one?"], ["about 0.6 Ω", `${two(lost)} is the volts it lost. How much current took them?`], ["about 112 Ω", "That's everything in the loop together. How much of it is outside?"]] },
        () => {
          $("#q").innerHTML = `<h2>Yes, about 12 Ω. Compare it line by line.</h2><table style="margin-top:1rem"><tbody>
            <tr><td class="soft">the current</td><td>${two(old.v)} ÷ ${LOAD} = ${old.a.toFixed(4)} A</td></tr><tr><td class="soft">volts lost inside</td><td>${two(tired.emf)} − ${two(old.v)} = ${two(lost)} V</td></tr><tr><td class="soft">the hidden resistance</td><td class="hot b">${two(lost)} ÷ ${old.a.toFixed(4)} ≈ 12 Ω</td></tr></tbody></table>
            <p class="found">Two readings from outside, and you know something about the inside that no meter shows directly.</p>`;
          ready();
        });
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>A resistor turns its share into heat. Which gets hottest on the fresh battery, a big one or a small one?</h2><p class="soft">Say your guess, then try all five.</p>
      <label class="part">resistor<output id="r-out"></output><input id="r" type="range" min="0" max="4" step="1" value="0"></label><p class="soft" id="now" aria-live="polite"></p><div class="part" id="q" hidden></div>`,
    wire({ $, ready }) {
      const OHMS = [1000, 470, 220, 100, 47];
      const show = () => {
        const r = OHMS[$("#r").value], { v, a } = load("fresh", r), w = v * a;
        $("#r-out").textContent = r + " Ω"; $("#now").textContent = `${two(v)} V across it, ${Math.round(a * 1000)} mA through it.${w > .25 ? " Too much for a small resistor. It would burn your finger." : ""}`;
        $(".pic").innerHTML = heater(r, v, w);
        if (r === 47 && $("#q").hidden) { $("#q").hidden = false; pick($("#q"), { ask: "Why does the smallest number of ohms get the hottest?", right: "it lets the most current through", text: "They all get almost the same push. What differs is how much flows, so heat depends on both.",
          others: [["it gets the most volts", "Compare the volts across 47 Ω and across 1000 Ω. Which has more?"], ["there's less of it to warm up", "On the outside they're all the same size. What do the ohms change?"]] }, ready); }
      };
      $("#r").oninput = show; show();
    } },

  { left: `<p class="soft">You used it before it had a name:</p><p class="named">power</p><p>How fast energy is handed over. In a resistor, all of it turns into heat.</p><p class="soft part">A small resistor can get rid of about a quarter of a watt. Give it more, and it gets hotter than it can stand.</p>`,
    right: `<p class="soft">The 47 Ω resistor, written down:</p><p class="formula" style="margin-top:.8rem"><span class="hot">${two(load("fresh", 47).v * load("fresh", 47).a)} W</span> = ${two(load("fresh", 47).v)} V × ${load("fresh", 47).a.toFixed(3)} A</p>
      <p class="soft part">In letters, P = V × I. Why times?</p><dl class="meaning"><dt>V</dt><dd>how much energy each bit of charge hands over</dd><dt>I</dt><dd>how much charge passes every second</dd><dt>P</dt><dd>so, how much energy every second, in watts</dd></dl>` },

  { left: `<div class="pic">${schematic({ wire: true, open: `${fresh.r} Ω`, push: "6 V" })}</div>`,
    right: `<p class="soft">Think this one through, and don't try it.</p><div id="q" style="margin-top:.6rem"></div><div id="sum" hidden><table class="part"><tbody><tr><td class="soft">the current</td><td>6 ÷ ${fresh.r} = ${one(fresh.emf / fresh.r)} A</td></tr><tr><td class="soft">the heat</td><td class="hot b">6 × ${one(fresh.emf / fresh.r)} = ${Math.round(fresh.emf ** 2 / fresh.r)} W</td></tr></tbody></table>
      <p class="found">Nearly all of it lands inside the battery. It can burn you, or leak. That's why a wire must never join + to −, and why the practice board switches itself off.</p></div>`,
    wire({ $, ready }) {
      pick($("#q"), { ask: "A wire joins + to − on the fresh battery. What still holds the current back?", right: "only what hides inside the battery", text: "",
        others: [["nothing, so the current has no limit", "Is there nothing left in the loop? Look inside the dashed box."], ["the wire", "A wire hardly resists at all. What else does the current go through on its way round?"]] }, () => { $("#sum").hidden = false; ready(); });
    } },

  { left: `<div class="lab"></div>`,
    right: `<div class="side"><h2>Try it on the practice board.</h2><p class="soft">The link under the board swaps the fresh battery for a tired one. Resistor values are under the board too.</p>
      <ul class="finds part"><li data-f="rest">measure the tired battery at rest, from rail to rail</li><li data-f="sag">make it work, until it gives less than 4.7 V</li><li data-f="cool">now the fresh one: take at least 50 mA from it, with no resistor above 0.25 W</li></ul><p class="found" aria-live="polite"></p><button class="link" id="skip">skip this page</button></div>`,
    wire({ $, all, memory, ready, keep }) {
      const ok = f => { $(`[data-f=${f}]`).className = "ok"; };
      Board.create($(".lab"), { id: "s3", tools: ["wire", "res", "led", "amm", "volt"], values: true, battery: true, saved: memory.lab, save: x => { memory.lab = x; keep(); }, change({ parts, on, sol, probes, battery }) {
        if (!on || sol.short) return;
        const rails = probes && [...probes].map(h => sol.root(h)).sort().join() === [sol.root("P"), sol.root("N")].sort().join(), volts = rails && Math.abs(sol.volts(probes[0]) - sol.volts(probes[1]));
        if (battery === "tired" && rails && sol.drain < .001) ok("rest");
        if (battery === "tired" && rails && volts < 4.7) ok("sag");
        const res = parts.filter(p => p.kind === "res");
        if (battery === "fresh" && sol.drain >= .05 && res.length && parts.every(p => p.kind !== "led" || !p.burnt) && res.every(p => sol.amps[p.id] ** 2 * p.value <= .25)) ok("cool");
        if (all(".finds .ok").length === 3) { $(".found").textContent = "One resistor alone would have been too hot. Several share the heat between them."; $("#skip").hidden = true; ready(); }
      } });
      $("#skip").onclick = () => { $("#skip").hidden = true; ready(); };
    } },

  bench("breadboard, battery box, two 47 Ω resistors, wires, the meter on DC volts", STEPS, board, "it dropped a little", "Good. Is it switched off again?",
    ["Did the voltage not move at all? Does your meter show hundredths of a volt?", "Do the two resistors share column 8?", "Is there a reading of 0 V? Which wire has come loose?", "Are both resistors really 47 Ω, with a black third band?"]),

  { left: `<h1>What hides in your own battery?</h1><p>Fill in the two readings, rail to rail. The current comes from the second one: volts divided by 94 ohms.</p><p class="soft">The drop is small, so the last digit matters. One step of 0.01 V changes the answer by about 0.2 Ω.</p><p class="soft">If you have old batteries, try those next. They hide more.</p>`,
    right: `<div class="read">${[["e", "at rest"], ["v", "with 94 Ω connected"]].map(([id, t]) => `<label for="r-${id}">${t}<span><input id="r-${id}" data-r="${id}" inputmode="decimal" autocomplete="off">V</span></label>`).join("")}</div><p class="found" id="sum" aria-live="polite"></p><button class="link" id="skip">skip for now</button>`,
    wire({ $, all, memory, ready, keep, onward }) {
      const reads = memory.reads ??= {};
      const sum = () => {
        const [e, v] = ["e", "v"].map(k => parseFloat((reads[k] || "").replace(",", ".")));
        if (!(e > 0 && v > 0)) { $("#sum").textContent = ""; return; }
        const i = v / 94, r = (e - v) / i, fits = e > v && r < 60;
        $("#sum").textContent = fits ? `${Math.round(i * 1000)} mA flowed and ${two(e - v)} V stayed inside, so your battery hides about ${one(r)} Ω. That's four cells in a row, plus the box and its wires. One maker gives 0.15 to 0.3 Ω for a fresh AA, so 0.6 to 1.2 Ω for four.` : e <= v ? "It should drop when it works, even if only by a little. Are the two readings the right way round?" : "That's a very big drop. Is each resistor 47 Ω, and is every wire pushed in?";
        if (fits) { $("#skip").hidden = true; ready(); }
      };
      all("[data-r]").forEach(i => { i.value = reads[i.dataset.r] || ""; i.oninput = () => { reads[i.dataset.r] = i.value; keep(); sum(); }; });
      $("#skip").onclick = onward;
      sum();
    } },

  { left: `<h1>The battery takes a share of its own push.</h1><p>Say it aloud, as you would to a friend: why can an old battery look fine on a meter, and fail as soon as it has to work?</p><button class="do">I've said it</button>`,
    right: `<div id="own" hidden><p class="soft">Something like:</p><p>A meter takes almost no current, so nothing is lost inside and you see the whole push. Real work needs current. Then the hidden resistance takes volts, more the more current flows, and an old battery hides a lot of it.</p>
      <div class="part"><p class="soft">If you keep one thing from today:</p><h2 class="hot">Every battery hides a resistance. The harder it works, the more push stays inside, as heat.</h2></div>
      <p class="soft part">Next time: what does the current do when it has two ways to go?</p></div>`,
    wire({ $, ready }) { $(".do").onclick = e => { $("#own").hidden = false; e.currentTarget.hidden = true; ready(); }; } }
];

return {
  title: "Heat and tired batteries", about: "put a battery to work and find what it hides, about 30 minutes", keep: "Every battery hides a resistance. The harder it works, the more push stays inside, as heat.",
  idea: ["internal resistance and power", "A battery behaves as if a resistor were hiding inside it. That takes volts as soon as current flows, and an old battery hides more. Power is how fast energy is handed over: volts times amps. In a resistor it all turns into heat, also in the hidden one."],
  readings: [["Where a battery's push comes from, and what it loses", "https://openstax.org/books/college-physics-ap-courses-2e/pages/21-2-electromotive-force-terminal-voltage", "a section of a free textbook, with electric eels"],
    ["Does a dead battery really bounce?", "https://www.princeton.edu/news/2015/03/30/battery-bounce-test-often-bounces-target", "a short article"],
    ["Your first datasheet: an AA battery, from its maker", "https://data.energizer.com/pdfs/E91_Max_NA.pdf", "one page. Can you find the hidden resistance?"]],
  bench: [10, 11], parts: KIT.map(k => k[0]).filter(k => k !== "paper"), pages, schematic, sag, load
};
})();
if (typeof module !== "undefined") module.exports = Session3;
