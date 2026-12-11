# t005 attempt log (attempt 1)

## Plan

- New `src/scene/obstacles.js`: tree (trunk + 7 icosahedron canopy blobs),
  barn (box + prism roof), pylon (4 leaning legs + braces + 2 crossarms),
  one shared unlit near-black MeshBasicMaterial with fog on. Every model
  part stays inside its cylinder. Shapes: tree (20,-16) r5 h22, barn
  (-24,12) r7.3 h10.2, pylon (0,-32) r2.6 h36 -- all 25-35 units from the
  roost (0,35,0), inside the flock's ~50-unit sweep.
- Rule 6 in `flock.js`: per bird, per cylinder, distance-to-axis test;
  below the height and within radius+lookahead(15) push away from the axis
  with force wObs(4) * gain(10) * closeness^2. Read from params each tick.
- `view=obstacle`: static rig preset (pos 8,16,62 looking at -2,14,-14),
  from the +z side so silhouettes stand against the horizon glow.
- `window.__demo.obstacles()` returns the shapes array.
- Regression watch: t002 flock-sky (minTexture 0.3, frame 0) and t004
  auto-track / preset-exact regions now share the frame with the obstacles;
  the obstacle-view region (minTexture 0.05 over most of the screen) needs
  birds/ground/edges to carry texture.

## Log

- (start) Read AGENTS.md, approach.md, LESSONS.md, machine profile,
  DESIGN.md, plan, locked checks, t001-t004 checks + logs, t004 default
  screenshot. Wrote obstacles.js, rule 6, rig preset, main wiring.
- v1 passed every locked measure first try (obstacle-view: min in-cylinder
  distance 1.33, nearest bird 1.43 from an axis, pol 0.61, spread 41,
  region texture 1.87; obstacle-close: texture 1.63; frame times 0.7-0.8 ms).
  Screenshots: silhouettes and parting flock read well, but the tree was a
  lollipop (thin stick + hexagon blob cluster): retuned trunk to
  0.7/1.15 x 10 and canopy to 9 overlapping detail-1 icosahedra sitting on
  the trunk top (bottom 8.2), all inside the r5 cylinder. v2 looks like a
  tree in both views.
- Full `harness check` and `harness check --all`: RESULT: PASS (banked
  972548ec1b). Regression screenshots reviewed by eye: the obstacles sit on
  the horizon below t002's speckle region, so flock-sky/auto-track/flock-
  alive textures are unaffected; default view gains the silhouettes and
  looks better for it.
- Note for later tasks: the avoidance force is wObstacle(4) * gain(10) *
  closeness^2, horizontal only, skipped above the cylinder height; the hawk
  (t006+) should reuse the same test.