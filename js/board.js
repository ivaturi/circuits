// The practice board: pick a part, tap two holes, switch on, measure. The sums are in sim.js.
const Board = (() => {
  const COLS = 17, ROWS = "abcdefghij", W = 460, H = 356;
  const cx = c => 24 + c * 24.4, cy = r => ({ "+": 26, "-": 50 })[r] ?? 98 + ROWS.indexOf(r) * 24 + (ROWS.indexOf(r) > 4 ? 14 : 0);
  const xy = h => [cx(+h.slice(1)), cy(h[0])];
  const HOLES = ["+", "-", ...ROWS].flatMap(r => Array.from({ length: COLS }, (_, i) => r + (i + 1)));
  const OHMS = [47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000], FARADS = [10, 100, 470];
  const ohm = v => v >= 1e6 ? +(v / 1e6).toPrecision(3) + " MΩ" : v >= 1000 ? +(v / 1000).toPrecision(3) + " kΩ" : +v.toPrecision(3) + " Ω";
  const BANDS = ["#1b1b1b", "#7a4a21", "#c2362b", "#e07b1f", "#e0b400", "#3f9a4c", "#24598c", "#7d4fa0", "#8b8983", "#fff"];
  const bands = v => { const e = Math.floor(Math.log10(v)) - 1, d = Math.round(v / 10 ** e); return [Math.floor(d / 10), d % 10, e].map(i => BANDS[i]); };
  const TOOLS = {
    wire: ["wire", "Tap the two holes the wire should join."], res: ["resistor", "Tap a hole for each leg. Either way round is fine."],
    led: ["LED", "Tap the hole for the long leg first, then the short one."], cap: ["capacitor", "Tap the hole for the long leg first. It goes towards the +."],
    amm: ["current meter", "It has to be part of the loop. Make a gap, then tap both sides of it."],
    volt: ["voltmeter", "Tap where the red probe goes, then the black one."], ohm: ["ohmmeter", "Battery off. Tap where the red probe goes, then the black one."]
  };
  const say = h => h[0] === "+" ? "the + rail" : h[0] === "-" ? "the − rail" : "hole " + h;
  const strip = h => h[0] === "+" || h[0] === "-" ? h[0] : Sim.net(h);
  const fmt = v => (Math.abs(v) < .005 ? 0 : v).toFixed(2).replace("-", "−") + " V";
  const mA = a => { const m = Math.abs(a) * 1000; return (m < .005 ? "0" : m < 1 ? m.toFixed(2) : m.toFixed(1)) + " mA"; };

  function create(el, o) {
    let s = { parts: [], on: false, battery: "fresh", ...structuredClone(o.saved || {}), on: false };
    let tool = null, first = null, hover = null, drag = null, sel = null, probes = [], note = "", fault = null, mem = {}, sol, shown = 0, last = 0, past = [], colour = "red", ohms = 470, farads = 470;
    el.innerHTML = `<div class="tray" role="group" aria-label="Parts and meters">${o.tools.map(t => `<button data-tool="${t}" aria-pressed="false">${TOOLS[t][0]}</button>`).join("")}</div>
      <svg class="bb" viewBox="0 0 ${W} ${H}" role="group" aria-label="Breadboard"><g></g><g class="live"></g></svg>
      <div class="desk"><button class="do" data-do="power" aria-pressed="false"></button><button class="link" data-do="undo">undo</button><button class="link" data-do="clear">clear</button>${o.battery ? `<button class="link" data-do="battery"></button>` : ""}<button class="link" data-do="hint">I'm stuck</button></div>
      <p class="status" aria-live="polite"></p><div class="chosen"></div>
      <details class="typed"><summary>Type the holes instead</summary><form><input aria-label="first hole" name="a" placeholder="a3" autocomplete="off" autocapitalize="none"><input aria-label="second hole" name="b" placeholder="+3" autocomplete="off" autocapitalize="none"><button class="link">place it</button></form><p>Rows a to j and columns 1 to ${COLS}. The rails are + and −, such as +3 or -10. Pick a part or meter first.</p></details>`;
    const q = x => el.querySelector(x), svg = q("svg"), live = q(".live");
    q("svg > g").innerHTML = `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="10" fill="var(--board)" stroke="#d9d7d1"/><path d="M${cx(1) - 8} 26H${cx(COLS) + 8}" stroke="#c2362b" stroke-width="13" stroke-opacity=".16"/><path d="M${cx(1) - 8} 50H${cx(COLS) + 8}" stroke="#24598c" stroke-width="13" stroke-opacity=".16"/><path d="M14 215H${W - 14}" stroke="var(--groove)" stroke-width="9"/>
      <text x="22" y="32" text-anchor="middle">+</text><text x="22" y="56" text-anchor="middle">−</text>${[...ROWS].map(r => `<text x="22" y="${cy(r) + 4}" text-anchor="middle" class="tiny">${r}</text>`).join("")}${Array.from({ length: COLS }, (_, i) => `<text x="${cx(i + 1)}" y="80" text-anchor="middle" class="tiny">${i + 1}</text>`).join("")}
      ${HOLES.map(h => { const [x, y] = xy(h); return `<circle cx="${x}" cy="${y}" r="2.7" fill="#8b8983"/>`; }).join("")}`;

    const circ = () => ({ parts: s.parts, on: s.on, battery: s.battery, probes: tool === "volt" ? probes : [] });
    const find = id => s.parts.find(p => p.id === id);
    const ledName = p => { const all = s.parts.filter(x => x.kind === "led"); return all.length > 1 ? "LED " + "ABCDEFGHIJ"[all.indexOf(p)] : "the LED"; };
    const name = p => p.kind === "led" ? ledName(p) : p.kind === "res" ? `the ${ohm(p.value)} resistor` : p.kind === "cap" ? `the ${p.value} µF capacitor` : p.kind === "amm" ? "the current meter" : "the wire";
    const taken = (h, but) => s.parts.some(p => p !== but?.p && p.a === h || p !== but?.p && p.b === h || but && p === but.p && p[but.end === "a" ? "b" : "a"] === h);
    const remember = () => { past.push(structuredClone(s.parts)); if (past.length > 50) past.shift(); };
    // Looking at a board isn't changing it, and a broken circuit you were given isn't yours to keep.
    const mine = () => JSON.stringify([s.parts, s.battery]);
    let kept = mine();
    const store = () => { if (!fault && mine() !== kept) { kept = mine(); o.save?.({ parts: structuredClone(s.parts), battery: s.battery }); } };

    // ---- one moment of the circuit, and what it does to the parts ----
    // A capacitor gulps a big current for a few milliseconds as it fills. That's harmless, so too much only counts once it lasts.
    let since = {};
    const lasts = (id, much, dt, wait) => { since[id] = much ? (since[id] || 0) + dt : 0; return much && (since[id] > wait || !s.parts.some(p => p.kind === "cap")); };
    function step(dt) {
      sol = Sim.solve(circ(), mem, dt);
      if (sol.short || lasts("battery", sol.drain > 1, dt, .2)) { s.on = false; note = "Something joins + to − with almost nothing in the way. A real battery would get hot, so I switched it off. Follow the wires from + : where can the current rush through?"; sol = Sim.solve(circ(), mem, dt); return; }
      for (const p of s.parts) {
        const i = Math.abs(sol.amps[p.id] || 0);
        if (p.kind === "led" && !p.burnt && lasts(p.id, i > .05, dt, .02)) { p.burnt = true; note = `${cap(name(p))} flashed and burnt out: ${Math.round(i * 1000)} mA went through it, and about 20 is its limit. What was there to hold the current back? Tap it to swap in a new one.`; sol = Sim.solve(circ(), mem, dt); store(); }
        else if (p.kind === "led" && i > .02 && i <= .05 && !p.burnt) note = `${cap(name(p))} is carrying ${mA(i)}. It won't last long above 20.`;
        else if (p.kind === "res" && lasts(p.id, i * i * p.value > .25, dt, .5)) note = `${cap(name(p))} is getting hot. Small ones are made for a quarter of a watt.`;
        else if (p.kind === "amm" && lasts(p.id, i > .4, dt, .2)) { s.on = false; note = "That would blow the meter's fuse. A current meter hardly resists at all, so it needs something else in the loop."; sol = Sim.solve(circ(), mem, dt); }
        else if (p.kind === "cap" && (mem.cap[p.id] || 0) < -1) note = `${cap(name(p))} is the wrong way round, which can ruin a real one. Which leg should face the +?`;
      }
    }
    const cap = t => t[0].toUpperCase() + t.slice(1);

    function part(p) {
      const [x1, y1] = xy(p.a), [x2, y2] = xy(p.b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1) || 1, turn = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      const ring = sel === p.id ? `stroke="#24598c" stroke-width="2.5"` : `stroke="#66645f" stroke-width="1"`, legs = `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${sel === p.id ? "#24598c" : "#66645f"}" stroke-width="2.4"/>`;
      if (p.kind === "wire") {
        const rails = p.a[0] + p.b[0], c = rails.includes("+") ? "#c2362b" : rails.includes("-") ? "#1b1b1b" : ["#3f7f5f", "#b8741a", "#6d4f9a"][p.id % 3], bow = Math.min(26, d * .16);
        return `<path d="M${x1} ${y1}Q${mx + (y2 - y1) / d * bow} ${my - (x2 - x1) / d * bow} ${x2} ${y2}" stroke="${c}" stroke-width="${sel === p.id ? 6 : 4}" stroke-opacity=".88"/>`;
      }
      if (p.kind === "res") { const w = Math.max(20, Math.min(50, d - 10)); return `${legs}<g transform="translate(${mx} ${my}) rotate(${turn})"><rect x="${-w / 2}" y="-8" width="${w}" height="16" rx="6" fill="#e6d3ae" ${ring}/>${bands(p.value).map((c, i) => `<path d="M${(i - 1.2) * w / 4.4} -7.5v15" stroke="${c}" stroke-width="${w / 9}" stroke-linecap="butt"/>`).join("")}</g>`; }
      if (p.kind === "led") {
        const c = Sim.LEDS[p.color].hex, g = Math.min(1, Math.sqrt(Math.max(0, sol?.amps[p.id] || 0) * 100)), s2 = 10 / d, lit = g > .02;
        return `${legs}${lit ? `<circle cx="${mx}" cy="${my}" r="${14 + 14 * g}" fill="${c}" opacity="${.12 + .4 * g}"/>` : ""}<circle cx="${mx}" cy="${my}" r="10.5" fill="${p.burnt ? "#4a4845" : c}" fill-opacity="${p.burnt ? 1 : .35 + .65 * g}" ${sel === p.id ? ring : `stroke="${p.burnt ? "#1b1b1b" : c}" stroke-width="1.5"`}/><path d="M${mx - (x2 - x1) / d * 5} ${my - (y2 - y1) / d * 5}m-3 0h6m-3 -3v6" stroke="#1b1b1b" stroke-width="1.3"/>
          ${s.parts.filter(x => x.kind === "led").length > 1 ? `<text x="${mx + (y2 - y1) * s2 * 2}" y="${my + (x2 - x1 >= 0 ? 1 : 1) * (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? 25 : 5)}" text-anchor="middle" class="tag">${ledName(p).slice(4)}</text>` : ""}`;
      }
      if (p.kind === "cap") return `${legs}<rect x="${mx - 13}" y="${my - 15}" width="26" height="30" rx="4" fill="#2f4a6d" ${ring}/><path d="M${mx + (x2 >= x1 ? 9 : -9)} ${my - 13}v26" stroke="#c9d3df" stroke-width="5" stroke-linecap="butt"/><text x="${mx}" y="${my + 4}" text-anchor="middle" class="tiny" style="fill:#fff">${p.value}</text>`;
      return `${legs}<rect x="${mx - 32}" y="${my - 11}" width="64" height="22" rx="5" fill="#fff8d9" ${ring}/><text x="${mx}" y="${my + 5}" text-anchor="middle" class="read">${mA(sol?.amps[p.id] || 0)}</text>`;
    }

    function draw() {
      const glow = [first, hover, drag?.to].filter(Boolean), strips = [...new Set(glow.map(strip))];
      live.innerHTML = strips.map(n => n === "+" || n === "-" ? `<path d="M${cx(1)} ${cy(n)}H${cx(COLS)}" stroke="#24598c" stroke-width="17" stroke-opacity=".28"/>` : `<path d="M${cx(+n.slice(1))} ${cy(n[0] === "t" ? "a" : "f")}V${cy(n[0] === "t" ? "e" : "j")}" stroke="#24598c" stroke-width="17" stroke-opacity=".22"/>`).join("")
        + `<path d="M${W} 26H${cx(COLS)}" stroke="#c2362b" stroke-width="4"/><path d="M${W} 50H${cx(COLS)}" stroke="#1b1b1b" stroke-width="4"/>`
        + [...s.parts].sort((a, b) => (a.kind !== "wire") - (b.kind !== "wire")).map(part).join("")
        + (drag ? `<path d="M${xy(drag.p[drag.end === "a" ? "b" : "a"]).join(" ")}L${xy(drag.to).join(" ")}" stroke="#24598c" stroke-width="2" stroke-dasharray="3 5"/>` : "")
        + glow.map(h => { const [x, y] = xy(h); return `<circle cx="${x}" cy="${y}" r="7" stroke="#24598c" stroke-width="2"/>`; }).join("")
        + probes.map((h, i) => { const [x, y] = xy(h), side = i ? 1 : -1; return `<path d="M${x} ${y}l${side * 9} 16" stroke="#66645f" stroke-width="2.5"/><path d="M${x + side * 9} ${y + 16}l${side * 15} 27" stroke="${i ? "#1b1b1b" : "#c2362b"}" stroke-width="8" stroke-opacity=".85"/>`; }).join("");
      shown = performance.now();
    }

    function reading() {
      if (probes.length < 2) return "";
      if (tool === "volt") return `<b>${fmt(sol.volts(probes[0]) - sol.volts(probes[1]))}</b> from ${say(probes[0])} to ${say(probes[1])}`;
      if (s.on) return "Switch the battery off first. An ohmmeter pushes its own small current through.";
      const r = Sim.ohms({ ...circ(), probes });
      return `<b>${r === Infinity ? "OL" : r < .5 ? "0 Ω" : ohm(r)}</b> ${r === Infinity ? "means no path the meter can see" : `from ${say(probes[0])} to ${say(probes[1])}`}`;
    }
    function words() {
      const t = tool && TOOLS[tool], aim = drag?.to || hover;
      q(".status").innerHTML = aim ? `${cap(say(aim))}. Let go to choose it.` : note || (probes.length === 2 && reading()) || (first && tool ? `${cap(say(first))}, then the other ${tool === "volt" || tool === "ohm" ? "probe" : "end"}.` : t ? t[1] : s.parts.length ? "Tap a part to change it, or drag one of its ends to another hole." : "Pick a part above, then tap two holes.");
    }
    function chosen() {
      const p = find(sel), box = q(".chosen");
      const values = tool === "res" || p?.kind === "res" ? OHMS.map(v => [v, ohm(v), v === (p ? p.value : ohms)]) : tool === "cap" || p?.kind === "cap" ? FARADS.map(v => [v, v + " µF", v === (p ? p.value : farads)]) : tool === "led" || p?.kind === "led" ? Object.keys(Sim.LEDS).map(v => [v, v, v === (p ? p.color : colour)]) : [];
      const pickable = o.values && values.length && !fault ? `<label>Which one?<select id="${o.id}-value">${values.map(([v, t, on]) => `<option value="${v}"${on ? " selected" : ""}>${t}</option>`).join("")}</select></label>` : "";
      box.innerHTML = p ? `<span>${cap(name(p))}, ${say(p.a)} to ${say(p.b)}</span>${pickable}${"led cap".includes(p.kind) ? `<button class="link" data-do="turn">turn it round</button>` : ""}${p.burnt ? `<button class="link" data-do="new">swap in a new one</button>` : ""}<button class="link" data-do="remove">take it out</button>${fault ? `<button class="link" data-do="accuse">this is the broken one</button>` : ""}` : pickable;
      const pick = box.querySelector("select");
      if (pick) pick.onchange = () => { const v = pick.value; if (p) { remember(); if (p.kind === "led") { p.color = v; p.burnt = false; } else p.value = +v; changed(); } else if (tool === "led") colour = v; else if (tool === "cap") farads = +v; else ohms = +v; };
    }
    function panel() {
      el.querySelectorAll("[data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === tool));
      const pw = q("[data-do=power]"); pw.textContent = s.on ? "switch off" : "switch on"; pw.setAttribute("aria-pressed", s.on);
      q("[data-do=undo]").disabled = !past.length; q("[data-do=clear]").disabled = !s.parts.length;
      if (o.battery) q("[data-do=battery]").textContent = "battery: " + s.battery;
      svg.style.touchAction = tool ? "none" : "manipulation";
      words(); chosen();
    }
    const tell = () => o.change?.({ parts: s.parts, on: s.on, battery: s.battery, sol, probes: tool === "volt" && probes.length === 2 ? probes : null });
    // Everything goes through here: solve, draw, tell the lesson.
    function changed() { note = ""; for (const p of s.parts) if (!mem.led?.[p.id] && mem.led) mem.led[p.id] = 0; step(1e-4); draw(); panel(); store(); tell(); wake(); }

    // Capacitors take time, so the board only runs while there is one on it.
    let running = false;
    function wake() { if (!running && s.parts.some(p => p.kind === "cap")) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
    function tick(now) {
      if (!svg.isConnected || !s.parts.some(p => p.kind === "cap")) { running = false; return; }
      const gone = Math.max(0, (now - last) / 1000), n = Math.min(400, Math.ceil(gone / .02)), was = note, on = s.on; last = now;
      for (let i = 0; i < n; i++) step(gone / n);
      if (now - shown > 60) { draw(); if (was !== note || on !== s.on) panel(); else words(); tell(); }
      requestAnimationFrame(tick);
    }

    function choose(h) {
      note = "";
      if (tool === "volt" || tool === "ohm") { if (probes.length === 2) probes = []; probes.push(h); first = probes.length === 1 ? h : null; changed(); return; }
      if (taken(h)) { note = `There's already a leg in ${say(h)}. Any free hole in the same strip does the same job.`; draw(); panel(); return; }
      if (!first) { first = h; draw(); panel(); return; }
      if (h === first) { first = null; draw(); panel(); return; }
      remember();
      s.parts.push({ id: 1 + Math.max(0, ...s.parts.map(p => p.id)), kind: tool, a: first, b: h, ...(tool === "res" ? { value: ohms } : tool === "cap" ? { value: farads } : tool === "led" ? { color: colour } : {}) });
      first = null; tool = null; changed();
    }

    // ---- fingers, pens and mice ----
    const point = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const nearest = ([x, y]) => HOLES.reduce((b, h) => { const [a, c] = xy(h), d = Math.hypot(a - x, c - y); return d < b[1] ? [h, d] : b; }, [null, 30])[0];
    function hit([x, y]) {
      let best = [null, 14];
      for (const p of s.parts) for (const end of ["a", "b"]) { const [a, b] = xy(p[end]), d = Math.hypot(a - x, b - y); if (d < best[1]) best = [{ p, end }, d]; }
      let body = [null, 15];
      for (const p of s.parts) { const [a, b] = xy(p.a), [c, d] = xy(p.b), t = Math.max(.2, Math.min(.8, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), far = Math.hypot(a + t * (c - a) - x, b + t * (d - b) - y); if (far < body[1]) body = [{ p }, far]; }
      return best[0] && best[1] <= body[1] + 3 ? best[0] : body[0];
    }
    let down = false;
    svg.onpointerdown = e => {
      if (e.button) return;
      const at = point(e); down = true;
      if (tool) { svg.setPointerCapture(e.pointerId); hover = nearest(at); draw(); words(); return; }
      const h = hit(at);
      if (h?.end && !fault) { svg.setPointerCapture(e.pointerId); drag = { ...h, to: h.p[h.end], moved: false }; }
      else { sel = h?.p.id ?? null; note = ""; draw(); panel(); }
    };
    svg.onpointermove = e => {
      if (!down && e.pointerType !== "mouse") return;
      const h = nearest(point(e));
      if (drag) { if (h && h !== drag.to) { drag.to = h; drag.moved = true; draw(); words(); } }
      else if (tool && h !== hover) { hover = h; draw(); if (down) words(); }
    };
    svg.onpointerup = () => {
      if (!down) return; down = false;
      if (drag) {
        const d = drag; drag = null;
        if (!d.moved) { sel = d.p.id; note = ""; draw(); panel(); }
        else if (taken(d.to, d)) { note = `There's already a leg in ${say(d.to)}.`; draw(); panel(); }
        else if (d.to !== d.p[d.end]) { remember(); find(d.p.id)[d.end] = d.to; sel = null; changed(); }
        else { draw(); panel(); }
      } else if (tool && hover) { const h = hover; hover = null; choose(h); }
    };
    svg.onpointercancel = () => { down = false; drag = hover = null; draw(); words(); };
    svg.onpointerleave = () => { if (!down && hover) { hover = null; draw(); words(); } };
    // A finger dragging a leg must not scroll the page away.
    svg.addEventListener("touchstart", e => { if (tool || drag) e.preventDefault(); }, { passive: false });

    function useTool(t) { tool = tool === t ? null : t; first = hover = sel = null; probes = []; changed(); }
    el.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tool) return useTool(b.dataset.tool);
      const p = find(sel), act = {
        power() { s.on = !s.on; changed(); }, undo() { s.parts = past.pop() || []; sel = first = null; fault = null; mem = {}; changed(); },
        clear() { remember(); s.parts = []; s.on = false; sel = first = null; probes = []; fault = null; mem = {}; changed(); },
        battery() { s.battery = s.battery === "fresh" ? "tired" : "fresh"; changed(); },
        turn() { remember(); [p.a, p.b] = [p.b, p.a]; delete mem.led[p.id]; if (mem.cap) mem.cap[p.id] = -(mem.cap[p.id] || 0); changed(); }, new() { p.burnt = false; changed(); },
        remove() { if (fault) return; remember(); s.parts = s.parts.filter(x => x !== p); if (mem.cap) delete mem.cap[p.id]; sel = null; changed(); },
        accuse() { const right = p.bad; if (right) { p.bad = false; fault = null; sel = null; } changed(); note = right ? "Yes, that was it, and it's mended. How did the voltage give it away?" : `Not that one. What does the voltmeter say across ${name(p)}, and what would you expect if it were broken?`; panel(); },
        hint() { note = hint(); draw(); panel(); }
      }[b.dataset.do];
      act?.();
    };
    q("form").onsubmit = e => {
      e.preventDefault();
      const [a, b] = ["a", "b"].map(n => e.target.elements[n].value.trim().toLowerCase().replace("−", "-"));
      if (!tool) note = "Pick a part or a meter first."; else if (![a, b].every(h => HOLES.includes(h))) note = "I don't know one of those holes. Try something like a3, or +3 for the rail."; else { first = null; probes = []; choose(a); if (!note) choose(b); if (!note) e.target.reset(); return; }
      panel();
    };

    // One question at a time, about the first thing that would stop the current.
    function hint() {
      const flat = { ...circ(), on: true, probes: [] }, x = Sim.solve(flat, {}, 1e-4), parts = s.parts, ends = r => parts.filter(p => x.root(p.a) === r || x.root(p.b) === r);
      if (fault) return "Leave it switched on and put the voltmeter across each part in turn. Where are the battery's 6 volts now?";
      if (!parts.length) return "How does the current get from the + rail down to the numbered columns? Start with a wire.";
      if (x.short) return "One path joins + to − with only wire. Which wire would you have to pull to stop that?";
      const lit = parts.filter(p => p.kind === "led" && x.amps[p.id] > .0003);
      for (const p of parts) if (Sim.net(p.a) === Sim.net(p.b)) return `Both ends of ${name(p)} are in the same strip, and those holes are already joined underneath. Why would any current bother to go through it?`;
      for (const p of parts) if (p.burnt) return `${cap(name(p))} is burnt out. Tap it to swap in a new one. What will protect it this time?`;
      if (!parts.some(p => x.root(p.a) === "P" || x.root(p.b) === "P" || x.root(p.a) === x.root("P") || x.root(p.b) === x.root("P"))) return "Nothing touches the + rail yet. How does the current leave the battery?";
      if (!parts.some(p => x.root(p.a) === x.root("N") || x.root(p.b) === x.root("N"))) return "The current can leave the battery. How does it get home to the − rail?";
      for (const p of parts) for (const h of [p.a, p.b]) { const r = x.root(h); if (r !== x.root("P") && r !== x.root("N") && ends(r).filter(z => z.kind !== "wire").length < 2) { hover = h; return `Follow the current to ${say(h)}, at the end of ${name(p)}. What else is plugged into that column? Where can it go from there?`; } }
      const back = parts.find(p => p.kind === "led" && x.volts(p.a) - x.volts(p.b) < -1);
      if (back) return `Every part is connected, but ${name(back)} blocks. Which way does an LED let the current through, and where is its long leg?`;
      const dark = parts.some(p => p.kind === "led") && !lit.length;
      if (dark) return "The loop looks closed. How many volts do the LEDs need between them, and how many does the battery have?";
      return s.on ? "It works. Now take the voltmeter round it, one part at a time." : "It looks complete to me. Say what will happen, then switch it on.";
    }

    const api = {
      hunt() {
        // The session 1 loop, with one part broken where you can't see it.
        s.parts = [["wire", "+3", "a3"], ["res", "c3", "c8"], ["led", "d8", "d9"], ["led", "b9", "b10"], ["wire", "a10", "-10"]].map(([kind, a, b], i) => ({ id: i + 1, kind, a, b, ...(kind === "res" ? { value: 470 } : kind === "led" ? { color: "red" } : {}) }));
        s.parts[o.fault ?? Math.floor(Math.random() * s.parts.length)].bad = true;
        past = []; mem = {}; fault = true; s.on = true; s.battery = "fresh"; tool = first = sel = null; probes = []; changed();
        note = "Everything is in the right place, but it's dark. One part is broken inside. Find it with the voltmeter, then tap that part and say so."; panel();
      },
      state: () => s
    };
    changed();
    return api;
  }
  return { create, xy, W, H };
})();
