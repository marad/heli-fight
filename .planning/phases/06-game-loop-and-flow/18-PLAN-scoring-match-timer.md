# Plan: Scoring System & Match Timer

**Phase**: 6 — Game Loop & Flow
**Order**: 1 of 5
**Requirements**: GAME-01, GAME-02, GAME-03 (partial)
**Seed**: `heli-fight-gp01`

## Objective

Implement real-time score tracking driven by combat events, match timer with win conditions, and the GAME constants module. This replaces the placeholder score system in `hud.js` with a proper scoring module and adds the match timer that triggers match end.

## What This Delivers

- `js/scoring.js` — Score tracking, stat accumulation, match timer, win condition checks
- GAME constants in `js/constants.js` — score values, time limit, score limit
- Event-driven scoring: `helicopter-destroyed` → +100 pts, `building-destroyed` → +25 pts
- Per-player stat tracking: kills, deaths, buildings destroyed, shots fired, shots hit, rockets fired, rockets hit
- Match timer: 5-minute countdown, displayed in HUD
- Win condition detection: first to 500 points OR timer expires
- `match-over` event emitted when win condition triggers
- HUD score display connected to real scoring values
- Match timer display added to HUD

## Implementation Details

### GAME Constants

Add to `js/constants.js`:

```js
export const GAME = Object.freeze({
  SCORE_KILL: 100,           // points per helicopter frag
  SCORE_BUILDING: 25,        // points per building destroyed
  SCORE_LIMIT: 500,          // first to this wins
  TIME_LIMIT: 300,           // 5 minutes in seconds
});
```

### Scoring Module (`js/scoring.js`)

```js
import { GAME } from './constants.js';
import { on, emit } from './events.js';

// Per-player stats
const stats = [createStats(), createStats()];
const scores = [0, 0];
let matchTimer = GAME.TIME_LIMIT;
let matchActive = false;

function createStats() {
  return {
    kills: 0,
    deaths: 0,
    buildingsDestroyed: 0,
    mgFired: 0,
    mgHits: 0,
    rocketsFired: 0,
    rocketsHit: 0,
  };
}

export function initScoring() {
  resetScoring();

  on('helicopter-destroyed', ({ playerId, killerId, cause }) => {
    if (!matchActive) return;
    if (cause === 'combat') {
      scores[killerId] += GAME.SCORE_KILL;
      stats[killerId].kills++;
      stats[playerId].deaths++;
      checkWinCondition();
    }
  });

  on('helicopter-crashed', ({ playerId }) => {
    if (!matchActive) return;
    stats[playerId].deaths++;
  });

  on('building-destroyed', ({ buildingId }) => {
    // Attribute to the last rocket that hit — need to track ownerId
    // Will be wired via extended event data in integration plan
  });

  on('projectile-fired', ({ playerId, type }) => {
    if (!matchActive) return;
    if (type === 'mg') stats[playerId].mgFired++;
    if (type === 'rocket') stats[playerId].rocketsFired++;
  });

  on('projectile-hit', ({ playerId, type }) => {
    if (!matchActive) return;
    if (type === 'mg') stats[playerId].mgHits++;
    if (type === 'rocket') stats[playerId].rocketsHit++;
  });
}

export function startMatch() {
  matchActive = true;
  matchTimer = GAME.TIME_LIMIT;
}

export function stopMatch() {
  matchActive = false;
}

export function updateScoring(dt) {
  if (!matchActive) return;

  matchTimer -= dt;
  if (matchTimer <= 0) {
    matchTimer = 0;
    endMatch('time');
  }
}

function checkWinCondition() {
  for (let i = 0; i < 2; i++) {
    if (scores[i] >= GAME.SCORE_LIMIT) {
      endMatch('score');
      return;
    }
  }
}

function endMatch(reason) {
  matchActive = false;
  const winner = determineWinner();
  emit('match-over', { reason, winner, scores: [...scores], stats: stats.map(s => ({...s})) });
}

function determineWinner() {
  if (scores[0] > scores[1]) return 0;
  if (scores[1] > scores[0]) return 1;
  // Tiebreaker: most kills
  if (stats[0].kills > stats[1].kills) return 0;
  if (stats[1].kills > stats[0].kills) return 1;
  return -1; // draw
}

export function resetScoring() {
  scores[0] = 0; scores[1] = 0;
  matchTimer = GAME.TIME_LIMIT;
  matchActive = false;
  for (const s of stats) Object.assign(s, createStats());
}

export function getScores() { return scores; }
export function getMatchTimer() { return matchTimer; }
export function getStats() { return stats; }
export function isMatchActive() { return matchActive; }
```

### HUD Timer Display

Add match timer element to both HUD containers in `index.html`:

```html
<div class="hud-timer">5:00</div>
```

CSS:
```css
.hud-timer {
  position: absolute;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 14px;
  font-weight: bold;
  color: #fff;
  text-shadow: 1px 1px 2px #000;
}
```

### HUD Integration

Update `hud.js` to import from scoring module instead of local placeholder:
- Remove local `scores` array, `setScore()`, `addScore()`, `getScores()`
- Import `getScores()`, `getMatchTimer()` from `scoring.js`
- Update the score display section in `updateHUD` to use `scoring.getScores()`
- Add timer display: `MM:SS` format, turn red below 30s

### Event Extensions

Add new events emitted from `weapons.js`:
- `projectile-fired` — `{ playerId, type }` — emitted when MG/rocket fires
- `projectile-hit` — `{ playerId, type }` — emitted when projectile hits target

Extend `building-destroyed` event to include `attackerId` so scoring can attribute correctly.

## Verification

1. Destroying enemy helicopter awards 100 points to the killer, visible in score display
2. Destroying a building awards 25 points to the shooter, visible in score display
3. Match timer counts down from 5:00, displayed in both HUDs
4. Timer turns red when below 0:30
5. Match ends when a player reaches 500 points (or timer hits 0)
6. `match-over` event fires with correct winner, scores, and stats

## Files Created/Modified

- `js/scoring.js` (create — scoring, stats, match timer, win conditions)
- `js/constants.js` (modify — add GAME constants)
- `js/hud.js` (modify — connect to scoring module, add timer display)
- `js/weapons.js` (modify — emit projectile-fired and projectile-hit events)
- `index.html` (modify — add timer element to HUD containers)

## Estimated Complexity

Medium — most of the work is wiring events. Score tracking is straightforward; match timer and win conditions add a small amount of state management. Key concern: making sure building-destroyed events carry the attacker ID.
