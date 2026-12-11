# t009 changes: dusk look pass

Look-only pass; no simulation or behaviour values changed.

- **Sky (`src/scene/sky.js`)**: the sun glow is now a soft, wide bloom --
  a modest core plus broad pow skirts and a wider vertical halo -- instead of
  one hot tight core. The below-horizon fade to the earth tone now starts
  further down (smoothstep 0.12..0.85 of the dip), so the sky just under the
  horizon keeps the fog/horizon tone.
- **Ground (`src/scene/ground.js`, `src/params.js`)**: texture rebuilt at 512px
  in three scales -- large wrapped soil/straw patches (the scale that reads at
  mid distance), mid clumps, fine grain -- tiled at 50 units instead of 30.
  The outer 30 units of the plane fade out via vertex alpha, so the field's
  far edge melts into the horizon glow from every camera instead of cutting a
  seam from high viewpoints.
- **Fog (`src/params.js`)**: near 50 / far 285, so the field edge (~290 units
  from the low camera) and distant birds saturate fully into the horizon
  colour while the mid-field stays legible.
- **Hawk (`src/params.js`)**: rim strengthened and fill cut (hemisphere 2.6 ->
  1.2, sun 4.5 -> 9.0) and albedos darkened, so at patrol altitude the hawk
  reads as a dark body with a warm sun-lit side/rim against the glow instead
  of a flat pale blob.
- **Birds (`src/scene/birds.js`)**: the roll-into-turns bank sign was
  inverted (a left turn lifted the left wing); it now banks into the turn,
  with gain 0.35 rad per rad/s and a 0.85 rad cap -- a plausible coordinated
  bank at the sharpest turns.

Screenshots: `dusk-look` shows the warm horizon / cool overhead gradient, the
soft glow, patchy grain in the field and the silhouetted flock; `hawk-rim`
shows the hawk standing out at patrol altitude over a field edge that now
hazes into the glow instead of seaming. All 18 regression and task views
pass (`harness check --all`), frame time ~0.8-0.9 ms at 1920x1200.