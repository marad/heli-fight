# Plan: Visual Effects

**Phase**: 4 — Weapons & Combat
**Order**: 4 of 5
**Requirements**: CMBT-04, CMBT-05, RNDR-07
**Seed**: `heli-fight-wp04`

## Objective

Add all combat visual effects: explosion particles on helicopter destruction and building destruction, damage screen flash (red overlay), and smoke trail from helicopters below 30% HP. These effects transform hits from silent HP changes into visceral feedback.

## What This Delivers

- `js/effects.js` — particle explosions, smoke trails, damage flash
- Explosion effect: 8-12 orange/red spheres expanding outward + brief bright flash
- Smoke trail: dark particles trailing from low-HP helicopters
- Damage flash: red-tinted screen edge overlay on taking a hit
- Object-pooled particles (reuse ObjectPool from utils.js)
- All effects auto-expire and return to pool

## Implementation Details

### Explosion Particles

Triggered on `helicopter-destroyed` and `building-destroyed` events.

```js
function spawnExplosion(x, y, z) {
  const count = 8 + Math.floor(Math.random() * 5); // 8-12 particles

  for (let i = 0; i < count; i++) {
    const particle = explosionPool.get();
    particle.active = true;
    particle.mesh.visible = true;
    particle.position.set(x, y, z);

    // Random outward velocity (sphere distribution)
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const speed = 10 + Math.random() * 20;
    particle.velocity.set(
      Math.sin(phi) * Math.cos(theta) * speed,
      Math.sin(phi) * Math.sin(theta) * speed * 0.5 + 5,  // bias upward
      Math.cos(phi) * speed,
    );

    particle.lifetime = 0.5 + Math.random() * 0.3; // 0.5-0.8 seconds
    particle.age = 0;
    particle.initialScale = 0.3 + Math.random() * 0.4;
  }
}
```

### Explosion Particle Visual

- SphereGeometry(0.5, 4, 3) — very low poly for performance
- MeshBasicMaterial — self-illuminated (no shading needed for fire)
- Color: random between orange (0xff6600), red (0xff2200), yellow (0xffaa00)
- Scale shrinks over lifetime (starts at initialScale, ends at 0)
- Gravity: slight downward pull on particles after initial burst

### Explosion Flash

- Single larger sphere or point light at explosion center
- Bright white/yellow, very short lifetime (0.1s)
- Implemented as a single pooled mesh that scales up then disappears

### Smoke Trail

Continuously emitted from helicopters below 30% HP:

```js
function updateSmokeTrails(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;
    if (heli.health > heli.maxHealth * COMBAT.SMOKE_THRESHOLD) continue;

    // Emit smoke particle at helicopter position (slightly behind/below)
    heli._smokeTimer = (heli._smokeTimer || 0) + dt;
    if (heli._smokeTimer >= 0.05) {  // ~20 particles/sec
      heli._smokeTimer = 0;
      const smoke = smokePool.get();
      smoke.active = true;
      smoke.mesh.visible = true;

      // Spawn behind and slightly below helicopter
      const offset = 2;
      smoke.position.set(
        heli.position.x - Math.sin(heli.rotation.yaw) * offset,
        heli.position.y - 0.5,
        heli.position.z - Math.cos(heli.rotation.yaw) * offset,
      );
      smoke.velocity.set(
        (Math.random() - 0.5) * 2,
        1 + Math.random() * 2,  // drift upward
        (Math.random() - 0.5) * 2,
      );
      smoke.lifetime = 0.8 + Math.random() * 0.4;
      smoke.age = 0;
      smoke.initialScale = 0.4 + Math.random() * 0.3;
    }
  }
}
```

### Smoke Particle Visual

- SphereGeometry(0.5, 3, 2) — minimal geometry
- MeshBasicMaterial, color: dark gray (0x333333), transparent: true, opacity fading
- Grows slightly over lifetime (smoke expands), fades out

### Damage Flash (CSS Overlay)

Simple red screen-edge flash when taking damage:

```html
<!-- In index.html -->
<div id="damage-flash-p1" class="damage-flash left"></div>
<div id="damage-flash-p2" class="damage-flash right"></div>
```

```css
.damage-flash {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 50%;
  pointer-events: none;
  z-index: 50;
  background: radial-gradient(ellipse at center, transparent 40%, rgba(255, 0, 0, 0.4) 100%);
  opacity: 0;
  transition: opacity 0.05s ease-in;
}
.damage-flash.left { left: 0; }
.damage-flash.right { right: 0; }
.damage-flash.active { opacity: 1; }
```

Triggered via JS:
```js
function triggerDamageFlash(playerId) {
  const el = playerId === 0 ? flashP1 : flashP2;
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), COMBAT.DAMAGE_FLASH_DURATION * 1000);
}
```

Listens to `helicopter-hit` event.

### Object Pools

- `explosionPool`: 48 pre-allocated particles (4 explosions × 12 particles)
- `smokePool`: 40 pre-allocated particles (2 helicopters × 20 particles/sec × ~1s lifetime)
- `flashPool`: 2 flash meshes (one per explosion center, if using 3D flash)

### Particle Update Loop

```js
export function updateEffects(dt) {
  // Update explosion particles
  for (const p of activeExplosions) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.lifetime) {
      p.active = false;
      p.mesh.visible = false;
      explosionPool.release(p);
      continue;
    }
    // Move
    p.position.addScaledVector(p.velocity, dt);
    p.velocity.y -= 15 * dt; // gravity on particles
    // Scale down over lifetime
    const t = p.age / p.lifetime;
    const scale = p.initialScale * (1 - t);
    p.mesh.position.copy(p.position);
    p.mesh.scale.setScalar(scale);
  }

  // Update smoke particles (similar lifecycle)
  // ...
}
```

### Scene Integration

- All particle meshes added to scene at init (visible = false)
- Effects module exports `initEffects(scene)` to set up pools and add meshes
- `updateEffects(dt)` called from render loop (variable dt for smooth particles)

### Game Loop Integration

```js
// In main.js render function:
function render(_alpha) {
  updateRotors(helicopters, renderDt);
  updateEffects(renderDt);            // NEW — particle animation
  renderSplitScreen(scene, camera1, camera2);
  updateStatsDOM(now);
}
```

Event wiring in main.js:
```js
on('helicopter-destroyed', ({ x, y, z }) => spawnExplosion(x, y, z));
on('building-destroyed', ({ x, z }) => spawnExplosion(x, getHeightAt(x, z) + 2, z));
on('helicopter-hit', ({ playerId }) => triggerDamageFlash(playerId));
```

## Verification

1. Helicopter destroyed by combat → orange/red explosion particles burst outward and fade
2. Building destroyed (by rocket) → explosion at building location
3. Helicopter below 30% HP → dark smoke trail visible behind it
4. Helicopter regains full HP on respawn → smoke trail stops
5. Taking MG/rocket damage → red flash on the damaged player's viewport half
6. Flash is brief (~150ms), doesn't block gameplay
7. Multiple simultaneous explosions don't tank FPS below 60
8. No particles persist forever — all auto-expire and pool

## Files Created/Modified

- `js/effects.js` (create — explosion particles, smoke trails, damage flash)
- `index.html` (modify — add damage flash overlay divs + CSS)
- `js/main.js` (modify — wire effects into render loop, event listeners)

## Estimated Complexity

Medium-High — particle systems need careful lifecycle management, pool usage, and performance tuning. The smoke trail is a continuous emitter which requires frame-budget awareness. CSS damage flash is simple by comparison.
