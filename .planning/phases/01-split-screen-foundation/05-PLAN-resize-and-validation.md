# Plan: Resize Handling and Phase Validation

**Phase**: 1 — Split-Screen Foundation
**Order**: 4 of 4
**Requirements**: RNDR-01 (complete)
**Depends on**: Plan 3 (Game Loop and Timing)

## Objective

Finalize responsive resize handling, add a richer test scene that stress-tests the dual viewport, and validate all Phase 1 success criteria. Ensure the foundation is production-ready for Phase 2.

## What This Delivers

- Robust resize handling with debouncing and correct pixel ratio
- A test scene with enough geometry to approximate Phase 2 load (~5K-10K triangles)
- Ground plane with grid pattern (placeholder for future terrain)
- Validation of all four Phase 1 success criteria
- Event bus foundation for future inter-system communication

## Implementation Details

### Resize Handling (js/renderer.js + js/scene.js refinement)
- Debounced resize handler (100ms debounce to avoid thrashing)
- On resize:
  1. Update renderer size: `renderer.setSize(window.innerWidth, window.innerHeight)`
  2. Update pixel ratio: `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`
  3. Update both cameras: aspect = `(width / 2) / height`, call `updateProjectionMatrix()`
  4. Update any viewport-dependent constants
- Handle edge cases: very narrow windows (viewports become portrait), minimized windows

### Event Bus (js/events.js)
- Simple synchronous pub/sub:
  ```
  const listeners = {}
  export function on(event, callback) { ... }
  export function off(event, callback) { ... }
  export function emit(event, data) { ... }
  ```
- ~30 lines of code, no async, no priority
- Used in this plan for: `'resize'` event
- Foundation for Phase 4+ events (`'helicopter-hit'`, `'helicopter-destroyed'`, etc.)

### Enhanced Test Scene
- Ground plane: large `PlaneGeometry` (flat, with grid-like vertex colors or simple green material)
- Scatter 20-30 simple box geometries on the ground (building stand-ins)
- Use `THREE.InstancedMesh` for the boxes — validates instanced rendering from day one
- A few larger primitives (cylinders, cones) for visual landmarks
- Total target: 5K-10K triangles — approximates the lower bound of Phase 2 terrain
- Apply `MeshLambertMaterial` with `flatShading: true` to all objects
- Both cameras orbit or slowly move to demonstrate continuous rendering

### Full Validation Pass
- Verify against all Phase 1 success criteria:
  1. **Two side-by-side viewports with visible divider** — visual check
  2. **Independent cameras with different position/angle** — cameras at different orbits
  3. **60fps with both viewports** — stats overlay confirms
  4. **Resize adjusts viewports proportionally** — test at multiple window sizes

### Documentation
- Brief inline comments in each module explaining the architecture
- Console log on startup: Three.js version, renderer info, viewport dimensions

## Verification

1. All four Phase 1 success criteria pass (see ROADMAP.md Phase 1)
2. Stats overlay shows 60fps with 20-30 instanced buildings + ground plane in both viewports
3. Resize from fullscreen to half-width window correctly adjusts both viewports
4. Resizing to very narrow or very wide does not crash or produce visual artifacts
5. `renderer.info.render.calls` stays under 20 for the test scene (instancing working)
6. Event bus `on/emit` works (tested via resize event propagation)
7. No memory leaks visible in DevTools during 30+ seconds of running

## Files Created/Modified

- `js/events.js` (create)
- `js/renderer.js` (modify — debounced resize)
- `js/scene.js` (modify — enhanced test scene)
- `js/main.js` (modify — validation logging, event bus integration)

## Estimated Complexity

Small — refinement and validation work, no new architectural concepts.

## Phase 1 Completion

After this plan, Phase 1 is complete. The project will have:
- A working split-screen 3D renderer at 60fps
- ES module architecture ready for Phase 2
- Game loop with fixed timestep
- Event bus for inter-system communication
- Object pool pattern ready for use
- Instanced rendering validated
- All RNDR-01 requirements satisfied
