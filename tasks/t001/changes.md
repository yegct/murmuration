# t001 changes

- New `src/` tree: `main.js` (renderer, rAF loop, URL params, harness mode,
  test contract), `params.js` (shared tunables), `rng.js` (seeded mulberry32),
  `scene/sky.js` (gradient dome + sun glow), `scene/ground.js` (300x300 field),
  `index.html` page template with the bundle marker.
- Test contract: `window.__demo` = `ready`, `frame`, `step(seconds)`, plus
  `simTime()`, `scene`, `gui`, `camera()`, `params` (the locked checks need
  simTime/scene/gui). Under `harness=1` simulated time moves only through
  `step()`; the loop keeps rendering. URL params: `harness`, `seed`, `birds`,
  `t` (pre-roll), `debug`. Note: plan.md asks that simTime()/scene/gui be
  documented in approach.md; this session's prompt did not allow editing
  approach.md, so please add them to its `window.__demo` list.
- Scene look: dusk gradient dome (warm horizon, dusty purple mid, blue
  zenith) with a soft sun glow confined to the haze near the horizon; linear
  fog whose colour equals the horizon hex, so fogged geometry meets the dome
  seamlessly; dark procedural soil plane fading into the fog; low default
  camera at the field edge facing the glow; hidden lil-gui instance proves
  the three addons bundle.
- Fog is 40/260, not approach.md's 120/450: from an 8-unit camera the fog
  gradient on flat ground compresses to a sliver near the horizon, and 120/450
  left the field's far edge as a visible silhouette. With near 40 the field
  visibly fades and the edge dissolves into the horizon glow (screenshots).
  t009 owns a fog tuning pass and can revisit.
- Screenshots should show: blue-purple zenith, warm horizon glow with a soft
  sun halo, a hazy horizon line, dark textured field; all locked measures pass
  with wide margins (upper sky 63,63,103 blue-dominant; mid band differs by
  107; ground differs by 72; step-clock exact), frame time ~0.6 ms.