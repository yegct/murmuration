# t010 replan

- t010 accepted; its log revealed nothing a pending task must handle (the
  neighbour-scan bug it fixed is done, tuning landed).
- Owner note feedback/005 ("randomize the starting location of the hawk") is
  the only change: added **t011** (1 h). The hawk currently starts at a fixed
  patrol-circle angle (`startAngleDeg: 0` in `src/params.js`), unlike the
  flock which spawns from the seeded PRNG. t011 makes the start seed-driven
  through `src/rng.js` — per-load (unseeded) randomization would break the
  same-seed-same-scene contract the locked checks depend on, so seed-driven
  is the sensible default; noted in the task.
- Worklist was otherwise empty; no tasks dropped or reordered.
- `questions.md` does not exist, so no questions to mark answered.
- `LESSONS.md` unchanged: all entries are platform facts, none stale or
  check-strategy (2183 / 8000 chars). `approach.md` unchanged: the approach
  did not change (its determinism section already assumes seeded randomness
  for initial positions, which t011 makes true for the hawk).