// Progress: this browser always, plus your private repository "learning" when a token for it is set (/learning.js, on the launchpad's site), or, on a device
// that hasn't been moved there yet, a private GitHub gist.
// Stored shape: { finished: { "1": "YYYY-MM-DD" }, built: { "1": "YYYY-MM-DD" }, days: { "YYYY-MM-DD": [1] },
//   place: { lesson, page, memory, at }, owned: { meter: { on, at } }, bench: { parts, battery, at },
//   beaten: { "lesson-1.1": "YYYY-MM-DD" }, perfect: { "lesson-1.1": "YYYY-MM-DD" } }
// The date each lesson was first finished, and first built with real parts; the lessons worked on each day; where you left off, with what
// the lesson remembers of your answers; the equipment you've ticked; the free practice board; and each quiz
// first finished, and first got right without a miss (quizzes.js explains the names). Where you left off in a quiz stays on this device only.
const Store = (() => {
  const NS = "circuits.";
  const KEY = NS + "progress.v1", TOKEN = NS + "gist.token", GIST = NS + "gist.id", SYNCED = NS + "synced", QUIZ = NS + "quiz.v1";
  const FILE = "circuits-progress.json";

  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
  const normal = p => Object.fromEntries(["finished", "built", "days", "place", "owned", "bench", "beaten", "perfect"].map(k => [k, { ...(p && p[k]) }]));
  const load = () => normal(read(KEY, null));
  const today = () => new Date().toLocaleDateString("sv-SE");  // YYYY-MM-DD, local

  // Version 0.1 kept one session's state under another name, and didn't note when you finished. If you'd left from the end, count it as finished.
  function convert(old) {
    const at = old.v || !(old.at >= 6) ? old.at : old.at + 1, done = at === -1 && old.step >= 0, day = "2026-12-22";  // the only day 0.1 was live
    const owned = Object.fromEntries((old.have || []).map(k => [k, { on: true, at: 1 }]));
    return normal({ finished: done ? { 1: day } : {}, days: old.guess != null ? { [day]: [1] } : {}, owned, bench: old.labs?.free && { ...old.labs.free, at: 1 },
      place: done || old.guess == null ? { at: 1 } : { lesson: 1, page: at >= 0 ? at + 1 : 0, memory: { guess: old.guess, step: Math.max(0, old.step ?? 0), reads: old.reads || {}, lab: old.labs?.s1 }, at: 1 } });
  }
  const before = typeof localStorage !== "undefined" && !read(KEY, null) && read("circuits-session-1", null);
  if (before) write(KEY, convert(before));

  // Both devices' lessons with their earliest date, every day either of them saw, and the latest of everything else, so neither can wipe the other.
  function merge(a, b) {
    const all = normal(a), more = normal(b);
    for (const k of ["finished", "built", "beaten", "perfect"]) for (const [n, date] of Object.entries(more[k])) if (!all[k][n] || date < all[k][n]) all[k][n] = date;
    for (const [day, lessons] of Object.entries(more.days)) all.days[day] = [...new Set([...(all.days[day] || []), ...lessons])].sort((x, y) => x - y);
    for (const k of ["place", "bench"]) if ((more[k].at || 0) > (all[k].at || 0)) all[k] = more[k];
    for (const [part, tick] of Object.entries(more.owned)) if (tick.at > (all.owned[part]?.at || 0)) all.owned[part] = tick;
    return all;
  }
  const text = p => JSON.stringify([p.finished, p.built, p.days, p.owned, p.beaten, p.perfect].map(o => Object.entries(o).sort((x, y) => x[0] < y[0] ? -1 : 1).map(([k, v]) => [k, v.at > 0 ? v.at : v])).concat(p.place.at || 0, p.bench.at || 0));

  // ---- Gist ----
  const token = () => localStorage.getItem(TOKEN);
  async function gh(path, method = "GET", body) {
    const fail = (status, message) => Object.assign(new Error(message), { status, method });
    let res;
    try {
      res = await fetch("https://api.github.com" + path, { method, cache: "no-store", body: body && JSON.stringify(body),
        headers: { Authorization: "Bearer " + token(), Accept: "application/vnd.github+json" } });
    } catch (e) { throw fail(0, "offline"); }
    if (!res.ok) throw fail(res.status, "GitHub " + res.status);
    return res.json();
  }
  const files = p => ({ [FILE]: { content: JSON.stringify(p, null, 2) } });

  async function findGist() {
    for (let page = 1; page <= 10; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find(g => g.files[FILE]);
      if (hit) return hit.id;
      if (list.length < 100) return null;
    }
    return null;
  }

  async function pullMergePush() {
    let id = localStorage.getItem(GIST) || await findGist();
    if (!id) id = (await gh("/gists", "POST", { description: "Circuits progress", public: false, files: files(load()) })).id;
    let gist;
    try { gist = await gh("/gists/" + id); }
    catch (e) { if (e.status === 404) localStorage.removeItem(GIST); throw e; }  // deleted: look again next time
    localStorage.setItem(GIST, id);
    const file = gist.files[FILE];
    const remote = normal(file ? JSON.parse(file.content || "{}") : null);
    const merged = merge(load(), remote);  // read again here: a lesson may have been finished while waiting
    write(KEY, merged);
    if (!file || text(merged) !== text(remote)) await gh("/gists/" + id, "PATCH", { files: files(merged) });
    localStorage.setItem(SYNCED, new Date().toISOString());
  }

  // Lessons are written for the screen. As plain text, what is raised or lowered keeps a sign for it.
  const plain = html => html.replace(/<sup>(.*?)<\/sup>/g, "^$1").replace(/<sub>(.*?)<\/sub>/g, "_$1").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  // ---- The learning repository ----
  // Without /learning.js (it couldn't be loaded, or this runs locally) everything stays on this device, and is saved another time.
  const alone = () => {
    const has = name => !!localStorage.getItem(NS + name), offline = async () => { throw Object.assign(new Error("offline"), { status: 0 }); };
    return { sync: async () => {}, later() {}, connect: offline, syncNow: offline, url: () => "https://github.com", newRepoUrl: "https://github.com/new", tokenUrl: "https://github.com/settings/personal-access-tokens",
      savesTo: () => has("repo.token") ? "repo" : has("gist.token") ? "gist" : "", canReuse: () => false, lastSync: () => localStorage.getItem(SYNCED), foundOld: () => true,
      disconnect() { ["repo.token", "repo.name", "repo.moved", "gist.token", "gist.id", "synced"].forEach(name => localStorage.removeItem(NS + name)); } };
  };
  const repo = (typeof Learning === "undefined" ? alone : Learning)({
    app: "circuits", name: "Circuits", ns: NS, folder: "science/circuits/", key: KEY, places: [QUIZ], gistFile: FILE,
    load, save: p => write(KEY, p), merge, text, syncGist: pullMergePush,
    notebook: p => Lessons.list.map((l, i) => ({ ...l, n: i + 1 })).filter(l => p.finished[l.n]).reverse().map(l =>
      `## ${l.n}. ${plain(l.title)}\n\n*${p.finished[l.n]}*\n\n**${plain(l.idea[0])}**: ${plain(l.idea[1])}\n\n> ${plain(l.keep)}`)
  }), sync = repo.sync;

  // Saved here at once. GitHub hears of it once you've paused for a few seconds.
  function note(news) {
    write(KEY, merge(load(), news));
    repo.later();
  }

  return {
    merge, convert, today,
    hasToken: () => !!repo.savesTo(),
    finished: () => load().finished,
    built: () => load().built,
    days: () => load().days,
    owned: () => Object.fromEntries(Object.entries(load().owned).filter(([, tick]) => tick.on)),
    own: (part, on) => note({ owned: { [part]: { on, at: Date.now() } } }),
    bench: () => load().bench,
    saveBench: ({ parts, battery }) => note({ bench: { parts, battery, at: Date.now() } }),
    build: n => note({ built: { [n]: today() } }),
    placeIn(n) { const p = load().place; return p.lesson === n ? { page: p.page, memory: p.memory || {} } : { page: 0, memory: {}, busy: !!p.lesson }; },
    // Turning a page, or answering something on it, counts as working today.
    leftAt: (n, page, memory) => note({ days: { [today()]: [n] }, place: { lesson: n, page, memory, at: Math.max(Date.now(), (load().place.at || 0) + 1) } }),
    finish(n) {
      write(KEY, merge(load(), { finished: { [n]: today() }, days: { [today()]: [n] }, place: { at: Date.now() } }));
      sync().catch(() => {});
    },
    beaten: () => load().beaten,
    perfect: () => load().perfect,
    // clean: every question right on the first tap. A quiz counts as working on its sessions today.
    beat(id, clean, lessons) {
      const now = { [id]: today() };
      write(QUIZ, {});
      note({ beaten: now, perfect: clean ? now : {}, days: { [today()]: lessons } });
    },
    quizPlace(id) { const p = read(QUIZ, {}); return p.quiz === id && Array.isArray(p.left) && p.left.length ? { left: p.left, again: p.again, clean: p.clean } : null; },
    quizLeftAt(id, place) { write(QUIZ, { quiz: id, ...place }); },
    ...repo
  };
})();
if (typeof module !== "undefined") module.exports = Store;
