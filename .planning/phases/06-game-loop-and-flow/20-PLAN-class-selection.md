# Plan: Helicopter Class Selection Menu

**Phase**: 6 — Game Loop & Flow
**Order**: 3 of 5
**Requirements**: GAME-07
**Seed**: `heli-fight-gp03`

## Objective

Build the pre-match helicopter class selection screen where each player sequentially picks their helicopter class. Shows 3 options with stat bars (speed/armor/agility) and a one-line description. Player 1 picks first using WASD, then Player 2 picks using arrow keys, then the match starts.

## What This Delivers

- Full-screen class selection overlay with 3 helicopter options
- Per-class stat visualization: speed, armor, agility bars
- One-line class descriptions
- Sequential selection: P1 picks (highlighted blue), then P2 picks (highlighted red)
- Navigation: WASD/arrows cycle through options, confirm with thrustUp key
- Visual feedback: selected class highlighted, cursor position shown
- On both selections confirmed → transition to `playing` state, create helicopters with chosen classes
- Shown at game start and after each match (return from post-match)

## Implementation Details

### Class Data for UI

Derived from existing `HELI_CLASSES` in `helicopter.js`:

| Class | Speed | Armor | Agility | Description |
|-------|-------|-------|---------|-------------|
| Scout | ★★★ | ★ | ★★★ | Fast & agile. Fragile but hard to hit. |
| Fighter | ★★ | ★★ | ★★ | Balanced all-rounder. Jack of all trades. |
| Gunship | ★ | ★★★ | ★ | Heavy & tough. Slow but devastating. |

Stat bars mapped from class properties:
- Speed: maxSpeed normalized (Scout=1.0, Fighter=0.75, Gunship=0.5)
- Armor: health normalized (Scout=0.5, Fighter=0.67, Gunship=1.0)
- Agility: yawSpeed normalized (Scout=1.0, Fighter=0.8, Gunship=0.48)

### HTML Structure

```html
<div id="menu-overlay" class="game-overlay">
  <div class="overlay-content menu-content">
    <h2>SELECT HELICOPTER</h2>
    <p class="menu-turn" id="menu-turn">PLAYER 1 — Choose your helicopter</p>
    <div class="menu-classes" id="menu-classes">
      <!-- 3 class cards generated via JS -->
    </div>
    <p class="overlay-hint">Navigate: W/S or ↑/↓ &nbsp;|&nbsp; Confirm: W or ↑</p>
  </div>
</div>
```

### Class Card HTML (generated per class)

```html
<div class="menu-class-card" data-class="0">
  <h3>SCOUT</h3>
  <p class="menu-class-desc">Fast & agile. Fragile but hard to hit.</p>
  <div class="menu-stat">
    <span>SPD</span><div class="menu-stat-bar"><div style="width: 100%"></div></div>
  </div>
  <div class="menu-stat">
    <span>ARM</span><div class="menu-stat-bar"><div style="width: 50%"></div></div>
  </div>
  <div class="menu-stat">
    <span>AGL</span><div class="menu-stat-bar"><div style="width: 100%"></div></div>
  </div>
</div>
```

### CSS

```css
.menu-content {
  width: 500px;
}
.menu-turn {
  font-size: 14px;
  margin-bottom: 16px;
}
.menu-classes {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}
.menu-class-card {
  padding: 10px 14px;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 4px;
  background: rgba(255,255,255,0.05);
  cursor: default;
  transition: border-color 0.15s, background 0.15s;
}
.menu-class-card.active {
  border-color: rgba(255,255,255,0.6);
  background: rgba(255,255,255,0.1);
}
.menu-class-card.selected-p1 {
  border-color: #2196f3;
  background: rgba(33,150,243,0.15);
}
.menu-class-card.selected-p2 {
  border-color: #f44336;
  background: rgba(244,67,54,0.15);
}
.menu-class-card h3 {
  font-size: 15px;
  letter-spacing: 3px;
  margin-bottom: 4px;
}
.menu-class-desc {
  font-size: 11px;
  color: #aaa;
  margin-bottom: 8px;
}
.menu-stat {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 2px;
  font-size: 10px;
  color: #999;
}
.menu-stat span {
  width: 28px;
}
.menu-stat-bar {
  flex: 1;
  height: 6px;
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
  overflow: hidden;
}
.menu-stat-bar > div {
  height: 100%;
  background: #4caf50;
  border-radius: 2px;
}
```

