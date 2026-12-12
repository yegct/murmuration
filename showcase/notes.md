# Showcase notes

One line per view in `views.json` (all use `harness=1` plus their query;
`screenshots` land in `scratch/checks/showcase/draft/shots/`).

- **dusk-glow** — the hero shot: default auto camera at t=3 s, the cohesive
  flock silhouetted against the horizon glow over the field with the barn,
  pylon and tree, before the first hawk attack scatters it.
- **flock-close** — `view=flock` close-up at t=10 s: individual starlings as
  dark V-shaped silhouettes against the glow, the mass's density gradient
  across the frame.
- **flock-top** — `view=top` overhead at t=10 s: the murmuration's shape from
  above, a swirling ribbon of birds over the field.
- **flock-high** — high three-quarter camera (campos/lookat override) at
  t=6 s: the whole flock as one dark mass against the glow, with the field
  and obstacles seen from above.
- **side-field** — `view=side` at t=3 s, seed 2: field-level wide shot, the
  flock hovering over the horizon between the obstacle silhouettes.
- **hawk-patrol** — `view=hawk` follow camera at t=2 s: the hawk gliding on
  patrol, lit model with warm rim light, wingspan clearly larger than a
  starling's.
- **hawk-stoop** — `view=hawk`, stepped until `hawkState()` is `stoop`: the
  hawk mid-dive, wings spread, head-on toward the camera.
- **panic-ripple** — `view=flock`, stepped until the hawk stoops: the flock's
  reaction, birds streaming away from the hawk at the frame edge.
- **obstacles** — `view=obstacle` at t=6 s: the tree, barn and pylon as dark
  silhouettes against the glow, the flock and hawk above them.
- **debug-panel** — `debug=1` at t=5 s: the lil-gui panel with FPS/count/
  catches readouts, the rule-weight sliders and the "release hawk" button,
  over the default view.
- **dense-6000** — `birds=6000` at t=8 s, seed 3: the maximum starling count
  as a dense column rising over the field, the performance showpiece.