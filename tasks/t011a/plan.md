# t011a plan: randomize the hawk's starting patrol angle

`src/sim/hawk.js` draws the initial `patrolAngle` from a new dedicated seeded stream (a
different offset than the attack-timer stream, whose draws and order stay untouched so
the timeline does not shift); position and velocity derive from it, so the hawk starts on
the circle, tangent, joining patrol smoothly. The unused `startAngleDeg` goes from
`params.js`; geometry, state machine and timers are otherwise untouched. Both t011
attempts built this and passed their own checks. Checks: two start views (seeds 11/23,
`view=hawk`) assert at t=0: on the patrol circle, >=20 units from the old fixed point,
patrol state, param gone, drawn-hawk region; a schedule view samples 8 s of states
(valid only, first attack <=8 s); kept: start-a and schedule. Views are isolated page
loads (draft-verified), so cross-load determinism is t011b's and spreading seeds 11/23
well apart is the implementer's stream choice per the worklist. Risk: the seed-1 flock
trajectory changes (rule 7 reads the hawk), retiring t005's instantaneous obstacle-clip
probe per the judge's ruling (retire.json).