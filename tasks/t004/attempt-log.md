# t004 attempt log (attempt 1)

## Plan

- New `src/cameraRig.js`: state machine with modes `auto` (low pose behind the
  flock, panning toward its smoothed centre), `manual` (damped OrbitControls,
  entered on pointerdown/wheel via window-capture listeners that run before
  OrbitControls' own canvas listeners), `ease` (smoothstep blend back to the
  auto pose after 5 s idle), plus fixed poses for `view=top|side|flock` and
  `campos`/`lookat` (and a `pinned` mode for programmatic `setCamera`).
- All motion advances through `rig.update(dt)` called from the sim sub-step,
  so under `harness=1` the camera is deterministic (plan requirement).
- OrbitControls r187 facts confirmed from the reference source: `update()`
  re-derives spherical from the current camera position each call (no stale
  state on re-entry); damping applies `dampingFactor` of the remaining delta
  per call (~80 % applied after 0.5 s at 60 Hz); the constructor calls
  `update()` once, which would re-aim the camera at target (0,0,0) -- restore
  the initial target right after construction so frame 0 is unchanged.
- Kept t001-t003 views: t001/t002 views screenshot frame 0 (no steps), where
  the camera is still at the static pose -> unchanged. t003 flock-alive steps
  60 s with the auto camera; the flock stays near screen centre by design.
  t002/t003 use `setCamera` -> make it pin the rig so auto cannot fight it.

## Log

- (start) Read AGENTS.md, approach.md, LESSONS.md, machine profile, plan,
  locked checks, OrbitControls r187 source. Writing cameraRig.js now.
- v1: rig + params + main wiring. manual-drag passed first try; auto-track
  failed one probe: first-10 s pan was 103 (max 80) -- the transient from the
  static pose [0,8,145] to the tracking pose plus chasing the drifting flock.
- fix: flock.center now starts at the spawn centroid (flock.js), and the rig
  snaps the camera to the initial mode's pose at construction, so frame 0 is
  already the tracking pose and there is no transient. First-10 s pan became
  73 (max 80). Full check PASSED; banked.
- screenshot review: auto-track / manual-drag / preset-flock / preset-exact
  and all regression views look right. preset-top showed the ground plane's
  far edge as a dark wedge (offset 0,85,35 too shallow): steepened to
  (0,62,10) -> clean overhead. preset-side aimed at a fixed point so the
  drifted flock left the frame: side now keeps its static position but re-aims
  at the flock each frame (position-holds probe is about position only).
- setCamera() now pins the rig (mode 'pinned') so auto cannot fight checks
  that place the camera by hand (t002 closeup-shape, t003 flock-close).
- preset tweaks: top offset (0,62,10) (was 0,85,35, then 0,62,24 -- the field
  edge showed as a dark wedge in the corner until the view got steep enough);
  side keeps its static position but re-aims at the flock each frame.
- Full `harness check` and `harness check --all`: RESULT: PASS (banked
  fae09566d7). All 12 views' screenshots reviewed by eye; all look right.
- LESSONS.md: two r187 OrbitControls facts (constructor update() re-aims at
  target; update() re-derives orbit from position each call, damping decays
  per call).