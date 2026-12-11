# t004 plan: auto-tracking camera and manual override

- New `src/cameraRig.js` owns the camera: auto mode keeps a low pose at the
  field edge on the sun (+z) side, pans (smoothed) toward the flock centre at
  80..120 units looking slightly above it; a pointer drag hands over to damped
  OrbitControls; ~5 s of idle eases (~1.5 s) back to auto.
- URL params `view=auto|top|side|flock` plus exact `campos`/`lookat` overrides;
  every preset or override disables auto-tracking so screenshots are stable.
- All camera motion (pan lerp, orbit damping, ease-back, idle countdown) must
  advance only through `step()` under `harness=1`, so checks can drive it
  deterministically; the `__demo` surface stays position-based.
- Risk: the default view's framing changes (the camera sits closer than the
  current static pose and pans). The kept t001-t003 views measure broad
  sky/ground/flock-texture regions and the flock stays in frame by design, so
  they should survive; no retirement planned, but the implementer must confirm
  on the draft run and dispute/retire only if a kept measure truly breaks.
- Result: the default view slowly pans after the flock; dragging orbits and
  the camera eases back after idle; each preset places the camera where it
  claims, visible in its screenshot.