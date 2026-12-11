# t005 changes: obstacles with analytic avoidance

- New `src/scene/obstacles.js`: three dark unlit silhouettes on the field --
  a tree (trunk + overlapping blob canopy), a barn (box + gable-roof prism)
  and a pylon (four leaning legs, brace rings, two crossarms) -- each with
  an analytic vertical cylinder `{x, z, radius, height}` (tree (20,-16) r5
  h22, barn (-24,12) r7.3 h10.2, pylon (0,-32) r2.6 h36), placed 25-35
  units from the roost so the flock meets them as it sweeps. Every model
  part stays inside its cylinder. Exposed as `window.__demo.obstacles()`.
- `src/sim/flock.js` rule 6: per bird, a cheap distance-to-axis test against
  each cylinder; below the obstacle's height and within radius + lookahead
  (15, `params.obstacleLookahead`) the bird is pushed away from the axis with
  force `wObstacle`(4) * gain(10) * closeness^2 -- harder the closer. Read
  live from `params` each tick.
- `src/cameraRig.js` + `src/params.js`: `view=obstacle` static preset
  (8,16,62 looking at (-2,14,-14)), from the +z side so the silhouettes
  stand against the horizon glow; holds its pose while stepping.
- `src/main.js`: adds the obstacle group to the scene, passes the shapes to
  the flock, parses `view=obstacle`, exposes `__demo.obstacles()`.

Screenshots should show: `obstacle-view` the barn, pylon and tree as dark
silhouettes on the dusk field with the flock swirling above and parting into
visible voids around each cylinder, no bird inside any cylinder (min
distance probe 1.33) while the flock still holds together (polarization
0.61); `obstacle-close` the tree silhouette up close with the pylon and barn
behind it. Regression views keep their character: the obstacles sit on the
horizon below the sky-speckle regions, and the default view now also shows
the silhouettes with the flock flowing around them.