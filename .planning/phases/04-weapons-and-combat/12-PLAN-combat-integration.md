# Plan: Combat Integration & Validation

**Phase**: 4 — Weapons & Combat
**Order**: 5 of 5
**Requirements**: CMBT-06, all Phase 4 success criteria
**Seed**: `heli-fight-wp05`

## Objective

Wire everything together, polish combat flow, validate all Phase 4 success criteria, and clean up temporary debug code. This plan ensures the full combat loop works end-to-end: fire → hit → damage → destruction → explosion → respawn → fight again.

## What This Delivers

- Full combat loop validation (all 5 success criteria)
- Respawn with class-appropriate health and full ammo
- Proper invulnerability after combat death (consistent with crash respawn)
- Removal of temporary Phase 2 debug code (B key building destruction)
- Console logging for combat events (kills, damage)
- Performance validation under combat load
- Debug exposure for combat state (`window.__weapons`)

## Implementation Details

### Respawn Ammo Reset

When a helicopter respawns (in `collision.js` or wherever respawn logic lives), reset weapon state:

```js
heli.health = heli.maxHealth;
heli.rocketAmmo = WEAPONS.ROCKET.MAX_AMMO;
heli.rocketReloadTimer = 0;
heli.rocketCooldown = 0;
heli.mgCooldown = 0;
```

### Cleanup — Remove Debug Code

Remove from `main.js`:
- The `KeyB` listener that calls `destroyRandomBuilding()` (was temporary Phase 2 testing)
- The "Press B to destroy building" text from the startup console.log

### Event Logging (Temporary, until Phase 5 HUD)

```js
on('helicopter-hit', ({ playerId, attackerId, damage, health, maxHealth, weaponType }) => {
  console.log(`[Combat] P${attackerId + 1} hit P${playerId + 1} with ${weaponType} for ${damage} dmg (${health}/${maxHealth} HP)`);
});

on('helicopter-destroyed', ({ playerId, killerId, cause }) => {
  if (cause === 'combat') {
    console.log(`[Combat] P${killerId + 1} destroyed P${playerId + 1}!`);
  }
});
```

### Deactivate Projectiles on Owner Death

When a helicopter is destroyed, its in-flight projectiles should remain active (they were already fired). No cleanup needed — projectiles are independent once spawned.

### Edge Cases

1. **Both players die same frame**: Each processes independently — both respawn after delay
2. **Projectile hits during respawn blink**: Ignored (invulnerableTimer > 0 check)
3. **Rocket hits rubble building**: Ignored (intact check in building hit detection)
4. **Projectile spawned at world boundary**: Normal despawn at range limit
5. **MG fired while dead**: Not possible (alive check in updateWeapons)

### Performance Budget Check

Under heavy combat (both players firing MG continuously + active explosions):
- Active MG bullets: ~20 per player at 10 rps × 1s flight time = ~40 total
- Active rockets: 2-4 in flight
- Active explosion particles: up to 24 (2 explosions × 12)
- Active smoke particles: up to 40 (2 damaged helicopters)
- Total active meshes: ~108
- Each mesh: position + scale update per frame → well within budget at 60fps

### Debug API

Expose in `main.js`:
```js
window.__weapons = { getActiveProjectileCount, getPoolStats };
```

## Verification — Phase 4 Success Criteria

All five must be TRUE:

### SC1: "Each player can fire a machine gun with visible tracer rounds and rockets with visible projectiles using dedicated weapon keys"
- P1: F fires MG tracers, V fires rockets
- P2: Numpad1 fires MG, Numpad2 fires rockets
- Both work simultaneously

### SC2: "Hitting an enemy helicopter with projectiles reduces their health; hitting buildings with rockets damages/destroys them"
- Fire MG at enemy → `helicopter-hit` event, health decreases
- Fire rocket at intact building → building collapses to rubble
- MG doesn't destroy buildings

### SC3: "Players receive clear visual feedback when taking damage (HUD bar dropping, screen flash) and when at low HP (smoke trail from helicopter)"
- Taking damage → red screen edge flash on that player's viewport
- HUD bar: deferred to Phase 5 (noted in requirements — partial delivery here, flash satisfies CMBT-04 for Phase 4)
- Below 30% HP → visible dark smoke trail behind helicopter

### SC4: "Destroying a helicopter triggers an explosion particle effect; the destroyed player respawns after a brief delay with temporary invulnerability"
- Combat kill → orange/red particle explosion at death location
- 3-second respawn delay
- 2-second invulnerability with blink effect
- Respawn with full HP and full ammo

### SC5: "60fps is maintained during active combat with multiple projectiles and effects on screen"
- Toggle F3 stats overlay, both players fire continuously
- FPS stays at 60 (or within 5% tolerance)

## Files Created/Modified

- `js/main.js` (modify — remove debug code, add event logging, expose debug API)
- `js/collision.js` (modify — weapon state reset on respawn)

## Estimated Complexity

Low — mostly wiring, cleanup, and validation. No new systems. Risk: discovering integration bugs that need fixing across multiple files.
