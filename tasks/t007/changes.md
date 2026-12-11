# t007 changes: hawk attacks, catch/respawn, starling panic

## What changed

- `src/sim/hawk.js` — full four-state machine replacing patrol-only:
  patrol (timer ~4 s first, then 5–10 s) → stalk the most isolated starling
  within 80 at speed 16 → stoop with lead pursuit up to 28, 1.3 rad/s turn,
  5 s stamina → catch (<1.2 of target) or miss → recover (climb to patrol
  altitude, wait 8–14 s). Patrol is a parametric circle whose radius/altitude
  converge, so a hawk rejoining after a recover spirals back, never teleports.
  The hawk avoids obstacle cylinders and the ground (steer push + hard
  push-out). `release()` forces an attack.
- `src/sim/flock.js` — per-bird `iso` (mean nearest-neighbour distance, the
  straggler measure the stalk targets); rule 7 panic (steer hard away from the
  hawk inside radius 30, weight 5) with the fleeing speed clamp raised 25%;
  `catchBird(i, hawk)` removes the caught starling by swap-with-last and
  respawns it at the flock edge away from the hawk heading with the flock, so
  the count never changes.
- `src/sim/neighbors.js` (new) — the nearest-K neighbour scan, split out to
  keep flock.js near the line guideline.
- `src/params.js` — `hawk.attack` block + `panicRadius`/`wPanic`/
  `fleeSpeedBoost`/`gains.panic`.
- `src/main.js` — wires flock↔hawk (lazy ref for the panic rule), exposes
  `window.__demo.releaseHawk()`. `t=` pre-roll already existed.
- `src/scene/birds.js` — instance count tracks the live flock each frame.

## What the screenshots show

- attack-sequence: the lit hawk stooping on the flock after a release.
- catch-longrun: 5 catches over 240 s, bird count constant throughout.
- flock-reacts: the flock scattered and fleeing (fleeFrac 0.93), stats shift.
- preroll-early-attack: `t=8` puts the hawk mid-attack at the first frame.