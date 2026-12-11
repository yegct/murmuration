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
  const invCell = 1 / cellSize;
  const planeSize = ny * nz;

  // The 27 neighbour offsets around a cell (index 13 is the cell itself).
  const offsets = new Int32Array(27);
  let k = 0;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        offsets[k++] = dx * planeSize + dy * nz + dz;
      }
    }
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
    rebuild, starts, entries, cellOf, offsets,
    cellSize, invCell, originX, originY, originZ, nx, ny, nz, planeSize, cellCount,
  };
}