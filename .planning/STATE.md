# Project State

## Current Position

Phase 7: Flight Controls Redesign (planning)
Previous: v1.0 complete (phases 1-6 shipped)

## Key Context

- Post-v1.0 user feedback identified flight controls as critically broken
- UAT tests 1 (Hover Stability) and 2 (Forward Flight Control) both failed as blockers
- User must constantly hold thrust to avoid crash — gravity too strong / no auto-hover
- Navigation is nearly impossible — tilt-based controls are not intuitive

## Decisions

- D-01: GTA 5-style helicopter handling (user specified)
- D-02: Two sets of arrow controls — directional movement + helicopter-specific (user specified)
- D-03: This is a local 2-player split-screen game with keyboard controls

## Architecture Notes

- Vanilla JS + Three.js, no build system (ES modules via importmap from CDN)
- Fixed-timestep physics at 60fps, variable render rate
- Input system is polling-based (Set of pressed keys, queried each physics tick)
- Physics in physics.js, input in input.js, constants in constants.js
- Dual-player: P1 uses WASD area, P2 uses Arrow+Numpad area
