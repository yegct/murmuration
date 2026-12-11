# Lessons

- From a camera only ~8 units above a flat ground plane, a linear fog gradient
  compresses into a thin band near the screen horizon: to make the field
  visibly fade and its far edge dissolve, fogNear must be in the tens of
  units, not ~120.
- (machine) three.js r187 injects `linearToOutputTexel` (and
  `colorspace_pars_fragment`) into every non-raw ShaderMaterial's fragment
  prefix, so a custom shader that writes linear colour can end with
  `#include <colorspace_fragment>`.
- `three/addons/libs/lil-gui.module.min.js` (lil-gui 0.17) bundles into the
  single-file harness build without issue.