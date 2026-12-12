import { createRng } from '../rng.js';
import { createSpatialHash } from './hash.js';
import { scanNearest } from './neighbors.js';

// The starling flock: state in flat typed arrays, no per-bird objects and no
// allocation inside the tick. Each tick rebuilds the spatial hash, gives every
// bird its nearest 7 neighbours (7-slot insertion scan over the 27 cells
// around it), sums the weighted steering forces (separation, alignment,
// cohesion, roost pull, soft bounds, obstacle and hawk avoidance), clamps the
// total acceleration, applies the speed and turn-rate constraints, integrates,
// and accumulates the stats (mean speed, polarization, spread, centre) the
// demo exposes.
//
// Rule 6 (obstacle avoidance) and rule 7 (panic: steer hard away from the
// hawk inside panicRadius, fleeing birds' speed clamp rises by
// fleeSpeedBoost) are here; the alignment rule carries the panic to the
// neighbours, which is the ripple. Obstacles are analytic vertical cylinders
// {x, z, radius, height} (src/scene/obstacles.js); avoidance is a cheap
// distance-to-axis test: inside lookahead + radius the bird is pushed
// away from the axis, harder the closer it is.
//
// The hawk (t007) reads this module: per-bird `iso` (the mean distance to the
// bird's nearest neighbours -- the stragglers the hawk stalks), and
// `catchBird(i, hawk)`, which removes the caught starling by swap-with-last
// and respawns it at the flock edge away from the hawk, heading with the
// flock, so the count never changes.

