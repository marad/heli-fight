# Phase 5: HUD & Interface - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a complete per-player heads-up display with health bar, ammo/reload indicators, crosshair, score display, radar/minimap, altitude indicator, and controls reference overlay. All HUD elements rendered as HTML/CSS overlays positioned within each viewport.

</domain>

<decisions>
## Implementation Decisions

### HUD Layout & Positioning
- Rendering approach: HTML/CSS overlay per viewport (absolute positioned divs) — resolution-independent, easy to style
- Health bar: bottom-left of each viewport
- Ammo display: bottom-right of each viewport
- Information density: compact — health, ammo, score, minimap only. Controls overlay only at start

### Radar/Minimap
- Shape: circular, ~100px diameter
- Position: top-right of each viewport
- Content: player dot (centered), opponent dot (different color), building markers, terrain outline
- Range: ~200 unit radius — shows nearby tactical area

### Crosshair & Controls Overlay
- Crosshair: simple static cross (+) in viewport center, white with 1px dark outline for visibility
- Altitude indicator: numeric readout with "ALT:" label, bottom-center of viewport
- Controls overlay: shown for 5 seconds at game start, dismissible with any key

### Agent's Discretion
- Exact CSS styling, fonts, colors for HUD elements
- Health bar width/height and animation
- Minimap Canvas 2D rendering details
- Score display format and position within HUD

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/helicopter.js` — health, maxHealth, ammo state per player
- `js/weapons.js` — ammo counts, cooldown timers, reload state
- `js/physics.js` — helicopter position, altitude for indicators
- `js/events.js` — event bus for `helicopter-hit`, `helicopter-destroyed` events
- `js/terrain.js` — `getHeightAt()` for altitude-above-ground calculation
- `index.html` — already has CSS overlay pattern for stats overlay and damage flash

### Established Patterns
- CSS overlay approach (stats overlay, damage flash already use this)
- Event bus for reactive updates
- `requestAnimationFrame` render loop for smooth updates

### Integration Points
- `index.html` — Add HUD container divs per viewport
- `js/main.js` — Wire HUD update into render loop
- Viewport dimensions from `js/renderer.js` for positioning HUD within each half
- Score system doesn't exist yet — Phase 5 HUD shows score display, Phase 6 implements scoring logic. Use placeholder/zero values

</code_context>

<specifics>
## Specific Ideas

- Per PROJECT.md: "Pełny HUD: zdrowie, amunicja, punkty, radar/minimapa, celownik, altitude"
- Minimap should use Canvas 2D for performance (separate from WebGL renderer)
- Controls overlay should show both P1 and P2 key bindings side by side

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>
