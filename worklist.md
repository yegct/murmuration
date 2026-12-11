# Worklist

## t001: Minimal page, test contract, dusk sky and field

Estimate: 1.5 h
Depends on: none

A running page that meets the test contract and shows the empty dusk scene:
a gradient sky dome (warm horizon glow fading to dusk blue), linear fog whose
colour matches the horizon, a dark 300x300 ground plane fading into fog, and
the default low camera. `src/main.js` wires the renderer, the rAF loop and the
URL-parameter parsing; `src/params.js` and `src/rng.js` (seeded PRNG) exist.
`window.__demo` provides `ready`, `frame` and `step(seconds)`; under
`harness=1` simulated time advances only through `step()` while rendering
continues. The lil-gui module from `three/addons/libs/lil-gui.module.min.js`
is imported and instantiated (hidden) to confirm it bundles with the harness
build. Done when: the page starts with no console errors, loads nothing from
the network, the default view is not blank (sky gradient and ground visibly
distinct), `step()` advances a simulation clock exposed on `window.__demo`,
and the frame-time limit holds.

## t002: Starling model as one InstancedMesh

Estimate: 1.5 h
Depends on: t001

The starling geometry (~20 triangles: tapered body, two flat wing triangles in
a shallow V, ~0.5 long, wingspan ~1.0) drawn as a single `InstancedMesh` with
an unlit near-black material and fog applied, frustum culling off, allocated
at capacity 6000 with the live count set from a `birds` URL parameter
(default 4000). Birds are placed deterministically from the seed in a loose
cluster over the field, each facing a heading taken from its velocity, with
instance matrices updated per frame. `window.__demo` gains `birdCount()` and
`birdPos(i)`. Done when: thousands of dark bird silhouettes are visible
against the sky as one draw call, the count probe matches the parameter and
default, and a close view shows intact, non-degenerate bird shapes.

## t003: Flocking simulation with spatial hash

Estimate: 3 h
Depends on: t002

The starlings come alive. Positions and velocities live in flat typed arrays;
a spatial hash (cell size ~6, counting sort, no per-frame allocation) feeds
each bird its nearest 7 neighbours from its cell and the 26 adjacent ones.
Rules implemented: separation (radius 1.2, weight 1.6), alignment (weight
1.0), cohesion (weight 0.7), roost pull toward (0, 35, 0) (weight 0.15), soft
bounds (altitude band 8..70, edge margin 30). Constraints: speed clamped
9..17 (cruise ~12) and turn rate limited to 3.0 rad/s. Per frame, instance
matrices are recomputed from position and velocity with a slight roll into
turns; mean speed, polarization and spread are accumulated for stats. Default
count 4000. Done when: stepping moves the birds, the flock stays cohesive
(bounded spread, centre near the roost point), mean speed stays in range,
polarization rises above random, and the frame-time limit holds at 4,000
birds.

## t004: Auto-tracking camera and manual override

Estimate: 2 h
Depends on: t003

The default camera sits low at the field edge facing the glow, looking up at
the flock, slowly panning to follow its smoothed centre and keeping 80..120
units' distance with the flock in frame. Dragging hands over to damped
OrbitControls (orbit and zoom); about 5 seconds after the last input the
camera eases back to auto-tracking. Camera presets arrive as URL parameters:
`view=auto|top|side|flock` plus exact `campos`/`lookat` overrides, all of
which disable auto-tracking for stable screenshots. Done when: probes show the
camera within 80..120 units of the flock centre and moving slowly over time,
a drag changes the view and auto-tracking resumes after the idle period, and
each preset places the camera where it claims.

## t005: Obstacles with analytic avoidance

Estimate: 2 h
Depends on: t003

Two or three dark silhouette obstacles — a tree, a barn and a pylon — stand on
the field, each with a simple visible model and an analytic vertical cylinder
(radius and height). Starlings steer away from any obstacle inside the
lookahead distance (15, weight 4), harder the closer it is, using a cheap
distance-to-axis test; the flock visibly splits and rejoins around them. A
`view=obstacle` preset frames the obstacles. Done when: the obstacles are
visible as dark silhouettes, no bird is inside any obstacle's cylinder volume
(probe of minimum distance), and the flock still holds together elsewhere.

