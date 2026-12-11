# Worklist

## t008: Debug panel

Estimate: 1.5 h
Depends on: t007

The hidden-by-default lil-gui panel, toggled with the `D` key or `?debug=1`,
with: readouts of FPS, live starling count and how many starlings the hawk has
caught (the `catches` stat); sliders for the starling count
(1,000..6,000, resizing the live mesh) and the main rule parameters (the seven
weights, separation radius, panic radius, roost pull, hawk speed and the like,
all bound to the shared params object); and a "release hawk" button that
starts an attack immediately. Done when: the panel is absent from clean
screenshots by default, `D` and `?debug=1` show it, moving the count slider
changes the live bird count, the catches readout matches the `catches` stat,
and the button puts the hawk into an attack.

## t009: Dusk look pass

Estimate: 2 h
Depends on: t007

The visual quality pass: a soft sun glow around the low sun direction in the
sky shader, richer ground texture (patches and grain that read at distance),
fog distances tuned so distant birds and the field edge melt into the horizon
glow, the hawk's rim light strengthened so it reads clearly at patrol
altitude, and the birds' roll-into-turns tuned to look natural. Done when:
screenshots show a convincing dusk — warm horizon, cool overhead, silhouetted
flock, a hawk that stands out — the sky's warm horizon measurably redder than
the overhead blue, and earlier kept views still pass.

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
