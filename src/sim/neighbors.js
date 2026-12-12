// The nearest-K neighbour query over the spatial hash (t003, split out in
// t007 to keep flock.js readable). For bird i it scans its own and the 26
// adjacent cells and keeps the K closest by insertion into a fixed sorted
// K-slot array -- no heap, no per-frame allocation. The cell lower-bound skip
// (only armed once K neighbours are held) prunes whole cells whose nearest
// corner is already farther than the current K-th best; the scan runs
// nearest-cell-first (hash.offDx/offDy/offDz are centre, face, edge, corner
// order) so the skip arms early, and the per-axis slab distances use the
// bird's stored cell coordinates -- no modulo or division in the loop.
//
// Writes the squared distances into nDist[0..nFound) and the bird indices
// into nIdx[0..nFound) (both reused scratch arrays owned by the caller), and
// returns nFound. The caller reads nDist/nIdx to build the steering forces and
// the per-bird isolation distance.

export function scanNearest(pos, hash, i, px, py, pz, nDist, nIdx, K) {
  const { starts, entries, gxOf, gyOf, gzOf, offFlat, offDx, offDy, offDz,
    cellSize, planeSize, nz, originX, originY, originZ } = hash;
  let nFound = 0;
  let dK = Infinity; // squared distance of the K-th closest so far
  const gx = gxOf[i], gy = gyOf[i], gz = gzOf[i];
  const c0 = gx * planeSize + gy * nz + gz;
  // Bird position relative to the grid origin, in world units, for the cell
  // lower-bound skip.
  const fx = px - originX;
  const fy = py - originY;
  const fz = pz - originZ;
  const cs = cellSize;

  for (let k = 0; k < 27; k++) {
    if (nFound === K) {
      // Skip the whole cell when even its nearest corner is farther than the
      // current K-th best (pure arithmetic, no per-entry work).
      const cx = gx + offDx[k];
      const cy = gy + offDy[k];
      const cz = gz + offDz[k];
      let ex = fx - cx * cs;
      if (ex < 0) ex = -ex;
      else if (ex > cs) ex -= cs;
      else ex = 0;
      let ey = fy - cy * cs;
      if (ey < 0) ey = -ey;
      else if (ey > cs) ey -= cs;
      else ey = 0;
      let ez = fz - cz * cs;
      if (ez < 0) ez = -ez;
      else if (ez > cs) ez -= cs;
      else ez = 0;
      if (ex * ex + ey * ey + ez * ez > dK) continue;
    }
    const cellIdx = c0 + offFlat[k];
    const s = starts[cellIdx];
    const e = starts[cellIdx + 1];
    for (let j = s; j < e; j++) {
      const b = entries[j];
      if (b === i) continue;
      const b3 = b * 3;
      const dx = pos[b3] - px;
      const dy = pos[b3 + 1] - py;
      const dz = pos[b3 + 2] - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= dK) continue;
      // Insert into the sorted K slots (ascending distance).
      let m = nFound < K ? nFound++ : K - 1;
      while (m > 0 && nDist[m - 1] > d2) {
        nDist[m] = nDist[m - 1];
        nIdx[m] = nIdx[m - 1];
        m--;
      }
      nDist[m] = d2;
      nIdx[m] = b;
      dK = nDist[Math.min(nFound, K) - 1];
    }
  }
  return nFound;
}