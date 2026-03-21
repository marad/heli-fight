# Plan: Ammo Display & Crosshair

**Phase**: 5 — HUD & Interface
**Order**: 2 of 5
**Requirements**: HUDS-02, HUDS-04
**Seed**: `heli-fight-hp02`

## Objective

Add ammo/reload indicators for both weapon types and a static crosshair reticle to each player's HUD. The ammo display shows MG readiness and rocket count with reload progress. The crosshair is a simple centered cross for aiming reference.

## What This Delivers

- MG indicator: "MG" label with ready/firing visual state
- Rocket ammo display: icon count (e.g., "RKT: 5/8") with reload progress bar
- Reload timer visualization when rockets are recharging
- Crosshair: static "+" centered in each viewport, white with dark outline
- All elements use existing HUD container structure from Plan 1

## Implementation Details

### HTML Additions (inside each `.hud-container`)

```html
<!-- Ammo display — bottom-right -->
<div class="hud-ammo">
  <div class="hud-ammo-mg">
    <span class="hud-ammo-label">MG</span>
    <span class="hud-ammo-mg-status">RDY</span>
  </div>
  <div class="hud-ammo-rocket">
    <span class="hud-ammo-label">RKT</span>
    <span class="hud-ammo-rocket-count"></span>
    <div class="hud-reload-bar">
      <div class="hud-reload-progress"></div>
    </div>
  </div>
</div>

<!-- Crosshair — viewport center -->
<div class="hud-crosshair">+</div>
```

### CSS

```css
/* Ammo — bottom-right of viewport */
.hud-ammo {
  position: absolute;
  bottom: 16px;
  right: 12px;
  text-align: right;
  text-shadow: 1px 1px 1px #000;
  font-size: 11px;
}
.hud-ammo-mg, .hud-ammo-rocket {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: flex-end;
  margin-bottom: 2px;
}
.hud-ammo-label {
  color: #aaa;
}
.hud-ammo-mg-status {
  color: #4caf50;
  font-weight: bold;
}
.hud-ammo-mg-status.cooldown {
  color: #ff9800;
}

/* Rocket count */
.hud-ammo-rocket-count {
  color: #fff;
}
.hud-ammo-rocket-count.empty {
  color: #f44336;
}

/* Reload bar */
.hud-reload-bar {
  width: 60px;
  height: 4px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
  overflow: hidden;
}
.hud-reload-progress {
  height: 100%;
  background: #2196f3;
  width: 0%;
  transition: width 0.1s linear;
}

/* Crosshair — centered in viewport */
.hud-crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 20px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.8);
  text-shadow:
    -1px 0 1px rgba(0,0,0,0.8),
     1px 0 1px rgba(0,0,0,0.8),
     0 -1px 1px rgba(0,0,0,0.8),
     0  1px 1px rgba(0,0,0,0.8);
  pointer-events: none;
  user-select: none;
}
```

### HUD Module Updates (`js/hud.js`)

Add to the cached DOM refs per player:

```js
{
  ...existing refs,
  ammoMGStatus,       // .hud-ammo-mg-status
  ammoRocketCount,    // .hud-ammo-rocket-count
  reloadProgress,     // .hud-reload-progress
}
```

In `updateHUD()`:

```js
// MG status
const mgReady = heli.mgCooldown <= 0;
hud.ammoMGStatus.textContent = mgReady ? 'RDY' : '···';
hud.ammoMGStatus.classList.toggle('cooldown', !mgReady);

// Rocket ammo
hud.ammoRocketCount.textContent = `${heli.rocketAmmo}/${WEAPONS.ROCKET.MAX_AMMO}`;
hud.ammoRocketCount.classList.toggle('empty', heli.rocketAmmo === 0);

// Reload progress
if (heli.rocketAmmo < WEAPONS.ROCKET.MAX_AMMO) {
  const reloadPct = (heli.rocketReloadTimer / WEAPONS.ROCKET.RELOAD_TIME) * 100;
  hud.reloadProgress.style.width = `${reloadPct}%`;
} else {
  hud.reloadProgress.style.width = '0%';
}
```

### Crosshair Details

- Static "+" character is cheapest implementation — no SVG, no canvas
- White with dark outline via text-shadow ensures visibility against both light and dark backgrounds
- Centered within each HUD container (which spans exactly 50% viewport width)
- No interaction with game state — purely visual reference

## Verification

1. Bottom-right of each viewport shows "MG RDY" and "RKT 8/8"
2. Firing MG — status briefly shows "···" during cooldown, returns to "RDY"
3. Firing rockets — count decreases (e.g., "RKT 7/8"), reload bar fills over 3 seconds
4. When all rockets spent — count shows red "0/8"
5. Reload completes — count increments, reload bar resets
6. Crosshair "+" visible at center of each viewport
7. Crosshair readable against both sky and terrain backgrounds
8. Death hides ammo (or shows empty state), respawn restores

## Files Created/Modified

- `js/hud.js` (modify — add ammo/crosshair DOM refs and update logic)
- `index.html` (modify — add ammo and crosshair HTML elements + CSS)

## Estimated Complexity

Low — straightforward DOM manipulation. The crosshair is trivial. Ammo display reads existing helicopter state fields (rocketAmmo, mgCooldown, rocketReloadTimer) that are already updated by the weapon system.
