// Session 1: one loop, two LEDs. A page is { left, right, wire }: the thing itself on the left, the thinking on the right.
// wire() makes a page work and calls ready() once there is something to take along; a page without it can be left at once.
// memory holds the answers so far and keep() saves them. built() notes that the circuit has been made with real parts.
const Session1 = (() => {
// The whole model: every LED takes 2.0 V, the resistor gets what is left, and that decides the flow.
const LED = 2;
const flow = (n, volts = 6, ohms = 470) => Math.max(0, (volts - n * LED) / ohms * 1000);
const one = x => x.toFixed(1);

// ---- The schematic. Current leaves the battery's +, crosses the top, comes down through the LEDs. ----
const SPOTS = [[105, 50, "before the resistor"], [335, 50, "between the resistor and LED A"], [390, 168, "between the two LEDs"], [230, 280, "on the way back"]];
function schematic(o) {
  const n = o.n ?? 2, mA = o.on ? flow(n, o.volts, o.ohms) : 0, glow = Math.min(1, mA / 10);
  const ys = [[], [165], [112, 222], [95, 165, 235]][n];
  const mark = (id, x, y, w, h, name) => o.parts ? `<g role="button" tabindex="0" data-p="${id}" aria-label="measure the voltage across ${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#24598c" fill-opacity="${o.seen?.includes(id) ? 0 : .08}" stroke="#24598c" stroke-opacity="${o.seen?.includes(id) ? .25 : .7}" stroke-dasharray="3 5"/></g>` : "";
  const v = (id, x, y, t, a = "start") => o.seen?.includes(id) ? `<text class="big" x="${x}" y="${y}" text-anchor="${a}">${t}</text>` : "";
  return `<svg viewBox="0 0 460 330" role="${o.parts || o.spots ? "group" : "img"}" aria-label="A battery, a resistor and ${n} LED${n === 1 ? "" : "s"} in one loop">
    <path d="M70 150V50H390V280H70V180" stroke="#1b1b1b" stroke-width="2"/>
    <path d="M46 150H94M57 180H83" stroke="#1b1b1b" stroke-width="2.6"/><rect x="66" y="152" width="8" height="26" fill="#f6f5f1"/>
    <text x="100" y="146">+</text><text x="100" y="172">${o.volts ?? 6} V</text>
    <rect x="185" y="36" width="90" height="28" fill="#f6f5f1" stroke="#1b1b1b" stroke-width="2"/><text x="230" y="92" text-anchor="middle">${o.ohms ?? 470} Ω</text>
    ${ys.map((y, i) => `<circle cx="390" cy="${y}" r="36" fill="#e2402f" opacity="${mA ? .1 + glow * .45 : 0}"/>
      <path d="M374 ${y - 14}H406L390 ${y + 14}Z" fill="${mA ? "#c2362b" : "#f6f5f1"}" stroke="#1b1b1b" stroke-width="2"/><path d="M374 ${y + 14}H406" stroke="#1b1b1b" stroke-width="2.6"/>
      <text x="344" y="${y + 6}" text-anchor="end">LED ${"ABC"[i]}</text>`).join("")}
    ${mark("bat", 34, 132, 104, 66, "the battery")}${mark("res", 172, 24, 116, 52, "the resistor")}${n === 2 ? mark("a", 290, 82, 140, 60, "LED A") + mark("b", 290, 192, 140, 60, "LED B") : ""}
    ${v("bat", 100, 218, "6.0 V", "middle")}${v("res", 230, 18, "2.0 V", "middle")}${v("a", 280, 118, "2.0 V", "end")}${v("b", 280, 228, "2.0 V", "end")}
    ${(o.spots ? SPOTS : []).map(([x, y, name], i) => `<g role="button" tabindex="0" data-s="${i}" aria-label="${o.cutting ? "cut the wire" : "measure the current"} ${name}">
      <circle cx="${x}" cy="${y}" r="26" fill="#fff" fill-opacity="0"/>${o.cut === i ? `<circle cx="${x}" cy="${y}" r="12" fill="#f6f5f1"/><path d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}" stroke="#c2362b" stroke-width="2"/>` : `<circle cx="${x}" cy="${y}" r="9" fill="${o.seen.includes(i) ? "#24598c" : "#f6f5f1"}" stroke="#24598c" stroke-width="2"/>`}</g>
      ${o.seen.includes(i) && !o.cutting ? `<text class="big" x="${[105, 335, 372, 230][i]}" y="${[28, 28, 174, 312][i]}" text-anchor="${i === 2 ? "end" : "middle"}">4.3 mA</text>` : ""}`).join("")}</svg>`;
}
// Makes an SVG part work by tap and by keyboard, and keeps the focus after a redraw.
function tap({ $, all }, attr, fn) {
  all(`[data-${attr}]`).forEach(g => {
    const go = () => { const k = g.dataset[attr]; fn(k); $(`[data-${attr}="${k}"]`)?.focus({ preventScroll: true }); };
    g.onclick = go;
    g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
  });
}

// ---- The breadboard, top half: two long rails, then columns 1 to 14 of five joined holes. ----
const cx = c => 26 + c * 29, ry = r => 96 + r * 25;
const STEPS = [
  ["Switch the battery box off. Push its red wire into the + rail and its black wire into the − rail.", "Each rail is one long strip of metal under the holes, so every hole along it is the battery."],
  ["Run a wire from the + rail to column 3.", "The five holes in a column are joined underneath. Different columns are not."],
  ["Bend the resistor's legs down and push them into columns 3 and 8.", "Look for yellow, violet, brown, or yellow, violet, black, black. That's 470 Ω. Either way round is fine."],
  ["Push in LED A: long leg in column 8, short leg in column 9.", "An LED only lets current through one way. The long leg goes towards the +."],
  ["Push in LED B: long leg in column 9, short leg in column 10.", "Both LEDs have a leg in column 9. That shared column is the wire between them."],
  ["Run a wire from column 10 to the − rail.", "Trace it with a finger: + rail, resistor, A, B, − rail. One loop."],
  ["Switch on.", "Did you guess right?"]
];
function board(step) {
  const used = [null, null, [3], [3, 8], [3, 8, 9], [3, 8, 9, 10], [3, 8, 9, 10]][Math.min(step, 6)] || [], lit = step >= 6;
  const cols = step >= 1 ? [...new Set([3, ...used])] : [];
  const led = (a, row, name) => { const x = (cx(a) + cx(a + 1)) / 2; return `<path d="M${cx(a)} ${ry(row)}V222H${x - 5}M${cx(a + 1)} ${ry(row)}V222H${x + 5}" stroke="#66645f" stroke-width="2"/>${lit ? `<circle cx="${x}" cy="236" r="26" fill="#e2402f" opacity=".3"/>` : ""}<circle cx="${x}" cy="236" r="12" fill="${lit ? "#e2402f" : "#e2a59f"}" stroke="#c2362b" stroke-width="1.5"/><text x="${x}" y="272" text-anchor="middle">${name}</text>`; };
  return `<svg viewBox="0 0 460 286" role="img" aria-label="The breadboard after step ${step + 1}">
    <rect x="8" y="8" width="444" height="270" rx="10" fill="#fff" stroke="#d9d7d1"/>
    <path d="M44 30H434" stroke="#c2362b" stroke-width="${step >= 0 ? 9 : 1}" stroke-opacity=".22"/><path d="M44 56H434" stroke="#24598c" stroke-width="9" stroke-opacity=".22"/>
    <text x="20" y="36">+</text><text x="20" y="62">−</text>
    ${cols.map(c => `<path d="M${cx(c)} ${ry(0)}V${ry(4)}" stroke="#24598c" stroke-width="13" stroke-opacity=".14"/>`).join("")}
    ${Array.from({ length: 14 }, (_, i) => i + 1).map(c => `<text x="${cx(c)}" y="83" text-anchor="middle" style="font-size:13px">${c}</text>${[30, 56, ...[0, 1, 2, 3, 4].map(ry)].map(y => `<circle cx="${cx(c)}" cy="${y}" r="2.6" fill="#8b8983"/>`).join("")}`).join("")}
    ${step >= 0 ? `<path d="M452 30H${cx(14)}" stroke="#c2362b" stroke-width="4"/><path d="M452 56H${cx(14)}" stroke="#1b1b1b" stroke-width="4"/>` : ""}
    ${step >= 1 ? `<path d="M${cx(3)} 30V${ry(0)}" stroke="#c2362b" stroke-width="4"/>` : ""}
    ${step >= 2 ? `<path d="M${cx(3)} ${ry(2)}H${cx(8)}" stroke="#66645f" stroke-width="2"/><rect x="${cx(5.5) - 30}" y="${ry(2) - 9}" width="60" height="18" rx="7" fill="#e6d3ae" stroke="#8b8983"/><path d="M${cx(5.5) - 17} ${ry(2) - 8}v16" stroke="#e0b400" stroke-width="5" stroke-linecap="butt"/><path d="M${cx(5.5) - 5} ${ry(2) - 8}v16" stroke="#7d4fa0" stroke-width="5" stroke-linecap="butt"/><path d="M${cx(5.5) + 7} ${ry(2) - 8}v16" stroke="#7a4a21" stroke-width="5" stroke-linecap="butt"/>` : ""}
    ${step >= 3 ? led(8, 4, "A") : ""}${step >= 4 ? led(9, 3, "B") : ""}
    ${step >= 5 ? `<path d="M${cx(10)} 56V${ry(0)}" stroke="#1b1b1b" stroke-width="4"/>` : ""}</svg>`;
}

function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// A question with one answer that fits. A wrong tap gets a question that leads back, never a cross.
function pick(el, q, right) {
  el.innerHTML = `<h2>${q.ask}</h2><div class="choices">${shuffle([q.right, ...q.others.map(o => o[0])]).map(t => `<button>${t}</button>`).join("")}</div><p class="found" aria-live="polite"></p>`;
  const picks = [...el.querySelectorAll("button")], say = el.querySelector(".found");
  picks.forEach(b => b.onclick = () => {
    const other = q.others.find(o => o[0] === b.textContent);
    if (other) { b.className = "out"; say.textContent = other[1]; return; }
    picks.forEach(x => { x.disabled = true; x.className = x === b ? "right" : "out"; });
    say.textContent = q.text;
    right();
  });
}

// The page before the first: what to put on the table. Ticks are kept, and a part you own stays ticked in every session.
const prep = (kit, without) => ({
  left: `<h1>Before you start</h1><p>Put these on the table. Tick what you have.</p><p class="found" id="left" aria-live="polite"></p><button class="link" id="copy">copy what's missing</button><p class="soft part">No parts yet? ${without}</p>`,
  right: `<ul class="kit">${kit.map(([id, t, s]) => `<li><label for="k-${id}"><input type="checkbox" id="k-${id}" data-k="${id}"><span>${t}<small>${s}</small></span></label></li>`).join("")}</ul>`,
  wire({ $, all, ready, owned, own, label }) {
    const count = () => {
      const m = kit.filter(k => !owned()[k[0]]).length;
      $("#left").textContent = m ? `${m} of ${kit.length} still to get.` : "Everything is here.";
      $("#copy").hidden = !m; $("#copy").textContent = "copy what's missing"; label(m ? "start without them" : "start");
    };
    all("[data-k]").forEach(b => { b.checked = !!owned()[b.dataset.k]; b.onchange = () => { own(b.dataset.k, b.checked); count(); }; });
    $("#copy").onclick = async () => { try { await navigator.clipboard.writeText(kit.filter(k => !owned()[k[0]]).map(k => k[1]).join("\n")); $("#copy").textContent = "copied"; } catch { $("#copy").textContent = "couldn't copy here"; } };
    count(); ready();
  }
});

// What has to be on the table before the session starts. Ticks are kept.
const KIT = [
  ["meter", "a multimeter", "it must measure DC volts"], ["board", "a breadboard", "830 points is the usual size"], ["wires", "2 jumper wires", "for the breadboard"],
  ["box", "a battery box for 4 AA, with a switch", "its two wires need bare ends"], ["cells", "4 AA batteries", "fresh ones, 1.5 V each"],
  ["res", "a 470 Ω resistor", "yellow, violet, brown, or yellow, violet, black, black"], ["leds", "2 red LEDs of the same kind", "with one long leg and one short"], ["paper", "pen and paper", "for the working"]
];
const GUESS = ["LED A, the first one", "LED B, the second one", "the same"];

const pages = [
  prep(KIT, "Leave them unticked. You'll build it on the practice board, and the real one will wait for you on the home page."),

  { left: `<div class="pic">${schematic({ on: false })}</div>`,
    right: `<h1>Two identical LEDs, one after the other. Which will be brighter?</h1>
      <p class="soft">The current leaves the battery's +, goes through the resistor, then A, then B, and back to the battery.</p>
      <div class="choices part">${GUESS.map((g, i) => `<button data-g="${i}">${g}</button>`).join("")}</div><p class="found" aria-live="polite"></p>`,
    wire({ $, all, memory, ready, keep }) {
      const mark = () => { all("[data-g]").forEach(b => b.className = memory.guess == null ? "" : Number(b.dataset.g) === memory.guess ? "right" : "out"); if (memory.guess != null) { $(".found").textContent = "Keep it in mind, and your reason too. Now switch it on."; ready(); } };
      all("[data-g]").forEach(b => b.onclick = () => { memory.guess = Number(b.dataset.g); keep(); mark(); });
      mark();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2 id="say">Switch it on and look.</h2><p class="soft" id="sub"></p><button class="do" id="go">switch on</button><div class="part" id="q" hidden></div>`,
    wire({ $, all, memory, ready, keep }) {
      const s = { on: false, seen: [], spots: false, cutting: false, cut: null };
      const cuts = new Set();
      const draw = () => { $(".pic").innerHTML = schematic({ ...s, on: s.on && s.cut === null }); tap({ $, all }, "s", k => s.cutting ? cut(Number(k)) : measure(Number(k))); };
      const measure = i => {
        if (!s.seen.includes(i)) s.seen.push(i);
        draw();
        if (s.seen.length === SPOTS.length && $("#q").hidden) {
          $("#q").hidden = false; $("#sub").textContent = "mA is milliamps: how much current passes that point.";
          pick($("#q"), { ask: "So what does LED A do to the current?", right: "it passes all of it on", text: "Nothing is used up. As much comes back to the battery as left it. One last test: cut the wire at any circle.",
            others: [["it uses some of it up", "Then what would you read just after it?"], ["it slows it down, so B gets less", "Compare the reading before A with the one after it. Is there less?"]] },
            () => { s.cutting = true; $("#say").textContent = "Cut the wire anywhere."; $("#sub").textContent = "Try it before the LEDs, between them and after them."; draw(); });
        }
      };
      const cut = i => {
        s.cut = s.cut === i ? null : i; if (s.cut !== null) cuts.add(i);
        draw();
        $("#say").textContent = s.cut === null ? "Mended. Both are back." : "Both go out at once.";
        $("#sub").textContent = s.cut === 3 ? "This cut comes after both LEDs, and they still go out. There is no first and last in a loop." : "Tap the cut to mend it, or cut somewhere else.";
        if (cuts.size >= 1) ready();
      };
      $("#go").onclick = () => {
        s.on = s.spots = true; $("#go").hidden = true;
        $("#say").textContent = "They are the same.";
        $("#sub").textContent = `${memory.guess === 2 ? "As you guessed. But why?" : memory.guess == null ? "Why?" : "Most people expect a difference. Why isn't there one?"} Tap the four circles to measure the current there.`;
        draw();
      };
      draw();
    } },

  { left: `<div class="pic"></div>`,
    right: `<h2>The current is the same everywhere. So what do the LEDs use?</h2><p class="soft">Put the meter across each part instead, one side to the other. Tap all four.</p><div class="part" id="q" hidden></div>`,
    wire({ $, all, memory, ready, keep }) {
      const seen = [];
      const draw = () => { $(".pic").innerHTML = schematic({ on: true, parts: true, seen }); tap({ $, all }, "p", k => {
        if (!seen.includes(k)) seen.push(k);
        draw();
        if (seen.length === 4 && $("#q").hidden) { $("#q").hidden = false; pick($("#q"), { ask: "Look at the four numbers. What do you notice?", right: "the three parts add up to the battery", text: "2 + 2 + 2 = 6. The battery's push gets shared out round the loop, with nothing left over.",
          others: [["every part always gets 2 V", "It does here. If you took LED B out, where would its 2 V go?"], ["the push shrinks the further you go", "Is there less across B than across A?"]] }, ready); }
      }); };
      draw();
    } },

  { left: `<h1>Your turn, on paper.</h1><p>Take LED B out and close the gap, so the loop is the battery, the resistor and LED A.</p>
      <p>The battery still pushes with 6 V, and a lit red LED still takes 2 V.</p><p>This resistor has its own rule: every volt across it drives 2.1 mA through it.</p><p class="b">How much current flows now?</p>
      <div class="part"><button class="link">show me how to start</button><p class="soft" id="hint" hidden>Start with the push. Six volts go round the loop and the LED takes two. How many are left for the resistor?</p></div>`,
    right: `<div id="q"><p class="soft">Take your time. The page will wait.</p><button class="do">I have a number</button></div>`,
    wire({ $, all, memory, ready, keep }) {
      $(".link").onclick = e => { $("#hint").hidden = false; e.currentTarget.hidden = true; };
      $(".do").onclick = () => pick($("#q"), { ask: "What did you get?", right: "about 8.5 mA", text: "",
        others: [["about 4.3 mA", "That was with two LEDs. Does the resistor still get only 2 V?"], ["about 12.8 mA", "That gives the resistor all 6 V. Doesn't the LED take some?"], ["about 2.1 mA", "That's what one volt drives. How many volts does the resistor get?"]] },
        () => {
          $("#q").innerHTML = `<h2>Yes, about 8.5 mA. Compare it line by line.</h2><table style="margin-top:1rem"><tbody>
            <tr><td class="soft">the battery's push</td><td>6 V</td></tr><tr><td class="soft">the LED takes</td><td>2 V</td></tr><tr><td class="soft">left for the resistor</td><td>6 − 2 = 4 V</td></tr><tr><td class="soft">the current</td><td class="hot b">4 × 2.1 ≈ 8.5 mA</td></tr></tbody></table>
            <p class="found">Exactly, it's 4 ÷ 470 = 0.0085 A. Twice the push across the resistor, twice the current. So one LED alone is brighter than two in line.</p>`;
          ready();
        });
    } },

  { left: `<div class="pic"></div><p class="soft" id="two" aria-live="polite"></p>`,
    right: `<h2>Now you're in charge of the loop. Can you do these three things?</h2>
      <ul class="finds part"><li data-f="dark">make every LED go dark without cutting a wire</li><li data-f="three">light three LEDs</li><li data-f="ten">get 10 mA through one LED, within half a milliamp</li></ul>
      <div class="part"><label>Battery<output id="volts-out"></output><input id="volts" type="range" min="3" max="9" step="1.5"></label>
      <label>LEDs in line<output id="n-out"></output><input id="n" type="range" min="1" max="3" step="1"></label>
      <label>Resistor<output id="ohms-out"></output><input id="ohms" type="range" min="0" max="5" step="1"></label></div><p class="found" aria-live="polite"></p>`,
    wire({ $, all, memory, ready, keep }) {
      const OHMS = [220, 330, 390, 470, 680, 1000], c = { volts: 6, n: 2, ohms: 470 };
      $("#volts").value = 6; $("#n").value = 2; $("#ohms").value = 3;
      const show = () => {
        const mA = flow(c.n, c.volts, c.ohms), left = c.volts - c.n * LED;
        $("#volts-out").textContent = c.volts + " V"; $("#n-out").textContent = c.n; $("#ohms-out").textContent = c.ohms + " Ω";
        $(".pic").innerHTML = schematic({ on: true, ...c });
        $("#two").textContent = left > 0 ? `${one(left)} V left for the resistor, so ${one(mA)} mA flows.${mA > 20 ? " That's more than a small LED should carry for long." : ""}` : `The LEDs want ${c.n * LED} V and the battery has ${c.volts} V. Nothing is left to push a current. Real LEDs may still glow very faintly.`;
        return mA;
      };
      const turn = () => {
        Object.assign(c, { volts: Number($("#volts").value), n: Number($("#n").value), ohms: OHMS[$("#ohms").value] });
        const mA = show(), ok = f => { $(`[data-f=${f}]`).className = "ok"; };
        if (!mA) ok("dark");
        if (c.n === 3 && mA) ok("three");
        if (c.n === 1 && Math.abs(mA - 10) <= .5) ok("ten");
        if (all(".finds .ok").length === 3) { $(".found").textContent = "The LEDs take their share first. The resistor gets the rest, and that rest sets the current."; ready(); }
      };
      ["volts", "n", "ohms"].forEach(id => $("#" + id).oninput = turn);
      show();
    } },

  { left: `<p class="soft">You found two facts. These are their names:</p><p class="named">current</p><p>How much flows past a point. It is the same all the way round a loop, because it has nowhere else to go.</p>
      <p class="named" style="margin-top:1.6rem">voltage</p><p>The push from one side of a part to the other. Round a loop, the parts share out all of the battery's.</p>`,
    right: `<p class="soft">Yours, written down:</p><p class="formula" style="margin-top:.8rem">6 − <span class="hot">2</span> − <span class="hot">2</span> − <span class="hot">2</span> = 0</p>
      <dl class="meaning"><dt>6</dt><dd>volts: what the battery adds</dd><dt>2, 2, 2</dt><dd>what the resistor, A and B take</dd><dt>0</dt><dd>you are back where you started</dd></dl>
      <p class="soft part">Go round any loop in any circuit and it comes to zero. Books call this Kirchhoff's voltage law. That the current isn't used up is the other half, Kirchhoff's current law. In session 4 the loop gets branches, and you'll need both.</p>` },

  { left: `<div class="lab"></div>`,
    right: `<div class="side"><h2>Now build it yourself, on the practice board.</h2><p class="soft">Holes with the same number are joined, a to e together and f to j together. The gap keeps the two halves apart.</p>
      <ul class="finds part"><li data-f="glow">light two LEDs in one loop, with the resistor</li><li data-f="three">measure the volts across the resistor and across each LED</li><li data-f="gone">pull out one LED while it's on, but first say what will happen</li></ul><p class="found" aria-live="polite"></p><button class="link" id="skip">skip this page</button></div>`,
    wire({ $, all, memory, ready, keep }) {
      const seen = new Set();
      let lit = false;
      const ok = f => { $(`[data-f=${f}]`).className = "ok"; };
      Board.create($(".lab"), { id: "s1", tools: ["wire", "res", "led", "volt"], saved: memory.lab, save: x => { memory.lab = x; keep(); }, change({ parts, on, sol, probes }) {
        const leds = parts.filter(p => p.kind === "led"), res = parts.find(p => p.kind === "res"), amps = leds.map(p => sol.amps[p.id] || 0);
        const together = on && leds.length === 2 && res && amps.every(a => a > .001 && Math.abs(a - amps[0]) < a * .01) && Math.abs(Math.abs(sol.amps[res.id]) - amps[0]) < amps[0] * .01;
        if (together) { lit = true; ok("glow"); }
        if (together && probes) {
          const [x, y] = probes.map(sol.root);
          for (const p of [res, ...leds]) { const [a, b] = [sol.root(p.a), sol.root(p.b)]; if (a === x && b === y || a === y && b === x) seen.add(p.id); }
          if ([res, ...leds].every(p => seen.has(p.id))) { ok("three"); $(".found").textContent = "Three shares of about 2 V each. Together they make the battery's 6."; }
        }
        if (lit && on && leds.length === 1 && !(amps[0] > .0003)) ok("gone");
        if (all(".finds .ok").length === 3) { $(".found").textContent = "Pull either LED and the other goes out too: one gap stops the current everywhere."; $("#skip").hidden = true; ready(); }
      } });
      $("#skip").onclick = () => { $("#skip").hidden = true; ready(); };
    } },

  { left: `<div class="pic"></div>`,
    right: `<p class="soft">At the bench: breadboard, battery box, 470 Ω resistor, two red LEDs, wires</p><h2 id="s" style="margin-top:.6rem"></h2><p class="soft" id="why"></p><button class="do" id="fwd"></button><button class="link" id="bwd">one step back</button>
      <div id="ask" hidden><button class="do" id="yes">both glow</button><button class="do" id="no">nothing happens</button><div class="found" id="help" aria-live="polite"></div></div><p class="part"><button class="link" id="skip">save the bench for later</button></p>`,
    wire({ $, all, memory, ready, keep, built, later }) {
      let step = memory.step ?? 0;
      const draw = () => {
        const last = step === STEPS.length - 1;
        $(".pic").innerHTML = board(step);
        $("#s").textContent = `${step + 1}. ${STEPS[step][0]}`; $("#why").textContent = STEPS[step][1];
        $("#fwd").textContent = "done, next step"; $("#fwd").hidden = last; $("#bwd").hidden = !step; $("#ask").hidden = !last; $("#help").textContent = "";
        if (memory.step !== step) { memory.step = step; keep(); }
      };
      $("#fwd").onclick = () => { step++; draw(); };
      $("#bwd").onclick = () => { step--; draw(); };
      $("#skip").onclick = later;
      $("#yes").onclick = () => { $("#help").textContent = "That's your first circuit. Now pull one LED out and say what will happen before you look."; $("#skip").hidden = true; built(); ready(); };
      $("#no").onclick = () => { $("#help").innerHTML = "Good, now you get to find a fault. Switch off after each check.<ol class='finds'><li>Is either LED the wrong way round? Turn one, then the other.</li><li>Does LED B's long leg share column 9 with LED A's short leg?</li><li>Are both wires in the rails you think they are?</li><li>Is the battery really giving 6 V? Measure across the rails.</li></ol>"; };
      draw();
    } },

  { left: `<h1>Now measure your own loop.</h1><p>Set the meter to DC volts, leave the LEDs lit, and touch the two probes to the two ends of each part.</p><p class="soft">Say each number before you look. Yours won't be exactly 2.0: LEDs vary, and fresh batteries give more than 6 V.</p>`,
    right: `<div class="read">${[["bat", "across the + and − rails"], ["res", "across the resistor"], ["a", "across LED A"], ["b", "across LED B"]].map(([id, t]) => `<label for="r-${id}">${t}<span><input id="r-${id}" data-r="${id}" inputmode="decimal" autocomplete="off">V</span></label>`).join("")}</div><p class="found" id="sum" aria-live="polite"></p><button class="link" id="skip">skip for now</button>`,
    wire({ $, all, memory, ready, keep, onward }) {
      const reads = memory.reads ??= {};
      const sum = () => {
        const [b, r, x, y] = ["bat", "res", "a", "b"].map(k => parseFloat((reads[k] || "").replace(",", ".")));
        if (![b, r, x, y].every(Number.isFinite)) { $("#sum").textContent = ""; return; }
        const t = r + x + y, off = Math.abs(t - b), n = v => v.toFixed(2);
        $("#sum").textContent = `Your three parts add up to ${n(t)} V, and your battery gives ${n(b)} V. ` + (off <= .1 ? `So it holds on your bench too. Your resistor's ${n(r)} V means about ${one(r / 470 * 1000)} mA is flowing.` : "What could explain the gap? Measure all four again with the LEDs lit, and check that each probe touches only the part you mean.");
        if (off <= .1) { $("#skip").hidden = true; ready(); }
      };
      all("[data-r]").forEach(i => { i.value = reads[i.dataset.r] || ""; i.oninput = () => { reads[i.dataset.r] = i.value; keep(); sum(); }; });
      $("#skip").onclick = onward;
      sum();
    } },

  { left: `<h1>LED B gets everything LED A got.</h1><p>Say it aloud, as you would to a friend: why? And what do the LEDs use, if they don't use up the current?</p><button class="do">I've said it</button>`,
    right: `<div id="own" hidden><p class="soft">Something like:</p><p>It's one loop, so whatever passes A has to pass B. What each part takes is a share of the battery's push, and the shares add up to all of it.</p>
      <div class="part"><p class="soft">If you keep one thing from today:</p><h2 class="hot">The current goes all the way round. The push gets shared out.</h2></div>
      <p class="soft part">Next time: double the resistor. Is the LED half as bright?</p></div>`,
    wire({ $, all, memory, ready, keep }) { $(".do").onclick = e => { $("#own").hidden = false; e.currentTarget.hidden = true; ready(); }; } }
];

return {
  title: "One loop", about: "two LEDs and one path for the current, about 30 minutes", keep: "The current goes all the way round. The push gets shared out.",
  idea: ["current and voltage", "Current is how much flows past a point. It's the same all the way round a loop, because nothing is used up. Voltage is the push from one side of a part to the other. Round a loop, the parts share out all of the battery's push."],
  bench: [8, 9], parts: KIT.map(k => k[0]).filter(k => k !== "paper"), pages
};
})();
if (typeof module !== "undefined") module.exports = Session1;
