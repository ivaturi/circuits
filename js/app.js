// Home, a lesson page by page, the course, the notebook, activity, settings, sync and versions. The lessons are in session1.js and so on, the quizzes are played in quiz.js.
(() => {
  const app = document.getElementById("app");
  const VERSION = "0.11.0";
  // GitHub's template link for a token named Circuits: gists read and write only, never expires.
  const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?name=Circuits&description=Keeps+your+Circuits+progress+in+a+private+gist&expires_in=none&gists=write";
  const $ = q => app.querySelector(q), all = q => [...app.querySelectorAll(q)];
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const close = to => `<a href="${to}">close</a>`;
  const when = date => new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const written = Lessons.list.length;

  const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M19.2 12.0L21.6 12.0M17.1 17.1L18.8 18.8M12.0 19.2L12.0 21.6M6.9 17.1L5.2 18.8M4.8 12.0L2.4 12.0M6.9 6.9L5.2 5.2M12.0 4.8L12.0 2.4M17.1 6.9L18.8 5.2"/></svg>`;
  function home() {
    const f = Store.finished(), b = Store.built(), next = Lessons.list.findIndex((_, i) => !f[i + 1]) + 1, started = next && Store.placeIn(next).page > 0;
    const quiz = Quiz.suggest(), coming = Lessons.place(written + 1), waiting = Lessons.list.map((l, i) => ({ ...l, n: i + 1 })).filter(l => f[l.n] && !b[l.n]);
    app.innerHTML = `<header class="top"><button id="mode" role="switch" aria-checked="${CircuitsTheme.dark()}" aria-label="dark mode">${SUN}</button></header>
      <div class="home"><p class="brand">circuits</p><p class="note">build it, and know why it works</p>
        ${next ? `<a class="start" href="#lesson-${next}"><small>${Lessons.place(next).stage.toLowerCase()}</small><b>${Lessons.place(next).call}</b><span>${started ? "carry on where you left off" : Lessons.list[next - 1].about}</span></a>`
          : `<a class="start" href="#notebook"><small>${Lessons.place(written).call}</small><b>done</b><span>Your notebook has what you found, and ${coming.call} is being written.</span></a>`}
        ${quiz ? `<a class="quiet" href="#quiz-${quiz.id}">quiz on ${quiz.set.name}: ${Quizzes.STEPS[quiz.step - 1]}</a>` : ""}
        ${waiting.map(l => `<a class="quiet" href="#real-${l.n}">build ${Lessons.place(l.n).call} with real parts</a>`).join("")}
        <a class="quiet" href="#bench">practice board</a><a class="quiet" href="#course">the whole course</a></div>
      <nav class="bottom quietly"><span><a href="#notebook">notebook</a><a href="#quizzes">quiz</a><a href="#activity">activity</a></span><a href="#settings">settings</a></nav>`;
    $("#mode").onclick = CircuitsTheme.toggle;
  }

  // Where to read more: at the end of a session, while you're curious, then in activity and the notebook, to find again.
  const readings = n => `<div class="readings"><p class="soft">To read more:</p>${Lessons.list[n - 1].readings.map(([name, url, kind]) => `<a href="${url}" target="_blank" rel="noopener">${name}<small>${kind}</small></a>`).join("")}</div>`;

  // One page of a lesson. Your place is kept, so you can stop on any page. Once a lesson is finished, no page holds you back.
  // The bench pages need real parts. Without them a lesson goes round the bench, and #real-N opens those pages alone, later.
  function lesson(n, page = Store.placeIn(n).page, real = false) {
    const { pages, bench: [from, to], parts } = Lessons.list[n - 1], { memory } = Store.placeIn(n), done = Store.finished()[n], { stage, call } = Lessons.place(n);
    page = Math.min(page, pages.length - 1);
    const s = pages[page], first = real ? from : 0, end = real ? to : pages.length - 1, last = page === end;
    const round = () => !Store.built()[n] && (memory.later || parts.some(k => !Store.owned()[k]));
    // A visit to the bench keeps what you did there, but never moves your place in a session you're in the middle of.
    const save = at => { const { page, busy } = Store.placeIn(n); if (!real) Store.leftAt(n, at, memory); else if (!busy) Store.leftAt(n, page, memory); };
    const go = at => { save(at); lesson(n, at, real); };
    const later = () => { if (real) return location.hash = "#home"; memory.later = true; go(to + 1); };
    const waits = !real && page === to + 1 && round();
    app.innerHTML = `<header class="top"><a href="#home">circuits</a><span>${stage.toLowerCase()} · ${call}${real ? ", at the bench" : ""}</span></header>
      <div class="ticks" role="img" aria-label="Page ${page - first + 1} of ${end - first + 1}">${pages.slice(first, end + 1).map((_, i) => `<i class="${first + i <= page ? "on" : ""}"></i>`).join("")}</div>
      ${!page && n > 1 ? `<p class="soft recap">Last time: ${Lessons.list[n - 2].keep}</p>` : ""}${waits ? `<p class="soft recap">Building it with real parts is saved for later, on the home page. <button class="link" id="now">I have the parts, build it now</button></p>` : ""}
      <div class="bench"><div>${s.left}</div><div>${s.right}</div></div>
      <nav class="bottom"><button class="back">back</button><button id="next">${last ? "done" : "next"}</button></nav>`;
    if (page === pages.length - 1) $("#own").insertAdjacentHTML("beforeend", readings(n));
    const next = $("#next");
    if (waits) $("#now").onclick = () => { memory.later = false; go(from); };
    if (s.wire) {
      if (real ? !Store.built()[n] : !done) next.style.visibility = "hidden";
      s.wire({ $, all, memory, ready: () => { next.style.visibility = "visible"; }, keep: () => save(page), built: () => Store.build(n), later, onward: () => next.click(),
        owned: Store.owned, own: Store.own, label: text => { next.textContent = text; } });
    }
    $(".back").onclick = () => { if (page === first) return location.hash = "#home"; go(page === to + 1 && round() ? from - 1 : page - 1); };
    next.onclick = () => {
      if (last) { if (!real) Store.finish(n); location.hash = "#home"; }
      else go(page === from - 1 && round() ? to + 1 : page + 1);
    };
    scrollTo(0, 0);
  }

  // The practice board on its own, with every part so far.
  function bench() {
    app.innerHTML = `<header class="top"><span>practice board</span>${close("#home")}</header>
      <div class="bench"><div class="lab"></div><div class="side"><h1>Build anything.</h1><p class="soft">Pick a part, tap two holes, switch on. Nothing here can hurt you, so burn an LED if you like.</p>
        <div class="part"><h2>Find the fault</h2><p class="soft">A loop with one broken part. It looks fine from the outside, so you'll need the voltmeter.</p><button class="do" id="hunt">give me a broken one</button></div>
        <p class="soft part">These parts are ideal ones. Real LEDs, batteries and resistors vary a little, and real wires come loose.</p></div></div>`;
    const b = Board.create($(".lab"), { id: "free", tools: ["wire", "res", "led", "cap", "volt", "amm", "ohm"], values: true, battery: true, saved: Store.bench(), save: Store.saveBench });
    $("#hunt").onclick = () => { b.hunt(); $(".lab").scrollIntoView({ block: "nearest" }); };
  }

  // Every session and build, a line each, as in Agora and Bora. Each stage says what you can do at the end of it.
  function course() {
    const f = Store.finished(), b = Store.built(), next = Lessons.list.findIndex((_, i) => !f[i + 1]) + 1;
    let n = 0;
    const row = ([title, idea]) => {
      n++;
      const text = `<span class="n">${Lessons.place(n).call.split(" ")[1]}</span><span>${title}<small>${idea}</small></span><span class="n">${f[n] ? when(f[n]) + (b[n] ? "<br>and built" : "") : n === next ? "next" : ""}</span>`;
      return `<li>${n <= written ? `<a href="#lesson-${n}">${text}</a>` : `<div>${text}</div>`}</li>`;
    };
    app.innerHTML = `<header class="top"><span>the whole course</span>${close("#home")}</header>
      <div class="columns">${Lessons.stages.map(([name, about, end, , list], i) => `<section class="level"><h2><span>${i ? `stage ${i} · ` : ""}${name.toLowerCase()}</span><small>${i ? "a build a week" : "three sessions a week"}</small></h2>
        <p class="note">${about.replace(/^Stage \d\. /, "")}</p><ol class="lessons">${list.map(row).join("")}</ol><p class="note">At the end: ${end[0].toLowerCase()}${end.slice(1)}</p></section>`).join("")}</div>
      <p class="note">There's a free week after each stage. The first ${written === 2 ? "two" : written} sessions are ready; the others are being written.</p>`;
  }

  // The ideas you've met, each with the sentence worth keeping. One line per session, folded, as in Agora and Bora. The newest starts open.
  function notebook() {
    const f = Store.finished(), met = Lessons.list.map((l, i) => ({ ...l, n: i + 1 })).filter(l => f[l.n]).reverse();
    app.innerHTML = `<div class="page"><header class="top"><span>notebook</span>${close("#home")}</header>${met.length ? met.map((l, i) => `<details class="entry" ${i ? "" : "open"}><summary><span class="n">${l.n}</span><span>${l.idea[0]}</span></summary>
        <p>${l.idea[1]}</p><p class="soft">${l.keep}</p>
        <p class="note"><a href="#lesson-${l.n}">${Lessons.place(l.n).call}, ${l.title.toLowerCase()}</a> <span style="white-space: nowrap">· ${when(f[l.n])}</span></p>${readings(l.n)}</details>`).join("")
      : `<p class="lead">Nothing here yet. Each idea lands here, in plain words, when you finish its session.</p>`}</div>`;
  }

  // ---- Activity: the days you worked, and what you did. A record, not a score, so nothing here counts days in a row. ----
  function activity(month = Store.today().slice(0, 7), picked) {
    const days = Store.days(), f = Store.finished(), b = Store.built(), today = Store.today(), first = Object.keys(days).sort()[0] || today;
    picked = picked || Object.keys(days).filter(d => d.startsWith(month)).sort().at(-1);
    const [y, m] = month.split("-").map(Number), blank = (new Date(y, m - 1, 1).getDay() + 6) % 7, count = new Date(y, m, 0).getDate();
    const cells = [...Array(blank).fill(""), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
    const cell = d => !d ? "<td></td>" : `<td class="${d === today ? "today" : ""}">${days[d] ? `<button data-day="${d}" aria-pressed="${d === picked}" aria-label="${when(d)}">${Number(d.slice(8))}</button>` : Number(d.slice(8))}</td>`;
    const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    const turn = by => { const d = new Date(y, m - 1 + by, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
    const beaten = Store.beaten(), quizzed = key => Quizzes.STEPS.filter((_, i) => beaten[`${key}.${i + 1}`] === picked);
    const tested = Quizzes.list.filter(s => !s.n && quizzed(s.key).length).map(s => `<p class="soft part">quiz on ${s.name}: ${quizzed(s.key).join(", ")}</p>`).join("");
    const did = n => { const l = Lessons.list[n - 1], q = quizzed(`lesson-${n}`); return l ? `<div class="part"><h2>${l.title}</h2><p class="soft">${Lessons.place(n).call}, ${f[n] === picked ? "finished this day" : "worked on"}${b[n] === picked ? ", built with real parts" : ""}${q.length ? `, quiz: ${q.join(", ")}` : ""}</p>${f[n] && f[n] <= picked ? `<p class="hot">${l.keep}</p>${readings(n)}` : ""}</div>` : ""; };
    app.innerHTML = `<header class="top"><span>activity</span>${close("#home")}</header><div class="bench diary">
      <div><div class="turn"><button data-turn="-1" aria-label="Earlier month">←</button><h2>${new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2><button data-turn="1" aria-label="Later month">→</button></div>
        <table class="calendar"><thead><tr>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<th scope="col">${d}</th>`).join("")}</tr></thead>
        <tbody>${weeks.map(w => `<tr>${w.map(cell).join("")}</tr>`).join("")}</tbody></table></div>
      <div>${picked ? `<p class="soft">${when(picked)}</p>${tested}${days[picked].map(did).join("")}` : `<p class="soft">Nothing here this month. Days you work on a session are marked, and tapping one shows what you did.</p>`}</div></div>`;
    $("[data-turn='-1']").disabled = month <= first.slice(0, 7);
    $("[data-turn='1']").disabled = month >= today.slice(0, 7);
    all("[data-turn]").forEach(b => b.onclick = () => activity(turn(Number(b.dataset.turn))));
    all("[data-day]").forEach(b => b.onclick = () => activity(month, b.dataset.day));
  }

  // What went wrong, in plain words.
  function why(e) {
    if (e.status === 401) return "GitHub didn't accept that token. Check that you copied all of it, and that it hasn't expired.";
    if (e.status === 403 || e.status === 404) return `The token works, but it can't ${e.method === "GET" ? "read" : "write"} your gist. Make a new one with the link: it sets Gists to read and write.`;
    if (e.status === 0) return "Couldn't reach GitHub. Check that you're online and try again.";
    return `That didn't work (${e.message}).`;
  }

  // Settings, laid out as in every app: theme, sync and launchpad; what only Circuits has; version and sources. The look is /settings.css, on the launchpad's site.
  const row = (to, text, note = "") => `<a class="s-row" href="${to}"><span>${text}</span><span class="s-note">${note} &nbsp;→</span></a>`;
  // Theme: the launchpad's, or one of Circuits's own (js/theme.js). Hidden where the themes can't be loaded.
  const THEME_NOTES = { autumn: "maple in light, bonfire in dark", ocean: "shore in light, deep in dark", slate: "pebble in light, blackboard in dark", simple: "plain paper, in light or dark" };
  const FACE_NOTES = { lora: "a soft serif", space: "a crisp sans" };
  function themeRows() {
    if (!CircuitsTheme.available) return "";
    const choice = (id, name, note) => `<button class="s-row s-${id}" role="radio" aria-checked="${(id || null) === CircuitsTheme.own()}" data-theme-pick="${id}"><span><b>${name}</b> <em>in use</em><small>${note}</small></span>${id ? `<i aria-hidden="true"></i>` : ""}</button>`;
    const face = (id, name, note) => `<button class="s-row s-${id}" role="radio" aria-checked="${(id || null) === CircuitsTheme.ownFont()}" data-font-pick="${id}"><span><b>${name}</b> <em>in use</em><small>${note}</small></span></button>`;
    return `<p class="s-label">theme</p>
      <div role="radiogroup" aria-label="theme">${choice("", "same as launchpad", "follows the theme you pick there")}${CircuitsTheme.THEMES.map(x => choice(x, x, THEME_NOTES[x])).join("")}</div>
      <p class="s-label">typeface</p>
      <div role="radiogroup" aria-label="typeface">${face("", "same as launchpad", "follows the typeface you pick there")}${CircuitsTheme.FONTS.map(x => face(x, x, FACE_NOTES[x])).join("")}</div>`;
  }
  function settings() {
    app.innerHTML = `<div class="settings"><header class="top"><span>settings</span>${close("#home")}</header>
      ${themeRows()}
      <div class="s-group">${row("#sync", "github sync", Store.hasToken() ? "connected" : "not connected")}${row("/", "launchpad", "your other apps")}</div>
      <div class="s-group">${row("#versions", `circuits ${VERSION}`, "release notes")}${row("#sources", "sources")}</div></div>`;
    all("[data-theme-pick], [data-font-pick]").forEach(b => b.onclick = () => {
      const y = scrollY, kind = "themePick" in b.dataset ? "theme" : "font", id = b.dataset[kind + "Pick"];
      if (kind === "theme") CircuitsTheme.pick(id || null); else CircuitsTheme.pickFont(id || null);
      settings();
      scrollTo(0, y);
      $(`[data-${kind}-pick="${id}"]`).focus({ preventScroll: true });
    });
  }
  function sources() {
    const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
    app.innerHTML = `<div class="settings"><header class="top"><span>sources</span>${close("#settings")}</header>
      <p class="s-print">The course is in its own words. Its order borrows from ${link("https://ibiblio.org/kuphaldt/electricCircuits/index.htm", "Lessons in Electric Circuits")} by Tony Kuphaldt (CC BY), which isn't connected with it.</p>
      <p class="s-print">The practice board's parts are ideal ones. The ones on your table have numbers of their own.</p>
      <p class="s-print">The ${link("https://github.com/ivaturi/circuits", "code")} is MIT licensed. The typefaces are ${link("/fonts/Lora-OFL.txt", "Lora")}, ${link("/fonts/SpaceGrotesk-OFL.txt", "Space Grotesk")} and ${link("fonts/Inter-OFL.txt", "Inter")} (SIL Open Font License).</p>
      <p class="s-print">Nothing you do here is counted, or sent anywhere except to your own gist.</p></div>`;
  }

  function syncScreen(message = "") {
    const on = Store.hasToken(), last = Store.lastSync();
    app.innerHTML = `<form id="connect" class="page" action="#" method="post" autocomplete="on"><header class="top"><span>sync</span>${close("#settings")}</header>
        <h1 class="title">${on ? "Synced with your gist" : "Save in a private gist"}</h1>
        <div class="body">${on ? `<p>Your sessions, quizzes, activity, place, equipment and practice board are saved in a private gist on your GitHub account. Circuits syncs when you open it, and shortly after you change something.</p>
            <p>${last ? `Last synced ${new Date(last).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.` : "Not synced yet."}</p>`
          : `<p>Your progress is only on this device. To share it between your iPad and your phone, connect a GitHub token here, once on each device. One you made for Flux, Agora, Bora or Fika works too.</p>
            <p><a href="${TOKEN_URL}" target="_blank" rel="noopener">Create a token on GitHub</a></p>
            <input class="vh" type="text" name="username" autocomplete="username" value="Circuits" readonly tabindex="-1" aria-hidden="true">
            <input id="token" name="password" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">`}
          <p class="message" role="status">${esc(message)}</p></div>
        <nav class="bottom">${on ? `<button type="button" id="off" class="back">disconnect</button><button type="button" id="now">sync now</button>` : `<span></span><button type="submit">save &nbsp;→</button>`}</nav></form>`;
    const busy = text => { app.querySelectorAll(".bottom button").forEach(b => b.disabled = true); $(".message").textContent = text; };
    const stay = text => { if (location.hash === "#sync") syncScreen(text); };
    $("#connect").onsubmit = e => {
      e.preventDefault();
      if (on) return;
      const token = $("#token").value.trim();
      if (!token) return $("#token").focus();
      busy("Connecting…");
      const connect = () => Store.connect(token).then(() => stay("Done. Your progress is now in your gist."));
      // connect.js comes from the launchpad's site. Without it (running locally, or on dev), the two are added together.
      const check = typeof Connect === "undefined" ? Promise.resolve() : Connect.check("circuits", token);
      check.then(plan => plan ? location.hash === "#sync" && keepScreen(plan, connect, stay) : connect()).catch(e => stay(why(e)));
    };
    if (!on) return;
    $("#now").onclick = () => { busy("Syncing…"); Store.sync().then(() => stay("Synced."), e => stay(why(e) + " Everything is still on this device.")); };
    $("#off").onclick = () => { Store.disconnect(); syncScreen("Disconnected. Everything is still on this device."); };
  }

  // This device has something the gist doesn't: one of them stays.
  function keepScreen(plan, connect, stay) {
    const row = (which, text, note) => `<li><button type="button" data-keep="${which}"><span>${text}<small>${note}</small></span><span class="right-note">→</span></button></li>`;
    app.innerHTML = `<div class="page"><header class="top"><span>sync</span>${close("#settings")}</header><h1 class="title">There's progress on this device</h1>
        <div class="body"><p>Some of it isn't in your gist. Which do you want to keep?</p></div>
        <ul class="rows keep">${row("here", "keep what's here", "replaces what's saved in your gist")}${row("saved", "keep what's saved", "replaces what's on this device")}</ul>
        <p class="message" role="status"></p></div>`;
    app.querySelectorAll("[data-keep]").forEach(b => b.onclick = () => {
      app.querySelectorAll("[data-keep]").forEach(b => b.disabled = true);
      $(".message").textContent = "Connecting…";
      plan.keep(b.dataset.keep).then(connect).catch(e => stay(why(e)));
    });
  }

  // The versions are read straight from CHANGELOG.md, so the history is written once.
  function parseLog(md) {
    return md.split(/^## /m).slice(1).map(part => {
      const [, number, name, date] = part.match(/^(\S+) · (.+?)(?: \((\d{4}-\d\d-\d\d)\))?\s*\n/) || [];
      const news = (part.split(/^\*\*.+\*\*\s*$/m)[1] || "").split("\n").filter(l => l.startsWith("- ")).map(l => l.slice(2));
      return { number, name, date, news };
    });
  }
  function versions() {
    const head = `<div class="page"><header class="top"><span>versions</span>${close("#settings")}</header>`;
    app.innerHTML = head + "</div>";
    fetch(`CHANGELOG.md?v=${VERSION}`).then(r => r.ok ? r.text() : Promise.reject()).then(md =>
      head + `<div>${parseLog(md).map(v => `<section class="version"><h2><span class="v-number">${esc(v.number)}</span><span>${esc(v.name)}</span><span class="v-date">${v.date ? when(v.date) : ""}</span></h2>
        <ul>${v.news.map(n => `<li>${esc(n)}</li>`).join("")}</ul></section>`).join("")}</div></div>`,
      () => head + `<p class="part soft">Couldn't load it. Check that you're online and try again.</p></div>`
    ).then(html => { if (location.hash === "#versions") app.innerHTML = html; });
  }

  function route() {
    const name = location.hash.slice(1), n = Number((name.match(/^lesson-(\d+)$/) || [])[1]);
    scrollTo(0, 0);
    if (Lessons.list[n - 1]) return lesson(n);
    const real = Number((name.match(/^real-(\d+)$/) || [])[1]);
    if (Lessons.list[real - 1]) return lesson(real, Lessons.list[real - 1].bench[0], true);
    const quiz = name.startsWith("quiz-") && Quizzes.get(name.slice(5));
    if (name === "quiz-info") return Quiz.info(app);
    if (quiz && (Store.beaten()[quiz.id] || !Quiz.locked(quiz))) return Quiz.open(app, quiz);
    if (name.startsWith("quiz-")) return location.replace("#quizzes");
    ({ course, bench, quizzes: () => Quiz.menu(app), notebook, activity: () => activity(), settings, sync: () => syncScreen(), versions, sources }[name] || home)();
  }
  addEventListener("hashchange", route);
  route();
  // Another device may have moved on: pull quietly, and redraw only a screen that shows progress.
  const refresh = () => Store.sync().then(() => { if (/^#?(home|course|notebook|quizzes|activity)?$/.test(location.hash)) route(); }).catch(() => {});
  if (Store.hasToken()) refresh();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Store.hasToken()) refresh(); });
})();
