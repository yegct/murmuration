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
  fogColor: 0xe8813e,
  fogNear: 40,
  fogFar: 260,

  // Ground: dark soil with a procedural texture generated in code.
  groundBase: '#2b2620',
  groundRepeat: 10,

  // Default camera: low at the +z field edge, facing the sun glow.
  cameraFov: 55,
  cameraNear: 0.5,
  cameraFar: 4000,
  cameraPosition: [0, 8, 145],
  cameraLookAt: [0, 22, -80],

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
  neighbourCount: 7,        // topological: react to the nearest 7
  cellSize: 6,              // spatial-hash cell ~= perception radius
  speedMin: 9,              // constraints: speed clamp ...
  speedMax: 17,             //          ... and cruise speed they settle near
  cruiseSpeed: 12,
  maxTurnRate: 3.0,         // constraints: heading change per second (rad)
  maxAccel: 60,             // clamp on the summed steering acceleration

  // Gains turning the design's weights into accelerations (u/s^2). All of
  // them are tuning surface, not design values.
  gains: {
    sep: 80,     // separation: per unit of (R-d)/(R*d)
    ali: 0.35,   // alignment: velocity difference per second
    coh: 0.2,    // cohesion: pull per unit of distance from the neighbour centre
    roost: 0.3,  // roost pull per unit of distance from the roost point
    alt: 6,      // soft altitude-band push per unit of penetration
    edge: 2,     // soft field-edge push per unit of penetration
    cruise: 0.8, // gentle drive toward the cruise speed
  },
};