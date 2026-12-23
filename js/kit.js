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

// ---- The breadboard, top half: two long rails, then columns 1 to 14 of five joined holes. ----
const cx = c => 26 + c * 29, ry = r => 96 + r * 25;
const draw = {
  plus: c => `<path d="M${cx(c)} 30V${ry(0)}" stroke="#c2362b" stroke-width="4"/>`,
  minus: c => `<path d="M${cx(c)} 56V${ry(0)}" stroke="#1b1b1b" stroke-width="4"/>`,
  // A 470 Ω resistor: yellow, violet, brown.
  res(a, b) { const m = cx((a + b) / 2), y = ry(2); return `<path d="M${cx(a)} ${y}H${cx(b)}" stroke="#66645f" stroke-width="2"/><rect x="${m - 30}" y="${y - 9}" width="60" height="18" rx="7" fill="#e6d3ae" stroke="#8b8983"/>${[[-17, "#e0b400"], [-5, "#7d4fa0"], [7, "#7a4a21"]].map(([d, c]) => `<path d="M${m + d} ${y - 8}v16" stroke="${c}" stroke-width="5" stroke-linecap="butt"/>`).join("")}`; },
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

return { tap, shuffle, pick, prep, bench, breadboard, draw };
})();
if (typeof module !== "undefined") module.exports = Kit;
