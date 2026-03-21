# Plan: Radar/Minimap

**Phase**: 5 — HUD & Interface
**Order**: 3 of 5
**Requirements**: HUDS-05
**Seed**: `heli-fight-hp03`

## Objective

Add a circular radar/minimap to each player's HUD showing the opponent's position, building locations (intact vs destroyed), and a basic terrain outline. Uses Canvas 2D (separate from WebGL) for performance. Each player's minimap is centered on their helicopter with a fixed ~200 unit radius view.

## What This Delivers

- Circular minimap in top-right of each viewport (~100px diameter)
- Player dot at center (own color)
- Opponent dot (opponent color) when within radar range
- Building markers: small squares, intact = white, destroyed = gray
- Terrain edge circle showing world boundary reference
- Minimap rotates with player heading (north-up would be confusing for helicopter combat — heading-up is more intuitive)
- Canvas 2D rendering at reduced update rate (~10 fps) for performance

## Implementation Details

### HTML Additions

```html
<!-- Inside each .hud-container -->
<canvas class="hud-minimap" width="100" height="100"></canvas>
```

### CSS

```css
.hud-minimap {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(0, 0, 0, 0.4);
}
```

### Minimap Rendering

Use a dedicated Canvas 2D context per player, redrawn at ~10 fps (every 100ms):

```js
const MINIMAP_RADIUS = 200;      // world units visible
const MINIMAP_SIZE = 100;         // canvas pixels
const MINIMAP_UPDATE_INTERVAL = 100;  // ms

function drawMinimap(ctx, selfHeli, opponentHeli, buildings) {
  const size = MINIMAP_SIZE;
  const half = size / 2;
  const scale = half / MINIMAP_RADIUS;

  ctx.clearRect(0, 0, size, size);

  // Clip to circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half - 1, 0, Math.PI * 2);
  ctx.clip();

  // Background
  ctx.fillStyle = 'rgba(0, 20, 0, 0.6)';
  ctx.fillRect(0, 0, size, size);

  // Translate to center on self, rotate to heading-up
  ctx.translate(half, half);
  ctx.rotate(-selfHeli.rotation.yaw);

  // World boundary circle
  const worldRadius = TERRAIN.SIZE / 2;
  const bx = (0 - selfHeli.position.x) * scale;
  const bz = (0 - selfHeli.position.z) * scale;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(bx, bz, worldRadius * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Buildings
  for (const b of buildings) {
    const dx = (b.x - selfHeli.position.x) * scale;
    const dz = (b.z - selfHeli.position.z) * scale;
    // Skip if outside radar range
    if (dx * dx + dz * dz > half * half) continue;

    ctx.fillStyle = b.intact ? 'rgba(255, 255, 255, 0.6)' : 'rgba(100, 100, 100, 0.4)';
    ctx.fillRect(dx - 1.5, dz - 1.5, 3, 3);
  }

  // Opponent
  if (opponentHeli.alive) {
    const ox = (opponentHeli.position.x - selfHeli.position.x) * scale;
    const oz = (opponentHeli.position.z - selfHeli.position.z) * scale;
    if (ox * ox + oz * oz <= half * half) {
      ctx.fillStyle = opponentHeli.id === 0 ? '#2196f3' : '#f44336';
      ctx.beginPath();
      ctx.arc(ox, oz, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Self dot (always at center, drawn after rotation reset)
  ctx.fillStyle = selfHeli.id === 0 ? '#2196f3' : '#f44336';
  ctx.beginPath();
  ctx.arc(half, half, 3, 0, Math.PI * 2);
  ctx.fill();

  // Direction indicator (small triangle at top of self dot)
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(half, half - 5);
  ctx.lineTo(half - 2, half - 2);
  ctx.lineTo(half + 2, half - 2);
  ctx.closePath();
  ctx.fill();
}
```

### Coordinate Mapping

- World coordinates to minimap: `(worldPos - selfPos) * scale`
- Scale: `(minimap_half_size / radar_range)` = `50 / 200` = 0.25 px/unit
- Rotation: canvas context rotated by `-selfHeli.rotation.yaw` for heading-up display
- Z axis maps to canvas Y (forward = up on minimap)

### HUD Module Updates

Add to `initHUD()`:
```js
const canvas = container.querySelector('.hud-minimap');
const minimapCtx = canvas.getContext('2d');
hudContainers[i].minimapCtx = minimapCtx;
```

Add throttled update in `updateHUD()`:
```js
if (now - hudState.lastMinimapUpdate > MINIMAP_UPDATE_INTERVAL) {
  hudState.lastMinimapUpdate = now;
  const opponent = helicopters[1 - i];
  const buildings = getBuildingStates();
  drawMinimap(hud.minimapCtx, heli, opponent, buildings);
}
```

### Performance Considerations

- Canvas 2D is separate from WebGL — no render target switching
- 10 fps update rate (100ms interval) is sufficient for tactical awareness
- Building list iteration is bounded (15-25 buildings max)
- No memory allocation in draw loop — reuses canvas context

## Verification

1. Circular minimap visible in top-right of each viewport
2. Player's own position shown as colored dot at center
3. Opponent's position shown as differently colored dot (moves as opponent flies)
4. Buildings shown as small white squares; destroyed buildings shown as gray
5. Minimap rotates as player turns (heading-up orientation)
6. Opponent dot disappears when beyond radar range (~200 units)
7. Dead opponent: dot disappears from minimap
8. No visible frame drops from minimap rendering

## Files Created/Modified

- `js/hud.js` (modify — add minimap canvas refs, drawMinimap function, throttled update)
- `index.html` (modify — add minimap canvas elements + CSS)

## Estimated Complexity

Medium — Canvas 2D coordinate transforms with heading rotation are the main complexity. Need to handle the coordinate system mapping (world XZ → canvas XY) correctly with rotation. Performance should be fine given the 10fps throttle and small canvas size.
