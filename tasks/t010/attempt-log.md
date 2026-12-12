# t010 attempt log

- Baseline `harness check`: PASS already (locked checks are wide), but the
  alive-longrun screenshot shows a dispersed haze after 210 s (mean
  polarization 0.46, min 0.21, spread up to 58) — not the cohesive, shifting
  mass the task asks for. The real work is the aliveness tuning + profiling.
- Frame time at 1920x1200 is 0.78 ms (render-only under harness=1): huge
  headroom; sim tick cost is what profiling should look at for real-time mode.
- Plan: tune with a headless node harness (src modules are pure JS: flock+hawk
  need no three.js), then verify with harness check --view.
- BUG FOUND (t003-era): neighbors.js cell-skip decoded the cell Y as
  (cellIdx - gz)/nz without `% ny`, so ey was huge and after the first 7
  birds were found EVERY cell was skipped: "nearest 7" was really "first 7 in
  row-major cell order". Fixed in t010 (scan now true nearest-7, matches
  brute force). Cost: correct scan ~2.6 ms/tick vs ~2.0 wrong; all earlier
  gain tuning was done against the wrong scan and is void.
- Re-tuning with the correct scan: baseline (K gains) now pol mean 0.25 —
  the right topology changes the dynamics; sweeping gains again from scratch.
- Optimisations kept: division-free skip with stored cell coords,
  nearest-first cell order, single-pass stats in flock.js, direct
  instanceMatrix writes in birds.js (verify matrices visually after).
- Re-tuned with the correct scan (210 s headless runs, seeds 1-5): gains
  sep 80 / ali 1.2 / coh 0.45 / cruise 1.5, panic gain 60 with wPanic 3.
  Alt gain stayed 6 (10 fixed seed 1 but broke seed 2); cruiseSpeed stayed
  12 (14 blew the speed clamp). Result on seed 1: pol min 0.39 mean 0.54,
  spread 31..60 (range 29), drift 104, 3 catches; diag shows one cohesive
  mass after the first minute with splits/rejoins (bimodal heading bins).
- Tick cost after optimisation: 2.35 ms at 4,000 birds (hash rebuild only
  0.06 ms; neighbour scan dominates). Render frame-time median 0.8 ms.
- `harness check --all`: PASS, all 22 views, no probe failures. Screenshots
  checked: default view a cohesive structured flock; alive-longrun (t=210)
  dense main mass + satellite groups; closeup birds render correctly with
  the new matrix code; six-thousand flocks clean.