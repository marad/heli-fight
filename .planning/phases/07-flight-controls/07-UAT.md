---
status: testing
phase: 07-flight-controls
source: user-feedback (no SUMMARY.md - post-v1.0 feedback)
started: 2026-03-21T18:15:00Z
updated: 2026-03-21T18:15:00Z
---

## Current Test

number: 1
name: Hover Stability
expected: |
  Release all keys while airborne. The helicopter should roughly maintain altitude
  (slow drift down is fine, but not plummet). You shouldn't need to constantly
  hold thrust just to stay in the air.
awaiting: user response

## Tests

### 1. Hover Stability
expected: Release all keys while airborne. The helicopter should roughly maintain altitude (slow drift down is fine, but not plummet). You shouldn't need to constantly hold thrust just to stay in the air.
result: issue
reported: "I have to constantly hold the 'up' thrust - otherwise the helicopter drops on the floor and explodes"
severity: blocker

### 2. Forward Flight Control
expected: Tilting the helicopter should move it forward/sideways in a controllable way. You should be able to fly toward a target without fighting the controls.
result: issue
reported: "It's hard to navigate. Flying is almost impossible."
severity: blocker

### 3. Turning While Flying
expected: You can turn left/right while maintaining altitude and forward momentum. The helicopter doesn't require separate hands for basic flight.
result: [pending]

### 4. Gentle Descent / Landing
expected: You can lower the helicopter gradually without slamming into the ground. Reducing thrust should cause a gentle descent, not a freefall.
result: [pending]

### 5. Combat Maneuvering
expected: You can dodge, chase, and engage the other player while maintaining basic flight control. Fighting another helicopter shouldn't require all your attention just on not crashing.
result: [pending]

## Summary

total: 5
passed: 0
issues: 2
pending: 3
skipped: 0
blocked: 0

## Gaps

- truth: "Helicopter maintains rough altitude when no thrust input (hover stability)"
  status: failed
  reason: "User reported: I have to constantly hold the 'up' thrust - otherwise the helicopter drops on the floor and explodes"
  severity: blocker
  test: 1
  root_cause: ""
  artifacts: []
  missing: []
  debug_session: ""

- truth: "Helicopter can be navigated toward targets with controllable tilt-based movement"
  status: failed
  reason: "User reported: It's hard to navigate. Flying is almost impossible."
  severity: blocker
  test: 2
  root_cause: ""
  artifacts: []
  missing: []
  debug_session: ""
