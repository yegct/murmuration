# t011a replan

No changes. t011a was accepted on attempt 1 (randomized start angle from a
dedicated seeded stream, offset 27182; `startAngleDeg` removed). The single
remaining pending task, t011b, still describes work the build lacks: it
delivers the observability (`hawkStart()` exposure) and the
determinism/schedule checks for the randomized start that t011a implemented
without exposing it. Its estimate (1 h) and dependency (t011a, now done)
stand. `approach.md` needed no update (it never mentioned `startAngleDeg`);
no questions existed; LESSONS.md holds only platform facts (2411 chars) and
its retire-at-lock lesson was just re-confirmed by this task, so nothing to
prune.
