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
};