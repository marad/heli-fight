# Plan: Game State Machine & Pause

**Phase**: 6 — Game Loop & Flow
**Order**: 2 of 5
**Requirements**: GAME-06, GAME-03 (partial)
**Seed**: `heli-fight-gp02`

## Objective

Create a central game state machine that governs the entire application flow: menu → playing → paused → post-match → menu. Implement pause functionality with an overlay. This plan introduces the `js/gamestate.js` module that all other Phase 6 plans depend on.

## What This Delivers

- `js/gamestate.js` — State machine with transitions and current state query
- Game states: `menu`, `playing`, `paused`, `post-match`
- Pause: Escape key pauses game loop, shows "PAUSED" overlay, any key resumes
- State-aware game loop: only runs update logic when in `playing` state
- State transition events emitted on the event bus for other systems to react
- Pause overlay with dimmed background and centered text

## Implementation Details

### Game States

```
menu → playing → paused → playing
                       → post-match → menu
```

### State Machine (`js/gamestate.js`)

```js
import { emit, on } from './events.js';
import { stopLoop, startLoop } from './gameloop.js';

let currentState = 'menu';  // menu | playing | paused | post-match

export function getState() { return currentState; }

export function setState(newState) {
  const oldState = currentState;
  currentState = newState;
  emit('state-change', { from: oldState, to: newState });
}

export function startPlaying() { setState('playing'); }
export function pauseGame() { setState('paused'); }
export function resumeGame() { setState('playing'); }
export function endMatch() { setState('post-match'); }
export function returnToMenu() { setState('menu'); }
```

### Pause Overlay

Add to `index.html`:

```html
<div id="pause-overlay" class="game-overlay" style="display: none;">
  <div class="overlay-content">
    <h2>PAUSED</h2>
    <p class="overlay-hint">Press ESC to resume</p>
  </div>
</div>
```

CSS (shared by all game overlays):

```css
.game-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 300;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: monospace;
  color: #fff;
}
.overlay-content {
  text-align: center;
}
.overlay-content h2 {
  font-size: 36px;
  letter-spacing: 6px;
  margin-bottom: 16px;
}
.overlay-hint {
  font-size: 13px;
  color: #888;
  animation: blink 1s ease-in-out infinite alternate;
}
```

### Pause Logic

In `main.js`, the Escape key handler:

```js
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    const state = getState();
    if (state === 'playing') {
      pauseGame();
      // Pause overlay visible, game loop skips update
    } else if (state === 'paused') {
      resumeGame();
      // Hide pause overlay, game loop resumes
    }
  }
});
```

### Game Loop Integration

The game loop keeps running (rAF continues for overlay animations), but the `update()` callback checks state:

```js
function update(dt) {
  if (getState() !== 'playing') return;
  // ... existing physics, weapons, collisions, camera updates
  updateScoring(dt);
}
```

The `render()` function always runs (HUD stays visible, overlays animate).

### State Change Reactions

Listen to `state-change` events:
- `playing → paused`: show pause overlay, hide HUD crosshairs
- `paused → playing`: hide pause overlay, restore HUD
- `playing → post-match`: show post-match overlay (Plan 4)
- `post-match → menu`: show class selection (Plan 3)

### Overlay Management

```js
on('state-change', ({ from, to }) => {
  document.getElementById('pause-overlay').style.display =
    to === 'paused' ? 'flex' : 'none';
});
```

## Verification

1. Pressing Escape during gameplay pauses the game — helicopters freeze, projectiles stop
2. "PAUSED" overlay appears with dimmed background
3. Pressing Escape again resumes — gameplay continues from where it left off
4. Pause does not reset any game state (positions, health, scores preserved)
5. Timer does not count down while paused
6. `getState()` returns correct state at all times

## Files Created/Modified

- `js/gamestate.js` (create — state machine)
- `index.html` (modify — add pause overlay HTML and shared overlay CSS)
- `js/main.js` (modify — integrate state checks in update/render, wire Escape key)

## Estimated Complexity

Low-medium — state machine is simple. Main concern: ensuring game loop timing handles pause correctly (accumulator must not build up during pause, so delta clamping via MAX_DELTA handles this naturally since rAF keeps running).
