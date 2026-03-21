# Plan: Post-Match Statistics & Restart

**Phase**: 6 — Game Loop & Flow
**Order**: 4 of 5
**Requirements**: GAME-04, GAME-05
**Seed**: `heli-fight-gp04`

## Objective

Build the post-match statistics screen showing detailed combat stats for both players, and implement the restart flow that returns to class selection with a new random seed and fresh world — all without page reload.

## What This Delivers

- Post-match overlay showing: winner announcement, per-player stats table
- Stats shown: kills, deaths, buildings destroyed, shots fired, accuracy %, total score
- "Press SPACE to play again" prompt → returns to class selection menu
- World regeneration on restart: new random seed, new terrain, new buildings
- Full state reset: scores, health, ammo, projectiles, effects, HUD
- No page reload required

## Implementation Details

### Post-Match Overlay

```html
<div id="postmatch-overlay" class="game-overlay" style="display: none;">
  <div class="overlay-content postmatch-content">
    <h2 id="postmatch-title">PLAYER 1 WINS!</h2>
    <div class="postmatch-scores" id="postmatch-scores">
      <!-- Score summary -->
    </div>
    <table class="postmatch-stats" id="postmatch-stats">
      <!-- Stat rows filled by JS -->
    </table>
    <p class="overlay-hint">Press SPACE to play again</p>
  </div>
</div>
```

### CSS

```css
.postmatch-content {
  width: 420px;
}
.postmatch-scores {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-bottom: 16px;
  font-size: 20px;
  font-weight: bold;
}
.postmatch-stats {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  margin-bottom: 20px;
}
.postmatch-stats th {
  padding: 4px 8px;
  text-align: center;
  color: #888;
  border-bottom: 1px solid rgba(255,255,255,0.2);
}
.postmatch-stats td {
  padding: 4px 8px;
  text-align: center;
}
.postmatch-stats td:first-child {
  text-align: left;
  color: #aaa;
}
```

### Stats Table Content

| Stat | P1 | P2 |
|------|----|----|
| Score | 325 | 500 |
| Kills | 2 | 4 |
| Deaths | 5 | 3 |
| Buildings | 5 | 4 |
| MG Fired | 247 | 312 |
| MG Accuracy | 12.3% | 15.7% |
| Rockets Fired | 6 | 7 |
| Rocket Accuracy | 33.3% | 42.9% |

### Populating Stats

```js
function showPostMatch(data) {
  // data = { winner, scores, stats } from match-over event

  // Title
  if (data.winner === -1) titleEl.textContent = 'DRAW!';
  else titleEl.textContent = `PLAYER ${data.winner + 1} WINS!`;

  // Score summary
  // Build stat rows from data.stats[0] and data.stats[1]
  // Accuracy = hits/fired * 100, handle division by zero (show 0%)
}
```

### Restart Flow

1. Post-match screen visible, state = `post-match`
2. Player presses Space
3. `returnToMenu()` → state = `menu`
4. `resetMatch()` function runs:
   - Generate new random seed: `initSeed()` (no args → random)
   - Remove old terrain mesh from scene
   - Generate new terrain: `generateTerrain(random)` → add to scene
   - Remove old building meshes from scene
   - Generate new buildings: `generateBuildings(random)` → add to scene
   - Reset scoring: `resetScoring()`
   - Deactivate all projectiles
   - Deactivate all effects
   - Reset HUD state
5. Menu overlay appears for new class selection
6. After selection → new match starts on new terrain

### World Regeneration

Need to export/access:
- `terrain.js`: Need to be able to remove old terrain and regenerate. Currently `generateTerrain()` creates a new mesh. Solution: store terrain mesh ref in main.js, remove from scene, call generate again.
- `buildings.js`: `generateBuildings()` already resets internal state. Need to remove old meshes from scene first. Solution: store mesh refs in main.js.
- `random.js`: `initSeed()` already exists for re-seeding.
- `weapons.js`: Need a `resetProjectiles()` export to deactivate all active projectiles.
- `effects.js`: Need a `resetEffects()` export to deactivate all active particles.

### New Exports Needed

`weapons.js`:
```js
export function resetProjectiles() {
  for (const proj of allProjectiles) {
    if (proj.active) deactivateProjectile(proj);
  }
}
```

`effects.js`:
```js
export function resetEffects() {
  for (const p of explosionParticles) { p.active = false; p.mesh.visible = false; }
  for (const p of smokeParticles) { p.active = false; p.mesh.visible = false; }
  for (const p of flashParticles) { p.active = false; p.mesh.visible = false; }
}
```

### Match-Over Listener

```js
on('match-over', (data) => {
  endMatch();  // state → post-match
  showPostMatch(data);
});

// Space key in post-match
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && getState() === 'post-match') {
    hidePostMatch();
    resetMatch();
    returnToMenu();  // → shows class selection
  }
});
```

## Verification

1. When match ends (score limit or timer), post-match screen appears
2. Winner correctly identified and displayed (or "DRAW!" on tie)
3. All stat categories shown with correct values for both players
4. Accuracy percentages calculated correctly (0% when no shots fired)
5. Pressing Space returns to class selection menu
6. New match has different terrain and building layout (new seed)
7. All scores, health, ammo reset to initial values
8. No leftover projectiles or effects from previous match
9. Multiple restarts work without memory leaks or DOM issues

## Files Created/Modified

- `js/postmatch.js` (create — post-match screen logic)
- `js/weapons.js` (modify — add `resetProjectiles()`)
- `js/effects.js` (modify — add `resetEffects()`)
- `index.html` (modify — add post-match overlay HTML and CSS)
- `js/main.js` (modify — wire match-over, restart flow, world regeneration)

## Estimated Complexity

Medium-high — world regeneration is the most complex part. Must carefully remove old Three.js meshes from scene, handle memory cleanup (dispose geometry/materials), and ensure all systems reset properly. Multiple restarts are the key stress test.
