// One plain object with every tunable the demo shares: colours, fog, camera
// and (from later tasks on) the simulation. The scene modules, the simulation
// and the debug panel all read from and write to this object.

export const params = {
  seed: 1,
  birds: 4000, // live from t002 on; parsed here so later tasks only read it

  // Sky gradient (sRGB hex; three.js colour management converts to linear).
  skyZenith: 0x1e2c58,    // deep dusk blue overhead
  skyMid: 0x5c5480,       // dusty purple between horizon and zenith
  skyHorizon: 0xe8813e,   // warm orange glow at the horizon
  skyBelow: 0x241a14,     // dark earth tone just below the horizon
  sunColor: 0xffc27a,     // warm glow around the low sun
  sunAzimuthDeg: 0,       // 0 = beyond the far (-z) edge of the field
  sunElevationDeg: 3.0,   // sun sits just above the horizon

  // Linear fog; the colour matches the horizon so fogged geometry meets the
  // sky dome seamlessly (fog is blended in display space, not tone mapped).
  // Far saturates just past the field's far edge as seen from the low camera
  // (~290 units), so the edge and distant birds melt fully into the glow.
  fogColor: 0xe8813e,
  fogNear: 50,
  fogFar: 285,

  // Ground: dark soil with a procedural texture generated in code. The tile
  // is 50 world units so its patches read at mid distance.
  groundBase: '#2b2620',
  groundRepeat: 6,

  // Default camera: low at the +z field edge, facing the sun glow.
  cameraFov: 55,
  cameraNear: 0.5,
  cameraFar: 4000,
  cameraPosition: [0, 8, 145],
  cameraLookAt: [0, 22, -80],

  // Camera rig (t004): auto-tracking pose, pan smoothing, manual override
  // and the ?view= presets. The auto pose sits autoHeight above the field,
  // autoBack behind the smoothed flock centre on the +z side (sun side), so
  // its distance to the centre is hypot(autoBack, centre.y - autoHeight):
  // 95..114 units across the flock's whole altitude band (8..70).
  cameraRig: {
    autoHeight: 8,      // low camera altitude in auto mode
    autoBack: 95,       // horizontal distance behind the flock centre (+z)
    lookUp: 6,          // aim this far above the smoothed flock centre
    centerTau: 1.2,     // s, flock-centre smoothing time constant
    panTau: 1.6,        // s, camera-position lag toward the auto pose
    aimTau: 1.2,        // s, aim-point smoothing
    idleTimeout: 5,     // s without input before the ease-back starts
    easeDuration: 1.5,  // s of ease from the dragged pose back to auto
    orbit: {
      dampingFactor: 0.06,
      rotateSpeed: 1.0,
      minDistance: 8,
      maxDistance: 320,
      maxPolarAngle: 1.95, // keeps the camera above ground at the auto pose
    },
    presets: {
      top:   { offsetX: 0, offsetY: 62, offsetZ: 10 },  // high above, looking down
      flock: { offsetX: 0, offsetY: 4,  offsetZ: 32 },  // close, ~32 units out
      side:  { posX: 0, posY: 14, posZ: 145 },  // static field-edge pose, aims at the flock
      // Static pose framing the obstacle cluster (tree, barn, pylon) from
      // the +z side, so the silhouettes stand against the horizon glow.
      obstacle: { posX: 8, posY: 16, posZ: 62, lookX: -2, lookY: 14, lookZ: -14 },
      // Follows the hawk (t006): a fixed offset behind/above it, re-aimed at
      // the hawk every tick, so the hawk stays centred while it circles.
      hawk: { offsetX: 9, offsetY: 3, offsetZ: 9 },
    },
  },

  // Hawk (t006 patrol + model animation; t007 attack state machine).
  hawk: {
    patrolAltitude: 55,
    patrolRadius: 70,
    patrolSpeed: 12,
    // t011a: the start angle is drawn from the seeded PRNG (hawk.js), so there
    // is no fixed start parameter any more.
    flapRate: 9.0,        // rad/s of wing phase (~1.4 Hz, a gentle beat)
    flapAmplitude: 0.30,  // rad of shoulder swing
    tailAmplitude: 0.06,  // rad of tail pitch
    bank: 0.21,           // rad of bank into the patrol circle (~12 deg)
    colors: {
      body: 0x74492a,     // rusty brown, dark enough to read at dusk
      wing: 0x684023,     // a shade darker than the body
      beak: 0x3a3226,
      eye: 0x14100c,
    },
    // The attack state machine (t007): patrol timer -> stalk -> stoop ->
    // recover, with the design's numbers (DESIGN.md, "Hawk rules").
    attack: {
      firstDelay: 4,      // s: the first patrol timer, so an attack appears early
      delayMin: 5,        // s: later patrol timers, random in [min, max]
      delayMax: 10,
      targetRange: 80,    // m: stalk picks the most isolated starling within this
      stalkSpeed: 16,     // m/s while approaching the target
      stoopRange: 45,     // m: within this of the target, stoop
      stoopSpeed: 28,     // m/s: the stoop's top speed ("up to")
      stoopAccel: 24,     // m/s^2: acceleration into the stoop speed
      catchRadius: 1.2,   // m: within this of the target, it is a catch
      stamina: 5,         // s of stoop; then a miss
      turnRate: 1.3,      // rad/s: the hawk's turn limit, every state
      recoverMin: 8,      // s: wait at patrol altitude before the next attack
      recoverMax: 14,
      climbSpeed: 12,     // m/s upward while recovering
      recoverSpeed: 7,    // m/s: the slow circle while recovering
      avoidMargin: 9,     // m around obstacle cylinders the hawk steers clear of
      groundMin: 4,       // m: the hawk never sinks below this above the field
    },
  },

  // The hawk's lights (t006): a dim hemisphere fill plus a warm directional
  // rim from the sun direction (params.sunColor, the same warm tone as the
  // sky glow). The sun sits at sunElevationDeg, so the rim grazes. The fill
  // is kept well under the sun so at patrol altitude the hawk reads as a
  // dark body with a bright warm rim instead of a flat pale blob (t009).
  hawkLights: {
    hemiSky: 0x9fb4d8,
    hemiGround: 0x7a5230,
    hemiIntensity: 1.2,
    sunIntensity: 9.0,
  },

  // Flocking simulation (t003 on). Weights and radii are the design's start
  // values; the sim reads them every tick so the debug panel can retune live.
  roostPoint: [0, 35, 0],   // rule 4: weak pull toward this point
  wSeparation: 1.6,         // rule 1
  sepRadius: 1.2,           // rule 1: neighbours closer than this push apart
  wAlignment: 1.0,          // rule 2
  wCohesion: 0.7,           // rule 3
  wRoost: 0.15,             // rule 4
  altMin: 8,                // rule 5: soft altitude band ...
  altMax: 70,               //          ... birds are pushed back inside
  edgeMargin: 30,           // rule 5: soft push within this distance of the
  fieldHalf: 150,           //          field edge (field is 300x300)
  obstacleLookahead: 15,    // rule 6: steer away inside this distance ...
  wObstacle: 4,             //          ... of an obstacle's cylinder, weight
  panicRadius: 30,          // rule 7: flee the hawk inside this radius ...
  wPanic: 3,                //          ... weight (steer hard away from it)
  fleeSpeedBoost: 1.25,     // constraints: fleeing max speed rises +25%
  neighbourCount: 7,        // topological: react to the nearest 7
  cellSize: 6,              // spatial-hash cell ~= perception radius
  speedMin: 9,              // constraints: speed clamp ...
  speedMax: 17,             //          ... and cruise speed they settle near
  cruiseSpeed: 12,
  maxTurnRate: 3.0,         // constraints: heading change per second (rad)
  maxAccel: 60,             // clamp on the summed steering acceleration

  // Gains turning the design's weights into accelerations (u/s^2). All of
  // them are tuning surface, not design values.
  // Gains turning the design's weights into accelerations (u/s^2). All of
  // them are tuning surface, not design values. Retuned in t010 (headless
  // sweeps of 210 s runs over five seeds, after fixing the neighbour scan to
  // true nearest-7): stronger alignment/cohesion and a stronger cruise drive
  // keep one cohesive, shifting mass (mean polarization ~0.55..0.7 over
  // minutes, dips to ~0.3 when the mass splits and rejoins); a calmer panic
  // ripples through the flock on an attack without shattering it.
  gains: {
    sep: 80,     // separation: per unit of (R-d)/(R*d)
    ali: 1.2,    // alignment: velocity difference per second
    coh: 0.45,   // cohesion: pull per unit of distance from the neighbour centre
    roost: 0.3,  // roost pull per unit of distance from the roost point
    alt: 6,      // soft altitude-band push per unit of penetration
    edge: 2,     // soft field-edge push per unit of penetration
    obstacle: 10, // rule 6: push per unit closeness^2 at the cylinder surface
    panic: 60,    // rule 7: push per unit (R-d)/(R*d) away from the hawk
    cruise: 1.5, // drive toward the cruise speed
  },
};