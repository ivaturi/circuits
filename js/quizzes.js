// Puts the quizzes together. Every session or build has a set of three: look, try, explain. So does every third one, on everything
// so far (Questions.tests, by the number of the session it comes after). Finishing the sessions opens the first; beating one opens the next.
// A quiz is known by its set and step, such as "lesson-2.3" or "test-3.1", and progress is saved under that name: never renumber.
const Quizzes = (() => {
  const Q = typeof Questions !== "undefined" ? Questions : require("./questions.js"), place = typeof Lessons !== "undefined" ? Lessons.place : require("./lessons.js").place;
  const STEPS = ["look", "try", "explain"];
  const list = Q.sessions.flatMap((steps, i) => {
    const n = i + 1, test = Q.tests[n];
    return [{ key: `lesson-${n}`, n, lessons: [n], steps, name: place(n).call }, test && { key: `test-${n}`, lessons: Array.from({ length: n }, (_, k) => k + 1), steps: test, name: "everything so far" }].filter(Boolean);
  });
  const idOf = (set, step) => `${set.key}.${step}`;
  // "lesson-2.3" -> the set, the step (1 to 3) and its questions; nothing if there's no such quiz
  function get(id) {
    const [key, step] = String(id).split("."), set = list.find(s => s.key === key);
    return set && set.steps[step - 1] && { id: `${key}.${Number(step)}`, set, step: Number(step), questions: set.steps[step - 1] };
  }
  // Taking a quiz: `left` holds the questions still to answer, `again` those that were missed; `clean` stays true until the first miss.
  // A missed question goes to the back and returns, so a quiz ends only when every question has been answered right on the first tap.
  const start = questions => ({ left: questions.map((_, i) => i), again: [], clean: true });
  function answer({ left, again, clean }, right) {
    const [now, ...rest] = left;
    return right ? { left: rest, again: again.filter(i => i !== now), clean } : { left: [...rest, now], again: [...new Set([...again, now])], clean: false };
  }
  return { STEPS, list, idOf, get, start, answer };
})();
if (typeof module !== "undefined") module.exports = Quizzes;
