/**
 * Shared game constants — frozen to prevent accidental mutation.
 */

export const COLORS = Object.freeze({
  SKY: 0x87ceeb,
  GROUND: 0x4a7c3f,
  PLAYER_1: 0x2196f3,
  PLAYER_2: 0xf44336,
  DIVIDER: 0x333333,
  AMBIENT_LIGHT: 0x404040,
  DIRECTIONAL_LIGHT: 0xffffff,
  FOG: 0xa0c4e8,
});

export const PERFORMANCE = Object.freeze({
  MAX_PIXEL_RATIO: 2,
  TARGET_FPS: 60,
  FIXED_TIMESTEP: 1 / 60,        // seconds
  MAX_DELTA: 0.1,                 // clamp to avoid spiral of death
  MAX_TRIANGLE_BUDGET: 50000,     // per viewport
  STATS_UPDATE_INTERVAL: 500,     // ms between stats DOM updates
});

export const VIEWPORT = Object.freeze({
  DIVIDER_WIDTH: 2,               // pixels (each side of center)
});

export const CAMERA = Object.freeze({
  FOV: 70,                        // wider to compensate for narrow half-screen
  NEAR: 0.1,
  FAR: 2000,
});

export const TERRAIN = Object.freeze({
  SIZE: 500,
  SEGMENTS: 128,
  MAX_HEIGHT: 60,
  OCTAVES: 3,
  LACUNARITY: 2.0,
  PERSISTENCE: 0.5,
  FREQUENCY: 0.003,
  EDGE_FALLOFF: 0.85,
});

export const BUILDINGS = Object.freeze({
  MIN_COUNT: 15,
  MAX_COUNT: 25,
  CLUSTER_COUNT: 3,
  CLUSTER_MIN_SEPARATION: 80,
  CLUSTER_RADIUS_MIN: 30,
  CLUSTER_RADIUS_MAX: 50,
  MIN_SPACING: 10,
  SLOPE_THRESHOLD: 0.15,
  EDGE_MARGIN: 0.15,
  MAX_DEBRIS_PER_BUILDING: 5,
});

export const INPUT = Object.freeze({
  PLAYER_1_KEYS: Object.freeze({
    thrustUp: 'KeyW',       // flight group — WASD=flight per D-02
    thrustDown: 'KeyS',
    yawLeft: 'KeyA',
    yawRight: 'KeyD',
    moveForward: 'KeyR',    // movement group — nearby keys
    moveBack: 'KeyF',
    moveLeft: 'KeyQ',
    moveRight: 'KeyE',
    fireMG: 'KeyT',         // weapons near movement keys per D-04
    fireRocket: 'KeyG',
  }),
  PLAYER_2_KEYS: Object.freeze({
    thrustUp: 'ArrowUp',    // flight group — Arrows=flight per D-03
    thrustDown: 'ArrowDown',
    yawLeft: 'ArrowLeft',
    yawRight: 'ArrowRight',
    moveForward: 'Numpad8',  // movement group — numpad
    moveBack: 'Numpad5',
    moveLeft: 'Numpad4',
    moveRight: 'Numpad6',
    fireMG: 'Numpad7',      // weapons near movement keys per D-04
    fireRocket: 'Numpad9',
  }),
});

