# t002 attempt log (attempt 1)

- Read AGENTS.md, approach.md, LESSONS.md, machine profile, plan, checks.
  Current src: main.js (clock + harness mode + lil-gui), params.js, rng.js,
  scene/sky.js, scene/ground.js. No birds yet.
- Plan: new src/scene/birds.js with a 20-triangle non-indexed starling
  (tapered body 8, head pyramid 4, 3 tris per wing in a shallow V, tail fan 2),
  one InstancedMesh at capacity 6000, MeshBasicMaterial #0b0b10 fog on,
  DoubleSide (winding-safe silhouettes), frustumCulled false. Deterministic
  loose cluster over the field from the seed; each bird faces its velocity.
  main.js wires it, gains birdCount()/birdPos(i)/setCamera().
- Birds placed ~radius 48 disc centred (0,32,0), altitude 19..45, common base
  heading with jitter, speed 10..14 -- inside the default camera's view of the
  sky region the flock-sky check measures.
- First build passed every t002 measure and both t001 regressions on the first
  try (frame time median 0.74 ms at 1920x1200). Screenshots looked right, but
  the uniform-disc + flat-band placement read as a hard-edged slab; softened
  to a power-law radius (dense centre, soft edge) and a triangular altitude
  band. Re-checked: still PASS, cluster reads as a loose cloud.
- `harness check --all` PASS (all regression views). State banked.
- No new platform facts worth a LESSONS.md entry; nothing disputed.