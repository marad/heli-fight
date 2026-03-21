# Plan: Game Loop and Timing

**Phase**: 1 — Split-Screen Foundation
**Order**: 3 of 4
**Requirements**: RNDR-01 (stability)
**Depends on**: Plan 2 (Split-Screen Viewports)

## Objective

Establish a robust game loop with proper delta-time handling, fixed-timestep physics preparation, and frame time measurement. This loop architecture must serve all future phases without modification.

## What This Delivers

- `js/gameloop.js` — Standalone game loop module with fixed-timestep accumulator pattern
- Delta time clamping to prevent physics explosions on tab-switch
- Frame time measurement via `performance.now()` for profiling
- FPS counter / stats overlay displayed on screen
- Clean separation of update (logic) and render (display) steps

## Implementation Details

### js/gameloop.js
- Game loop architecture:
  ```
  const FIXED_DT = 1 / 60        // 60Hz physics step
  const MAX_DT = 0.1              // 100ms cap — prevents spiral of death
  let accumulator = 0
  let lastTime = 0
  
  function loop(currentTime) {
    requestAnimationFrame(loop)
    
    let dt = (currentTime - lastTime) / 1000
    lastTime = currentTime
    dt = Math.min(dt, MAX_DT)     // Clamp for tab-switch
    
    accumulator += dt
    while (accumulator >= FIXED_DT) {
      update(FIXED_DT)            // Fixed-step game logic
      accumulator -= FIXED_DT
    }
    
    const alpha = accumulator / FIXED_DT  // Interpolation factor
    render(alpha)                  // Render with interpolation
  }
  ```
- Export `startLoop(updateFn, renderFn)` — takes update and render callbacks
- Export `getFrameStats()` — returns { fps, frameTimeMs, updateTimeMs, renderTimeMs }

### FPS Stats Overlay
- Simple HTML element (positioned top-center, between viewports)
- Updates every 500ms (not every frame — DOM updates are expensive)
- Shows: FPS, frame time (ms), draw calls, triangles
- Togglable with a key press (e.g., F3) — hidden by default for clean look
- Reads `renderer.info.render.calls` and `renderer.info.render.triangles`

### js/main.js (modified)
- Replace raw `requestAnimationFrame` with `startLoop()`
- Move scene object animation into the `update` callback
- Move `renderSplitScreen()` into the `render` callback
- Add animated objects in the test scene to verify smooth motion:
  - Rotating cubes
  - Orbiting sphere
  - Something that confirms consistent speed regardless of frame rate

## Verification

1. FPS counter shows stable 60fps (or display refresh rate) with both viewports active
2. Objects animate at consistent speed regardless of monitor refresh rate
3. Switching to another tab for 5+ seconds, then returning, does not cause objects to jump wildly (dt clamping works)
4. Frame time stays under 16.67ms consistently
5. Stats overlay shows draw calls < 20 for the test scene (baseline sanity)
6. Stats overlay can be toggled on/off

## Files Created/Modified

- `js/gameloop.js` (create)
- `js/main.js` (modify — use game loop)
- `index.html` (modify — add stats overlay HTML element)

## Estimated Complexity

Small — standard game loop pattern, but the fixed-timestep accumulator needs careful implementation.
