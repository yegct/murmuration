// Spatial hash grid over a fixed, padded domain. Birds live in the interior
// cells, so every bird's 3x3x3 neighbourhood is always inside the grid and
// the neighbour loop is pure integer arithmetic (cell + precomputed offset).
// Rebuilt each tick with a counting sort into flat typed arrays: O(N + cells)
// with zero allocation per frame.

export function createSpatialHash({ cellSize, originX, originY, originZ, nx, ny, nz, capacity }) {
  const cellCount = nx * ny * nz;
  const starts = new Int32Array(cellCount + 1); // cell -> entry range [starts[c], starts[c+1])
  const cursor = new Int32Array(cellCount);     // per-cell fill counter (reused each pass)
  const entries = new Int32Array(capacity);     // bird indices, grouped by cell
  const cellOf = new Int32Array(capacity);      // bird -> its cell
  // The bird's cell coordinates (interior by construction), so the neighbour
  // scan can address the 27 cells and their slabs without dividing cellOf.
  const gxOf = new Int32Array(capacity);
  const gyOf = new Int32Array(capacity);
  const gzOf = new Int32Array(capacity);
  const invCell = 1 / cellSize;
  const planeSize = ny * nz;

  // The 27 neighbour offsets around a cell, nearest-first (centre, then the
  // 6 face, 12 edge and 8 corner cells): a dense flock fills its K slots
  // within the first few cells, so the scan's lower-bound skip arms early.
  const cand = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        cand.push({ dx, dy, dz, l: dx * dx + dy * dy + dz * dz });
      }
    }
  }
  cand.sort((a, b) => a.l - b.l);
  const offFlat = new Int32Array(27);
  const offDx = new Int32Array(27);
  const offDy = new Int32Array(27);
  const offDz = new Int32Array(27);
  for (let k = 0; k < 27; k++) {
    offDx[k] = cand[k].dx;
    offDy[k] = cand[k].dy;
    offDz[k] = cand[k].dz;
    offFlat[k] = cand[k].dx * planeSize + cand[k].dy * nz + cand[k].dz;
  }

  function rebuild(pos, n) {
    cursor.fill(0);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      let gx = (pos[i3] - originX) * invCell;
      let gy = (pos[i3 + 1] - originY) * invCell;
      let gz = (pos[i3 + 2] - originZ) * invCell;
      gx = gx < 1 ? 1 : gx > nx - 2 ? nx - 2 : gx | 0;
      gy = gy < 1 ? 1 : gy > ny - 2 ? ny - 2 : gy | 0;
      gz = gz < 1 ? 1 : gz > nz - 2 ? nz - 2 : gz | 0;
      const c = gx * planeSize + gy * nz + gz;
      cellOf[i] = c;
      gxOf[i] = gx; gyOf[i] = gy; gzOf[i] = gz;
      cursor[c]++;
    }
    let sum = 0;
    for (let c = 0; c < cellCount; c++) {
      starts[c] = sum;
      sum += cursor[c];
    }
    starts[cellCount] = sum;
    cursor.fill(0);
    for (let i = 0; i < n; i++) {
      const c = cellOf[i];
      entries[starts[c] + cursor[c]++] = i;
    }
  }

  return {
    rebuild, starts, entries, cellOf, gxOf, gyOf, gzOf,
    offFlat, offDx, offDy, offDz,
    cellSize, invCell, originX, originY, originZ, nx, ny, nz, planeSize, cellCount,
  };
}