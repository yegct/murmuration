# t011a attempt log

## Attempt 1

- Read plan, checks, t011 split notes and both t011 attempt patches (this
  run's own files). Confirmed retire.json for t005-obstacle-view "no bird is
  inside any obstacle cylinder volume" was committed at check-lock (HEAD
  645043f), so the retirement is honoured — the lesson from t011's two failed
  attempts does not apply here.
- t011a checks are stricter than t011's: min 20 (not 8) from the old fixed
  point, plus a "startAngleDeg param is gone" probe, and the schedule view
  uses view=hawk. Seeds checked: 11 (hawk-start-a), 23 (hawk-start-b),
  schedule uses the default seed 1.
- Stream choice (scratch/streams.js, mulberry32 first draw):
  - offset 4242 (the attack-timer stream): seed 11 → 177° (fine), but
    seed 23 → 5.4° (6.6 units from the old fixed point, fails min 20) and
    seed 1 → 6.5° (7.9 units). This confirms the worklist note.
  - offset 27182 (what both t011 attempts used): seed 11 → 65.5° (75.7
    units), seed 23 → 261.9° (105.7 units), separation 163.6° — clearly
    apart from each other and from angle 0. Reused it, as the task says to
    reapply.
- Applied the change: hawk.js draws patrolAngle from
  `createRng((params.seed|0) + 27182).range(0, 2π)`; pos/vel already derive
  from patrolAngle (tangent velocity), so no other change; removed
  `startAngleDeg` from params.js. Nothing else referenced it (grep).
- `harness check`: RESULT: PASS on the first run. The output lists
  "Retired regression measure (not run): t005-obstacle-view 'no bird is
  inside any obstacle cylinder volume', retired by t011a" — the retirement
  written at plan time is honoured, which is exactly what t011's two
  attempts could not get.
- Screenshots looked at: hawk-start-a (seed 11) shows the hawk centred with
  the flock mass and obstacles behind it; hawk-start-b (seed 23) shows the
  hawk alone against the glow, heading the other way — visibly different
  starts, both on the patrol circle. hawk-attack-schedule (seed 1, t=8 s)
  shows the hawk mid-attack with the flock to the left. hawk-start-a/b mean
  rgb match the t011 attempts' shots exactly (same stream, same seeds).
- `harness check --all`: RESULT: PASS, every regression view passing; the
  passing state is banked (e5003215c3).
- Done. Wrote changes.md; no LESSONS.md update needed (the retire-at-lock
  fact is already recorded there; the stream offsets are task-specific).
