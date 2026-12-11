# t006 changes: hawk model, patrol and the stats object

- `src/sim/hawk.js`: patrol-only state machine -- a parametric circle at
  altitude 55, radius 70, speed 12 (all exact), state `patrol`, catches 0,
  and a wing-flap phase advanced by simulated time only.
- `src/scene/hawkMesh.js`: the lit hawk, ~400 triangles (ellipsoid body,
  head, beak cone, eyes, 7-feather tail fan, two wings of three segmented
  panels hung in child groups so they flap with a lag; wingspan 4.0),
  `MeshStandardMaterial`, banks into the circle, gentle flap + tail pitch.
  Also `createHawkLights`: a dim hemisphere fill plus a warm directional
  rim from the sun direction -- the scene's only lights, and every other
  material is unlit, so nothing else changed.
- `src/stats.js`: `window.murmuration` with fps, count, meanSpeed,
  polarization, spread, hawkState, catches, refreshed after every step()
  and every rendered frame from the sim tick's accumulators.
- `src/cameraRig.js` + `src/main.js`: a `view=hawk` preset that follows the
  hawk (fixed offset, re-aimed each tick); `__demo.hawkPos/hawkState/
  catches` exposed; hawk, mesh, lights and stats wired into the loop.
- `src/scene/sky.js`: the below-horizon fade slowed (-h*5 -> -h*1.2) so the
  field's far edge dissolves into the glow from the hawk's altitude instead
  of meeting a dark band; the low default camera barely sees that band.
- Screenshots: `hawk-patrol` shows the hawk centred, circling against sky
  and fogged field with the flock below; `hawk-close` shows the lit model up
  close (detail and sky contrast verified on the annotated shot); the
  default views now also carry the hawk as a brown bird, clearly distinct
  from the near-black starlings. `harness check --all` passes.