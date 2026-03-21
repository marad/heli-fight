# Phase 6: Game Loop & Flow - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the complete competitive game loop: helicopter class selection menu, scoring system (kills + ground targets), win conditions (score limit or time limit), post-match statistics screen, pause functionality, and instant restart without page reload. This turns the existing combat sandbox into a structured competitive experience.

</domain>

<decisions>
## Implementation Decisions

### Scoring & Win Conditions
- Kill points: 100 points per helicopter frag
- Building destroy points: 25 points per building
- Win condition: first to 500 points OR 5-minute timer, whichever comes first
- Tiebreaker: most kills wins; if still tied, draw declared

### Class Selection & Menus
- UI: full-screen overlay showing 3 helicopter classes with stat bars (speed/armor/agility) and 1-line description
- Flow: sequential — P1 picks first, then P2 picks, then match starts
- Same class allowed: yes — no restriction
- Selection uses each player's own movement keys (WASD for P1, arrows for P2)

### Pause, Restart & Post-Match
- Pause: Escape key, pauses game loop, shows "PAUSED" overlay, any key to resume
- Post-match stats: shots fired, accuracy %, kills, deaths, ground kills, total score per player
- Restart: post-match screen → "Press SPACE to play again" → returns to class selection → new match
- Terrain: new random seed each match for unique terrain every game

### Agent's Discretion
- CSS styling for menus and overlays
- Match timer display format and position
- Stat tracking implementation details
- Game state machine transitions

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/hud.js` — Score display already has placeholder `setScore()` API ready for real values
- `js/events.js` — Event bus for `helicopter-destroyed`, `building-destroyed` events — perfect for score tracking
- `js/helicopter.js` — Class definitions (Scout/Fighter/Gunship) with stats
- `js/weapons.js` — Ammo tracking, fire counts for accuracy calculation
- `js/gameloop.js` — `startLoop()`/`stopLoop()` for pause implementation
- `js/random.js` — `resolveSeed()` for new terrain seeds per match
- `js/terrain.js` + `js/buildings.js` — World generation can be re-run with new seed
- `js/collision.js` — Respawn system, crash tracking

### Established Patterns
- HTML/CSS overlay approach for UI (HUD, damage flash, controls overlay)
- Event bus for cross-system communication
- Module imports/exports for clean separation

### Integration Points
- `js/main.js` — Game state machine (menu → playing → paused → post-match → menu)
- `js/hud.js` — Connect real score values to existing display
- `js/gameloop.js` — Pause/resume mechanism
- All world modules — Reset/regenerate for new match
- `index.html` — Add menu, pause, and post-match overlay HTML

</code_context>

<specifics>
## Specific Ideas

- Per PROJECT.md: "system punktowy: fragi za zestrzelenie przeciwnika + punkty za cele naziemne"
- Per PROJECT.md: "klasy helikopterów dają taktyczny wybór" — selection menu should make this choice meaningful

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>