## t006: Hawk model, patrol and the stats object

Estimate: 2 h
Depends on: t003

The hawk exists as a detailed, more brightly lit model — body, head, beak,
tail, two segmented wings, wingspan ~4 — with a warm rim light from the sun
direction so it stands out from the starlings; optional gentle wing flap and
tail motion. It patrols: circling high over the field (altitude ~55, radius
~70, speed 12). `window.murmuration` is exposed and kept current with `fps`,
`count`, `meanSpeed`, `polarization`, `spread`, `hawkState` and `catches`,
accumulated from the simulation. A `view=hawk` preset follows it. Done when:
the hawk is clearly visible and distinguishable from the starlings, it circles
at patrol altitude, `hawkState` reads `patrol`, and every stats field exists
with plausible values (count matches the live birds, speed and polarization in
range).

## t007: Hawk attacks, catch and respawn, starling panic

Estimate: 3 h
Depends on: t005, t006

The hawk's full state machine: after a random 5..10 s patrol timer (first one
~4 s, so an attack appears early) it Stalks the most isolated starling within
80 units (highest mean neighbour distance, already computed by the
simulation) at speed 16; within 45 units it Stoops with lead pursuit at up to
speed 28 and a 1.3 rad/s turn rate, for up to 5 s of stamina; within 1.2 units
of the target it is a catch, otherwise a miss; either way it Recovers — climbs
back to patrol altitude and waits 8..14 s. A catch removes the starling and
respawns it at the flock edge heading with the flock, away from the hawk, so
the count never changes. Starlings gain rule 7: inside the panic radius (30,
weight 5) they steer hard away from the hawk, with the fleeing maximum speed
raised 25%; alignment spreads the panic into a ripple. The hawk avoids
obstacles and the ground. A `t=<seconds>` URL parameter pre-rolls the
simulation before the first frame, and `window.__demo.releaseHawk()` forces an
attack. Done when: probes observe the state sequence and at least one catch
over a long enough run, the bird count is constant across catches, stats shift
during an attack, and screenshots show the hawk chasing and the flock
reacting.

## t008: Debug panel

Estimate: 1.5 h
Depends on: t007

The hidden-by-default lil-gui panel, toggled with the `D` key or `?debug=1`,
with: readouts of FPS and live starling count; sliders for the starling count
(1,000..6,000, resizing the live mesh) and the main rule parameters (the seven
weights, separation radius, panic radius, roost pull, hawk speed and the like,
all bound to the shared params object); and a "release hawk" button that
starts an attack immediately. Done when: the panel is absent from clean
screenshots by default, `D` and `?debug=1` show it, moving the count slider
changes the live bird count, and the button puts the hawk into an attack.

## t009: Dusk look pass

Estimate: 2 h
Depends on: t007

The visual quality pass: a soft sun glow around the low sun direction in the
sky shader, richer ground texture (patches and grain that read at distance),
fog distances tuned so distant birds and the field edge melt into the horizon
glow, the hawk's rim light strengthened so it reads clearly at patrol
altitude, and the birds' roll-into-turns tuned to look natural. Done when:
screenshots show a convincing dusk — warm horizon, cool overhead, silhouetted
flock, a hawk that stands out — the sky's warm horizon measurably redder than
the overhead blue, and earlier kept views still pass.

## t010: Performance and aliveness tuning

Estimate: 2.5 h
Depends on: t003, t009

Profile the simulation and render at the default 4,000 birds and optimise
wherever the frame budget is tight (hot loops, per-frame work), verifying the
median frame time holds at 1920x1200; confirm 6,000 birds runs without errors
or warnings even if it drops frames. Then tune the rule weights and speeds so
the flock is visibly alive over a long run: polarization roughly 0.5..0.95,
spread bounded but changing, both shifting during a hawk attack, and the
flock's shape keeps changing between moments seconds apart. Done when: the
frame-time check passes at the default count, stat probes over a multi-minute
simulated run land in the expected ranges, catches occur, and screenshots a
few seconds apart show a flock whose shape keeps changing.
