# Plan: Health & Damage System

**Phase**: 4 — Weapons & Combat
**Order**: 3 of 5
**Requirements**: CMBT-03, CMBT-07, CMBT-04 (partial — HUD bar deferred to Phase 5)
**Seed**: `heli-fight-wp03`

## Objective

Implement hit detection for projectiles against helicopters and buildings, apply damage, and trigger destruction. Projectile-vs-helicopter uses sphere collision. Projectile-vs-building uses AABB test. When a helicopter's HP reaches zero, it is destroyed (triggering crash/respawn from existing collision.js). Rockets hitting intact buildings destroy them via the existing `destroyBuilding()` API.

## What This Delivers

- Projectile-vs-helicopter hit detection (sphere test)
- Projectile-vs-building hit detection (point-in-AABB or sphere-AABB)
- Damage application to helicopters (HP reduction)
- Helicopter destruction on HP ≤ 0 (reuses `crashHelicopter` pattern)
- Building destruction from rocket impacts
- Event emissions: `helicopter-hit`, `helicopter-destroyed` (by combat)
- Friendly fire prevention (projectiles can't hit the owner)
- Invulnerability check (no damage during post-respawn blink)

## Implementation Details

### Hit Detection — Projectiles vs Helicopters

Each frame, for each active projectile, test against all enemy helicopters:

```js
function checkProjectileHits(helicopters) {
  for (const proj of activeProjectiles) {
    if (!proj.active) continue;

    for (const heli of helicopters) {
      if (!heli.alive) continue;
      if (heli.id === proj.ownerId) continue;          // no friendly fire
      if (heli.invulnerableTimer > 0) continue;         // invulnerable

      // Sphere test: projectile point vs helicopter collision sphere
      const dx = proj.position.x - heli.position.x;
      const dy = proj.position.y - heli.position.y;
      const dz = proj.position.z - heli.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const radius = heli.classData.collisionRadius;

      if (distSq < radius * radius) {
        applyDamage(heli, proj);
        deactivateProjectile(proj);
        break;  // projectile consumed
      }
    }
  }
}
```

### Hit Detection — Projectiles vs Buildings

Only rockets damage buildings (MG bullets pass through or are too weak):

```js
function checkBuildingHits() {
  const buildingStates = getBuildingStates();

  for (const proj of activeProjectiles) {
    if (!proj.active) continue;
    if (proj.type !== 'rocket') continue;  // only rockets damage buildings

    for (const b of buildingStates) {
      if (!b.intact) continue;

      // Point-in-AABB test for projectile position
      const halfW = b.width / 2;
      const halfD = b.depth / 2;
      if (proj.position.x >= b.x - halfW && proj.position.x <= b.x + halfW &&
          proj.position.y >= b.y && proj.position.y <= b.y + b.height &&
          proj.position.z >= b.z - halfD && proj.position.z <= b.z + halfD) {
        destroyBuilding(b.id);
        deactivateProjectile(proj);
        break;
      }
    }
  }
}
```

### Damage Application

```js
function applyDamage(heli, proj) {
  const damage = proj.type === 'mg' ? WEAPONS.MG.DAMAGE : WEAPONS.ROCKET.DAMAGE;
  heli.health -= damage;

  emit('helicopter-hit', {
    playerId: heli.id,
    attackerId: proj.ownerId,
    damage,
    health: heli.health,
    maxHealth: heli.maxHealth,
    weaponType: proj.type,
  });

  if (heli.health <= 0) {
    heli.health = 0;
    destroyHelicopter(heli, proj.ownerId);
  }
}
```

### Helicopter Destruction (Combat Kill)

Different from terrain/building crash — emits a different event with attacker info:

```js
function destroyHelicopter(heli, killerId) {
  heli.alive = false;
  heli.group.visible = false;
  heli.respawnTimer = COMBAT.RESPAWN_DELAY;
  heli.velocity.set(0, 0, 0);
  heli.angularVelocity.yaw = 0;
  heli.angularVelocity.pitch = 0;
  heli.angularVelocity.roll = 0;

  emit('helicopter-destroyed', {
    playerId: heli.id,
    killerId,
    x: heli.position.x,
    y: heli.position.y,
    z: heli.position.z,
    cause: 'combat',
  });
}
```

### Respawn Health Reset

Modify the existing `updateRespawn()` in `collision.js` to use `heli.maxHealth` instead of hardcoded 100:

```js
heli.health = heli.maxHealth;  // was: heli.health = 100
```

### Terrain Collision for Projectiles

Projectiles hitting terrain should also despawn (don't fly underground):

```js
const terrainH = getHeightAt(proj.position.x, proj.position.z);
if (proj.position.y <= terrainH) {
  deactivateProjectile(proj);
}
```

### Game Loop Integration

Hit detection runs after projectile update, before collision:

```js
function update(dt) {
  updatePhysics(helicopters, dt);
  updateWeapons(helicopters, dt);
  updateProjectiles(dt);
  checkProjectileHits(helicopters);    // NEW
  updateCollisions(helicopters, dt);
  updateCameras(helicopters, dt);
}
```

Or, more likely, `checkProjectileHits` is called within `updateProjectiles` or as a separate export from `weapons.js`.

## Verification

1. P1 fires MG at P2 helicopter — P2's health decreases (check `window.__helicopters[1].health`)
2. 20 MG hits destroy a Fighter (100 HP / 5 damage = 20 hits)
3. 2 rocket hits destroy a Fighter (100 HP / 40 damage = 2.5, rounds to 3 needed — wait, 2*40=80 < 100, so 3 needed. Actually 100/40 = 2.5 so 3 rockets. Verify.)
4. Rocket hitting an intact building destroys it (rubble state)
5. MG bullets pass through buildings without destroying them
6. Projectiles from P1 don't hit P1's own helicopter
7. Projectiles don't hit invulnerable (blinking) helicopters
8. Helicopter destroyed by combat → respawns after delay with full HP
9. Console shows `helicopter-hit` and `helicopter-destroyed` events
10. Projectiles despawn when hitting terrain

## Files Created/Modified

- `js/weapons.js` (modify — add hit detection, damage functions)
- `js/collision.js` (modify — use maxHealth in respawn, potentially export crashHelicopter or refactor)
- `js/main.js` (modify — wire hit detection into game loop)

## Estimated Complexity

Medium — main complexity is the O(projectiles × entities) collision loop and ensuring correct event flow when a helicopter is destroyed by combat vs. crash. Need to avoid double-processing if both crash and combat happen same frame.
