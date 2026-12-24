// Plays one quiz, and lists them, as in Agora. A wrong tap gets a question back, and that question returns at the end.
const Quiz = (() => {
  // The first of a set opens when its sessions are done, the others when the one before is beaten.
  function locked({ set, step }) {
    const done = Store.finished(), waits = set.lessons.filter(n => !done[n]);
    if (waits.length) return `after ${Lessons.place(waits.at(-1)).call}`;
    return step > 1 && !Store.beaten()[Quizzes.idOf(set, step - 1)] ? `finish ${Quizzes.STEPS[step - 2]} first` : "";
  }
  const steps = set => set.steps.map((_, i) => Quizzes.get(Quizzes.idOf(set, i + 1)));
  const nextIn = set => steps(set).find(q => !Store.beaten()[q.id] && !locked(q));
  // What to try next, for the front page: on the session you finished last, or else the first that's open.
  function suggest() {
    const last = Math.max(0, ...Object.keys(Store.finished()).map(Number));
    return [...Quizzes.list].sort((a, b) => (b.n === last) - (a.n === last)).map(nextIn).find(Boolean);
  }

  // Keeps a number on the same line as its unit, and a small sum in one piece
  const tie = text => text.replace(/(\d) (?=(?:V|A|mA|Ω)(?!\w))/g, "$1\u00a0").replace(/ ([÷×≈=−]) (?=\S)/g, "\u00a0$1\u00a0");

  const STATES = { locked: "locked", open: "open, not done", some: "done, some missed", all: "100% right" };
  const stateOf = q => Store.perfect()[q.id] ? "all" : Store.beaten()[q.id] ? "some" : locked(q) ? "locked" : "open";
  const INFO = `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M10 9v5M10 6v.1" stroke-width="1.4"/></svg>`;

  function menu(app) {
    const beaten = Store.beaten(), all = Quizzes.list.flatMap(steps);
    const mark = q => {
      const state = stateOf(q), label = `aria-label="${q.set.name}, ${Quizzes.STEPS[q.step - 1]}: ${state === "locked" ? locked(q) : STATES[state]}"`;
      return state === "locked" ? `<span role="img" ${label}><i>${q.step}</i></span>` : `<a class="${state}" href="#quiz-${q.id}" ${label}><i>${q.step}</i></a>`;
    };
    const row = set => {
      const qs = steps(set), wait = !qs.some(q => beaten[q.id]) && locked(qs[0]);
      return `<li class="${wait ? "" : "now"}"><span class="n">${set.n || ""}</span><span>${set.n ? Lessons.list[set.n - 1].title : set.name}</span>${wait ? `<span class="n">${wait}</span>` : `<span class="steps">${qs.map(mark).join("")}</span>`}</li>`;
    };
    app.innerHTML = `<div class="page"><header class="top"><span class="with-info">quiz<a href="#quiz-info" aria-label="About the quizzes">${INFO}</a></span><a href="#home">close</a></header>
      <section class="level"><h2><span>ramp-up</span><small>${all.filter(q => beaten[q.id]).length} of ${all.length}</small></h2><ul class="sets">${Quizzes.list.map(row).join("")}</ul></section></div>`;
  }

  // Behind the information icon: how the quizzes work, so the list itself can stay bare.
  function info(app) {
    const terms = rows => `<dl class="terms">${rows.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join("")}</dl>`;
    app.innerHTML = `<div class="page"><header class="top"><span>about the quizzes</span><a href="#quizzes">close</a></header>
      <p class="part">Three steps, each harder than the last:</p>
      ${terms([["1 · look", "Notice what's going on."], ["2 · try", "Change something, and work out what follows. One question is for pen and paper."], ["3 · explain", "Say why, or find the hole in an explanation."]])}
      <p class="part soft">Finish a session, and its first step opens. Answer every question right, and the next step opens. One you miss comes back at the end. There are no points, and you never need a quiz to go on to the next session.</p>
      <p class="soft">After every third session comes a quiz on everything so far, with the same three steps.</p>
      <ul class="key">${Object.entries(STATES).map(([state, label]) => `<li class="${state}"><i aria-hidden="true">${state === "locked" ? 1 : ""}</i>${label}</li>`).join("")}</ul></div>`;
  }

  function open(app, { id, set, step: part, questions }) {
    const $ = q => app.querySelector(q), all = q => [...app.querySelectorAll(q)];
    const top = `<header class="top"><a href="#quizzes">quiz</a><span>${set.name} · ${Quizzes.STEPS[part - 1]}</span></header>`;
    let place = Store.quizPlace(id) || Quizzes.start(questions), missed = false;
    const onward = () => { place = Quizzes.answer(place, !missed); Store.quizLeftAt(id, place); place.left.length ? show() : result(); };

    function show() {
      const at = place.left[0], q = questions[at], done = questions.length - place.left.length;
      missed = false;
      app.innerHTML = `${top}<div class="ticks" role="img" aria-label="${done} of ${questions.length} answered">${questions.map((_, i) => `<i class="${i < done ? "on" : ""}"></i>`).join("")}</div>
        ${place.again.includes(at) ? `<p class="soft recap">This one again.</p>` : ""}<div class="bench quiz"><div>${tie(q.show)}</div><div id="q"></div></div>
        <nav class="bottom"><span></span><button id="next">next</button></nav>`;
      const el = $("#q"), next = $("#next"), miss = () => { missed = true; }, ready = () => { next.style.visibility = "visible"; };
      next.style.visibility = "hidden"; next.onclick = onward;
      scrollTo(0, 0);
      if (q.kind === "spot") {
        el.innerHTML = `<h2>${q.ask}</h2><p class="found" aria-live="polite"></p>`;
        let found = false;
        Kit.tap({ $, all }, "s", k => { if (found) return; if (k === q.right) { found = true; $(".found").textContent = tie(q.text); ready(); } else { miss(); $(".found").textContent = q.miss[k]; } });
      } else if (q.kind === "aloud") {
        el.innerHTML = `<h2>${q.ask}</h2><p class="soft">Say it aloud first.</p><button class="do">I've said it</button>`;
        $(".do").onclick = () => {
          el.innerHTML = `<h2>${q.ask}</h2><p class="soft">Something like:</p><p>${tie(q.text)}</p><div class="judge"><button class="do" id="yes">that's what I said</button><button class="do" id="no">not quite</button></div>`;
          $("#yes").onclick = onward;
          $("#no").onclick = () => { miss(); $(".judge").innerHTML = `<p class="soft part">${q.again}</p>`; ready(); };
        };
      } else {
        const ask = () => Kit.pick(el, { ...q, text: tie(q.text) }, ready, miss);
        if (!q.paper) return ask();
        el.innerHTML = `<h2>${q.ask}</h2><p class="soft">Take your time. The page will wait.</p><button class="do">I have a number</button>`;
        $(".do").onclick = ask;
      }
    }

    function result() {
      Store.beat(id, place.clean, set.lessons);
      const last = part === set.steps.length;
      app.innerHTML = `${top}<div class="page over"><h1>${place.clean ? "All four, first time." : "All four."}</h1><p class="soft">${last ? `That's all three steps. ${set.n ? `${set.name[0].toUpperCase()}${set.name.slice(1)} is yours.` : "It all holds together."}` : `Next, ${Quizzes.STEPS[part]}: ${["", "change something, and work out what follows", "say why, or find the hole"][part]}.`}</p></div>
        <nav class="bottom"><button class="back">all quizzes</button><button id="next">${last ? "done" : `next: ${Quizzes.STEPS[part]}`}</button></nav>`;
      $(".back").onclick = () => { location.hash = "#quizzes"; };
      $("#next").onclick = () => { location.hash = last ? "#home" : `#quiz-${Quizzes.idOf(set, part + 1)}`; };
    }
    show();
  }
  return { menu, info, open, locked, suggest, stateOf };
})();
if (typeof module !== "undefined") module.exports = Quiz;
