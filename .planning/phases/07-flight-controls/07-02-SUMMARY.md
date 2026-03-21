---
phase: 07-flight-controls
plan: 02
subsystem: input-controls
tags: [input-mapping, dual-controls, gta5-style, direct-movement, velocity-tilt]

# Dependency graph
requires:
  - phase: 07-flight-controls
    provides: "Auto-hover physics model, retuned FLIGHT constants"
provides:
  - "GTA 5-style dual-control input scheme (flight keys + movement keys)"
  - "Direct movement forces in physics (forward/back/strafe)"
  - "Velocity-driven visual tilt (cosmetic pitch/roll from speed)"
  - "Updated controls overlay showing new key layout"
affects: [07-03-PLAN, flight-controls]

# Tech tracking
tech-stack:
  added: []
  patterns: ["dual-control groups (flight + movement)", "direct force movement (not tilt-based)", "velocity-driven cosmetic tilt via lerp"]

key-files:
  created: []
  modified: ["js/constants.js", "js/input.js", "js/physics.js", "index.html"]

key-decisions:
  - "WASD=flight (thrust/yaw), RFEQ=movement (forward/back/strafe) for Player 1"
  - "Arrows=flight, Numpad 8/5/4/6=movement for Player 2"
  - "Weapons relocated near movement keys: T/G for P1, Num7/Num9 for P2"
  - "Visual tilt is velocity-driven (projects velocity onto local axes) not input-driven"
  - "Removed boost and tilt-based movement entirely"

patterns-established:
  - "Dual-control groups: one for helicopter axes (yaw/altitude), one for spatial movement"
  - "Direct force movement: input directly applies force along heading, not indirect via tilt"
  - "Velocity-driven tilt: cosmetic pitch/roll derived from velocity magnitude and direction"

requirements-completed: [FC-03, FC-06]

# Metrics
duration: 3min
completed: 2026-03-21
---

# Phase 7 Plan 2: Input Redesign Summary

**GTA 5-style dual-control input with direct movement forces and velocity-driven cosmetic tilt**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-21T19:06:26Z
- **Completed:** 2026-03-21T19:09:30Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Dual-control scheme: flight keys (WASD/Arrows) for thrust/yaw, movement keys (RFEQ/Numpad) for forward/back/strafe
- Direct movement physics: pressing forward directly applies force along heading instead of tilting then deriving movement
- Velocity-driven visual tilt: helicopter visually tilts proportional to actual speed (persists during coasting)
- Weapons relocated to be near movement keys (T/G for P1, Num7/Num9 for P2)

## Task Commits

Each task was committed atomically:

1. **Task 1: Redesign input constants and input.js for dual-control scheme** - `5b7b72d` (feat)
2. **Task 2: Update physics.js to use direct movement instead of tilt-based movement** - `022c058` (feat)
3. **Task 3: Update controls overlay in index.html to show new key layout** - `10e262a` (feat)

## Files Created/Modified
- `js/constants.js` - New INPUT key bindings with dual control groups, removed BOOST_MULTIPLIER
- `js/input.js` - New input state fields (moveForward/moveBack/moveLeft/moveRight), removed tiltLeft/tiltRight/boost
- `js/physics.js` - Direct movement forces, velocity-driven visual tilt, removed tilt-based movement and boost
- `index.html` - Controls overlay shows new dual-control layout for both players

## Decisions Made
- WASD=flight, RFEQ=movement for P1 per user decision D-02
- Arrows=flight, Numpad=movement for P2 per user decision D-03
- Weapons near movement keys per D-04 (T/G for P1, Num7/Num9 for P2)
- Backward movement at 50% forward force per D-14
- Strafe at ~70% forward force per D-14 (LATERAL_FORCE=28 vs FORWARD_FORCE=40)
- Visual tilt velocity-driven per D-15/D-16 (projects velocity onto local axes, normalizes by maxSpeed)
- Removed boost entirely per D-05 (direct movement is responsive enough)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Input redesign and physics rewrite complete, ready for 07-03 (final tuning/polish)
- fireMG/fireRocket field names preserved — weapons.js needs no changes
- Per-class tiltSpeed in helicopter.js is now unused by physics (cosmetic tilt uses velocity-based lerp instead)

---
*Phase: 07-flight-controls*
*Completed: 2026-03-21*

## Self-Check: PASSED
