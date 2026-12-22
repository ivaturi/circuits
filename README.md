# Circuits

Learn how circuits work by guessing, building and measuring. Six short sessions, then twelve circuits on a real breadboard, the last one your own design.

Live at https://ivaturi.github.io/circuits/. Static site: plain JS, no build step, progress in localStorage.

Run locally: `python3 -m http.server` and open it in a browser. Test after any change: `node tools/test.mjs`.

- `sim.js`: the circuit solver. Every joined strip on the board is a node, and the currents into each node cancel.
- `board.js`: the practice breadboard, its parts and its meters.
- `index.html`: session 1, page by page, and the home page.

A push to `main` runs the test and deploys.

The practice board's parts are ideal ones. Real LEDs, batteries and resistors vary.

MIT, see [LICENSE](LICENSE). The Inter font has [its own licence](fonts/Inter-OFL.txt).
