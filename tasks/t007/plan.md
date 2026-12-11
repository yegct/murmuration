# Plan t007: hawk attacks, catch and respawn, starling panic

Change: hawk.js patrol-only becomes the full state machine (timer → stalk
most isolated starling ≤80 → stoop, lead pursuit, 5 s stamina → recover
8–14 s), catch/respawn by swap-with-last (count constant), hawk avoidance,
`releaseHawk()`; flock gains rule 7 (panic 30/5, fleeing max +25%).
Checks (4 views; loops chunked under the 15 s per-action cap): A four
states in order after a release (kept); B 240 s run, catches ≥1 and
constant count (kept); C stoop view: birds near the hawk move away, stats
shift, pinned camera on hawk+flock; D `t=8` shows the early attack.
Risks: design bounds no stalk length, so A needs only the order within
50 s; stat-shift thresholds (0.1/0.5/0.02, any one) assume panic moves
the flock. Retire t006-hawk-patrol's four patrol-only probes (it samples
10–20 s, now mid-attack). Result: hawk stoops, flock ripples, catches.