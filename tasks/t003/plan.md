# t003 plan: flocking simulation with spatial hash

- New `src/sim/hash.js` (counting-sort spatial hash over the fixed domain,
  cell size ~6, flat Int32Arrays, zero per-frame allocation) and
  `src/sim/flock.js` (bird state in flat Float32Arrays, nearest-7 neighbour
  scan, separation/alignment/cohesion/roost-pull/soft-bounds, speed clamp
  9..17 and 3.0 rad/s turn limit, stats accumulation). `main.js`'s empty
  `simulate()` drives it; `birds.refresh()` gains a slight roll into turns.
- `window.__demo` gains `flockCenter()`, `meanSpeed()`, `polarization()`,
  `spread()` per approach.md — the checks probe exactly these.
- Risks: frame time at 4,000 birds (the kept 1920x1200 frameTime view and a
  new one guard it); a mis-tuned weight could disperse or collapse the flock,
  so cohesion checks use wide ranges around the roost point, not exact values.
- Checks: one kept default-view view steps 60 s and probes movement, speed
  range, polarization above random, bounded spread and centre near the roost,
  plus a sky region showing the flock still drawn; one kept close view frames
  the flock after stepping so broken instance matrices would be visible.
- Result: the static specks become a living, coherent murmuration hovering
  near (0, 35, 0), still one draw call, still within the frame-time budget.