# t008 changes: Debug panel

New `src/debug.js` (`createDebugPanel`), wired in `src/main.js` in place of
the placeholder GUI.

- The lil-gui panel is hidden by default; `?debug=1` shows it on load and the
  `D` key toggles it (key repeats and presses typed into panel inputs ignored).
- Readouts: FPS, live starling count and hawk catches, as disabled controllers
  bound to `window.murmuration` itself, refreshed every rendered frame.
- Sliders on the shared `params` object: starling count 1000..6000 (resizes
  the live mesh through `flock.setCount`), the six rule weights, separation /
  panic / obstacle-lookahead radii, altitude band and edge margin, speed
  min/max/cruise, flee boost, turn rate and accel clamp; plus the hawk's
  stalk/stoop speeds and turn rate. Parameters the sim captures once at
  creation (tuning gains, hash cell size, patrol rate) are not exposed, since
  a live slider over them would do nothing.
- "Release hawk" button runs `hawk.release()`, the same path as the patrol
  timer, starting an attack immediately.
- `window.__demo.setCount(n)` added (documented surface), same path as the
  slider.

Screenshots: `clean-default` has no panel (unchanged scene); `debug-key` and
`debug-param` show the panel at the top right with readouts, sliders and the
button; `count-slider` shows 2000 in readout and slider with a visibly
smaller flock; `catches-readout` shows "Hawk catches 1" after 60 s of sim;
`release-button` shows the patrol hawk going into an attack on click.
`harness check` and `harness check --all` both PASS.