### Selection Logic (`js/menu.js`)

```js
import { HELI_CLASSES } from './helicopter.js';
import { getState, startPlaying } from './gamestate.js';
import { on, emit } from './events.js';

const CLASS_STATS = [
  { name: 'Scout', desc: 'Fast & agile. Fragile but hard to hit.', speed: 1.0, armor: 0.5, agility: 1.0 },
  { name: 'Fighter', desc: 'Balanced all-rounder. Jack of all trades.', speed: 0.75, armor: 0.67, agility: 0.8 },
  { name: 'Gunship', desc: 'Heavy & tough. Slow but devastating.', speed: 0.5, armor: 1.0, agility: 0.48 },
];

let currentPicker = 0;  // 0 = P1 picking, 1 = P2 picking
let cursor = 1;         // start on Fighter (middle)
let selections = [-1, -1];

export function initMenu() {
  // Build class cards
  // Wire keyboard input (keydown listener, only active when state === 'menu')
  // P1 uses W/S to navigate, W to confirm (or Enter)
  // P2 uses ↑/↓ to navigate, ↑ to confirm
}

export function showMenu() {
  currentPicker = 0;
  cursor = 1;
  selections = [-1, -1];
  // Reset UI, show overlay
}

export function getSelections() { return selections; }
```

### Input Mapping for Menu

- P1 (picking phase 0): `KeyW` = up/confirm, `KeyS` = down
- P2 (picking phase 1): `ArrowUp` = up/confirm, `ArrowDown` = down
- Confirm = press the UP key when cursor is on a class

When navigating, cursor wraps around (0→2→0). Holding the up key at the top confirms selection.

Actual logic: pressing up when already at top = confirm. Or: pressing a dedicated confirm key. Simplest: pressing the Up key confirms if cursor hasn't moved, or use `Space`/`Enter` as universal confirm.

Decision: **Use the up key as confirm** — pressing up when at top index confirms. Plus `Enter` as universal fallback.

### Flow

1. Game starts → state = `menu` → menu overlay visible
2. P1 navigates with W/S, presses Enter or W at top to confirm → card gets blue border, "P1: SCOUT ✓"
3. Turn text changes to "PLAYER 2 — Choose your helicopter"
4. P2 navigates with ↑/↓, confirms → card gets red border
5. Both confirmed → emit `selections-confirmed` → main.js creates helicopters → `startPlaying()`

### Helicopter Recreation

When selections are confirmed, `main.js` must:
1. Remove existing helicopter groups from scene
2. Create new helicopters with chosen class indices
3. Add new groups to scene
4. Re-init camera targets

This requires extracting helicopter creation to a function in `main.js` that can be called at startup and on restart.

## Verification

1. Game starts with class selection screen (not directly into gameplay)
2. Three helicopter classes shown with name, description, and stat bars
3. P1 can navigate between classes and confirm selection
4. After P1 confirms, it's P2's turn with their own key bindings
5. Same class can be selected by both players
6. After both confirm, match begins immediately
7. Returning from post-match shows class selection again

## Files Created/Modified

- `js/menu.js` (create — class selection UI and logic)
- `index.html` (modify — add menu overlay HTML and CSS)
- `js/main.js` (modify — wire menu, defer initial helicopter creation to selection)

## Estimated Complexity

Medium — UI construction and keyboard navigation are the main work. Sequential turn-based selection adds state tracking. Key concern: ensuring the menu keyboard handler doesn't conflict with the game input system (use separate keydown listener that only responds when state === 'menu').
