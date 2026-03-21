# Plan: Game Flow Integration & Validation

**Phase**: 6 — Game Loop & Flow
**Order**: 5 of 5
**Requirements**: All GAME-01 through GAME-07
**Seed**: `heli-fight-gp05`

## Objective

Wire all Phase 6 systems together into a cohesive game flow, fix edge cases, validate all success criteria, and ensure the complete competitive loop works end-to-end. This is the integration and polish pass.

## What This Delivers

- Complete flow: class selection → match → (pause) → post-match → class selection
- All event wiring verified and working
- Edge cases handled: death during match end, pause timing, rapid key spam
- Controls overlay shown only on first launch (not on restart)
- Building destruction scoring correctly attributed to the attacking player
- HUD elements hidden/shown appropriately per state
- No memory leaks across multiple match restarts
- All Phase 6 success criteria validated

## Implementation Details

### Event Wiring Audit

Verify all event chains:

1. **Kill scoring**: `weapons.js` → `helicopter-destroyed` → `scoring.js` → score updated → `hud.js` displays
2. **Building scoring**: `weapons.js` → `building-destroyed` (with attackerId) → `scoring.js` → score updated
3. **Match end**: `scoring.js` → `match-over` → `main.js` → `gamestate.js` → `post-match` state → post-match overlay
4. **Restart**: Space key → `resetMatch()` → `returnToMenu()` → class selection
5. **Pause**: Escape → `gamestate.js` → pause overlay → Escape → resume
6. **Class selection → start**: selections confirmed → create helis → `startPlaying()` → `startMatch()`

### Building Destruction Attribution

Currently `weapons.js` calls `destroyBuilding(b.id)` when a rocket hits a building, but the `building-destroyed` event from `buildings.js` doesn't include attacker info.

Solution: Instead of `destroyBuilding` emitting the event, have `weapons.js` emit a `building-kill` event with `{ buildingId, attackerId }` right before calling `destroyBuilding`. Or modify the event payload.

Cleanest approach: in `weapons.js`, after `destroyBuilding(b.id)`:
```js
emit('building-kill', { buildingId: b.id, attackerId: proj.ownerId, x: b.x, z: b.z });
```

`scoring.js` listens to `building-kill` instead of `building-destroyed` for attribution.

### HUD State Management

Per game state, show/hide HUD elements:

| State | HUD | Crosshair | Score | Timer | Minimap |
|-------|-----|-----------|-------|-------|---------|
| menu | hidden | hidden | hidden | hidden | hidden |
| playing | visible | visible | visible | visible | visible |
| paused | visible | dimmed | visible | visible (frozen) | visible |
| post-match | hidden | hidden | hidden | hidden | hidden |

Implementation: toggle HUD container visibility based on state:
```js
on('state-change', ({ to }) => {
  const visible = (to === 'playing' || to === 'paused');
  for (const hud of hudContainers) {
    hud.container.style.display = visible ? '' : 'none';
  }
});
```

### Controls Overlay

Only shown on first launch. After first match, class selection replaces it. The existing `initControlsOverlay()` handles dismissal. On restart, don't re-show it — the controls overlay was already removed from DOM.

### Edge Cases

1. **Death at match end**: If a player dies right as match-over triggers, ensure respawn timer doesn't keep counting. Solution: `stopMatch()` prevents scoring; dead helicopter just stays dead until new match.

2. **Pause during respawn**: If paused while a player is dead, respawn timer should not count down. Already handled by `update()` gating on state.

3. **Rapid Space press**: Debounce — once Space triggers restart, block further Space presses until menu is active.

4. **Both players score simultaneously**: JavaScript is single-threaded, so events process in order. No race condition.

5. **Match end while paused**: Should not happen (timer doesn't tick when paused). Score limit can't be reached while paused (no weapons fire).

6. **Escape during menu/post-match**: Ignored (only acts in `playing`/`paused` states).

### Memory Cleanup on Restart

When removing meshes from scene for world regeneration:
```js
function disposeMesh(mesh) {
  scene.remove(mesh);
  if (mesh.geometry) mesh.geometry.dispose();
  if (mesh.material) {
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(m => m.dispose());
    } else {
      mesh.material.dispose();
    }
  }
}
```

Apply to old terrain mesh and old building meshes. Projectile and effect meshes persist (they're pooled and reused).

### Final Integration in `main.js`

Refactor `main.js` to:
1. Move initialization into functions that can be called on restart
2. Store terrain/building mesh references for cleanup
3. Wire all state transitions
4. Remove the old auto-start `startLoop(update, render)` — start loop at init, but game begins in `menu` state

```js
// main.js simplified flow:
initInput();
initWeapons(scene);
initEffects(scene);
initHUD();
initMenu();
initScoring();
generateWorld();  // terrain + buildings
startLoop(update, render);  // loop runs from start, but update gates on state

// After class selection:
on('selections-confirmed', ({ selections }) => {
  createHelicoptersWithClasses(selections);
  startPlaying();
  startMatch();
});

// Match end:
on('match-over', (data) => {
  endMatch();
  showPostMatch(data);
});
```

## Verification (Phase 6 Success Criteria)

1. **GAME-07**: Before a match, players can select their helicopter class from a menu showing the available options
   - [ ] Class selection screen appears at startup
   - [ ] Three helicopter classes with names, descriptions, stat bars
   - [ ] P1 selects first, P2 selects second
   - [ ] Match starts after both select

2. **GAME-01 + GAME-02**: Points are awarded for destroying the enemy helicopter (frags) and for destroying ground targets, visible in real-time
   - [ ] Kill awards 100 points to killer
   - [ ] Building destruction awards 25 points to attacker
   - [ ] Score updates immediately in HUD

3. **GAME-03**: The match ends when a score limit or time limit is reached, declaring a winner
   - [ ] Reaching 500 points triggers match end
   - [ ] Timer reaching 0:00 triggers match end
   - [ ] Correct winner declared (score, tiebreaker by kills, or draw)

4. **GAME-04**: A post-match statistics screen shows shots fired, accuracy, frags, and ground kills for both players
   - [ ] All stat categories displayed
   - [ ] Accuracy calculated correctly
   - [ ] Winner banner shown

5. **GAME-05 + GAME-06**: Either player can pause the game mid-match, and a new match can be started with one keypress without reloading the page
   - [ ] Escape pauses/resumes
   - [ ] Space on post-match screen → back to class selection
   - [ ] New match has new terrain
   - [ ] Multiple restarts work

## Files Modified

- `js/main.js` (modify — major refactor: state-aware flow, restart, wiring)
- `js/weapons.js` (modify — emit building-kill event)
- `js/hud.js` (modify — state-aware visibility)
- `js/gamestate.js` (modify — add any missing transitions)
- `js/scoring.js` (modify — listen to building-kill)
- `index.html` (modify — any final CSS tweaks)

## Estimated Complexity

High — this is the integration plan that must handle all the interactions between systems. Most of the new logic is in `main.js` orchestration. Key risks: Three.js mesh disposal on restart, ensuring all systems reset cleanly, timing edge cases around match end.
