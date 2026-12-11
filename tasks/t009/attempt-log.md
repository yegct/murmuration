# t009 attempt log (attempt 1)

Task: dusk look pass — softer/wider sun glow, richer ground texture, fog tuned
so the field edge and distant birds melt into the horizon glow, stronger hawk
rim light, birds' roll-into-turns tuned. No behaviour changes.

Locked checks: `dusk-look` (campos=0,12,140 lookat=0,12,-100: warm horizon
band R-B>=40, cool overhead B-R>=20, horizon-vs-overhead differsFrom>=30, glow
core brighter than sky both sides by>=10, field grain minTexture>=0.03, fog
near 10..150 / far 150..400) and `hawk-rim` (view=hawk step 2: hawk patrols,
camera within 30, warm directional light r>b, hawk region differsFrom sky by>=12).
Both kept. Earlier kept views: t001 dusk-scene + step-clock, t006 hawk-patrol +
hawk-close (and whatever t002-t008 keep — check output lists them).

## Log- Baseline (before changes): all t009 measures already passed; work is the look
  pass itself + keeping everything passing.
- v1 changes: sky glow softened/widened (pow 90/18/5/1.5 terms, halo exp(-6h)),
  below-horizon fade now smoothstep(0.12,0.85,-h); ground texture 512px with
  wrapped patches/mid blobs/grain, repeat 6; fog 50/285; hawk hemi 1.2 sun 9.0,
  albedos darkened; starling roll sign was INVERTED (left turn lifted left
  wing) - fixed, gain 0.35 cap 0.85. All t009 measures passed again.
- Looked at shots: dusk-look good. hawk-rim showed the field's far edge as a
  diagonal seam from patrol altitude (ground only partly fogged there vs sky at
  full glow). Fix: ground vertex-alpha fade over the outer 30 units so ground
  and sky converge before the geometric edge; also darkened hawk albedo so the
  rim reads instead of a pale flat blob.
- v2: ground vertex-alpha border fade (outer 30 units, itemSize-4 colour
  attribute + transparent) killed the diagonal field-edge seam in hawk-rim;
  hawk albedos darkened, hemi 1.2 / sun 9.0. Full `harness check` and then
  `harness check --all` (18 views) both PASS; frame time 0.82-0.92 ms.
- Reviewed regression shots: t003-flock-alive, t005-obstacle-view,
  t006-hawk-close all look right (silhouettes, patches, banked birds).
- LESSONS: replaced the ground-seam lesson with the complete fix (sky fade +
  ground alpha border); pruned the lil-gui internals lesson (t008 done) to
  keep the file from growing.
