# Approach: starling murmuration

Technical plan for the whole project, from `DESIGN.md`. Read together with
`AGENTS.md` and the machine profile (Framework 13 / Radeon 890M, ANGLE on
OpenGL ES, three.js r187, WebGLRenderer only).

## Architecture

Entry point `src/main.js`; everything else is a module next to it. Files stay
under ~400 lines.

| Module | Responsibility |
|--------|----------------|
| `src/main.js` | renderer, scene, clock, rAF loop, harness mode, URL params, wires the test contract |
| `src/params.js` | one plain object with every tunable (counts, rule weights, radii, speeds, colours); shared by simulation, scene and debug panel |
| `src/rng.js` | seeded PRNG (mulberry32) + helpers; all randomness goes through it |
| `src/sim/hash.js` | spatial hash grid over a fixed domain, rebuilt each tick, zero allocation per frame |
| `src/sim/flock.js` | starling state (typed arrays), the seven rules + two constraints, one simulation tick, accumulates stats |
| `src/sim/hawk.js` | hawk state (position, velocity, state machine), patrol/stalk/stoop/recover, catch handling |
| `src/scene/sky.js` | gradient sky dome + low sun glow (ShaderMaterial, `fog: false`, `side: BackSide`) |
| `src/scene/ground.js` | 300x300 field plane, procedural canvas texture, fades into fog |
| `src/scene/obstacles.js` | tree / barn / pylon models + their analytic cylinder shapes |
| `src/scene/birds.js` | starling geometry, the single `InstancedMesh`, per-frame instance matrix update |
| `src/scene/hawkMesh.js` | hawk model (body, head, beak, tail, segmented wings), rim lighting, optional flap |
| `src/cameraRig.js` | auto-tracking camera, OrbitControls override, ease-back |
| `src/debug.js` | lil-gui panel (hidden by default), readouts, sliders, "release hawk" button |
| `src/stats.js` | builds/updates `window.murmuration` |

Flow per tick: `flock.step(dt)` (hash rebuild → per-bird rules → constraints →
stats accumulation) → `hawk.step(dt)` (state machine, uses neighbour-distance
data the flock already computed) → render (instance matrices from bird
state, camera rig update, GUI readouts).

### Simulation design (performance is the point)

- State in flat `Float32Array`s: `pos(3N)`, `vel(3N)`, plus per-bird scratch
  (neighbour sums, isolation distance). No per-bird objects, no allocation in
  the tick loop.
- Spatial hash: fixed domain (field 300x300, altitude 0..120), cell size =
  perception radius (~6). Built each tick with a counting sort into flat
  `Int32Array`s (`cellStart`, `cellEntries`) — O(N), no Maps, no garbage.
