// Skyline Courier — shared constants and mutable game state.
// One clear job: the numbers and state every other module reads.
window.SK = window.SK || {};
SK.CONFIG = {
  maxSpeed: 95,          // m/s at full throttle
  cruiseSpeed: 55,
  minFlySpeed: 16,       // below this the wing stops lifting
  accel: 14,             // m/s^2 toward target speed
  pitchRate: 0.85,       // rad/s
  rollRate: 1.6,         // rad/s
  yawRate: 0.35,         // rad/s
  turnFromBank: 0.55,    // heading change per rad of bank
  maxPitch: 0.55,
  maxRoll: 1.1,
  fuelMax: 100,
  fuelDrain: 0.9,        // per second at full throttle
  ringCount: 6,
  ringRadius: 14,
  ringScore: 100,
  parSeconds: 150,       // par time for the full course
  seaLevel: 0.2,
};

SK.state = {
  mode: 'menu',          // menu | flying | crashed | complete
  speed: 0,
  throttle: 0,
  heading: 0,            // radians, 0 = +Z? see plane.js (0 = runway heading)
  pitch: 0,
  roll: 0,
  score: 0,
  ringsPassed: 0,
  time: 0,
  fuel: SK.CONFIG.fuelMax,
  crashed: false,
  muted: false,
  startTime: 0,
};

SK.keys = {};

// Ring course: fly the circuit around Paloma Island, finish back at the runway.
SK.RING_COURSE = [
  { x: 0,    y: 55,  z: -330 },
  { x: 260,  y: 80,  z: -260 },
  { x: 420,  y: 110, z: 60   },
  { x: 180,  y: 95,  z: 380  },
  { x: -260, y: 75,  z: 300  },
  { x: -180, y: 45,  z: -120 },
];
