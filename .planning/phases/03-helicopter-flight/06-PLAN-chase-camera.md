# Plan: Chase Camera

**Phase**: 3 — Helicopter Flight
**Order**: 4 of 5
**Requirements**: RNDR-02 (partial — camera follows helicopter)
**Depends on**: Plan 3 (Flight Physics) — helicopters must be moving for camera to follow
**Seed**: `heli-fight-83fa`

## Objective

Replace the orbit cameras from Phase 1-2 with third-person chase cameras that follow each player's helicopter. Each camera sits behind and above its helicopter with smooth interpolation for satisfying visual feedback.

## What This Delivers

- `js/camera.js` — chase camera module with smooth follow
- Per-player camera positioned behind and above their helicopter
- Camera looks at helicopter (or slightly ahead of it)
- Smooth follow with configurable lag — camera doesn't snap instantly
- Camera responds to helicopter's heading (yaw) — always behind the helicopter's current direction
- Terrain-aware: camera doesn't clip through ground

## Implementation Details

### Camera Positioning

For each player's camera, each frame:

```
1. Desired position = helicopter.position
     + backward_direction * FOLLOW_DISTANCE
     + up * FOLLOW_HEIGHT
2. Current camera position = lerp(current, desired, FOLLOW_SMOOTHING * dt)
3. Look target = helicopter.position + forward_direction * LOOK_AHEAD
4. camera.lookAt(lookTarget)
```

**"Backward direction"** is derived from the helicopter's yaw — the camera orbits behind the helicopter as it turns.

### Constants

```js
export const CHASE_CAM = Object.freeze({
  FOLLOW_DISTANCE: 15,      // units behind helicopter
  FOLLOW_HEIGHT: 6,         // units above helicopter
  FOLLOW_SMOOTHING: 4.0,    // higher = faster follow (multiplied by dt)
  LOOK_AHEAD: 5,            // units ahead of helicopter to look at
  MIN_HEIGHT_ABOVE_TERRAIN: 3, // camera never goes below this above terrain
});
```

### Smooth Follow

- Use `lerp` per-axis (or `Vector3.lerp`) between current camera position and desired position
- Smoothing factor × dt makes it frame-rate independent
- Higher smoothing = camera follows faster (snappier)
- Lower smoothing = more cinematic lag (helicopter pulls ahead of camera)
- Value of ~4.0 gives a nice trailing feel

### Terrain Awareness

- After computing desired camera position, check `getHeightAt(cam.x, cam.z)`
- If camera Y < terrainHeight + MIN_HEIGHT_ABOVE_TERRAIN, push camera up
- Prevents camera from going underground when helicopter is near hills

### Look Target

- Camera looks at a point slightly ahead of the helicopter (in helicopter's forward direction)
- This creates a natural "looking where you're going" feel
- When helicopter is stationary, camera looks directly at it

### Replacing Orbit Cameras

- Remove `updateScene()` orbit logic from `scene.js`
- Camera1 follows P1 helicopter, Camera2 follows P2 helicopter
- Cameras still use the same PerspectiveCamera objects — just update position/lookAt differently
- `resizeCameras()` remains unchanged (aspect ratio logic is independent)

### Integration

- `main.js`: Import camera module, call `updateCameras(helicopters, dt)` in the update function (after physics)
- Camera module imports `camera1`, `camera2` from `scene.js`
- Camera reads helicopter position/rotation from helicopter state
- `scene.js`: Remove `updateScene()` function and its time accumulator

## Verification

1. Camera follows behind P1's helicopter as it moves and turns
2. Camera follows behind P2's helicopter independently in the other viewport
3. Camera smoothly catches up when helicopter changes direction (visible lag, not snapping)
4. Camera doesn't clip through terrain when helicopter flies near hills
5. Looking at the helicopter from behind gives a clear view of the flight direction
6. 60fps maintained — camera update is allocation-free

## Files Created/Modified

- `js/camera.js` (create)
- `js/scene.js` (modify — remove orbit camera logic, export cameras for chase cam)
- `js/main.js` (modify — wire camera update after physics)

## Estimated Complexity

Low-Medium — the math is simple (lerp + lookAt). Main iteration will be tuning follow distance/smoothing for feel. Terrain avoidance is a single height check.
