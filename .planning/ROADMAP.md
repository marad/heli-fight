# Heli-Fight Roadmap

## Post-v1.0 — Flight Controls Redesign

### Phase 7: Flight Controls Redesign

**Status:** Planning
**Goal:** Replace the current broken flight physics with a GTA 5-inspired helicopter handling model that makes flying intuitive and fun — auto-hover keeps altitude, two-axis arrow controls give responsive directional + helicopter-specific input, and tuned physics (gravity, thrust, drag) produce a flight model that feels good without constant fighting.

**Requirements:**
- [FC-01] Auto-hover: helicopter maintains rough altitude when no vertical input (no constant thrust-holding)
- [FC-02] Reduced effective gravity / increased idle thrust so the helicopter doesn't plummet
- [FC-03] New dual-control input scheme: directional movement (forward/back/strafe) + helicopter controls (yaw/pitch/collective)
- [FC-04] Responsive flight model: tilt-to-move produces predictable, controllable lateral/forward movement
- [FC-05] Gentle descent when reducing thrust (not freefall)
- [FC-06] Updated controls overlay and HUD to reflect new input mapping
- [FC-07] Physics tuning pass: drag, thrust, gravity, tilt forces balanced for fun gameplay

**Plans:** 3 plans

Plans:
- [ ] 07-01-PLAN.md — Physics model overhaul (auto-hover, gravity, thrust, drag, soft landing)
- [ ] 07-02-PLAN.md — Input system redesign (dual-control scheme, velocity-driven tilt, controls overlay)
- [ ] 07-03-PLAN.md — Integration verification and flight controls playtest
