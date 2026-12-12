import { createRng } from '../rng.js';

// The hawk (t006 patrol + model animation, t007 the full state machine):
//
//   patrol  circles the field at params.hawk.patrolAltitude/Radius/Speed.
//           After a patrol timer (first one ~4 s so an attack appears early,
//           then a random 5..10 s) it picks the most isolated starling within
//           targetRange (80) -- the highest mean nearest-neighbour distance,
//           which the flock computes -- and goes to stalk. The patrol path is
//           parametric but its radius/altitude converge to the circle, so a
//           hawk rejoining after a recover spirals back instead of teleporting.
//   stalk   approaches the target at stalkSpeed (16). Within stoopRange (45)
//           it goes to stoop.
//   stoop   lead pursuit (aims where the target will be) accelerating to
//           stoopSpeed (28) under the hawk's 1.3 rad/s turn limit, for up to
//           stamina (5 s). Within catchRadius (1.2) of the target it is a
//           catch -- the starling is removed and respawned at the flock edge
//           (flock.catchBird, count constant); if stamina runs out first it is
//           a miss. Either way: recover.
//   recover climbs back to patrol altitude and waits 8..14 s, then patrol.
//
// The hawk avoids the obstacle cylinders and the ground (a steer push away
// from the axis plus a hard push-out if it ever ends up inside one), and never
// sinks below groundMin. All randomness comes from the seeded PRNG, so the
// same seed + steps give the same attacks. Since t011a the starting spot on
// the circle is drawn from the seed too, so different seeds start elsewhere.
//
// flapPhase advances with simulated time only, so the wing animation is
// deterministic under harness=1 (the mesh reads it every frame).

