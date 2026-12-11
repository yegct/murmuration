# t002 changes: starling model as one InstancedMesh

- New `src/scene/birds.js`: the starling as one merged non-indexed geometry of
  20 triangles (tapered diamond-section body, small head pyramid, three flat
  triangles per wing swept back into a shallow V, two-triangle tail fan),
  ~0.55 long with a ~1.0 wingspan. One `InstancedMesh` at capacity 6000,
  unlit near-black `MeshBasicMaterial` (#0b0b10, DoubleSide so silhouettes
  never show backface holes), `fog: true`, `frustumCulled = false`,
  dynamic instance matrices.
- Birds are placed deterministically from the seed: a loose, dense-centred
  cluster over the field (soft-edged disc, triangular altitude band ~18..46),
  each with a heading near a common base direction. Live count comes from the
  `birds` URL parameter (default 4000, clamped 1000..6000) via `mesh.count`.
  Instance matrices are rewritten every frame from position + velocity heading
  (basis with +Z along velocity, up ~+Y), through one reused matrix.
- `src/main.js`: wires the flock into the scene, refreshes matrices each frame
  before rendering, and adds `birdCount()`, `birdPos(i)` and
  `setCamera(px,py,pz,tx,ty,tz)` (exact camera override) to `window.__demo`.
  The flocking rules still arrive in t003; birds hold their seeded poses now.

Screenshots: `flock-sky` (default view) shows thousands of dark silhouettes
speckling the dusk sky above the field as a single draw call; `bird-count`
(birds=1500) is the same scene with a thinner flock; `closeup-shape` shows
intact, non-degenerate bird shapes against the sky. Frame time at 1920x1200
with 4000 birds: median 0.74 ms (limit 16.7). t001's kept views still pass.