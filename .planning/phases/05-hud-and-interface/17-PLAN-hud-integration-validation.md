# Plan: HUD Integration & Validation

**Phase**: 5 — HUD & Interface
**Order**: 5 of 5
**Requirements**: All HUDS-* (validation)
**Seed**: `heli-fight-hp05`

## Objective

Wire all HUD elements into the game loop, handle resize events, ensure correct layering and visibility states across all game situations (alive, dead, respawning, invulnerable), and validate all Phase 5 success criteria.

## What This Delivers

- Full HUD update cycle integrated into render loop
- Resize handling: HUD containers and minimap reposition correctly on window resize
- Death state handling: HUD shows appropriate state when helicopter is dead (health 0, ammo hidden, "RESPAWNING..." indicator)
- Invulnerability visual feedback in HUD (blinking health bar or text)
- HUD hidden during controls overlay (or layered below it)
- Performance validation: 60fps maintained with all HUD elements active
- All Phase 5 success criteria validated

## Implementation Details

### Game Loop Integration

In `main.js` render function:
```js
import { initHUD, updateHUD, initControlsOverlay } from './hud.js';

// At init:
initHUD();
initControlsOverlay();

// In render():
updateHUD(helicopters);
```

The HUD update is called from the render loop (not fixed timestep) because:
- HUD is purely visual — no game state mutation
- Variable-rate update gives smoothest visual transitions
- Minimap has its own internal throttle (100ms)

### Resize Handling

Listen to the existing resize event bus:
```js
import { on } from './events.js';

export function initHUD() {
  // ... existing init ...
  on('resize', onResize);
}

function onResize({ width, height }) {
  // Minimap canvas may need devicePixelRatio scaling
  for (const hud of hudContainers) {
    // Adjust minimap canvas resolution if needed
    const dpr = Math.min(window.devicePixelRatio, 2);
    hud.minimapCanvas.width = 100 * dpr;
    hud.minimapCanvas.height = 100 * dpr;
    hud.minimapCtx.scale(dpr, dpr);
  }
}
```

### Death/Respawn State

When helicopter is dead:
- Health bar: 0%, red, no pulse
- Ammo: hidden or grayed out
- Show "RESPAWNING..." text overlay centered in viewport
- Crosshair: hidden or dimmed
- Altitude: hidden
- Minimap: still shows opponent position (spectator info)

When invulnerable (post-respawn):
- Health bar blinks in sync with helicopter visibility (BLINK_INTERVAL = 0.1s)

```js
if (!heli.alive) {
  // Show respawn indicator
  hud.respawnText.style.display = 'block';
  const remaining = Math.ceil(heli.respawnTimer);
  hud.respawnText.textContent = `RESPAWNING... ${remaining}`;
  hud.crosshair.style.opacity = '0.2';
  hud.ammoContainer.style.opacity = '0.2';
  hud.altitudeEl.style.display = 'none';
} else {
  hud.respawnText.style.display = 'none';
  hud.crosshair.style.opacity = '0.8';
  hud.ammoContainer.style.opacity = '1';
  hud.altitudeEl.style.display = 'block';

  // Invulnerability blink
  if (heli.invulnerableTimer > 0) {
    const blinkOn = Math.floor(heli.invulnerableTimer / COLLISION.BLINK_INTERVAL) % 2 === 0;
    hud.healthBar.style.opacity = blinkOn ? '1' : '0.3';
  } else {
    hud.healthBar.style.opacity = '1';
  }
}
```

### Respawn Text

HTML:
```html
<div class="hud-respawn">RESPAWNING...</div>
```

CSS:
```css
.hud-respawn {
  display: none;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 18px;
  font-weight: bold;
  color: #f44336;
  text-shadow: 2px 2px 4px #000;
  letter-spacing: 2px;
}
```

### Z-Index Layering

Ensure correct stacking:
| Layer | Z-Index | Element |
|-------|---------|---------|
| Canvas | 0 | WebGL game canvas |
| HUD | 40 | Per-viewport HUD elements |
| Damage Flash | 50 | Red screen flash |
| Stats | 100 | FPS/debug overlay |
| Controls | 200 | Controls reference overlay |

### Performance Budget

HUD update cost should be negligible:
- DOM text updates: ~8 elements × 2 players = ~16 text nodes
- CSS variable updates: 2 health bars
- Canvas 2D minimap: 2 canvases at 10 fps
- No Three.js render calls, no GPU work

Target: <0.5ms per frame for all HUD updates combined.

### Cleanup

- Remove any `console.log` combat event logging from `main.js` that was added during Phase 4 development (events are now displayed in HUD instead)
- Ensure controls overlay is properly garbage collected after dismissal

## Verification — Phase 5 Success Criteria

### SC1: Health bar, ammo/reload indicators, crosshair per viewport
- [ ] Each viewport shows health bar (bottom-left) with HP text
- [ ] Each viewport shows MG status and rocket ammo (bottom-right)
- [ ] Each viewport shows reload progress bar when rockets recharging
- [ ] Each viewport shows crosshair "+" at center

### SC2: Both players' scores visible from either viewport
- [ ] Score display "P1: 0 | P2: 0" visible at top-center of both viewports
- [ ] (Score values are 0 — actual scoring is Phase 6)

### SC3: Radar/minimap shows opponent and ground targets
- [ ] Circular minimap in top-right of each viewport
- [ ] Own position dot at center, opponent dot visible
- [ ] Building markers shown (white = intact, gray = destroyed)
- [ ] Minimap rotates with player heading

### SC4: Altitude indicator visible and updating
- [ ] "ALT: xxx" display at bottom-center of each viewport
- [ ] Value updates in real-time during flight
- [ ] Value is height above ground (AGL), not absolute

### SC5: Controls reference overlay at game start
- [ ] Controls overlay shows on page load
- [ ] Both P1 and P2 key bindings displayed
- [ ] Dismissed by any key press
- [ ] Auto-hides after 5 seconds if no key pressed

### Performance Gate
- [ ] 60fps maintained with all HUD elements active during combat

## Files Created/Modified

- `js/hud.js` (modify — death/respawn state handling, resize, invulnerability blink)
- `index.html` (modify — add respawn text div, verify z-index layering)
- `js/main.js` (modify — wire initControlsOverlay, remove dev console.logs if appropriate)

## Estimated Complexity

Low — mostly wiring and edge-case handling. The integration points are already defined by Plans 1-4. Main risk: ensuring all HUD visibility states are correct across the alive→dead→respawning→invulnerable lifecycle.
