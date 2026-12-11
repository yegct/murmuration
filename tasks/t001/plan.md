# t001 plan: minimal page, test contract, dusk sky and field

Builds the first page: `src/main.js` (renderer, rAF loop, URL parsing,
harness mode, test contract), `src/params.js`, `src/rng.js` (seeded PRNG),
a gradient sky dome (warm horizon glow → dusk blue), linear fog matched to
the horizon colour, a dark 300x300 ground fading into fog, the low default
camera, a hidden lil-gui instance. The locked checks also need
`window.__demo` to expose `simTime()`, `scene` and `gui` — document them
in `approach.md`. Risks: lil-gui bundling (probed); the horizon's screen
position varies with the camera tilt the implementer picks, so scene
checks are comparison-based over generous bands (top = sky, bottom =
ground), never absolute colours. Result: a still dusk field at 60 fps,
`step()` provably the only time source under `harness=1`.