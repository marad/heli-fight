# Plan: Split-Screen Viewports

**Phase**: 1 — Split-Screen Foundation
**Order**: 2 of 4
**Requirements**: RNDR-01 (core)
**Depends on**: Plan 1 (Renderer Foundation)

## Objective

Implement the dual-viewport split-screen rendering using Three.js scissor/viewport technique. Two independent cameras render the same scene side-by-side in a single `requestAnimationFrame` call.

## What This Delivers

- `js/scene.js` — Scene manager with shared scene and two PerspectiveCamera instances
- Split-screen rendering in `js/renderer.js` — left half = Camera 1, right half = Camera 2
- Each camera positioned at a different location/angle viewing the same test scene
- Visible divider between viewports (rendered via CSS or a narrow gap)
- Both viewports with correct aspect ratio (`(width/2) / height`)

## Implementation Details

### js/scene.js
- `createScene()` — returns `THREE.Scene` with:
  - Directional light (sun-like, single shadow-free light)
  - Ambient light (low intensity fill)
  - Fog (`THREE.Fog`) — establishes the depth cue pattern from Phase 1
  - Background color matching fog color (sky-like)
- `createCamera(aspect)` — returns a `PerspectiveCamera` with:
  - FOV: 70-75 (wider than typical to compensate for narrow half-screen)
  - Aspect: `(canvasWidth / 2) / canvasHeight`
  - Near: 0.1, Far: 2000
- Exports scene, camera1, camera2, and a `resizeCameras(width, height)` function

### js/renderer.js (modified)
- Add `renderSplitScreen(scene, camera1, camera2)` function:
  ```
  // Enable scissor test
  renderer.setScissorTest(true)
  
  // Left viewport — Camera 1
  renderer.setViewport(0, 0, halfWidth, fullHeight)
  renderer.setScissor(0, 0, halfWidth - dividerHalf, fullHeight)
  renderer.render(scene, camera1)
  
  // Right viewport — Camera 2
  renderer.setViewport(halfWidth, 0, halfWidth, fullHeight)
  renderer.setScissor(halfWidth + dividerHalf, 0, halfWidth - dividerHalf, fullHeight)
  renderer.render(scene, camera2)
  ```
- The 2-4px gap between scissor regions creates a natural dark divider

### Test scene content
- Place several colored primitive objects (cubes, spheres, cones) at different positions
- Camera 1: positioned left-front of the scene, looking at center
- Camera 2: positioned right-back of the scene, looking at center
- This proves cameras are independent and both render the shared scene

### js/main.js (modified)
- Replace single-camera render with `renderSplitScreen()` call
- Update resize handler to call `resizeCameras()`
- Add simple camera orbit/animation so viewports are visibly different and moving

## Verification

1. Opening `index.html` shows two side-by-side 3D viewports with a visible divider between them
2. Each viewport shows the same scene from a clearly different camera angle
3. Objects visible in one viewport that are behind the camera in the other viewport confirm independent cameras
4. Resizing the browser window correctly adjusts both viewports proportionally
5. No visual artifacts at the viewport boundary (no bleeding, no overlap)

## Files Created/Modified

- `js/scene.js` (create)
- `js/renderer.js` (modify — add split-screen rendering)
- `js/main.js` (modify — use split-screen)

## Estimated Complexity

Small-Medium — core technique is well-documented, but aspect ratio and scissor math need care.