export function createFlock(params, capacity, obstacles = [], getHawk = null) {
  const cap = capacity | 0;
  let live = Math.min(cap, Math.max(1, params.birds | 0));

  const pos = new Float32Array(cap * 3);
  const vel = new Float32Array(cap * 3);
  // Smoothed signed yaw rate per bird (rad/s, + = turning left seen from
  // above); the renderer turns it into a slight bank into turns.
  const turnRate = new Float32Array(cap);
  // Mean distance to the bird's nearest neighbours (999 = none found): the
  // isolation measure the hawk's stalk picks stragglers by (t007).
  const iso = new Float32Array(cap);
  iso.fill(999);
  // Separate stream for catch respawns, so catches never shift the placement
  // or the flocking randomness.
  const catchRng = createRng((params.seed | 0) + 777);

  // ---- initial placement -------------------------------------------------
  // Same seeded layout the static demo used: a loose cluster over the field,
  // dense middle, soft edge, centred above the roost, one base heading.
  const rng = createRng((params.seed | 0) + 101);
  const baseHeading = rng.next() * Math.PI * 2;
  for (let i = 0; i < cap; i++) {
    const angle = rng.next() * Math.PI * 2;
    const radius = 50 * Math.pow(rng.next(), 0.62);
    const y = 32 + (rng.next() + rng.next() - 1) * 14; // triangular: ~18..46
    pos[3 * i] = Math.cos(angle) * radius;
    pos[3 * i + 1] = y;
    pos[3 * i + 2] = Math.sin(angle) * radius;

    const heading = baseHeading + (rng.next() - 0.5) * 0.8;
    const pitch = (rng.next() - 0.5) * 0.25;
    const speed = 10 + rng.next() * 4;
    vel[3 * i] = Math.sin(heading) * Math.cos(pitch) * speed;
    vel[3 * i + 1] = Math.sin(pitch) * speed;
    vel[3 * i + 2] = Math.cos(heading) * Math.cos(pitch) * speed;
  }

  // ---- spatial hash ------------------------------------------------------
  // The grid covers the field plus one padding cell on every side, so bird
  // cells are always interior and all 27 neighbour cells exist.
  const cell = params.cellSize;
  const half = params.fieldHalf;
  const nx = 2 * Math.ceil(half / cell) + 2;
  const nz = nx;
  const ny = Math.ceil(120 / cell) + 2; // altitude domain 0..120
  const hash = createSpatialHash({
    cellSize: cell,
    originX: -(half + cell), originY: -cell, originZ: -(half + cell),
    nx, ny, nz,
    capacity: cap,
  });

  // ---- per-tick scratch (reused across birds; never reallocated) ---------
  const K = params.neighbourCount; // 7
  const nDist = new Float32Array(K);
  const nIdx = new Int32Array(K);

  // Tuning gains on top of the design's weights (starting points; DESIGN.md
  // calls all of them "starting points to tune").
  const G = params.gains;
  const SEP_GAIN = G.sep;
  const ALI_GAIN = G.ali;
  const COH_GAIN = G.coh;
  const ROOST_GAIN = G.roost;
  const ALT_GAIN = G.alt;
  const EDGE_GAIN = G.edge;
  const OBS_GAIN = G.obstacle;
  const PANIC_GAIN = G.panic;
  const CRUISE_GAIN = G.cruise;

  // Rule 6: the obstacle cylinders (the array is read live, so the debug
  // panel could move them later); the lookahead is the design's 15.
  const nObs = obstacles.length;

  // ---- stats -------------------------------------------------------------
  let meanSpeed = 0;
  let polarization = 0;
  let spread = 0;
  let centerX = 0, centerY = 0, centerZ = 0;

  // Stats start at the spawn centroid (not 0,0,0), so flock.center is
  // meaningful before the first tick -- the camera rig reads it at
  // construction to begin tracking from the real flock position.
  {
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < live; i++) {
      cx += pos[3 * i]; cy += pos[3 * i + 1]; cz += pos[3 * i + 2];
    }
    centerX = cx / live; centerY = cy / live; centerZ = cz / live;
  }

  function step(dt) {
    hash.rebuild(pos, live);

    const sepR = params.sepRadius;
    const wSep = params.wSeparation;
    const wAli = params.wAlignment;
    const wCoh = params.wCohesion;
    const wRoost = params.wRoost;
    const roostX = params.roostPoint[0];
    const roostY = params.roostPoint[1];
    const roostZ = params.roostPoint[2];
    const altMin = params.altMin;
    const altMax = params.altMax;
    const edgeLim = half - params.edgeMargin;
    const obsLook = params.obstacleLookahead;
    const invObsLook = 1 / obsLook;
    const wObs = params.wObstacle;
    const panicR = params.panicRadius;
    const panicR2 = panicR * panicR;
    const invPanicR = 1 / panicR;
    const wPanic = params.wPanic;
    const speedMin = params.speedMin;
    const speedMax = params.speedMax;
    const fleeSpeedMax = speedMax * params.fleeSpeedBoost;
    const cruise = params.cruiseSpeed;
    const maxAccel = params.maxAccel;
    const maxTurn = params.maxTurnRate * dt;
    const cosMaxTurn = Math.cos(maxTurn);
    const sinMaxTurn = Math.sin(maxTurn);
    const turnBlend = Math.min(1, 10 * dt);

    // Stats accumulators, filled by the same pass that integrates the birds
    // (the final velocity/speed of each bird is known at the end of its turn).
    let sumSpeed = 0;
    let cx = 0, cy = 0, cz = 0;
    let polX = 0, polY = 0, polZ = 0;
    let sumP2 = 0; // sum of |p|^2; spread uses E|p|^2 - |E p|^2

    // Rule 7: the hawk's position for this tick (null when no hawk is wired).
    const hawk = getHawk ? getHawk() : null;
    const hawkOn = !!hawk;
    const hx = hawkOn ? hawk.pos.x : 0;
    const hy = hawkOn ? hawk.pos.y : 0;
    const hz = hawkOn ? hawk.pos.z : 0;

    for (let i = 0; i < live; i++) {
      const i3 = i * 3;
      const px = pos[i3], py = pos[i3 + 1], pz = pos[i3 + 2];
      let vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
      let speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (speed < 1e-6) { // never happens with the accel clamp, but stay safe
        vel[i3] = 0; vel[i3 + 1] = 0; vel[i3 + 2] = speedMin;
        vx = 0; vy = 0; vz = speedMin; speed = speedMin;
      }

      // ---- nearest-K neighbours: scan the 27 cells, keep the K closest ----
      const nFound = scanNearest(pos, hash, i, px, py, pz, nDist, nIdx, K);

      // ---- steering forces ------------------------------------------------
      let ax = 0, ay = 0, az = 0;
      let meanVx = 0, meanVy = 0, meanVz = 0;
      let cenX = 0, cenY = 0, cenZ = 0;
      let isoSum = 0;

      for (let m = 0; m < nFound; m++) {
        const b3 = nIdx[m] * 3;
        const dx = pos[b3] - px;
        const dy = pos[b3 + 1] - py;
        const dz = pos[b3 + 2] - pz;
        const d = Math.sqrt(nDist[m]);
        isoSum += d; // mean nearest-neighbour distance: the hawk's stalk target
        // Separation: push away from neighbours inside sepR, harder the
        // closer they are.
        if (d < sepR && d > 1e-6) {
          const f = ((sepR - d) / (sepR * d)) * wSep * SEP_GAIN;
          ax -= dx * f; ay -= dy * f; az -= dz * f;
        }
        meanVx += vel[b3]; meanVy += vel[b3 + 1]; meanVz += vel[b3 + 2];
        cenX += pos[b3]; cenY += pos[b3 + 1]; cenZ += pos[b3 + 2];
      }
      // Isolation: mean distance to the nearest neighbours (999 = none found,
      // a true straggler the hawk should favour).
      iso[i] = nFound > 0 ? isoSum / nFound : 999;

      if (nFound > 0) {
        const inv = 1 / nFound;
        // Alignment: steer toward the neighbours' mean heading, at this
        // bird's own speed.
        meanVx *= inv; meanVy *= inv; meanVz *= inv;
        const mvl = Math.sqrt(meanVx * meanVx + meanVy * meanVy + meanVz * meanVz);
        if (mvl > 1e-6) {
          const s = speed / mvl;
          const f = wAli * ALI_GAIN;
          ax += (meanVx * s - vx) * f;
          ay += (meanVy * s - vy) * f;
          az += (meanVz * s - vz) * f;
        }

        // Cohesion: steer toward the neighbours' centre.
        cenX *= inv; cenY *= inv; cenZ *= inv;
        ax += (cenX - px) * wCoh * COH_GAIN;
        ay += (cenY - py) * wCoh * COH_GAIN;
        az += (cenZ - pz) * wCoh * COH_GAIN;
      }

      // Roost pull: weak, growing with distance from the roost point.
      ax += (roostX - px) * wRoost * ROOST_GAIN;
      ay += (roostY - py) * wRoost * ROOST_GAIN;
      az += (roostZ - pz) * wRoost * ROOST_GAIN;

      // Soft bounds: altitude band and field edges.
      if (py < altMin) ay += (altMin - py) * ALT_GAIN;
      else if (py > altMax) ay -= (py - altMax) * ALT_GAIN;
      if (px > edgeLim) ax -= (px - edgeLim) * EDGE_GAIN;
      else if (px < -edgeLim) ax += (-edgeLim - px) * EDGE_GAIN;
      if (pz > edgeLim) az -= (pz - edgeLim) * EDGE_GAIN;
      else if (pz < -edgeLim) az += (-edgeLim - pz) * EDGE_GAIN;

      // Rule 6: obstacle avoidance. Distance-to-axis test against each
      // cylinder: below the obstacle's height and within radius + lookahead,
      // steer away from the axis, harder the closer (quadratic in closeness).
      for (let k = 0; k < nObs; k++) {
        const o = obstacles[k];
        if (py >= o.height) continue;
        const dx = px - o.x;
        const dz = pz - o.z;
        const d2 = dx * dx + dz * dz;
        const reach = o.radius + obsLook;
        if (d2 >= reach * reach || d2 < 1e-8) continue;
        const d = Math.sqrt(d2);
        let close = (reach - d) * invObsLook; // 0 at the reach edge, 1 at the surface
        if (close > 1) close = 1;
        const f = (wObs * OBS_GAIN * close * close) / d;
        ax += dx * f;
        az += dz * f;
      }

      // Rule 7: flee the hawk. Inside the panic radius, steer hard away from
      // it (the closer, the harder, like separation); fleeing birds get the
      // raised speed clamp below. The alignment rule above carries this panic
      // to the neighbours -- the ripple through the flock needs no extra code.
      let fleeing = false;
      if (hawkOn) {
        const dx = px - hx;
        const dy = py - hy;
        const dz = pz - hz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < panicR2) {
          const d = Math.sqrt(d2) || 1e-6;
          // (R-d)/(R*d): 0 at the panic edge, growing toward the hawk.
          const f = ((panicR - d) / (panicR * d)) * wPanic * PANIC_GAIN;
          ax += dx * f; ay += dy * f; az += dz * f;
          fleeing = true;
        }
      }

      // Cruise: gentle drive toward the cruise speed along the heading.
      const cruiseF = (cruise - speed) * CRUISE_GAIN / speed;
      ax += vx * cruiseF; ay += vy * cruiseF; az += vz * cruiseF;

      // Clamp the summed acceleration.
      const a2 = ax * ax + ay * ay + az * az;
      if (a2 > maxAccel * maxAccel) {
        const f = maxAccel / Math.sqrt(a2);
        ax *= f; ay *= f; az *= f;
      }

      // ---- integrate + constraints ----------------------------------------
      let nvx = vx + ax * dt;
      let nvy = vy + ay * dt;
      let nvz = vz + az * dt;

      // Turn-rate limit: the heading may change by at most maxTurn this tick.
      const nvLen = Math.sqrt(nvx * nvx + nvy * nvy + nvz * nvz);
      if (nvLen > 1e-6) {
        const dot = (nvx * vx + nvy * vy + nvz * vz) / (nvLen * speed);
        if (dot < cosMaxTurn) {
          // Rotate the old heading toward the new one by exactly maxTurn.
          let ux = vx / speed, uy = vy / speed, uz = vz / speed;
          // q = component of the new unit heading perpendicular to the old.
          let qx = nvx / nvLen - ux * dot;
          let qy = nvy / nvLen - uy * dot;
          let qz = nvz / nvLen - uz * dot;
          let ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
          if (ql < 1e-5) {
            // (Near) anti-parallel heading: the turn direction is undefined,
            // so pick any perpendicular axis (least-aligned coordinate axis).
            if (Math.abs(ux) < 0.9) { qx = 0; qy = uz; qz = -uy; }
            else { qx = -uz; qy = 0; qz = ux; }
            ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
          }
          qx /= ql; qy /= ql; qz /= ql;
          ux = ux * cosMaxTurn + qx * sinMaxTurn;
          uy = uy * cosMaxTurn + qy * sinMaxTurn;
          uz = uz * cosMaxTurn + qz * sinMaxTurn;
          nvx = ux; nvy = uy; nvz = uz;
        }
      }

      // Speed clamp. While fleeing the hawk the maximum rises by
      // fleeSpeedBoost (+25%), per the design's constraint.
      let ns = Math.sqrt(nvx * nvx + nvy * nvy + nvz * nvz);
      if (ns < 1e-6) { nvx = vx; nvy = vy; nvz = vz; ns = speed; }
      const sMax = fleeing ? fleeSpeedMax : speedMax;
      if (ns < speedMin) { const f = speedMin / ns; nvx *= f; nvy *= f; nvz *= f; ns = speedMin; }
      else if (ns > sMax) { const f = sMax / ns; nvx *= f; nvy *= f; nvz *= f; ns = sMax; }

      vel[i3] = nvx; vel[i3 + 1] = nvy; vel[i3 + 2] = nvz;
      pos[i3] = px + nvx * dt;
      pos[i3 + 1] = py + nvy * dt;
      pos[i3 + 2] = pz + nvz * dt;

      // Stats for this bird from its final state (no second pass).
      sumSpeed += ns;
      cx += pos[i3]; cy += pos[i3 + 1]; cz += pos[i3 + 2];
      const invNs = 1 / ns;
      polX += nvx * invNs; polY += nvy * invNs; polZ += nvz * invNs;
      sumP2 += pos[i3] * pos[i3] + pos[i3 + 1] * pos[i3 + 1] + pos[i3 + 2] * pos[i3 + 2];

      // Smoothed signed yaw rate for the renderer's roll into turns.
      // cross(v, nv').y > 0 means turning left seen from above.
      const yaw = (vz * nvx - vx * nvz) / (speed * ns * dt);
      const yc = yaw > params.maxTurnRate ? params.maxTurnRate : yaw < -params.maxTurnRate ? -params.maxTurnRate : yaw;
      turnRate[i] += (yc - turnRate[i]) * turnBlend;
    }

    // ---- stats (accumulated by the pass above; no extra loop over birds) --
    const invLive = 1 / live;
    centerX = cx * invLive; centerY = cy * invLive; centerZ = cz * invLive;
    meanSpeed = sumSpeed * invLive;
    polarization = Math.sqrt(polX * polX + polY * polY + polZ * polZ) * invLive;
    // RMS distance from the centre via E|p|^2 - |E p|^2 (one accumulator).
    const spread2 = Math.max(0, sumP2 * invLive -
      (centerX * centerX + centerY * centerY + centerZ * centerZ));
    spread = Math.sqrt(spread2);
  }

  // Remove the starling the hawk caught (index i) and respawn it at the edge
  // of the flock, away from the hawk, heading with the flock -- so the count
  // never changes (DESIGN.md, "A catch"). Removal is swap-with-last to keep
  // the array dense; the respawn writes into the freed slot. O(N) for the
  // flock's mean heading, but a catch is rare enough that it does not matter.
  function catchBird(i, hawkPos) {
    if (i < 0 || i >= live) return;
    // The flock's mean heading (unit), the direction the respawned bird flies.
    let mvx = 0, mvy = 0, mvz = 0;
    for (let b = 0; b < live; b++) {
      const b3 = b * 3;
      mvx += vel[b3]; mvy += vel[b3 + 1]; mvz += vel[b3 + 2];
    }
    const ml = Math.sqrt(mvx * mvx + mvy * mvy + mvz * mvz) || 1;
    mvx /= ml; mvy /= ml; mvz /= ml;

    // Swap bird i with the last live bird, then drop the count by one.
    const last = live - 1;
    if (i !== last) {
      const i3 = i * 3, l3 = last * 3;
      pos[i3] = pos[l3]; pos[i3 + 1] = pos[l3 + 1]; pos[i3 + 2] = pos[l3 + 2];
      vel[i3] = vel[l3]; vel[i3 + 1] = vel[l3 + 1]; vel[i3 + 2] = vel[l3 + 2];
      turnRate[i] = turnRate[last];
      iso[i] = iso[last];
    }
    live--;

    // Respawn into the freed slot at the flock edge on the far side from the
    // hawk (so it is not caught again immediately), heading with the flock.
    const dirX = centerX - hawkPos.x;
    const dirZ = centerZ - hawkPos.z;
    const dl = Math.sqrt(dirX * dirX + dirZ * dirZ) || 1;
    const edgeR = Math.max(12, spread * 0.85); // just past the flock's rim
    const slot = live;
    const s3 = slot * 3;
    pos[s3] = centerX + (dirX / dl) * edgeR + (catchRng.next() - 0.5) * 16;
    pos[s3 + 1] = Math.min(params.altMax - 2, Math.max(params.altMin + 2,
      centerY + (catchRng.next() - 0.5) * 14));
    pos[s3 + 2] = centerZ + (dirZ / dl) * edgeR + (catchRng.next() - 0.5) * 16;
    const cs = params.cruiseSpeed;
    vel[s3] = mvx * cs; vel[s3 + 1] = mvy * cs; vel[s3 + 2] = mvz * cs;
    turnRate[slot] = 0;
    iso[slot] = 999;
    live++;
  }

  return {
    pos, vel, turnRate, iso,
    get count() {
      return live;
    },
    setCount(next) {
      live = Math.min(cap, Math.max(1, next | 0));
    },
    catchBird,
    step,
    get meanSpeed() {
      return meanSpeed;
    },
    get polarization() {
      return polarization;
    },
    get spread() {
      return spread;
    },
    get center() {
      return { x: centerX, y: centerY, z: centerZ };
    },
  };
}