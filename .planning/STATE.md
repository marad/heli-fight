---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: — Flight Controls Redesign
status: unknown
last_updated: "2026-03-21T19:14:11.784Z"
progress:
  total_phases: 1
  completed_phases: 1
  total_plans: 3
  completed_plans: 3
---

# Project State

## Current Position

Phase: 07 (flight-controls) — COMPLETE (awaiting playtest verification)
Plan: 3 of 3 (all plans executed)

## Key Context

- Post-v1.0 user feedback identified flight controls as critically broken
- UAT tests 1 (Hover Stability) and 2 (Forward Flight Control) both failed as blockers
- User must constantly hold thrust to avoid crash — gravity too strong / no auto-hover
- Navigation is nearly impossible — tilt-based controls are not intuitive

## Decisions

- D-01: GTA 5-style helicopter handling (user specified)
- D-02: Two sets of arrow controls — directional movement + helicopter-specific (user specified)
- D-03: This is a local 2-player split-screen game with keyboard controls
- [Phase 07]: GRAVITY reduced from 20 to 9.8 balanced by HOVER_THRUST for auto-hover equilibrium
- [Phase 07]: Per-class drag replaced with global HORIZONTAL/VERTICAL/ANGULAR_DRAG constants
- [Phase 07]: Soft landing: low-speed terrain contact = safe landing, high-speed/shot-down = crash
- [Phase 07]: WASD=flight, RFEQ=movement for P1; Arrows=flight, Numpad=movement for P2; velocity-driven visual tilt
- [Phase 07]: Dead code cleanup — removed drag, angularDrag, tiltSpeed from HELI_CLASSES

## Architecture Notes

- Vanilla JS + Three.js, no build system (ES modules via importmap from CDN)
- Fixed-timestep physics at 60fps, variable render rate
- Input system is polling-based (Set of pressed keys, queried each physics tick)
- Physics in physics.js, input in input.js, constants in constants.js
- Dual-player: P1 uses WASD area, P2 uses Arrow+Numpad area
