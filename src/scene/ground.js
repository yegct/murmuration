import * as THREE from 'three';
import { createRng } from '../rng.js';

// The 300x300 field: a flat, dark, slightly textured plane that fades into
// the fog at its edges. The texture is generated in code (the page loads
// nothing from the network) and tiled with max anisotropy so the tiling stays
// clean at grazing angles.

function makeGroundTexture(params, renderer) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = params.groundBase;
  ctx.fillRect(0, 0, size, size);

  const rng = createRng(params.seed);
  for (let i = 0; i < 2400; i++) {
    const x = rng.next() * size;
    const y = rng.next() * size;
    const r = 0.6 + rng.next() * 2.6;
    ctx.fillStyle = rng.next() < 0.5
      ? 'rgba(16, 14, 11, 0.22)'   // dark clods
      : 'rgba(84, 74, 56, 0.14)';  // dry patches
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
  const geometry = new THREE.PlaneGeometry(300, 300);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    map: makeGroundTexture(params, renderer),
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.name = 'ground';
  return ground;
}