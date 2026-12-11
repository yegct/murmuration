# t006 plan: hawk model, patrol and the stats object
Add `src/sim/hawk.js` (patrol-only: circle at altitude ~55, radius ~70, speed
12; state `patrol`, catches 0) and `src/scene/hawkMesh.js` (detailed lit
model — body, head, beak, tail, two segmented wings, wingspan ~4 — warm sun
directional light plus dim fill; optional flap); wire them into `src/main.js`,
add a `view=hawk` follow preset to the rig, expose `hawkPos/hawkState/catches`
on `__demo`, and keep `window.murmuration` (fps, count, meanSpeed,
polarization, spread, hawkState, catches) current from the sim tick's
accumulators. The hawk must be a plain `Mesh` (a kept probe expects exactly
one InstancedMesh), and every existing material is unlit, so the new lights
must not change them. The preset's framing distance is the implementer's
choice, so the visual check places the camera by hand next to the hawk while
the preset is only probed (framed, moving, patrol altitude/radius). Result: a
lit hawk circling the field, distinguishable from the near-black starlings,
and a live stats object.