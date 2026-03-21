# Plan: Score, Altitude & Controls Overlay

**Phase**: 5 — HUD & Interface
**Order**: 4 of 5
**Requirements**: HUDS-03, HUDS-06, HUDS-07
**Seed**: `heli-fight-hp04`

## Objective

Add the remaining HUD elements: score display visible from both viewports, per-player altitude indicator, and a controls reference overlay shown at game start. Score uses placeholder values (0) since scoring logic is Phase 6 — the display infrastructure is built now.

## What This Delivers

- Score display: top-center area of each viewport showing "P1: 0 | P2: 0"
- Altitude indicator: bottom-center of each viewport, "ALT: xxx" numeric readout
- Altitude calculated as height above ground (using getHeightAt)
- Controls overlay: full-screen overlay shown at game start for 5 seconds
- Controls overlay shows both P1 and P2 key bindings side by side
- Controls overlay dismissible with any key press

## Implementation Details

### Score Display

HTML (inside each `.hud-container`):
```html
<div class="hud-score">
  <span class="hud-score-p1">P1: 0</span>
  <span class="hud-score-divider">|</span>
  <span class="hud-score-p2">P2: 0</span>
</div>
```

CSS:
```css
.hud-score {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 13px;
  text-shadow: 1px 1px 2px #000;
  display: flex;
  gap: 8px;
}
.hud-score-p1 { color: #2196f3; }
.hud-score-p2 { color: #f44336; }
.hud-score-divider { color: #666; }
```

Update logic:
```js
// Score placeholder — Phase 6 will provide actual scoring
hud.scoreP1.textContent = `P1: ${scores[0]}`;
hud.scoreP2.textContent = `P2: ${scores[1]}`;
```

Score state will be a simple `[0, 0]` array exported from `hud.js`. Phase 6 will import and update it, or replace it with a proper scoring module. The HUD just reads and displays.

### Altitude Indicator

HTML (inside each `.hud-container`):
```html
<div class="hud-altitude">ALT: 0</div>
```

CSS:
```css
.hud-altitude {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  color: #ccc;
  text-shadow: 1px 1px 1px #000;
}
```

Update logic:
```js
// Altitude above ground level (AGL)
const terrainH = getHeightAt(heli.position.x, heli.position.z);
const agl = Math.max(0, heli.position.y - terrainH);
hud.altitude.textContent = `ALT: ${Math.round(agl)}`;
```

### Controls Overlay

Separate from per-viewport HUD. Single full-screen overlay:

HTML (in body, outside HUD containers):
```html
<div id="controls-overlay" class="controls-overlay">
  <div class="controls-content">
    <h2>CONTROLS</h2>
    <div class="controls-columns">
      <div class="controls-player">
        <h3 style="color: #2196f3">PLAYER 1</h3>
        <table>
          <tr><td>Thrust Up/Down</td><td>W / S</td></tr>
          <tr><td>Turn Left/Right</td><td>A / D</td></tr>
          <tr><td>Tilt Left/Right</td><td>G / J</td></tr>
          <tr><td>Machine Gun</td><td>F</td></tr>
          <tr><td>Rocket</td><td>V</td></tr>
        </table>
      </div>
      <div class="controls-player">
        <h3 style="color: #f44336">PLAYER 2</h3>
        <table>
          <tr><td>Thrust Up/Down</td><td>↑ / ↓</td></tr>
          <tr><td>Turn Left/Right</td><td>← / →</td></tr>
          <tr><td>Tilt Left/Right</td><td>Num4 / Num6</td></tr>
          <tr><td>Machine Gun</td><td>Num1</td></tr>
          <tr><td>Rocket</td><td>Num2</td></tr>
        </table>
      </div>
    </div>
    <p class="controls-dismiss">Press any key to start</p>
  </div>
</div>
```

CSS:
```css
.controls-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 200;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: monospace;
  color: #fff;
  transition: opacity 0.3s ease-out;
}
.controls-overlay.hidden {
  opacity: 0;
  pointer-events: none;
}
.controls-content {
  text-align: center;
}
.controls-content h2 {
  font-size: 24px;
  margin-bottom: 20px;
  letter-spacing: 4px;
}
.controls-columns {
  display: flex;
  gap: 40px;
}
.controls-player h3 {
  margin-bottom: 8px;
  font-size: 14px;
}
.controls-player table {
  font-size: 12px;
  text-align: left;
  border-collapse: collapse;
}
.controls-player td {
  padding: 3px 10px;
}
.controls-player td:last-child {
  color: #aaa;
  text-align: right;
}
.controls-dismiss {
  margin-top: 20px;
  font-size: 11px;
  color: #666;
  animation: blink 1s ease-in-out infinite alternate;
}
@keyframes blink {
  from { opacity: 0.4; }
  to   { opacity: 1.0; }
}
```

### Controls Overlay Logic

```js
let controlsVisible = true;
let controlsDismissTimer = null;

export function initControlsOverlay() {
  const overlay = document.getElementById('controls-overlay');

  // Auto-hide after 5 seconds
  controlsDismissTimer = setTimeout(() => dismissControls(overlay), 5000);

  // Dismiss on any key
  function onKey() {
    dismissControls(overlay);
    window.removeEventListener('keydown', onKey);
  }
  window.addEventListener('keydown', onKey);
}

function dismissControls(overlay) {
  if (!controlsVisible) return;
  controlsVisible = false;
  clearTimeout(controlsDismissTimer);
  overlay.classList.add('hidden');
  // Remove from DOM after transition
  setTimeout(() => overlay.remove(), 300);
}
```

### Score Placeholder Architecture

```js
// In hud.js — placeholder scores, writable by Phase 6
const scores = [0, 0];

export function setScore(playerIndex, value) {
  scores[playerIndex] = value;
}

export function addScore(playerIndex, points) {
  scores[playerIndex] += points;
}

export function getScores() {
  return scores;
}
```

Phase 6 will call `addScore()` when kills/destruction events fire.

## Verification

1. Score "P1: 0 | P2: 0" visible at top-center of both viewports
2. Altitude "ALT: xxx" visible at bottom-center, updates during flight
3. Altitude reads ~30 at spawn height, increases when climbing, ~0 near ground
4. Controls overlay visible on page load, showing both players' bindings
5. Pressing any key dismisses the controls overlay with fade-out
6. If no key pressed, overlay auto-hides after 5 seconds
7. After dismissal, overlay is removed from DOM (doesn't interfere with gameplay)
8. Score display is identical in both viewports (same values)

## Files Created/Modified

- `js/hud.js` (modify — add score display, altitude, controls overlay, score API)
- `index.html` (modify — add score/altitude/controls HTML + CSS)

## Estimated Complexity

Low — score and altitude are simple text updates. Controls overlay is static HTML with dismiss logic. The score API is a thin placeholder that Phase 6 will consume.
