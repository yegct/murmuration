# t008 plan: Debug panel

Replace the placeholder lil-gui in `src/main.js` (or move it to `src/debug.js`
per approach.md) with the real panel:

- Hidden by default; `D` keydown and `?debug=1` toggle it (`gui.hide()`/
  `gui.show()` — the DOM `display` style is what the checks read).
- Readouts: FPS, live bird count, catches — as disabled controllers or a DOM
  block (approach.md allows either); they must track `window.murmuration`.
- Sliders bound to the shared `params` object: `birds` (1000..6000, resizing
  the live mesh on change), the rule weights, separation/panic radii, roost
  pull, hawk speed, and the like.
- A "release hawk" function button calling the same path as the timer
  (`hawk.release()`), labelled so it reads as "release hawk".

Risks: the `D` listener must use `event.code === 'KeyD'` and ignore repeats
(the harness sends synthetic key events); the count slider must apply to the
live mesh on change (the checks drive the slider through lil-gui's public
`controller.setValue()`, which fires onChange). No scene content changes, so
no earlier kept view is affected — the panel is hidden by default and no
earlier view uses `debug=1` or keys.

Result: clean screenshots stay clean; `?debug=1` or `D` shows a panel at the
top right with readouts, sliders and the button; moving the count slider
resizes the flock; the button starts a hawk attack at once.