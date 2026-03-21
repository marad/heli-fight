# Plan: HUD Container & Health Bar

**Phase**: 5 — HUD & Interface
**Order**: 1 of 5
**Requirements**: HUDS-01
**Seed**: `heli-fight-hp01`

## Objective

Create the per-viewport HUD overlay system (HTML/CSS containers positioned over each half of the screen) and implement the first HUD element: a health bar that reactively updates from helicopter state. This establishes the overlay architecture that all subsequent HUD plans build upon.

## What This Delivers

- `js/hud.js` — HUD module with init, update, resize functions
- Two HUD container divs (one per viewport half) with absolute positioning
- Health bar per player: bottom-left of each viewport, shows current/max HP
- Health bar color transitions (green → yellow → red as HP decreases)
- Low-HP pulsing animation when below smoke threshold (30%)
- HUD updates driven from render loop (not fixed timestep — visual only)
- Resize handling: HUD containers reposition on window resize

## Implementation Details

### HTML Structure

Add to `index.html` body (before `<script>`):

```html
<div id="hud-p1" class="hud-container left">
  <div class="hud-health">
    <div class="hud-health-bar"></div>
    <span class="hud-health-text"></span>
  </div>
</div>
<div id="hud-p2" class="hud-container right">
  <div class="hud-health">
    <div class="hud-health-bar"></div>
    <span class="hud-health-text"></span>
  </div>
</div>
```

### CSS

```css
.hud-container {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 50%;
  pointer-events: none;
  z-index: 40;         /* below damage flash (50) and stats (100) */
  font: 12px/1.3 monospace;
  color: #fff;
}
.hud-container.left  { left: 0; }
.hud-container.right { right: 0; }

.hud-health {
  position: absolute;
  bottom: 16px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.hud-health-bar {
  width: 120px;
  height: 10px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 2px;
  overflow: hidden;
  position: relative;
}
.hud-health-bar::after {
  content: '';
  display: block;
  height: 100%;
  width: var(--hp-pct, 100%);
  background: var(--hp-color, #4caf50);
  transition: width 0.15s ease-out;
}
.hud-health-text {
  font-size: 11px;
  text-shadow: 1px 1px 1px #000;
}
```

### HUD Module (`js/hud.js`)

```js
// Cache DOM references at init
let hudContainers = [];  // [{ container, healthBar, healthText, ... }, ...]

export function initHUD() {
  // Grab the two containers, cache child element refs
  for (let i = 0; i < 2; i++) {
    const id = i === 0 ? 'hud-p1' : 'hud-p2';
    const container = document.getElementById(id);
    const healthBar = container.querySelector('.hud-health-bar');
    const healthText = container.querySelector('.hud-health-text');
    hudContainers.push({ container, healthBar, healthText });
  }
}

export function updateHUD(helicopters) {
  for (let i = 0; i < 2; i++) {
    const heli = helicopters[i];
    const hud = hudContainers[i];

    // Health
    const pct = heli.alive ? (heli.health / heli.maxHealth) : 0;
    const pctStr = `${Math.round(pct * 100)}%`;
    hud.healthBar.style.setProperty('--hp-pct', pctStr);
    hud.healthBar.style.setProperty('--hp-color', hpColor(pct));
    hud.healthText.textContent = `${Math.ceil(heli.health)}/${heli.maxHealth}`;
  }
}
```

### Health Bar Color

```js
function hpColor(pct) {
  if (pct > 0.6) return '#4caf50';      // green
  if (pct > 0.3) return '#ff9800';      // orange
  return '#f44336';                       // red
}
```

### Low HP Pulse

When HP < 30% (COMBAT.SMOKE_THRESHOLD), add a CSS class that pulses the health bar:

```css
.hud-health-bar.critical {
  animation: hud-pulse 0.5s ease-in-out infinite alternate;
}
@keyframes hud-pulse {
  from { opacity: 0.7; }
  to   { opacity: 1.0; }
}
```

Toggle `.critical` class in updateHUD based on health percentage.

### Integration

In `main.js`:
```js
import { initHUD, updateHUD } from './hud.js';
initHUD();

// In render():
updateHUD(helicopters);
```

## Verification

1. Opening the game shows health bars in bottom-left of each viewport
2. Taking damage updates the health bar width and text (e.g., "75/100")
3. Below 60% HP — bar turns orange
4. Below 30% HP — bar turns red and pulses
5. Death — bar shows "0/100"
6. Respawn — bar refills to full and returns to green
7. Window resize — health bars stay positioned in their viewport halves

## Files Created/Modified

- `js/hud.js` (create — HUD system)
- `index.html` (modify — add HUD container divs and CSS)
- `js/main.js` (modify — wire initHUD/updateHUD)

## Estimated Complexity

Low-medium — establishing the overlay architecture is the main work. Health bar is straightforward CSS variable animation. Key concern: ensuring CSS layers correctly (HUD below damage flash, above canvas).
