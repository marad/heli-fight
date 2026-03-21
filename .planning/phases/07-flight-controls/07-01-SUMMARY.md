---
phase: 07-flight-controls
plan: 01
subsystem: flight-physics
tags: [auto-hover, gravity, drag, soft-landing, physics, helicopter]

# Dependency graph
requires:
  - phase: 06-combat
    provides: "Helicopter state, collision system, health/damage model"
provides:
  - "Auto-hover physics model (HOVER_THRUST cancels GRAVITY)"
  - "Retuned FLIGHT constants with global drag, movement forces, soft-landing thresholds"
  - "Soft-landing descent clamp near terrain in physics.js"
  - "Landing-vs-crash distinction in collision.js"
affects: [07-02-PLAN, 07-03-PLAN, flight-controls]

# Tech tracking
tech-stack:
  added: []
  patterns: ["auto-hover equilibrium (HOVER_THRUST = GRAVITY)", "global drag constants replacing per-class drag", "soft-landing zone with descent clamp"]

key-files:
  created: []
  modified: ["js/constants.js", "js/physics.js", "js/collision.js"]

key-decisions:
  - "GRAVITY reduced from 20 to 9.8 and balanced with HOVER_THRUST for auto-hover"
  - "Thrust forces NOT mass-scaled — lighter helis more responsive, heavier more sluggish"
  - "Per-class drag replaced with global HORIZONTAL_DRAG/VERTICAL_DRAG/ANGULAR_DRAG"
  - "Soft landing threshold: 1.5x MAX_DESCENT speed for safety margin on isSoftLanding check"

patterns-established:
  - "Auto-hover: HOVER_THRUST exactly cancels GRAVITY at any mass — no input = float"
  - "Soft-landing zone: descent clamp in physics.js + landing-vs-crash in collision.js"

requirements-completed: [FC-01, FC-02, FC-04, FC-05, FC-07]

# Metrics
duration: 2min
completed: 2026-03-21
---

# Phase 7 Plan 1: Flight Physics Rewrite Summary

**Auto-hover physics model with HOVER_THRUST=GRAVITY equilibrium, global drag constants, and soft-landing terrain contact**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-21T19:01:29Z
- **Completed:** 2026-03-21T19:04:09Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Auto-hover physics: helicopter floats in place with no input (gravity and hover thrust cancel)
- Responsive altitude control: thrust-up climbs, thrust-down descends gently (not plummets)
- Soft-landing system: descent speed clamped near terrain + safe landing on low-speed terrain contact
- Landing-vs-crash distinction: low-speed alive = safe landing, high-speed or shot-down = explosion

## Task Commits

Each task was committed atomically:

1. **Task 1: Retune FLIGHT constants for auto-hover physics model** - `cdf14e0` (feat)
2. **Task 2: Rewrite physics.js with auto-hover flight model** - `d8f429e` (feat)
3. **Task 3: Add landing-vs-crash distinction in collision.js** - `48fd616` (feat)

## Files Created/Modified
- `js/constants.js` - Retuned FLIGHT constants: GRAVITY=9.8, HOVER_THRUST=9.8, global drag, soft-landing thresholds
- `js/physics.js` - Auto-hover model with gravity+hover cancellation, global drag, soft-landing descent clamp
- `js/collision.js` - Landing-vs-crash distinction: isSoftLanding check for safe terrain contact

## Decisions Made
- GRAVITY reduced from 20 to 9.8 balanced by HOVER_THRUST — creates auto-hover equilibrium
- Thrust forces (THRUST_UP_FORCE/THRUST_DOWN_FORCE) are NOT mass-scaled: lighter helis more responsive, heavier more sluggish
- Per-class drag/angularDrag replaced with global constants (per-class fields kept for backward compat)
- Soft landing uses 1.5x MAX_DESCENT as threshold — provides safety margin for gentle approaches

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Flight physics rewrite complete, ready for 07-02 (input mapping / control scheme redesign)
- Per-class drag/angularDrag fields in helicopter.js are now unused by physics — Plan 02 may clean up
- Auto-hover and soft-landing provide the foundation for improved flight feel

---
*Phase: 07-flight-controls*
*Completed: 2026-03-21*

## Self-Check: PASSED
