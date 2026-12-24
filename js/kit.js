// What the sessions share: parts you can tap, questions, the page before the first, the bench page, and the drawn breadboard.
const Kit = (() => {
// Makes an SVG part work by tap and by keyboard, and keeps the focus after a redraw.
function tap({ $, all }, attr, fn) {
  all(`[data-${attr}]`).forEach(g => {
    const go = () => { const k = g.dataset[attr]; fn(k); $(`[data-${attr}="${k}"]`)?.focus({ preventScroll: true }); };
    g.onclick = go;
    g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
  });
}

function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// A question with one answer that fits. A wrong tap gets a question that leads back, never a cross. Only the quizzes count a miss.
function pick(el, q, right, miss = () => {}) {
  el.innerHTML = `<h2>${q.ask}</h2><div class="choices">${shuffle([q.right, ...q.others.map(o => o[0])]).map(t => `<button>${t}</button>`).join("")}</div><p class="found" aria-live="polite"></p>`;
  const picks = [...el.querySelectorAll("button")], say = el.querySelector(".found");
  picks.forEach(b => b.onclick = () => {
    const other = q.others.find(o => o[0] === b.textContent);
    if (other) { miss(); b.className = "out"; say.textContent = other[1]; return; }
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

// ---- One loop: a battery, up to two resistors along the top, up to three LEDs down the side. What's in volts and amps is written beside it. ----
// gap is a break in the wire. With spots, the places on the wire can be tapped.
const PLACES = { start: [105, 50, "between the battery and the resistor"], mid: [335, 50, "after the resistor"], between: [390, 168, "between the two LEDs"], back: [230, 280, "on the way back to the battery"] };
function loop({ volts = 6, res, leds, amps = {}, gap, spots }) {
  const ys = [[], [165], [112, 222], [95, 165, 235]][leds.length], xs = [[], [230], [170, 290]][res.length], battery = typeof volts === "number" ? volts + " V" : volts;
  const at = Object.entries(PLACES).filter(([id]) => leds.length === 2 || id !== "between");
  return `<svg class="loop" viewBox="0 0 460 330" role="${spots ? "group" : "img"}" aria-label="One loop: a ${battery} battery, ${res.map(r => (r.ohms || "a resistor") + (r.volts ? ` with ${r.volts} across it` : "")).join(", ")} and ${leds.map(l => `LED ${l.name}${l.volts ? ` with ${l.volts} across it` : ""}, ${l.lit ? "lit" : "dark"}`).join(", ")}${amps.start ? `. Current at the start: ${amps.start}` : ""}${amps.back ? `. Current on the way back: ${amps.back}` : ""}">
    <path d="M70 150V50H390V280H70V180" stroke="var(--ink)" stroke-width="2"/><path d="M46 150H94M57 180H83" stroke="var(--ink)" stroke-width="2.6"/><rect x="66" y="152" width="8" height="26" fill="var(--paper)"/><text x="100" y="146">+</text><text x="100" y="172">${battery}</text>
    ${res.map((r, i) => `<rect x="${xs[i] - 45}" y="36" width="90" height="28" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><text x="${xs[i]}" y="92" text-anchor="middle">${r.ohms}</text>${r.volts ? `<text class="big" x="${xs[i]}" y="20" text-anchor="middle">${r.volts}</text>` : ""}`).join("")}
    ${leds.map((l, i) => `<circle cx="390" cy="${ys[i]}" r="36" fill="var(--glow)" opacity="${l.lit ? .1 + l.lit * .45 : 0}"/><path d="M374 ${ys[i] - 14}H406L390 ${ys[i] + 14}Z" fill="${l.lit ? "var(--lit)" : "var(--paper)"}" stroke="var(--ink)" stroke-width="2"/><path d="M374 ${ys[i] + 14}H406" stroke="var(--ink)" stroke-width="2.6"/>
      <text x="344" y="${ys[i] + 6}" text-anchor="end">LED${l.name ? " " + l.name : ""}</text>${l.volts ? `<text class="big" x="262" y="${ys[i] + 6}" text-anchor="end">${l.volts}</text>` : ""}`).join("")}
    ${gap ? `<rect x="${PLACES[gap][0] - 9}" y="${PLACES[gap][1] - 5}" width="18" height="10" fill="var(--paper)"/>` : ""}
    ${Object.entries(amps).map(([id, t]) => `<circle cx="${PLACES[id][0]}" cy="${PLACES[id][1]}" r="9" fill="var(--accent)"/><text class="big" x="${PLACES[id][0]}" y="${PLACES[id][1] + (id === "back" ? 32 : -22)}" text-anchor="middle">${t}</text>`).join("")}
    ${spots ? at.map(([id, [x, y, name]]) => `<g role="button" tabindex="0" data-s="${id}" aria-label="the wire ${name}${id === gap ? ", which has a gap" : ""}"><circle cx="${x}" cy="${y}" r="28" fill="var(--accent)" fill-opacity=".07" stroke="var(--accent)" stroke-opacity=".6" stroke-dasharray="3 5"/></g>`).join("") : ""}</svg>`;
}

// ---- The breadboard, top half: two long rails, then columns 1 to 14 of five joined holes. ----
const cx = c => 26 + c * 29, ry = r => 96 + r * 25;
const draw = {
  plus: c => `<path d="M${cx(c)} 30V${ry(0)}" stroke="#c2362b" stroke-width="4"/>`,
  minus: c => `<path d="M${cx(c)} 56V${ry(0)}" stroke="#1b1b1b" stroke-width="4"/>`,
  // A 470 Ω resistor: yellow, violet, brown. With a black third band it is 47 Ω.
  res(a, b, third = "#7a4a21") { const m = cx((a + b) / 2), y = ry(2); return `<path d="M${cx(a)} ${y}H${cx(b)}" stroke="#66645f" stroke-width="2"/><rect x="${m - 30}" y="${y - 9}" width="60" height="18" rx="7" fill="#e6d3ae" stroke="#8b8983"/>${[[-17, "#e0b400"], [-5, "#7d4fa0"], [7, third]].map(([d, c]) => `<path d="M${m + d} ${y - 8}v16" stroke="${c}" stroke-width="5" stroke-linecap="butt"/>`).join("")}`; },
  // Long leg in column a, short leg in the next. lit is how strongly it glows, 0 to 1.
  led(a, row, name, lit) { const x = (cx(a) + cx(a + 1)) / 2; return `<path d="M${cx(a)} ${ry(row)}V222H${x - 5}M${cx(a + 1)} ${ry(row)}V222H${x + 5}" stroke="#66645f" stroke-width="2"/>${lit ? `<circle cx="${x}" cy="236" r="26" fill="#e2402f" opacity="${.3 * lit}"/>` : ""}<circle cx="${x}" cy="236" r="12" fill="${lit ? "#e2402f" : "#e2a59f"}" stroke="#c2362b" stroke-width="1.5"/><text x="${x}" y="272" text-anchor="middle">${name}</text>`; }
};
function breadboard(label, cols, parts) {
  return `<svg class="face" viewBox="0 0 460 286" role="img" aria-label="${label}">
    <rect x="8" y="8" width="444" height="270" rx="10" fill="var(--board)" stroke="#d9d7d1"/>
    <path d="M44 30H434" stroke="#c2362b" stroke-width="9" stroke-opacity=".22"/><path d="M44 56H434" stroke="#24598c" stroke-width="9" stroke-opacity=".22"/>
    <text x="20" y="36">+</text><text x="20" y="62">−</text>
    ${cols.map(c => `<path d="M${cx(c)} ${ry(0)}V${ry(4)}" stroke="#24598c" stroke-width="13" stroke-opacity=".14"/>`).join("")}
    ${Array.from({ length: 14 }, (_, i) => i + 1).map(c => `<text x="${cx(c)}" y="83" text-anchor="middle" style="font-size:13px">${c}</text>${[30, 56, ...[0, 1, 2, 3, 4].map(ry)].map(y => `<circle cx="${cx(c)}" cy="${y}" r="2.6" fill="#8b8983"/>`).join("")}`).join("")}
    <path d="M452 30H${cx(14)}" stroke="#c2362b" stroke-width="4"/><path d="M452 56H${cx(14)}" stroke="#1b1b1b" stroke-width="4"/>
    ${parts}</svg>`;
}

// Building it with real parts, one step at a time. yes is what you see when it works, checks what to look at when it doesn't.
const bench = (parts, steps, board, yes, well, checks) => ({ left: `<div class="pic"></div>`,
    right: `<p class="soft">At the bench: ${parts}</p><h2 id="s" style="margin-top:.6rem"></h2><p class="soft" id="why"></p><button class="do" id="fwd"></button><button class="link" id="bwd">one step back</button>
      <div id="ask" hidden><button class="do" id="yes">${yes}</button><button class="do" id="no">nothing happens</button><div class="found" id="help" aria-live="polite"></div></div><p class="part"><button class="link" id="skip">save the bench for later</button></p>`,
    wire({ $, all, memory, ready, keep, built, later }) {
      let step = memory.step ?? 0;
      const draw = () => {
        const last = step === steps.length - 1;
        $(".pic").innerHTML = board(step);
        $("#s").textContent = `${step + 1}. ${steps[step][0]}`; $("#why").textContent = steps[step][1];
        $("#fwd").textContent = "done, next step"; $("#fwd").hidden = last; $("#bwd").hidden = !step; $("#ask").hidden = !last; $("#help").textContent = "";
        if (memory.step !== step) { memory.step = step; keep(); }
      };
      $("#fwd").onclick = () => { step++; draw(); };
      $("#bwd").onclick = () => { step--; draw(); };
      $("#skip").onclick = later;
      $("#yes").onclick = () => { $("#help").textContent = well; $("#skip").hidden = true; built(); ready(); };
      $("#no").onclick = () => { $("#help").innerHTML = "Good, now you get to find a fault. Switch off after each check.<ol class='finds'>" + checks.map(c => `<li>${c}</li>`).join("") + "</ol>"; };
      draw();
    } });

return { tap, shuffle, pick, prep, bench, loop, breadboard, draw };
})();
if (typeof module !== "undefined") module.exports = Kit;
