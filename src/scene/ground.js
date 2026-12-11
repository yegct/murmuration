import * as THREE from 'three';
import { createRng } from '../rng.js';

// The 300x300 field: a flat, dark, slightly textured plane that fades into
// the fog at its edges. The texture is generated in code (the page loads
// nothing from the network) and tiled with max anisotropy so the tiling stays
// clean at grazing angles.

function makeGroundTexture(params, renderer) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = params.groundBase;
  ctx.fillRect(0, 0, size, size);

  const rng = createRng(params.seed);

  // Large soft patches (worked soil, dry grass, damp earth): these are the
  // scale that still reads at mid distance, once fine grain has mip-mapped
  // away. Soft radial gradients, kept low-contrast so the field stays a
  // dusk-dark mass with variation inside it.
  const patchColors = [
    [24, 21, 16],   // darker worked soil
    [58, 48, 33],   // dry straw
    [38, 34, 24],   // damp earth
    [49, 42, 30],   // warm dust
  ];
  // Each blob is drawn at its eight wrap-around neighbours too, so nothing is
  // cut at the tile edge (RepeatWrapping would otherwise show a seam).
  const wrapDraw = (x, y, r, style) => {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * size;
    const y = rng.next() * size;
    const r = 46 + rng.next() * 88;
    const c = patchColors[(rng.next() * patchColors.length) | 0];
    const a = 0.16 + rng.next() * 0.14;
    // Gradient per wrap copy so the falloff stays radial at every copy.
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`);
        g.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Mid blobs: broken-up clumps and stubble between the patches.
  for (let i = 0; i < 900; i++) {
    const x = rng.next() * size;
    const y = rng.next() * size;
    const r = 3 + rng.next() * 14;
    wrapDraw(x, y, r, rng.next() < 0.5
      ? `rgba(18, 15, 11, ${0.06 + rng.next() * 0.10})`
      : `rgba(92, 80, 58, ${0.05 + rng.next() * 0.08})`);
  }

  // Fine grain: clods and specks, the close-range texture.
  for (let i = 0; i < 9000; i++) {
    const x = rng.next() * size;
    const y = rng.next() * size;
    const r = 0.5 + rng.next() * 1.6;
    ctx.fillStyle = rng.next() < 0.5
      ? `rgba(14, 12, 9, ${0.10 + rng.next() * 0.16})`   // dark clods
      : `rgba(96, 85, 64, ${0.07 + rng.next() * 0.12})`; // dry specks
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // colour texture, not data
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(params.groundRepeat, params.groundRepeat);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

export function createGround(params, renderer) {
  const geometry = new THREE.PlaneGeometry(300, 300, 48, 48);
  geometry.rotateX(-Math.PI / 2);

  // The outer margin fades out (vertex alpha): from high viewpoints the
  // field's far edge would otherwise cut the fogged ground against the sky
  // at a different fog fraction than the sky's own horizon tone. Fading the
  // last 30 units lets ground and sky converge on the same colour before the
  // geometric edge, from any camera.
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const edge = Math.max(Math.abs(pos.getX(i)), Math.abs(pos.getZ(i)));
    const t = Math.min(1, Math.max(0, (edge - 120) / 30));
    colors[i * 4] = 1;
    colors[i * 4 + 1] = 1;
    colors[i * 4 + 2] = 1;
    colors[i * 4 + 3] = 1 - t * t * (3 - 2 * t);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));

  const material = new THREE.MeshBasicMaterial({
    map: makeGroundTexture(params, renderer),
    vertexColors: true,
    transparent: true,
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.name = 'ground';
  return ground;
}