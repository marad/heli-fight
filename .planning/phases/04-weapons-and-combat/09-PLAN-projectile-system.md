# Plan: Projectile System

**Phase**: 4 — Weapons & Combat
**Order**: 2 of 5
**Requirements**: CMBT-01, CMBT-02, RNDR-08
**Seed**: `heli-fight-wp02`

## Objective

Create the projectile system: MG bullets and rockets that fire from the helicopter's position in its forward direction, travel through the world, and despawn at range limit. Uses ObjectPool for zero-allocation per-frame operation. Projectiles are visible — tracers for MG, larger glowing cylinders for rockets.

## What This Delivers

- `js/weapons.js` — projectile spawning, update, rendering, pooling
- Machine gun fires tracer rounds at 10 rps with slight spread
- Rockets fire as larger projectiles with distinct visual, limited by ammo
- Rocket ammo reloads over time (one rocket per 3 seconds)
- Projectiles travel forward, despawn at range limit
- Object pools for both bullet and rocket projectiles
- MG and rocket cooldown/ammo management per helicopter

## Implementation Details

### Projectile Data Structure

```js
// Pool object — reused, never allocated per-frame
{
  active: false,
  type: 'mg' | 'rocket',
  mesh: Mesh,          // Three.js mesh (added to scene once, toggled visible)
  position: Vector3,
  velocity: Vector3,
  distanceTraveled: 0,
  ownerId: -1,         // which player fired this
}
```

### MG Tracer Visual

- Small stretched BoxGeometry(0.05, 0.05, 0.4) — elongated along travel direction
- MeshBasicMaterial (not Lambert — tracers should be self-illuminated, no shading)
- Yellow/orange color (0xffaa00)
- Oriented along velocity vector each frame

### Rocket Visual

- CylinderGeometry(0.1, 0.1, 0.6, 6) — slightly larger than MG
- Main body: MeshBasicMaterial white/bright
- No trailing particles yet (that's Plan 4: Visual Effects)

### Firing Logic

Called from the game loop update after physics:

```js
export function updateWeapons(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;
    const input = getInput(heli.id);

    // ── MG cooldown ────────────────────────────────────────
    heli.mgCooldown = Math.max(0, heli.mgCooldown - dt);
    if (input.fireMG && heli.mgCooldown <= 0) {
      spawnMGBullet(heli);
      heli.mgCooldown = WEAPONS.MG.COOLDOWN;
    }

    // ── Rocket cooldown + ammo ─────────────────────────────
    if (heli.rocketAmmo < WEAPONS.ROCKET.MAX_AMMO) {
      heli.rocketReloadTimer += dt;
      if (heli.rocketReloadTimer >= WEAPONS.ROCKET.RELOAD_TIME) {
        heli.rocketAmmo++;
        heli.rocketReloadTimer = 0;
      }
    }
    if (input.fireRocket && heli.rocketAmmo > 0 && heli.rocketCooldown <= 0) {
      spawnRocket(heli);
      heli.rocketAmmo--;
      heli.rocketCooldown = 1 / WEAPONS.ROCKET.FIRE_RATE;
    }
    heli.rocketCooldown = Math.max(0, heli.rocketCooldown - dt);
  }
}
```

### Spawn Position & Direction

- Projectile spawns at helicopter position + small forward offset (to clear the model)
- Forward direction calculated from helicopter yaw: `(sin(yaw), 0, cos(yaw))`
- MG: add small random spread (±SPREAD radians on yaw and pitch)
- Rocket: no spread, straight ahead

### Projectile Update

```js
export function updateProjectiles(dt) {
  for (const proj of activeProjectiles) {
    if (!proj.active) continue;

    // Move
    proj.position.x += proj.velocity.x * dt;
    proj.position.y += proj.velocity.y * dt;
    proj.position.z += proj.velocity.z * dt;

    // Track distance
    proj.distanceTraveled += proj.speed * dt;

    // Despawn at range
    const maxRange = proj.type === 'mg' ? WEAPONS.MG.RANGE : WEAPONS.ROCKET.RANGE;
    if (proj.distanceTraveled >= maxRange) {
      deactivateProjectile(proj);
      continue;
    }

    // Sync mesh
    proj.mesh.position.copy(proj.position);
    // Orient along velocity
    proj.mesh.lookAt(
      proj.position.x + proj.velocity.x,
      proj.position.y + proj.velocity.y,
      proj.position.z + proj.velocity.z,
    );
  }
}
```

### Object Pools

- `mgPool`: ObjectPool with 64 pre-allocated MG bullet objects
- `rocketPool`: ObjectPool with 16 pre-allocated rocket objects
- On deactivation: `mesh.visible = false`, reset fields, return to pool
- On activation: `mesh.visible = true`, set position/velocity/owner

### Scene Integration

- All projectile meshes added to scene at init time (visible = false)
- Toggling `mesh.visible` is cheaper than add/remove from scene

### Game Loop Integration

In `main.js` update function:
```js
function update(dt) {
  updatePhysics(helicopters, dt);
  updateWeapons(helicopters, dt);   // NEW — fire weapons
  updateProjectiles(dt);             // NEW — move projectiles
  updateCollisions(helicopters, dt);
  updateCameras(helicopters, dt);
}
```

## Verification

1. Hold F (P1) — yellow tracer rounds stream from helicopter's forward direction
2. Press V (P1) — larger rocket projectile fires forward
3. Rockets deplete: after 8 rockets, no more fire until reload
4. Wait ~3 seconds — one rocket reloads, can fire again
5. Projectiles despawn at range limit (not visible beyond ~200/300 units)
6. Both players can fire independently and simultaneously
7. 60fps maintained with active firing (check stats overlay)

## Files Created/Modified

- `js/weapons.js` (create — projectile system, pools, firing, updating)
- `js/constants.js` (modify — already done in Plan 1, may need rocketCooldown field)
- `js/helicopter.js` (modify — add rocketCooldown to state if not in Plan 1)
- `js/main.js` (modify — wire weapons into game loop, add scene initialization)

## Estimated Complexity

Medium — main complexity is the object pool lifecycle (activate/deactivate/visible toggle) and ensuring projectile mesh orientation updates correctly. Performance-critical path: 60fps with potentially 100+ active MG bullets.
