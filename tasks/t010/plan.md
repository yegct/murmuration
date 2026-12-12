# Plan: t010 — Performance and aliveness tuning

Profile the hot paths at 4,000 birds (neighbour scan, per-tick stats, instance
matrices), optimise the frame budget, then retune weights/gains/speeds in
params.js so the flock reads alive over minutes: polarization ~0.5..0.95,
spread bounded but changing, both shifting in a hawk attack, shape changing
seconds apart; 6,000 birds must run clean. No new features, no visual changes.
Risk: retuning shifts stats earlier kept views measure (t005 bounds, t007
catches); their ranges are wide and hawk params stay at design values, so no
retirements — if a kept view breaks, retune rather than bend the check. Frame
time has little headroom here, so optimisation must leave real margin.
Result: 16.7 ms median holds at 4,000; multi-minute stat probes land in range
with catches; screenshots seconds apart show a changing shape; 6,000 birds
runs without errors or warnings.