# t002 plan: starling model as one InstancedMesh

- New `src/scene/birds.js`: one merged non-indexed starling geometry (~20
  triangles: tapered body, two flat wing triangles in a shallow V, ~0.5 long,
  wingspan ~1.0) in a single `InstancedMesh`: capacity 6000, unlit near-black
  `MeshBasicMaterial`, fog on, `frustumCulled = false`. Live count from the
  `birds` URL parameter (default 4000); birds placed deterministically from
  the seed in a loose cluster over the field, each facing its initial
  velocity's heading; instance matrices rewritten every frame.
- `main.js` wires it in; `window.__demo` gains `birdCount()`, `birdPos(i)`
  and `setCamera(px,py,pz,tx,ty,tz)` — an exact camera override so checks can
  frame a close view of any bird (the `view=` presets stay t004's).
- Risks: frame time at 4000 birds (the generic 1920x1200 check guards it);
  a close-up bird's on-screen silhouette varies with its heading, so the
  close view's measures are orientation-tolerant (texture + a camera-distance
  probe) and the shape itself is judged from the screenshot.
- Result: the default dusk view gains thousands of dark specks against the
  sky as a single draw call; a close view shows intact, non-degenerate birds.