export function createHawk(params, deps = {}) {
  const cfg = params.hawk;
  const atk = cfg.attack;
  const flock = deps.flock;
  const obstacles = deps.obstacles || [];
  const rng = createRng((params.seed | 0) + 4242);
  // t011a: the starting spot on the patrol circle is drawn from its own seeded
  // stream, so different seeds start the hawk at different places while the
  // same seed reproduces exactly. A separate offset keeps the attack-timer
  // stream below untouched (its draws and their order are unchanged), and its
  // first draw spreads the common seeds well apart from the old fixed point
  // (angle 0) and from each other.
  const startRng = createRng((params.seed | 0) + 27182);
  const omega = cfg.patrolSpeed / cfg.patrolRadius; // rad/s around the centre

  let state = 'patrol';
  let timer = atk.firstDelay; // patrol countdown to the next attack
  let targetIdx = -1;         // the starling being stalked / stooped at
  let stamina = 0;            // s left of the stoop
  let recoverWait = 0;        // s left of the recover wait
  let speed = cfg.patrolSpeed;
  let flapPhase = 0;
  let yawRate = omega;        // smoothed signed yaw (the mesh banks into it)
  let catches = 0;

  // t011a: the start angle comes from the seeded PRNG, not a fixed param, so
  // each seed places the hawk at a different point on the same patrol circle.
  // Position and the tangent velocity below derive from it, so the hawk joins
  // the patrol smoothly from the very first tick.
  let patrolAngle = startRng.range(0, Math.PI * 2);
  let curRadius = cfg.patrolRadius;
  let curAlt = cfg.patrolAltitude;

  const pos = {
    x: Math.cos(patrolAngle) * curRadius,
    y: curAlt,
    z: Math.sin(patrolAngle) * curRadius,
  };
  const vel = {
    x: -Math.sin(patrolAngle) * cfg.patrolSpeed,
    y: 0,
    z: Math.cos(patrolAngle) * cfg.patrolSpeed,
  };

  // t011b: snapshot of the initialised starting position, exposed as
  // window.__demo.hawkStart(): the start the simulation declared at t=0, a
  // pure function of the seed (drawn before any tick, so never affected by
  // page-load timing). Checks compare it with hawkPos() at t=0 and read it to
  // confirm where the run began.
  const startPos = { x: pos.x, y: pos.y, z: pos.z };

  // Scratch for the obstacle/ground avoidance push (no allocation in step).
  const push = { x: 0, y: 0, z: 0 };

  // ---- helpers -------------------------------------------------------------

  // Rotate the velocity direction toward (dx, dy, dz) by at most the hawk's
  // turn rate this tick, then set the velocity to the new direction at
  // `speed`. The same heading-rotation maths the flock uses for its turn
  // clamp, at the hawk's 1.3 rad/s.
  function steerDir(dx, dy, dz, dt) {
    const dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dl < 1e-9) return;
    const nx = dx / dl, ny = dy / dl, nz = dz / dl;
    const vl = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
    if (vl < 1e-6) {
      vel.x = nx * speed; vel.y = ny * speed; vel.z = nz * speed;
      return;
    }
    const ux = vel.x / vl, uy = vel.y / vl, uz = vel.z / vl;
    const maxTurn = atk.turnRate * dt;
    const cosMax = Math.cos(maxTurn);
    const dot = ux * nx + uy * ny + uz * nz;
    let ax, ay, az;
    if (dot >= cosMax) {
      ax = nx; ay = ny; az = nz; // within the turn budget: take it
    } else {
      // Rotate the old heading toward the new one by exactly maxTurn.
      let qx = nx - ux * dot, qy = ny - uy * dot, qz = nz - uz * dot;
      let ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
      if (ql < 1e-5) {
        // (Near) anti-parallel: any perpendicular axis will do.
        if (Math.abs(ux) < 0.9) { qx = 0; qy = uz; qz = -uy; }
        else { qx = -uz; qy = 0; qz = ux; }
        ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
      }
      qx /= ql; qy /= ql; qz /= ql;
      const sinMax = Math.sin(maxTurn);
      ax = ux * cosMax + qx * sinMax;
      ay = uy * cosMax + qy * sinMax;
      az = uz * cosMax + qz * sinMax;
    }
    vel.x = ax * speed; vel.y = ay * speed; vel.z = az * speed;
  }

  // Pick the most isolated starling within targetRange: the highest mean
  // nearest-neighbour distance (flock.iso), so hawks go for stragglers.
  function pickTarget() {
    const n = flock.count;
    const range2 = atk.targetRange * atk.targetRange;
    let best = -1;
    let bestIso = -1;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const dx = flock.pos[i3] - pos.x;
      const dy = flock.pos[i3 + 1] - pos.y;
      const dz = flock.pos[i3 + 2] - pos.z;
      if (dx * dx + dy * dy + dz * dz > range2) continue;
      const v = flock.iso[i];
      if (v > bestIso) { bestIso = v; best = i; }
    }
    targetIdx = best;
    return best >= 0;
  }

  // Avoidance push (added to the desired direction): away from obstacle
  // cylinders the hawk is near, and up when it is getting low. Mirrors the
  // flock's distance-to-axis test, scaled to the hawk's speeds.
  function avoidancePush() {
    push.x = 0; push.y = 0; push.z = 0;
    for (let k = 0; k < obstacles.length; k++) {
      const o = obstacles[k];
      if (pos.y > o.height + 4) continue;
      const dx = pos.x - o.x;
      const dz = pos.z - o.z;
      const d2 = dx * dx + dz * dz;
      const reach = o.radius + atk.avoidMargin;
      if (d2 >= reach * reach || d2 < 1e-8) continue;
      const d = Math.sqrt(d2);
      const close = Math.min(1, (reach - d) / Math.max(1, reach - o.radius));
      const f = (30 * close * close) / d;
      push.x += dx * f;
      push.z += dz * f;
      if (pos.y < o.height + 3) push.y += 8 * close; // climb over near the top
    }
    // The ground: rise before sinking into it.
    const lowAtk = atk.groundMin + 5;
    if (pos.y < lowAtk) push.y += (lowAtk - pos.y) * 2.5;
  }

  function enterPatrol() {
    state = 'patrol';
    targetIdx = -1;
    stamina = 0;
    // Rejoin the circle from wherever the recover left the hawk: the angle is
    // the current one, radius and altitude converge from the current values.
    const r = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    if (r > 1) patrolAngle = Math.atan2(pos.z, pos.x);
    curRadius = Math.max(8, r);
    curAlt = pos.y;
    timer = atk.delayMin + rng.next() * (atk.delayMax - atk.delayMin);
  }

  function enterRecover() {
    state = 'recover';
    targetIdx = -1;
    stamina = 0;
    recoverWait = atk.recoverMin + rng.next() * (atk.recoverMax - atk.recoverMin);
  }

  // ---- the four states ------------------------------------------------------

  function stepPatrol(dt) {
    timer -= dt;
    if (timer <= 0) {
      if (pickTarget()) {
        state = 'stalk';
        return;
      }
      timer = 1; // nothing in range yet; look again shortly
      return;
    }
    // Parametric circle whose radius/altitude converge to the patrol values,
    // so rejoining after a recover is a smooth spiral, never a jump. The
    // velocity is the path's delta over dt; the main step() integrates it,
    // which lands the hawk exactly on the new path point.
    patrolAngle += omega * dt;
    const dr = cfg.patrolRadius - curRadius;
    const da = cfg.patrolAltitude - curAlt;
    curRadius += Math.max(-8 * dt, Math.min(8 * dt, dr * 0.5));
    curAlt += Math.max(-8 * dt, Math.min(8 * dt, da * 0.5));
    const nx = Math.cos(patrolAngle) * curRadius;
    const nz = Math.sin(patrolAngle) * curRadius;
    vel.x = (nx - pos.x) / dt;
    vel.y = (curAlt - pos.y) / dt;
    vel.z = (nz - pos.z) / dt;
    speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z) || cfg.patrolSpeed;
  }

  function stepStalk(dt) {
    const n = flock.count;
    if (targetIdx < 0 || targetIdx >= n) {
      if (!pickTarget()) { enterPatrol(); return; }
    }
    const i3 = targetIdx * 3;
    const dx = flock.pos[i3] - pos.x;
    const dy = flock.pos[i3 + 1] - pos.y;
    const dz = flock.pos[i3 + 2] - pos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < atk.stoopRange) {
      state = 'stoop';
      stamina = atk.stamina;
      return;
    }
    if (dist > atk.targetRange * 1.5) {
      // The target broke away: reselect, or give up the attack.
      if (!pickTarget()) { enterPatrol(); return; }
      return;
    }
    // Approach at the stalk speed.
    speed += Math.max(-24 * dt, Math.min(24 * dt, atk.stalkSpeed - speed));
    avoidancePush();
    steerDir(dx + push.x, dy + push.y, dz + push.z, dt);
  }

  function stepStoop(dt) {
    const n = flock.count;
    if (targetIdx < 0 || targetIdx >= n) { enterRecover(); return; }
    stamina -= dt;
    const i3 = targetIdx * 3;
    const dx = flock.pos[i3] - pos.x;
    const dy = flock.pos[i3 + 1] - pos.y;
    const dz = flock.pos[i3 + 2] - pos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist < atk.catchRadius) {
      // A catch: the starling is removed and respawned at the flock edge.
      flock.catchBird(targetIdx, pos);
      catches++;
      enterRecover();
      return;
    }

    // Lead pursuit: aim where the target will be when the hawk gets there.
    // Two passes of the linear intercept estimate are enough at these speeds.
    let tEst = dist / atk.stoopSpeed;
    let aimX = flock.pos[i3] + flock.vel[i3] * tEst - pos.x;
    let aimY = flock.pos[i3 + 1] + flock.vel[i3 + 1] * tEst - pos.y;
    let aimZ = flock.pos[i3 + 2] + flock.vel[i3 + 2] * tEst - pos.z;
    const al = Math.sqrt(aimX * aimX + aimY * aimY + aimZ * aimZ) || 1;
    tEst = al / atk.stoopSpeed;
    aimX = flock.pos[i3] + flock.vel[i3] * tEst - pos.x;
    aimY = flock.pos[i3 + 1] + flock.vel[i3 + 1] * tEst - pos.y;
    aimZ = flock.pos[i3 + 2] + flock.vel[i3 + 2] * tEst - pos.z;

    speed = Math.min(atk.stoopSpeed, speed + atk.stoopAccel * dt);
    avoidancePush();
    steerDir(aimX + push.x, aimY + push.y, aimZ + push.z, dt);

    if (stamina <= 0) enterRecover(); // stamina out: a miss
  }

  function stepRecover(dt) {
    recoverWait -= dt;
    if (recoverWait <= 0) { enterPatrol(); return; }
    // Climb back to the patrol altitude (weighted so the climb wins over the
    // horizontal drift) while slowing to a slow circle away from the flock.
    const dyAlt = cfg.patrolAltitude - pos.y;
    let vy;
    if (dyAlt > 0) vy = Math.min(atk.climbSpeed, 2 + dyAlt * 1.2);
    else vy = Math.max(-6, dyAlt * 1.5); // sink gently if somehow above
    const r = Math.sqrt(pos.x * pos.x + pos.z * pos.z) || 1;
    const hs = atk.recoverSpeed;
    const tx = (-pos.z / r) * hs; // tangent, the patrol circle's direction
    const tz = (pos.x / r) * hs;
    speed += Math.max(-30 * dt, Math.min(12 * dt, hs - speed));
    avoidancePush();
    steerDir(tx + push.x, vy * 2.5 + push.y, tz + push.z, dt);
  }

  // ---- the tick -------------------------------------------------------------

  function step(dt) {
    const oldVx = vel.x, oldVy = vel.y, oldVz = vel.z;
    flapPhase += dt * cfg.flapRate;

    switch (state) {
      case 'patrol': stepPatrol(dt); break;
      case 'stalk': stepStalk(dt); break;
      case 'stoop': stepStoop(dt); break;
      case 'recover': stepRecover(dt); break;
    }

    // Integrate (the steer states set vel; patrol sets it from its path).
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    pos.z += vel.z * dt;

    // Hard floor: the hawk never sinks into the field.
    if (pos.y < atk.groundMin) {
      pos.y = atk.groundMin;
      if (vel.y < 0) vel.y = 0;
    }
    // Hard push-out if the steer ever leaves the hawk inside a cylinder.
    for (let k = 0; k < obstacles.length; k++) {
      const o = obstacles[k];
      if (pos.y > o.height + 1) continue;
      const dx = pos.x - o.x;
      const dz = pos.z - o.z;
      const d2 = dx * dx + dz * dz;
      const rMin = o.radius + 0.6;
      if (d2 < rMin * rMin) {
        const d = Math.sqrt(d2) || 1e-6;
        const s = rMin / d;
        pos.x = o.x + dx * s;
        pos.z = o.z + dz * s;
      }
    }

    // Smoothed signed yaw rate for the mesh's bank. Sign convention as in
    // t006: positive = the patrol circle's direction (angle growing).
    if (dt > 0) {
      const ol = Math.sqrt(oldVx * oldVx + oldVy * oldVy + oldVz * oldVz);
      const nl = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
      if (ol > 1e-6 && nl > 1e-6) {
        const yawInst = ((oldVx / ol) * (vel.z / nl) - (oldVz / ol) * (vel.x / nl)) / dt;
        let yc = yawInst;
        if (yc > 6) yc = 6; else if (yc < -6) yc = -6;
        yawRate += (yc - yawRate) * Math.min(1, 5 * dt);
      }
    }
  }

  return {
    pos,
    vel,
    // The initialised starting position (t011b), for determinism checks.
    startPos,
    get state() {
      return state;
    },
    get catches() {
      return catches;
    },
    get flapPhase() {
      return flapPhase;
    },
    // Signed yaw rate the mesh banks into (+ = the patrol circle's direction).
    get yawRate() {
      return yawRate;
    },
    // Force an attack now (the debug button and window.__demo.releaseHawk).
    release() {
      if (state === 'patrol' && pickTarget()) state = 'stalk';
    },
    step,
  };
}