# t008 attempt log (attempt 1)

- Read AGENTS.md, approach.md, LESSONS.md, machine profile, plan, checks.
  Current state: placeholder lil-gui in main.js (hidden unless debug=1), no
  readouts/sliders/button yet. flock.setCount + birds.refresh (mesh.count =
  flock.count every frame) + hawk.release() already exist, so the panel only
  needs to wire them.
- Verified in the bundle: lil-gui autoPlace puts the root at top:0/right:15px
  (245px wide) — inside the kept "panel at the top right" region; function
  controllers render their name inside $button and listen for "click" (a
  synthetic MouseEvent works); NumberController.decimals() exists.
- Plan: new src/debug.js (createDebugPanel) — readouts as disabled controllers
  bound to window.murmuration (stats object), sliders on the shared params
  object (count 1000..6000 step 1 -> flock.setCount on change; weights, radii,
  speeds; nested hawk attack speeds), release-hawk button -> hawk.release(),
  D-key toggle (event.code, ignore repeat + input targets). main.js wires it,
  adds __demo.setCount, calls updateReadouts() per frame.
- Not exposing: gains (captured at flock creation, live sliders would do
  nothing), cellSize/neighbourCount (same reason), patrolSpeed (omega captured
  at hawk creation). Stoop/stalk speed are read live by the hawk.
- First build passed every locked view on the first run: 26 controllers
  (19 bound to params), count slider 1000..6000 resizing the flock to 2000,
  catches readout matching the stat (1 over 60 s of sim), release button
  patrol -> stalk. Screenshots checked by eye: clean-default has no panel,
  debug-key/debug-param show the full panel top right, count-slider shows a
  visibly smaller flock at 2000.
- `harness check` PASS (banked 53b67bf263), then `harness check --all` PASS
  (banked b2787638bf) with all 14 regression views. Done in ~27 min.
- Note: the shell tool's timeout parameter is milliseconds, not seconds.