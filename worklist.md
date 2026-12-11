# Worklist

## t010: Performance and aliveness tuning

Estimate: 2.5 h
Depends on: t003, t009

Profile the simulation and render at the default 4,000 birds and optimise
wherever the frame budget is tight (hot loops, per-frame work), verifying the
median frame time holds at 1920x1200; confirm 6,000 birds runs without errors
or warnings even if it drops frames. Then tune the rule weights and speeds so
the flock is visibly alive over a long run: polarization roughly 0.5..0.95,
spread bounded but changing, both shifting during a hawk attack, and the
flock's shape keeps changing between moments seconds apart. Done when: the
frame-time check passes at the default count, stat probes over a multi-minute
simulated run land in the expected ranges, catches occur, and screenshots a
few seconds apart show a flock whose shape keeps changing.
