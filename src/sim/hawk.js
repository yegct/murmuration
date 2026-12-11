// The hawk (t006): one state machine, patrol-only for now. Patrol circles
// the field at params.hawk.patrolAltitude on a circle of patrolRadius at
// patrolSpeed -- a parametric circle, so altitude, radius and speed are exact
// and deterministic. State reads 'patrol', catches 0. Stalk / stoop / recover,
// the attack timer, obstacle avoidance and catch handling arrive in t007; this
// module keeps the shape they extend (pos, vel, state, catches, step(dt)).
//
// flapPhase advances with simulated time only, so the wing animation is
// deterministic under harness=1 (the mesh reads it every frame).

export function createHawk(params) {
  const cfg = params.hawk;
  const omega = cfg.patrolSpeed / cfg.patrolRadius; // rad/s around the centre
  let angle = (cfg.startAngleDeg * Math.PI) / 180;
  let flapPhase = 0;

  const pos = { x: 0, y: cfg.patrolAltitude, z: 0 };
  const vel = { x: 0, y: 0, z: 0 };
  let state = 'patrol';
  let catches = 0;

  function step(dt) {
    angle += omega * dt;
    flapPhase += dt * cfg.flapRate;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    pos.x = c * cfg.patrolRadius;
    pos.y = cfg.patrolAltitude;
    pos.z = s * cfg.patrolRadius;
    // Tangent heading at patrolSpeed (omega * radius = patrolSpeed).
    vel.x = -s * cfg.patrolSpeed;
    vel.y = 0;
    vel.z = c * cfg.patrolSpeed;
  }

  step(0); // initialise pos/vel before the first tick

  return {
    pos,
    vel,
    get state() {
      return state;
    },
    get catches() {
      return catches;
    },
    get flapPhase() {
      return flapPhase;
    },
    // Signed yaw rate of the patrol circle (+ = the angle grows). The mesh
    // banks into the turn with this.
    get yawRate() {
      return omega;
    },
    step,
  };
}