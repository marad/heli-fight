# Plan: Renderer Foundation

**Phase**: 1 — Split-Screen Foundation
**Order**: 1 of 4
**Requirements**: RNDR-01 (partial)

## Objective

Set up the HTML entry point, Three.js via CDN import map, canvas element, and the core WebGLRenderer instance. Establish the ES module file structure that all future code will build on.

## What This Delivers

- `index.html` with import map pointing to Three.js r183 on jsDelivr
- Full-screen canvas element with proper styling (no scrollbars, no margins)
- `js/main.js` as the module entry point
- `js/renderer.js` wrapping `THREE.WebGLRenderer` creation and configuration
- `js/constants.js` for shared game constants
- `js/utils.js` for shared utility functions (lerp, clamp, object pool base)
- A single-viewport render of a test scene confirming Three.js works

## Implementation Details

### index.html
- DOCTYPE, viewport meta, full-screen CSS (margin:0, overflow:hidden, canvas 100vw/100vh)
- Import map for `three` and `three/addons/`
- `<canvas id="game-canvas">` element
- `<script type="module" src="js/main.js">`

### js/constants.js
- Game constants object: colors, performance budgets, viewport config
- Export as frozen object to prevent accidental mutation

### js/utils.js
- `lerp(a, b, t)`, `clamp(v, min, max)`, `degToRad(d)`, `radToDeg(r)`
- Simple `ObjectPool` class for future use (pre-allocate, get, release pattern)
- Reusable `Vector3` scratch objects for zero-allocation math in game loop

### js/renderer.js
- `createRenderer(canvas)` — creates `WebGLRenderer` with:
  - `antialias: false` (performance with dual viewports)
  - `powerPreference: 'high-performance'`
  - `stencil: false` (not needed)
  - Pixel ratio capped at 2 (`Math.min(window.devicePixelRatio, 2)`)
- Exports renderer instance and a `resize(width, height)` function

### js/main.js
- Import Three.js, import local modules
- Get canvas, create renderer
- Create a basic test scene (colored cube + directional light + ambient light)
- Create one PerspectiveCamera, render the test scene in a `requestAnimationFrame` loop
- Wire up `window.resize` to update renderer + camera

## Verification

1. Opening `index.html` in browser (via local server) shows a full-screen 3D scene with a colored cube
2. No console errors
3. Canvas fills the entire browser window with no scrollbars
4. Resizing the window adjusts the viewport correctly
5. `renderer.info.render.calls` and `.triangles` are accessible in console

## Files Created/Modified

- `index.html` (create)
- `js/main.js` (create)
- `js/renderer.js` (create)
- `js/constants.js` (create)
- `js/utils.js` (create)

## Estimated Complexity

Small — boilerplate setup, well-documented Three.js patterns.
