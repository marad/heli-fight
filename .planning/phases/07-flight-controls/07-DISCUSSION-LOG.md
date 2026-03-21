# Phase 7: Flight Controls Redesign - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-21
**Phase:** 07-flight-controls
**Areas discussed:** Control layout & key mapping, Auto-hover behavior, Movement feel & responsiveness, Visual feedback during flight, Strafe vs heading relationship

---

## Control layout & key mapping

| Option | Description | Selected |
|--------|-------------|----------|
| Movement keys + flight keys | One set moves the helicopter (forward/back/strafe), the other set handles altitude + yaw | ✓ |
| Full movement + aim/yaw keys | One set for all directional movement including altitude, other set for yaw rotation + weapons | |
| Vehicle-style + altitude keys | WASD/Arrows for forward/back/yaw like a vehicle, separate keys for altitude and strafe | |

**User's choice:** Movement keys + flight keys
**Notes:** Clean two-set split: one for directional movement, one for flight (altitude + yaw)

| Option | Description | Selected |
|--------|-------------|----------|
| WASD movement + surrounding keys | WASD = forward/back/strafe. Nearby keys = thrust/yaw | |
| WASD flight + other keys movement | WASD = altitude/yaw. Other keys = forward/back/strafe | ✓ |
| You decide exact mapping | Agent figures out ergonomics | |

**User's choice:** WASD flight + other keys movement
**Notes:** P1: WASD handles flight (altitude/yaw), other nearby keys for movement

| Option | Description | Selected |
|--------|-------------|----------|
| Arrows flight + Numpad movement | Arrows = altitude/yaw, Numpad = movement. Mirrors P1 concept. | ✓ |
| Arrows movement + Numpad flight | Arrows = movement, Numpad = flight. Reversed from P1. | |
| You decide exact mapping | Agent decides | |

**User's choice:** Arrows flight + Numpad movement
**Notes:** P2 mirrors P1: Arrows = flight, Numpad = movement

| Option | Description | Selected |
|--------|-------------|----------|
| Near movement keys | Weapon keys near the movement hand. Lets you shoot while strafing. | ✓ |
| Near flight keys | Weapon keys near flight hand. Fire while adjusting altitude/yaw. | |
| You decide | Agent picks | |

**User's choice:** Near movement keys (Recommended)
**Notes:** Weapons near movement keys so player can fire while maneuvering

---

## Auto-hover behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Hold exact altitude | Release all keys → holds current altitude indefinitely. Drone-like GPS hold. | ✓ |
| Slow passive drift down | Release all keys → slowly drifts down 1-2 units/sec. More helicopter-like. | |
| Hold then drift | Holds altitude briefly, then starts gentle descent. | |

**User's choice:** Hold exact altitude (Recommended)
**Notes:** Simplest solution for the "constant thrust-holding" complaint

| Option | Description | Selected |
|--------|-------------|----------|
| Constant climb rate | Smooth, steady climb. Easy to predict. | ✓ |
| Accelerating climb | Longer hold = faster rise. More dynamic but harder to fine-tune. | |
| Burst then plateau | Quick burst upward then levels off. GTA 5-like. | |

**User's choice:** Constant climb rate (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Constant descent rate | Gentle, predictable. Mirror of climbing. | ✓ |
| Faster descent (gravity-assisted) | Gravity assists for a faster drop. More dynamic. | |
| Accelerating descent (capped) | Gets faster the longer you hold. Risky near ground. | |

**User's choice:** Constant descent rate (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Minimum hover height | Can't crash into ground from normal flight. | |
| Soft landing near ground | Can descend to ground but speed capped near terrain. No explosion from gentle descent. | ✓ |
| Auto-brake near ground | Can crash at high speed; normal descent auto-slows. | |

**User's choice:** Soft landing near ground
**Notes:** Normal descent is safe; combat crashes (shot down) still explode

---

## Movement feel & responsiveness

| Option | Description | Selected |
|--------|-------------|----------|
| Direct input → velocity | Press forward → heli moves forward. Tilt is visual only. Responsive, easy. | ✓ |
| Tilt-driven movement (tuned) | Tilt generates movement. Current model but better tuned. May still feel fighty. | |
| Direct velocity + visual tilt | Input drives velocity directly, tilt is proportional visual feedback. | |

**User's choice:** Direct input → velocity (Recommended)
**Notes:** Fundamental change from current tilt-driven physics

| Option | Description | Selected |
|--------|-------------|----------|
| Quick stop (low momentum) | Release → stops quickly. Snappy, precise. | |
| Moderate momentum | Release → slides briefly. Weighty. | |
| Heavy momentum | Release → coasts significantly. GTA 5-like inertia. Skill ceiling. | ✓ |

**User's choice:** Heavy momentum
**Notes:** GTA 5-style weight and inertia. Learning curve from momentum management.

| Option | Description | Selected |
|--------|-------------|----------|
| Snap rotation | Instant direction change on yaw input. | |
| Smooth with angular momentum | Smooth rotation, continues briefly after release. Natural feel. | ✓ |
| Yaw decoupled from movement | Yaw only changes facing, not movement direction. Arcade-shooter. | |

**User's choice:** Smooth with angular momentum (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Boost key (burst speed) | Temporary speed burst. Tactical use. | |
| No boost — base speed only | Simple. Classes differ in max speed. | ✓ |
| Speed ramp (hold to accelerate) | Longer hold = faster. Rewards sustained flight. | |

**User's choice:** No boost — base speed only
**Notes:** Boost removed from both players. Simplifies controls.

---

## Visual feedback during flight

| Option | Description | Selected |
|--------|-------------|----------|
| Full visual tilt | Tilts forward, banks turns, tilts sideways. Proportional to speed. Realistic look. | ✓ |
| Subtle tilt hints | Minimal tilt. More floaty arcade feel. | |
| No visual tilt | Stays level. Hovering gun platform. | |

**User's choice:** Full visual tilt (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Velocity-driven tilt | Based on velocity direction/magnitude. Natural transitions. | ✓ |
| Input-driven tilt | Based on keys held. Responsive but snappy. | |
| Acceleration-driven tilt | Based on velocity change. Tilts during accel only. | |

**User's choice:** Velocity-driven tilt (Recommended)

---

## Strafe vs heading relationship

| Option | Description | Selected |
|--------|-------------|----------|
| Heading-relative movement | Forward follows heading. Strafe perpendicular. Circle-strafing possible. GTA 5-like. | ✓ |
| World-space movement | Forward always = north. Heading only for facing/weapons. | |
| No strafe, turn-and-go | Turn + forward only. Simpler but less tactical. | |

**User's choice:** Heading-relative movement (Recommended)
**Notes:** Enables circle-strafing opponents — key combat tactic

| Option | Description | Selected |
|--------|-------------|----------|
| Equal speed all directions | Circle-strafing as fast as forward flight. | |
| Forward favored | Forward fastest, strafe ~70-80%, backward ~50%. | ✓ |
| Strong forward bias | Forward fast, strafe slow, backward very slow. | |

**User's choice:** Forward favored (Recommended)
**Notes:** Encourages forward-facing combat while keeping strafing viable

---

## Agent's Discretion

- Exact P1 movement key placement (TFGH/QERF area)
- Exact P2 numpad movement mapping
- Controls overlay design update
- Physics constant values for the described feel
- Per-class flight differentiation tuning
- Tilt spring-back and smoothing curves
- Altitude-based control degradation

## Deferred Ideas

None — discussion stayed within phase scope
