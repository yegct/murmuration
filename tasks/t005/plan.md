# Plan: t005 — Obstacles with analytic avoidance
- New `src/scene/obstacles.js`: two or three dark, unlit silhouettes (tree,
  barn, pylon) on the field, each with an analytic vertical cylinder
  `{x, z, radius, height}`, exposed as `window.__demo.obstacles()` (checks
  depend on that name and shape).
- Rule 6 in `flock.js`: steer away inside lookahead 15 / weight 4 (in
  `params`), harder the closer, via a cheap distance-to-axis test in the
  tick; place obstacles in the flock's flow.
- `view=obstacle` preset framing the obstacles, holding its pose; obstacles
  added to the scene in `main.js`.
- Risks: the avoidance loop must stay cheap (frame-time check); local
  splitting must not collapse polarization (t003 watches it); obstacles
  outside the flock's flow make avoidance untestable. Result: dark
  silhouettes on the dusk field, the flock parting and rejoining around
  them, no bird inside a cylinder volume.