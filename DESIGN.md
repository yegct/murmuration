# Starling murmuration: design

## Goal

A few thousand starlings flock over a field at dusk, forming the swirling,
shape-shifting masses of a real murmuration. A hawk hunts them and the flock
reacts. The demo is judged on two things:

1. **Performance:** thousands of instanced birds at 60 fps. This is required.
2. **Aliveness:** the result is either visibly alive or it isn't. There is no
   objective pass/fail number, so the verdict session must judge it (see
   [Stats and the verdict](#stats-and-the-verdict)).

It is built with three.js. Both the starlings and the hawk are driven by a few
simple rules. The complex shapes must emerge from those rules, not be scripted.

## Scene

Units are scene units. The field is 300 x 300, with the ground at y = 0.

- **Look:** the starlings are dark silhouettes against a glowing sky. They use
  an unlit, flat near-black material, so there is no per-bird lighting cost.
- **Sky:** warm glow at the horizon, fading to dusk blue overhead, with a low
  sun at or just below the horizon. Fog fades distant birds into the sky.
- **Field:** flat, dark and slightly textured, fading into fog at the edges.
- **Obstacles:** dark silhouettes too (see [Obstacles](#obstacles)).
- **Hawk:** lit more fully than the starlings, with a warm rim light from the
  sun, so it stands out clearly.

## Camera

- **Default (auto):** a low camera at the edge of the field, facing the glow so
  the flock is silhouetted. It looks up at the flock and slowly pans to follow
  the flock's smoothed centre. It stays about 80 to 120 units from the centre,
  and the flock must always be in frame.
- **Manual override:** dragging takes over with `OrbitControls` (orbit and
  zoom). After about 5 seconds without input, the camera eases back to
  auto-tracking.

## Models

- **Starling:** very simple and static (no wing animation). A tapered body and
  two flat wing triangles in a shallow V, about 20 triangles. About 0.5 long
  with a wingspan of about 1.0.
- **Hawk:** larger and more detailed: body, head, beak, tail, and two wings with
  a few segments each (a few hundred triangles). Wingspan about 4, roughly four
  times the starling, so it is clearly visible. Animation (wing flap, tail) is
  optional.
- All starlings are one `InstancedMesh` (one draw call). Each frame, every
  instance matrix is set from the bird's position and velocity, with the bird
  facing its heading and rolling slightly into turns. Frustum culling is off for
  this mesh.

## Starling rules

Each starling follows seven rules and two constraints. Every frame it sums the
weighted steering forces, clamps the total to a maximum acceleration, then
applies the constraints.

**Flocking uses the nearest 7 neighbours** (topological, as real starlings do),
not everything within a radius. This keeps the flock cohesive when it stretches
and thins.

| # | Rule | Behaviour | Start value |
|---|------|-----------|-------------|
| 1 | Separation | steer away from neighbours closer than the separation radius | radius 1.2, weight 1.6 |
| 2 | Alignment | match the average heading of the nearest 7 neighbours | weight 1.0 |
| 3 | Cohesion | steer toward the centre of those neighbours | weight 0.7 |
| 4 | Roost pull | weak pull toward a point over the field, growing with distance from it | weight 0.15, point (0, 35, 0) |
| 5 | Bounds | soft push away from the ground and a ceiling, and back from the field edges | altitude band 8 to 70, soft edge margin 30 |
| 6 | Obstacle avoidance | steer away from any obstacle inside the lookahead distance, harder the closer it is | lookahead 15, weight 4 |
| 7 | Flee the hawk | inside the panic radius, steer hard away from the hawk | radius 30, weight 5 |

Constraints:

- **Speed range:** clamp to a minimum and maximum. Birds cannot hover, and the
  minimum speed is what makes them circle and swirl. Min 9, max 17, cruise about
  12. While fleeing, the maximum rises by 25%.
- **Turn rate:** limit the change of heading per second. Max 3.0 rad/s.

Panic needs no extra mechanism: alignment spreads it from the birds that see the
hawk to their neighbours, which produces the ripple through the flock.

All values are starting points to tune.

## Hawk rules

One hawk. It runs a four-state machine:

1. **Patrol:** circle high over the field (altitude about 55, radius about 70)
   at speed 12 with no target. After a random 5 to 10 second timer (the first
   one is about 4 seconds, so an attack appears early), go to Stalk.
2. **Stalk:** pick the most isolated starling within 80 units (the highest mean
   distance to its neighbours, which the simulation already computes), since
   hawks go for stragglers. Approach it at speed 16. Within 45 units of it, go
   to Stoop.
3. **Stoop:** chase with lead pursuit (steer toward where the target will be)
   at up to speed 28. Turn rate is only 1.3 rad/s, against the starlings' 3.0,
   so it cannot follow tight turns and the flock can evade it. Stamina lasts
   5 seconds. Within the catch radius (1.2) of the target, it is a **catch**.
   If stamina runs out first, it is a miss. Either way, go to Recover.
4. **Recover:** break off, climb back to patrol altitude, and wait 8 to 14
   seconds before the next attack. Then go to Patrol.

**A catch** removes the starling and respawns it at the edge of the flock,
heading the same way as the flock, away from the hawk. The starling count never
changes.

The hawk also avoids obstacles and the ground, using the same avoidance rule as
the starlings.

## Obstacles

Two or three, such as a tree, a barn and a pylon. Each has a simple visible
model and an analytic avoidance shape: a vertical cylinder (radius and height),
so avoidance is a cheap distance test. The flock splitting and rejoining around
them is part of the intended look.

## Performance

- **60 fps is required.**
- **Target: 4,000 starlings.** The count is adjustable from 1,000 to 6,000. If
  60 fps cannot be held at 4,000, the default may drop, but 1,000 is a fallback
  for weak hardware, not a goal.
- Simulation runs on the main thread, in plain JavaScript, with typed arrays for
  positions and velocities.
- Neighbours come from a spatial hash grid. The cell size equals the perception
  radius (about 6), and each bird scans its own and the 26 adjacent cells for
  its 7 nearest. A bird with fewer than 7 neighbours in range just uses what it
  finds.

## Stats and the verdict

The page exposes `window.murmuration`, updated at least every 250 ms:

| Field | Meaning |
|-------|---------|
| `fps` | smoothed frame rate |
| `count` | live starling count |
| `meanSpeed` | mean starling speed |
| `polarization` | length of the mean unit heading, 0 (random) to 1 (everyone aligned) |
| `spread` | RMS distance of starlings from the flock centre |
| `hawkState` | the hawk's current state |
| `catches` | catches so far |

The verdict session looks at several screenshots a few seconds apart, and reads
this object to back up what it sees. The first attack comes early so that the
screenshots include a flock reacting to the hawk.

"Visibly alive" means:

- The flock holds together as one or a few masses. It is neither a random cloud
  nor a rigid block.
- Its shape keeps changing between screenshots, with ribbons, sheets and
  swirls, and it splits and rejoins around obstacles.
- When the hawk attacks, a visible ripple or evasion passes through the flock.
- The hawk is clearly visible and distinguishable from the starlings.
- Rough expectations for the stats, to be revised while tuning: `polarization`
  roughly 0.5 to 0.95, `spread` bounded (not dispersing or collapsing) but
  changing over time, and both shifting during an attack.

## Debug panel

A `lil-gui` panel, imported from `three/addons/libs/lil-gui.module.min.js` (it
ships inside three.js). It is **hidden by default** and toggled with the `D`
key or a `?debug` URL parameter, so screenshots stay clean.

- **Readouts:** FPS and live starling count.
- **Sliders:** starling count (1,000 to 6,000) and the main rule weights and
  parameters (separation, alignment, cohesion, roost pull, panic radius, hawk
  speed and so on).
- **Button:** "release hawk" starts an attack immediately.

Early implementation check: confirm that the lil-gui import bundles with the
harness build.

## Out of scope

- Starling wing animation (static starlings).
- More than one hawk.
- Sound.
- Permanent starling loss (every catch respawns).
- A worker or GPU simulation.
- Mobile or touch tuning (desktop and mouse only).
- Saving slider settings between page loads.