- Nearest-7: for each bird scan its cell + 26 neighbours, keep the 7 closest
  by insertion into a fixed 7-slot array (sorted), then compute
  separation/alignment/cohesion from those. Fewer than 7 found → use what
  there is. The mean distance to those neighbours is kept per bird (used by
  the hawk's stalk for "most isolated starling").
- Constraints after steering: speed clamp (min 9, max 17, +25% while fleeing,
  cruise ~12) and turn-rate clamp (3.0 rad/s starlings, 1.3 hawk) implemented
  by limiting the heading change between old and new velocity directions.
- Instance matrices: per frame, for each live bird compose position +
  orientation (look along velocity, up ~+Y, roll into turns from recent turn
  rate) via one reused `Matrix4`/`Quaternion` and `setMatrixAt`.
  `InstancedMesh` is allocated at max capacity (6000) once; `mesh.count`
  tracks the live number; `instanceMatrix.setUsage(DynamicDrawUsage)`;
  `frustumCulled = false`.
- Hawk lead pursuit: steer toward target position + target velocity * time to
  intercept (simple linear estimate), clamped by its 1.3 rad/s turn rate.
- Catch: remove the starling by swapping it with the last live bird (count
  stays N), then respawn it at the flock edge (centre + random offset opposite
  the hawk) with the flock's mean heading.

### Rendering choices

- **Sky:** large inverted sphere with a `ShaderMaterial` gradient: warm orange
  at the horizon → dusk blue overhead, plus a soft sun glow around a low sun
  direction (sun at/below the horizon). `fog: false`, `depthWrite: false`,
  rendered first. No `scene.background` needed; the dome covers all directions.
- **Fog:** linear `THREE.Fog` whose colour equals the sky's horizon colour
  (the machine profile says fog and background are not tone mapped and fog
  does not touch the background, so matching hex values give a seamless
  horizon). Near 50, far 285: from the ~8-unit-low camera the fog gradient on
  flat ground compresses to a sliver near the horizon, so a large near value
  left the field's far edge as a visible "planet" silhouette; the near value
  spreads the fade over the visible field and far saturates by the field edge,
  dissolving it into the horizon glow (t001; fog distances re-tuned in t009,
  which also added a ground vertex-alpha border fade so the field's far edge
  melts into the glow from high cameras too, not just low ones).
- **Starlings:** one merged non-indexed geometry (~20 triangles: tapered body,
  two flat wing triangles in a shallow V, ~0.5 long, wingspan ~1.0),
  `MeshBasicMaterial` near-black (e.g. `#0b0b10`), `fog: true` so they fade
  with distance. Unlit = no lighting cost.
- **Hawk:** a few hundred triangles built from primitives (stretched body,
  head, beak cone, tail fan, two wings of a few segments each as child groups
  so they can flap by rotation). `MeshStandardMaterial`, lit by a dim
  hemisphere light plus a warm `DirectionalLight` from the sun direction for
  the rim. Optional gentle wing flap + tail pitch.
- **Ground:** `PlaneGeometry(300, 300)` with a procedural canvas texture
  (dark soil, subtle noise/patches; `colorSpace = SRGBColorSpace`), dim
  lighting, fades into fog at the edges; the outer 30 units also fade out via
  vertex alpha so the geometric edge never seams against the sky (t009).
- **Obstacles:** tree (trunk + blob canopy), barn (box + prism roof), pylon
  (lattice-ish boxes). All dark/unlit silhouettes. Each carries an analytic
  vertical cylinder (radius, height) used by the avoidance rule for both
  starlings and the hawk: cheap distance-to-axis test inside the lookahead.
- **Tone mapping:** leave `NoToneMapping` (r187 default); colours are chosen
  directly in sRGB. Lights are physical units (hemisphere ~1.0, directional
  ~1.5 renders bright, not clipped).

### Camera

- **Auto (default):** camera sits low (y ~6-10) at the field edge facing the
  sun glow; it looks up at the flock and slowly pans (lerped, ~1-2 s time
  constant) toward the flock's smoothed centre, keeping 80-120 units distance
  and the flock in frame (lookAt slightly above centre).
- **Manual:** `OrbitControls` (damped) is created but `enabled = false`; a
  pointerdown on the canvas enables it and disables auto. 5 s after the last
  interaction, auto resumes: the camera eases (lerp position + quaternion,
  ~1.5 s) back to the auto pose, then auto takes over.

### Test contract and harness mode

- `window.__demo.ready = true` after the first drawn frame; `frame` increments
  every rendered frame; `step(seconds)` advances the simulation by that many
  simulated seconds (fixed 1/60 sub-steps, capped count) — camera easing and
  the hawk timer included, nothing else time-based.
- With `harness=1` in the URL: no real-time advancement; the rAF loop keeps
  rendering the current state, and simulation time moves only through
  `step()`. Without it: normal real-time clock (clamped delta).
- Determinism: all randomness (initial positions/velocities, hawk timers,
  respawn jitter) comes from the seeded PRNG, so the same `seed` + same steps
  gives the same scene.

### URL parameters

- `seed=<int>` — PRNG seed (default 1).
- `birds=<int>` — starling count 1000..6000 (default 4000).
- `view=<name>` — camera preset: `auto` (default), `top` (high overhead of
  the flock), `side` (field edge, level), `flock` (close, ~30 units from the
  flock centre), `hawk` (chases the hawk), `obstacle` (frames the obstacles).
  Presets other than `auto` disable auto-tracking and OrbitControls pickup so
  screenshots are stable; `flock`/`hawk` re-aim each frame at their target.
- `campos=x,y,z` + `lookat=x,y,z` — exact camera override (disables presets
  and auto), for checks that need a precise viewpoint.
- `debug=1` — show the lil-gui panel on load.
- `t=<seconds>` — pre-advance the simulation by T seconds (in fixed steps)
  before the first frame, so a screenshot can start mid-behaviour
  (e.g. during a hawk attack).

### `window.__demo` surface (beyond the contract)

- `simTime()` → simulated seconds elapsed (flat while real time passes under
  `harness=1`, advances only via `step()`); `scene` → the `THREE.Scene`
  (probes read lights/fog/materials); `gui` → the lil-gui instance (checks
  that the panel exists and is hidden by default).
- `camera()` → `{x,y,z}`; `flockCenter()` → `{x,y,z}`; `hawkPos()`;
  `birdCount()`, `birdPos(i)` → `[x,y,z]`, `birdSpeed(i)`;
  `polarization()`, `meanSpeed()`, `spread()`;
  `hawkState()`, `catches()`;
  `setCount(n)`, `releaseHawk()` (force Stalk now), `params` (live reference).

### `window.murmuration` (per DESIGN.md)

`{ fps, count, meanSpeed, polarization, spread, hawkState, catches }`, updated
every frame from values the simulation tick already accumulates (mean speed,
mean unit heading length, RMS distance from centre) — no extra pass. `fps` is
an EMA of real render frame time (under `harness=1` it reflects render cost).

### Debug panel

`lil-gui` from `three/addons/libs/lil-gui.module.min.js` (ships with three;
bundling is verified in the first task). Hidden by default; `D` key or
`?debug=1` toggles. Readouts (FPS, count, catches) as disabled controllers or a small
DOM block; sliders bound to `params` (count, the seven weights, radii, speeds,
panic radius, hawk speed); "release hawk" button calls the same path as the
timer. The count slider resizes `mesh.count` and activates/deactivates birds.

## Key choices, and why

1. **Seeded RNG everywhere** — repeatable screenshots for the verdict session
   and for checks; the design demands early, visible hawk attacks.
2. **Counting-sort spatial hash in flat typed arrays** — the only way to get
   4,000 birds' 27-cell scans at 60 fps in plain JS on this machine without
   GC pauses; cell size = perception radius as the design specifies.
3. **Topological nearest-7 with a fixed 7-slot insertion array** — no heap
   allocation per bird per frame; also yields the per-bird isolation distance
   the hawk's Stalk needs, for free.
4. **One `InstancedMesh` at capacity 6000, `mesh.count` as the live count** —
   one draw call, count adjustable at runtime without reallocation; catch =
   swap-with-last keeps the array dense.
5. **Sky dome + matched fog colour instead of `scene.background`** — the
   design wants a gradient and a sun glow; the machine profile guarantees fog
   and background are not tone mapped, so hex-matched fog gives a seamless
   horizon.
6. **Stats accumulated inside the sim loop** — `window.murmuration` updates
   every frame for free; the verdict session reads it.
7. **`t=` pre-roll parameter** — the verdict wants screenshots seconds apart
   including a hawk reaction; checks can jump to mid-attack deterministically
   instead of waiting through real time.

## Risks

- **Frame time at 4,000 birds.** Mitigations: flat loops, no allocation,
  instance matrices written through one reused matrix; if the median exceeds
  the limit, reduce per-tick work (e.g. neighbour scan early-out when the
  bird is far from the flock centre) before touching the visual budget. The
  generic 1920x1200 frame-time check runs in every task, so this is caught
  early.
- **lil-gui bundling** — verified in the first task with a probe that the
  panel object exists.
- **Flock collapsing or dispersing** — tuning task with stat-range checks
  (polarization 0.5..0.95, bounded spread), per the design's expectations.

## Definition of done

The finished demo, checked against `DESIGN.md`:

- A 300x300 field at dusk: gradient sky with warm horizon glow and a low sun,
  fog fading distance, dark textured ground, 2-3 dark obstacle silhouettes
  (tree, barn, pylon) with analytic cylinder avoidance.
- 4,000 starlings (adjustable 1,000-6,000) as a single `InstancedMesh` of
  unlit near-black silhouettes (~20 tris each, wingspan ~1.0), facing heading,
  rolling into turns; 60 fps median frame time at 1920x1200.
- Flocking by the seven rules and two constraints (topological nearest-7 via
  a spatial hash, speed 9..17 with +25% while fleeing, turn rate 3.0 rad/s):
  the flock holds together as shifting masses, ripples when the hawk attacks,
  splits and rejoins around obstacles.
- One hawk: detailed lit model with warm rim light, wingspan ~4, four-state
  machine (patrol ~55 alt / ~70 radius, first attack ~4 s; stalk picks the
  most isolated starling within 80; stoop lead pursuit at up to 28 with 1.3
  rad/s turn, 5 s stamina; recover 8-14 s), catch removes and respawns the
  starling at the flock edge; the count never changes.
- Camera: low auto-tracking camera facing the glow, 80-120 units from the
  smoothed flock centre, flock always in frame; drag hands over to
  OrbitControls, ~5 s idle eases back to auto.
- `window.murmuration` with `fps`, `count`, `meanSpeed`, `polarization`,
  `spread`, `hawkState`, `catches`, updated at least every 250 ms.
- Debug panel (lil-gui) hidden by default, toggled by `D` or `?debug=1`:
  FPS/count/catches readouts, sliders for count and the main rule parameters,
  and a "release hawk" button.
- Test contract: `window.__demo.{ready, frame, step}`; under `harness=1`
  simulated time moves only through `step()`; the page loads nothing from the
  network and logs no console errors.
