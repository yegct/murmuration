# t003 changes: flocking simulation with spatial hash

- New `src/sim/hash.js`: spatial hash grid (cell size 6, padded one cell so
  every bird's 3x3x3 neighbourhood is in range), rebuilt each tick by counting
  sort into flat Int32Arrays; zero allocation per frame.
- New `src/sim/flock.js`: bird state in flat Float32Arrays (the seeded initial
  placement moved verbatim from birds.js, so t002's kept views see the same
  opening scene). Each tick: nearest-7 neighbour scan (7-slot insertion with a
  cell lower-bound skip), separation / alignment / cohesion / roost pull / soft
  bounds at the design's weights, acceleration clamp, speed clamp 9..17 with a
  gentle cruise drive to ~12, 3.0 rad/s turn-rate limit, smoothed per-bird yaw
  rate, and accumulated stats (mean speed, polarization, spread, centre).
- `birds.js` now reads the flock's arrays; instance matrices bank slightly into
  turns (roll from the smoothed yaw rate, capped ~34 degrees).
- `main.js`: `simulate()` drives `flock.step(dt)`; `window.__demo` gains
  `flockCenter()`, `meanSpeed()`, `polarization()`, `spread()`.
- Weight-to-acceleration gains live in `params.gains`, tuned headlessly in
  node (scratch/sweep.mjs, 240-600 s runs, two seeds): sep 80, ali 0.35,
  coh 0.2, roost 0.3 keeps the flock cohesive (spread ~20-45, centre within
  ~50 of the roost) with polarization ~0.4-0.8 and mean speed ~11. Early
  sweeps with the design's raw gains collapsed the flock to a dense ball
  (spread ~6) or let the centre wander past the roost bound; both fixed by
  these gains.
- Screenshots: `flock-alive` (default view after 60 s of stepping) shows a
  living murmuration - ribbons and sheets of dark specks against the dusk sky,
  neither a rigid block nor a random cloud; `flock-close` shows individually
  oriented bird silhouettes with no degenerate matrices.
- Checks: every t003 probe and region passes with wide margins (spread 29.7 in
  2..100, polarisation 0.63 in >= 0.25, roost distance 29.8 in <= 70, textures
  1.11/1.79); frame time median 0.74 ms at 1920x1200 against the 16.7 ms
  limit; all kept t001/t002 views still pass; `harness check --all` is PASS.
