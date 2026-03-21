# Phase 7: Flight Controls Redesign - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace the broken flight physics with a GTA 5-inspired helicopter handling model. Auto-hover keeps altitude, dual-axis arrow controls give responsive directional + helicopter-specific input, and tuned physics (gravity, thrust, drag) produce a flight model that feels good without constant fighting. This phase does NOT add new gameplay mechanics — it fixes the fundamental flight experience.

</domain>

<decisions>
## Implementation Decisions

### Control layout & key mapping
- **D-01:** Two control sets per player: "flight keys" (altitude up/down + yaw left/right) and "movement keys" (forward/back/strafe left/right)
- **D-02:** P1: WASD = flight (W=thrust-up, S=thrust-down, A=yaw-left, D=yaw-right). Nearby keys = movement (forward/back/strafe). Agent determines exact movement key placement for ergonomics.
- **D-03:** P2: Arrows = flight (Up=thrust-up, Down=thrust-down, Left=yaw-left, Right=yaw-right). Numpad = movement. Agent determines exact numpad mapping.
- **D-04:** Weapon keys (MG + Rocket) placed near the movement keys for each player — allows firing while strafing
- **D-05:** No boost key — removed from both players. Base movement speed is the only speed.

### Auto-hover behavior
- **D-06:** Release all keys → helicopter holds exact altitude. No drift. Drone-like GPS hold. Solves the "constant thrust-holding" complaint.
- **D-07:** Thrust-up = constant, steady climb rate. Predictable and controllable.
- **D-08:** Thrust-down = constant, gentle descent rate. Mirror of climbing.
- **D-09:** Near ground: soft landing — descent speed is capped near terrain. Gentle approach, no explosion from normal descent. Combat crashes (shot down) still explode.

### Movement feel & responsiveness
- **D-10:** Direct input-to-velocity model — pressing a movement key directly drives velocity in that direction. Tilt is purely visual feedback, NOT the physics driver. Replaces the current tilt-generates-force system.
- **D-11:** Heavy momentum / inertia — releasing movement keys causes significant coasting before stopping. GTA 5-like weight. Skill ceiling from momentum management.
- **D-12:** Yaw rotates smoothly with angular momentum. Release yaw key and rotation continues briefly before stopping.
- **D-13:** Movement direction is heading-relative — forward follows where helicopter faces. Strafe is perpendicular to heading. Enables circle-strafing in combat.
- **D-14:** Forward speed is fastest. Strafe ~70-80% of forward speed. Backward ~50%. Encourages forward-facing combat while keeping strafing viable.

### Visual feedback during flight
- **D-15:** Full visual tilt — helicopter tilts forward when moving forward, banks into turns, tilts sideways when strafing. Proportional to speed. Reuse existing MAX_PITCH/MAX_ROLL clamps (30°).
- **D-16:** Tilt is velocity-driven — based on current velocity direction and magnitude. Moving fast = more tilt. Direction changes cause smooth tilt transitions.

### Agent's Discretion
- Exact key placement for P1 movement keys (somewhere in TFGH/QERF area) and P2 numpad mapping — based on ergonomics and available keys
- Controls overlay design and dismissal timing (current: 5-second auto-hide)
- Physics constant values (gravity, drag coefficients, thrust rates) — tuned to achieve the described feel
- Per-class differentiation in the new model (Scout/Fighter/Gunship already have different stats)
- Tilt spring-back speed and smoothing curves
- Altitude-based control degradation behavior (currently reduces to 30% at ceiling)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Flight physics
- `.planning/phases/07-flight-controls/07-UAT.md` — UAT tests defining acceptance criteria; tests 1 (hover stability) and 2 (forward flight control) are blockers that must pass
- `.planning/ROADMAP.md` — Phase 7 goal, requirements FC-01 through FC-07

### Current implementation (must understand before modifying)
- `js/physics.js` — Current flight physics loop; entire file is being redesigned
- `js/input.js` — Current input polling system; key mappings and input state structure must change
- `js/constants.js` — FLIGHT and INPUT constants; both sections need updates
- `js/helicopter.js` — Heli class definitions (Scout/Fighter/Gunship) with per-class physics stats

No external specs — requirements are fully captured in ROADMAP.md, UAT, and decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/input.js` — Polling-based input system with pre-allocated state objects and `gameKeys` preventDefault set. Structure is sound; key mappings and input state fields need updating (add forward/back/strafeLeft/strafeRight, remove tiltLeft/tiltRight/boost).
- `js/physics.js:updatePhysics()` — Fixed-timestep loop structure (dt=1/60s) with per-helicopter iteration. Loop structure reusable; physics model inside needs full replacement.
- `js/helicopter.js:HELI_CLASSES` — Per-class stats (maxSpeed, thrustForce, drag, etc.). Class differentiation framework stays; values will be retuned.
- `js/utils.js:clamp(), lerp()` — Math utilities used throughout physics. Fully reusable.
- `js/hud.js:initControlsOverlay()` — Controls overlay system with auto-dismiss. Needs content update for new key mappings.

### Established Patterns
- Fixed-timestep physics at 60fps (`PERFORMANCE.FIXED_TIMESTEP = 1/60`), variable render rate — physics changes must stay in this pattern
- Constants in frozen objects (`Object.freeze`) in `constants.js` — new flight/input constants follow same pattern
- Input is polling-based (Set of pressed keys, queried each tick) — not event-driven. New input scheme stays polling.
- Rotation order is YXZ (`group.rotation.set(pitch, yaw, roll, 'YXZ')`) — visual tilt must respect this

### Integration Points
- `physics.js` imports `getInput()` from `input.js` — input state shape change affects both files
- `physics.js` imports `FLIGHT` from `constants.js` — new physics constants go here
- `helicopter.js` class definitions drive physics via `heli.classData` — class stats inform new physics model
- `hud.js` reads `heli.velocity`, `heli.position`, `heli.rotation` — these state properties stay compatible
- `gameloop.js` calls `updatePhysics(helicopters, dt)` — function signature unchanged

</code_context>

<specifics>
## Specific Ideas

- GTA 5 helicopter handling is the reference — the helicopter should feel heavy but controllable, with momentum you learn to manage
- The primary complaint is "I have to constantly hold thrust" and "flying is almost impossible" — every decision prioritizes making flight feel natural and fun without fighting the controls
- Circle-strafing opponents while facing them should be a viable combat tactic

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 07-flight-controls*
*Context gathered: 2026-03-21*
