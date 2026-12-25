# Circuits

Learn how circuits work by guessing, building and measuring. Six short sessions, then twelve circuits on a real breadboard, the last one your own design.

Live at https://ivaturi.github.io/circuits/. Static site: plain JS, no build step, progress in localStorage and, if you connect a token, your own private repository `learning`. See the [changelog](CHANGELOG.md).

Run locally: `python3 -m http.server` and open it in a browser. The themes and the page where you choose one come from `/themes.css` and `/looks.js` on the launchpad's site (repo `ivaturi.github.io`); without them, Circuits shows its built-in simple look. Test after any change: `node tools/test.mjs`.

- `js/session1.js`: session 1, page by page.
- `js/lessons.js`: the course.
- `js/questions.js`: the quiz questions. `js/quizzes.js` puts them in order; `js/quiz.js` plays and lists them.
- `js/sim.js`: the circuit solver. Every joined strip on the board is a node, and the currents into each node cancel.
- `js/board.js`: the practice breadboard, its parts and its meters.
- `js/app.js`: home, playing a session, the course, notebook, activity, settings, sync and versions.
- `js/theme.js`: the theme, the texture, the typeface and light or dark, the launchpad's or Circuits' own.
- `js/store.js`: progress. It is saved, with the notebook, in the `science/circuits` folder of the private repository `learning` by `/learning.js`, which the learning apps share: it is in the launchpad's repository.

A push to `main` runs the test and deploys.

The practice board's parts are ideal ones. Real LEDs, batteries and resistors vary.

MIT, see [LICENSE](LICENSE). The Inter font has [its own licence](fonts/Inter-OFL.txt).
