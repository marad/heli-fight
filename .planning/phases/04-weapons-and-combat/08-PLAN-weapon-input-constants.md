# Plan: Weapon Input & Constants

**Phase**: 4 — Weapons & Combat
**Order**: 1 of 5
**Requirements**: CMBT-01 (partial), CMBT-02 (partial), CMBT-03 (partial), INPT-01, INPT-02
**Seed**: `heli-fight-wp01`

## Objective

Extend the input system with weapon fire keys and add all combat-related constants (weapon stats, damage values, health per class, projectile parameters). This is the data foundation for the entire combat system — no new systems yet, just configuration and input wiring.

## What This Delivers

- Weapon key bindings for both players in `constants.js`
- `fireMG` and `fireRocket` fields in input state
- Weapon and combat constants: fire rates, damage, projectile speeds, ammo, health per class
- Updated `input.js` with weapon key polling
- Updated `helicopter.js` with weapon state on helicopter objects (ammo, cooldowns)

## Implementation Details

### Key Bindings (from 04-CONTEXT.md)

Player 1 (WASD cluster):
| Action       | Key Code  |
|-------------|-----------|
| Machine gun | `KeyF`    |
| Rocket      | `KeyV`    |

Player 2 (Arrow/Numpad cluster):
| Action       | Key Code    |
|-------------|-------------|
| Machine gun | `Numpad1`   |
| Rocket      | `Numpad2`   |

### Constants — WEAPONS

```js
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
```

### Constants — COMBAT

```js
export const COMBAT = Object.freeze({
  HEALTH: Object.freeze({
    SCOUT: 75,
    FIGHTER: 100,
    GUNSHIP: 150,
  }),
  SMOKE_THRESHOLD: 0.30,     // smoke trail below 30% max HP
  DAMAGE_FLASH_DURATION: 0.15, // seconds of red screen flash
  RESPAWN_DELAY: 3.0,        // seconds (consistent with existing COLLISION.RESPAWN_DELAY)
  INVULNERABILITY_TIME: 2.0, // seconds (consistent with COLLISION.INVULNERABILITY_TIME)
});
```

### Input State Extension

Add to the pre-allocated input state objects in `input.js`:

```js
const inputStates = [
  { thrustUp: false, ..., fireMG: false, fireRocket: false },
  { thrustUp: false, ..., fireMG: false, fireRocket: false },
];
```

Add to `getInput()`:
```js
state.fireMG     = pressed.has(keys.fireMG);
state.fireRocket = pressed.has(keys.fireRocket);
```

### Helicopter Weapon State

Add weapon state fields to the helicopter object returned by `createHelicopter()`:

```js
{
  ...existing fields,
  health: classHealthValue,   // use COMBAT.HEALTH[className] instead of fixed 100
  maxHealth: classHealthValue,
  mgCooldown: 0,              // seconds until next MG shot allowed
  rocketAmmo: WEAPONS.ROCKET.MAX_AMMO,
  rocketReloadTimer: 0,       // seconds until next rocket reload
}
```

### Integration

- `constants.js` — Add WEAPONS, COMBAT exports
- `input.js` — Add fireMG/fireRocket to input states and polling
- `helicopter.js` — Add weapon state, class-based health

## Verification

1. `window.__input.getInput(0)` — includes `fireMG` and `fireRocket` fields
2. Hold F key — `getInput(0).fireMG` is `true`; release — `false`
3. Hold Numpad1 — `getInput(1).fireMG` is `true`
4. `window.__helicopters[0].maxHealth` — returns class-appropriate value (100 for Fighter)
5. `window.__helicopters[0].rocketAmmo` — returns 8
6. Existing flight controls still work (no regression)

## Files Created/Modified

- `js/constants.js` (modify — add WEAPONS, COMBAT configs, weapon keys in INPUT)
- `js/input.js` (modify — add fireMG/fireRocket to states and polling)
- `js/helicopter.js` (modify — add weapon state, class-based health)

## Estimated Complexity

Low — configuration and data only, no new systems. Care point: ensuring frozen object structure works with new weapon state keys.