export const FLIGHT = Object.freeze({
  // Core forces
  GRAVITY: 9.8,              // Reduced from 20 — less punishing
  HOVER_THRUST: 9.8,         // Exactly cancels gravity at mass=1 (auto-hover equilibrium)
  THRUST_UP_FORCE: 18,       // Additional lift when holding thrust-up (on top of hover)
  THRUST_DOWN_FORCE: 14,     // Downward force when holding thrust-down (partially cancels hover)

  // Movement forces
  FORWARD_FORCE: 40,         // Increased from 30 — more responsive forward motion from pitch
  LATERAL_FORCE: 28,         // Increased from 20 — more responsive strafing from roll
  BOOST_MULTIPLIER: 1.5,     // Unchanged

  // Rotation limits and speeds
  MAX_PITCH: Math.PI / 6,    // 30 degrees
  MAX_ROLL: Math.PI / 6,     // 30 degrees
  TILT_RETURN_SPEED: 4.0,    // Increased from 3.0 — snappier return to neutral

  // Damping
  HORIZONTAL_DRAG: 0.97,     // Per-frame velocity multiplier for X/Z (was cls.drag ~0.92-0.96)
  VERTICAL_DRAG: 0.985,      // Per-frame velocity multiplier for Y — light damping, hover handles rest
  ANGULAR_DRAG: 0.90,        // Per-frame angular velocity damping

  // Altitude
  MAX_ALTITUDE: 150,
  ALTITUDE_SLUGGISH_START: 120,

  // Speed cap
  SPEED_CAP_LERP: 0.1,

  // Soft landing
  SOFT_LANDING_HEIGHT: 8,         // Units above terrain where descent clamp begins
  SOFT_LANDING_MAX_DESCENT: 3,    // Max descent speed (units/sec) within soft-landing zone
  SOFT_LANDING_SPEED_THRESHOLD: 5, // Horizontal speed below which terrain contact = safe landing (not crash)
});

export const CHASE_CAM = Object.freeze({
  FOLLOW_DISTANCE: 15,            // units behind helicopter
  FOLLOW_HEIGHT: 6,               // units above helicopter
  FOLLOW_SMOOTHING: 4.0,          // higher = faster follow (multiplied by dt)
  LOOK_AHEAD: 5,                  // units ahead of helicopter to look at
  MIN_HEIGHT_ABOVE_TERRAIN: 3,    // camera never goes below this above terrain
});

export const COLLISION = Object.freeze({
  BOUNDARY_SOFT_MARGIN: 20,       // units from world edge where pushback starts
  BOUNDARY_PUSHBACK_FORCE: 50,    // force strength at boundary
  RESPAWN_DELAY: 3.0,             // seconds before respawn
  INVULNERABILITY_TIME: 2.0,      // seconds of post-respawn invulnerability
  BLINK_INTERVAL: 0.1,            // seconds between visibility toggles during invulnerability
});

export const WEAPONS = Object.freeze({
  MG: Object.freeze({
    FIRE_RATE: 10,            // rounds per second
    DAMAGE: 5,                // HP per hit
    SPEED: 200,               // units/sec projectile speed
    RANGE: 200,               // max travel distance before despawn
    SPREAD: 0.02,             // radians of random spread
    COOLDOWN: 1 / 10,         // seconds between shots (derived)
  }),
  ROCKET: Object.freeze({
    FIRE_RATE: 1,             // rockets per second (when ammo available)
    DAMAGE: 40,               // HP per hit
    SPEED: 120,               // units/sec
    RANGE: 300,               // max travel distance
    MAX_AMMO: 8,              // capacity
    RELOAD_TIME: 3.0,         // seconds to reload one rocket
    SPLASH_RADIUS: 5,         // building splash damage radius
  }),
});

export const COMBAT = Object.freeze({
  HEALTH: Object.freeze({
    SCOUT: 75,
    FIGHTER: 100,
    GUNSHIP: 150,
  }),
  SMOKE_THRESHOLD: 0.30,       // smoke trail below 30% max HP
  DAMAGE_FLASH_DURATION: 0.15, // seconds of red screen flash
  RESPAWN_DELAY: 3.0,          // seconds (consistent with COLLISION.RESPAWN_DELAY)
  INVULNERABILITY_TIME: 2.0,   // seconds (consistent with COLLISION.INVULNERABILITY_TIME)
});

export const GAME = Object.freeze({
  SCORE_KILL: 100,           // points per helicopter frag
  SCORE_BUILDING: 25,        // points per building destroyed
  SCORE_LIMIT: 500,          // first to this wins
  TIME_LIMIT: 300,           // 5 minutes in seconds
});

export const RESIZE = Object.freeze({
  DEBOUNCE_MS: 100,
});
