# Plan: Input System

**Phase**: 3 — Helicopter Flight
**Order**: 1 of 5
**Requirements**: INPT-01, INPT-02, INPT-03
**Seed**: `heli-fight-cf7f`

## Objective

Create a dual-player keyboard input system that tracks simultaneous key presses for two independent control schemes without conflicts. The system provides a clean polling API that the physics system (Plan 3) will read each fixed timestep.

## What This Delivers

- `js/input.js` — keyboard input module with per-player state
- Simultaneous keydown/keyup tracking for both players
- Polling API: `getInput(playerIndex)` returns current input state
- Player 1: W/S (thrust up/down), A/D (yaw left/right), G/J (tilt left/right — cyclic for forward/strafe)
- Player 2: ArrowUp/ArrowDown (thrust), ArrowLeft/ArrowRight (yaw), Numpad4/Numpad6 (tilt), Numpad0 (forward boost)
- Prevention of default browser behavior for game keys
- Input constants in `constants.js`

## Implementation Details

### Key Tracking

- Single `keydown`/`keyup` listener pair on `window`
- Store pressed keys in a `Set<string>` (key codes)
- On each poll, read the Set to build a structured input state object
- No per-frame allocation — reuse input state objects

### Input State Structure

```js
// Returned by getInput(playerIndex)
{
  thrustUp: boolean,      // collective up
  thrustDown: boolean,    // collective down
  yawLeft: boolean,       // rotate left
  yawRight: boolean,      // rotate right
  tiltLeft: boolean,      // cyclic left (strafe/lean left)
  tiltRight: boolean,     // cyclic right (strafe/lean right)
  boost: boolean,         // forward boost
}
```

### Key Bindings

Player 1 (WASD cluster):
| Action    | Key Code     |
|-----------|-------------|
| Thrust up | `KeyW`      |
| Thrust down | `KeyS`    |
| Yaw left  | `KeyA`      |
| Yaw right | `KeyD`      |
| Tilt left | `KeyG`      |
| Tilt right | `KeyJ`     |

Player 2 (Arrow/Numpad cluster):
| Action    | Key Code       |
|-----------|---------------|
| Thrust up | `ArrowUp`     |
| Thrust down | `ArrowDown` |
| Yaw left  | `ArrowLeft`   |
| Yaw right | `ArrowRight`  |
| Tilt left | `Numpad4`     |
| Tilt right | `Numpad6`    |
| Boost     | `Numpad0`     |

### Constants

```js
export const INPUT = Object.freeze({
  PLAYER_1_KEYS: Object.freeze({
    thrustUp: 'KeyW',
    thrustDown: 'KeyS',
    yawLeft: 'KeyA',
    yawRight: 'KeyD',
    tiltLeft: 'KeyG',
    tiltRight: 'KeyJ',
  }),
  PLAYER_2_KEYS: Object.freeze({
    thrustUp: 'ArrowUp',
    thrustDown: 'ArrowDown',
    yawLeft: 'ArrowLeft',
    yawRight: 'ArrowRight',
    tiltLeft: 'Numpad4',
    tiltRight: 'Numpad6',
    boost: 'Numpad0',
  }),
});
```

### Integration

- `main.js`: Import and initialize input system (call `initInput()`)
- Input listeners attach to window — no DOM dependencies beyond that
- Physics system (Plan 3) will call `getInput(0)` and `getInput(1)` each fixed timestep

### Design Decisions

- Polling over event-driven: physics runs at fixed timestep — polling is simpler and avoids input buffering complexity
- `event.code` over `event.key`: layout-independent (QWERTY/AZERTY irrelevant)
- No input buffering — current frame's keys are the truth. Missed frames at 60fps are imperceptible
- `preventDefault()` only for mapped game keys — don't interfere with F3 (stats), F12 (devtools), etc.

## Verification

1. Open console, call `window.__input.getInput(0)` — returns input state object
2. Hold W key — `thrustUp` shows `true`; release — shows `false`
3. Hold W + ArrowUp simultaneously — both `getInput(0).thrustUp` and `getInput(1).thrustUp` are `true`
4. Arrow keys don't scroll the page while game is running
5. F3 still toggles stats overlay (not blocked by input system)

## Files Created/Modified

- `js/input.js` (create)
- `js/constants.js` (modify — add INPUT config)
- `js/main.js` (modify — import and init input, expose debug)

## Estimated Complexity

Low — straightforward keydown/keyup tracking. Main care point is preventing key conflicts and browser defaults.
