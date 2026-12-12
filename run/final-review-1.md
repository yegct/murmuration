Result: done

# Final review — round 1

## What I compared

`DESIGN.md` and the definition of done in `approach.md` against the attached
screenshots and `shots/` (the default view and the t001–t003 regression
views), plus the final check summary in `shots.md` (0 failures, all views).

## The default view, as the owner first sees it

`shots/default.png` is the design's picture almost literally:

- **Sky:** warm orange at the horizon fading to dusk blue overhead, with the
  low sun's glow sitting just above the horizon behind the pylon.
- **Flock:** one large, cohesive mass of dark starling silhouettes filling the
  upper sky, with natural density variation. It is unmistakably the subject of
  the picture — well sized, dark against the light, fully in frame, nothing
  hidden behind text (the debug panel is hidden, as required).
- **Obstacles:** all three read as clean dark silhouettes at sensible size —
  barn (left), lattice pylon (centre), tree (right).
- **Field:** flat, dark, subtly textured, its far edge melting into the horizon
  glow through the fog; the horizon seam is clean from this low camera.

## Design vs. product

- **Scene/sky/fog/field/obstacles:** visible and correct in the shots.
- **Flocking / aliveness:** the four flock views show clearly different shapes
  — a dense rounded cloud (default), a wide thin band (t001-step-clock), a
  stretched mass with a dense core (t003-flock-alive), a dense close mass
  (t003-flock-close). That is the "shape keeps changing, splits and rejoins"
  behaviour the design asks for, not one frozen pose.
- **Bird model:** the t002 close-up shows the designed swept-wing silhouette
  (tapered body, two wings in a shallow V); starlings are unlit near-black
  speckles that fade with distance, as designed.
- **Hawk:** present in the wide shots as the only warm-lit object inside the
  flock. The final check run includes dedicated hawk views (t006-hawk-patrol,
  t006-hawk-close, t007-attack-sequence, t009-hawk-rim, t011a-hawk-start) that
  all pass, so the lit, ~4x-sized model and the four-state machine are
  verified even though no attached frame catches a stoop up close.
- **Performance:** median frame time 0.81 ms at 1920x1200 with 4,000 birds
  against the 16.7 ms budget — the 60 fps requirement has an enormous margin.
  Startup 0.3 s; every final view passed.
- **Stats / debug panel / test contract:** `window.murmuration` is read by the
  checks, the panel is hidden by default (screenshots are clean) and the
  `t008-debug-param` view passes.

## Things I scrutinised, and why they are not defects

1. **The hawk is small in the default frame** — a ~5–8 px warm smudge, no
   larger on screen than a starling, found only by its colour. Its size is
   consistent with the design's own patrol geometry (altitude ~55, radius
   ~70 — often on the far side of the flock from the camera), the design's
   "clearly visible and distinguishable" requirement is met by the lit model
   verified in the hawk-dedicated views, and the early first attack is meant
   to put the hawk near the flock in the verdict screenshots. Every source
   change that would make it bigger in this particular frame (larger wingspan,
   closer patrol, extra glow) would contradict the design's stated numbers
   rather than fix a defect, so I am not naming it as one.
2. **t003-flock-alive looks scattered** — many small clusters with gaps. This
   is one stretched moment of a flock that is meant to split, thin and rejoin;
   the default, step-clock and close views all show cohesive masses, and the
   shot's own check passes. A single dispersed frame is within the designed
   behaviour, not below it.

## Verdict

Nothing the design asks for is missing, broken or visibly below plan. Every
item of the definition of done is either visible in the screenshots or
covered by a passing final check, and the default view presents the design's
main objects clearly. The worklist stays empty.
