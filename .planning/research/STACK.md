# Stack Research: Heli-Fight

## Recommended Stack

### Core

- **Three.js r183** (v0.183.2) — The only serious choice for browser-based 3D without a bundler. Mature WebGL2 renderer, extensive documentation, huge ecosystem. Load via CDN with ES module import map. Use `WebGLRenderer` (not `WebGPURenderer` — WebGPU has limited browser support in 2026 and no benefit for this scope).
  ```html
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.183.2/examples/jsm/"
    }
  }
  </script>
  ```

- **Vanilla JavaScript (ES Modules)** — No TypeScript, no bundler, no framework. Use `<script type="module">` with import map. Split code into multiple `.js` files imported as modules. This keeps the project constraint-compliant while still having clean code organization.

- **Single HTML entry point** (`index.html`) — Loads Three.js from CDN, imports game modules from local files. Can be opened directly via `file://` or a simple static server.

### Rendering

- **WebGLRenderer** with `antialias: false` — Antialiasing is expensive with dual viewports. Use `setScissor()` / `setViewport()` for split-screen rendering (two PerspectiveCamera instances, one scene, rendered twice per frame). This is the proven Three.js split-screen pattern.

- **MeshLambertMaterial / MeshPhongMaterial** — For low-poly aesthetic. Lambert is cheapest (one directional light + ambient is sufficient). Avoid MeshStandardMaterial/PBR — unnecessary GPU cost for flat-shaded low-poly.

- **FlatShading: true** — Essential for the low-poly look. Applied per-material. Combined with Lambert lighting, this is very GPU-friendly.

- **Fog (THREE.Fog or THREE.FogExp2)** — Free depth cue that also hides terrain LOD pop-in and limits draw distance. Critical performance tool for dual viewports.

### Physics

- **Custom sim-lite physics (no library)** — This is the right call for helicopter flight. Reasons:
  - Helicopter flight is specialized — general physics engines (Cannon.js, Rapier, Ammo.js) model rigid body dynamics, not helicopter aerodynamics
  - "Sim-lite" means: apply pitch/roll/yaw rotations to the helicopter, derive velocity from orientation + collective, add gravity, add drag. ~100 lines of code
  - Collision detection for terrain: raycast downward using `THREE.Raycaster` against terrain mesh. Cheap and sufficient for altitude/ground collision
  - Helicopter-to-helicopter and projectile collisions: bounding sphere checks (`THREE.Sphere` / distance checks). Low-poly models are well-approximated by spheres
  - No need for a physics simulation step — integrate velocity manually in the game loop with `deltaTime`

- **Key physics values to tune**:
  - Gravity: constant downward force (~9.8 scaled to game units)
  - Collective (lift): counteracts gravity, controlled by player
  - Pitch/Roll: tilts helicopter, which redirects thrust vector (this creates forward/lateral movement)
  - Drag: velocity damping to prevent infinite acceleration
  - Inertia: smooth rotational changes (lerp toward target rotation)

### Terrain Generation

- **THREE.PlaneGeometry + vertex displacement** — Create a subdivided plane, displace Y vertices using noise. This is the standard approach for procedural terrain in Three.js.

- **SimplexNoise from Three.js addons** (`three/addons/math/SimplexNoise.js`) — Ships with Three.js, no extra dependency. Use multi-octave fractal noise (layer 3-4 octaves of SimplexNoise at different frequencies/amplitudes) for natural-looking mountains and valleys.

- **Terrain chunking** — Not needed for v1. A single large PlaneGeometry (256x256 or 512x512 segments) with fog hiding the edges is sufficient for an arena-style combat map. Keep it simple.

- **Building placement** — Scatter simple BoxGeometry/grouped primitives on flat areas of the terrain. Use the noise value to determine placement (buildings where terrain is flat, no buildings on steep slopes).

### Input

- **KeyboardEvent API (native)** — `keydown`/`keyup` events tracking a `Set` or `Map` of pressed keys. This handles simultaneous key detection for two players on one keyboard. No library needed.

- **Key ghosting mitigation** — Choose key bindings that work well on standard keyboards. WASD + QE/RF for player 1, Arrow keys + numpad or IJKL + UO/PL for player 2. Test on actual keyboards for ghosting conflicts.

### Game Loop

- **requestAnimationFrame with THREE.Clock** — Standard pattern. Use `clock.getDelta()` for delta-time based updates. Cap delta to prevent physics explosions on tab-switch (`Math.min(delta, 0.05)`).

### HUD / UI

- **HTML/CSS overlay** — Use absolutely positioned HTML elements over the WebGL canvas for HUD (health bars, ammo counters, score, altitude). This is far easier to style and update than in-canvas rendering, and has zero GPU cost.

- **Canvas 2D for radar/minimap** — Use a separate small `<canvas>` element with 2D context for the radar display. Draw dots for enemies, terrain outline, etc. Lightweight and independent of Three.js.

### Audio (future)

- **Web Audio API (native)** — No library needed for v1 audio. Use `AudioContext` + `AudioBuffer` for sound effects (gunfire, explosions, rotor sound). Three.js has built-in `THREE.Audio` and `THREE.PositionalAudio` wrappers that integrate with the scene graph for 3D spatial audio.

- **Howler.js v2.2** — Consider only if Web Audio API management becomes complex (multiple sounds, cross-browser issues). For v1, native API is sufficient.

### Collision Detection

- **THREE.Raycaster** — For projectile-to-terrain and helicopter-to-terrain collisions. Cast rays downward from helicopters for ground detection, forward for obstacle detection.

- **Bounding sphere distance checks** — For helicopter-vs-helicopter and projectile-vs-helicopter. Simple `position.distanceTo()` comparisons. Extremely fast, perfectly adequate for low-poly models.

- **THREE.Box3 (AABB)** — For building collisions. Wrap each building in a Box3, check intersection with helicopter bounding sphere. Simple and fast.

### Particle Effects

- **THREE.Points / THREE.BufferGeometry** — For explosions, bullet trails, smoke. Manage a particle pool with custom attributes (position, velocity, life, color) updated each frame. This is GPU-friendly and handles hundreds of particles easily.

- **THREE.Sprite** — For simple billboard effects (muzzle flash, hit markers). Cheaper than geometry-based particles for single-instance effects.

## What NOT to Use

- **WebGPURenderer** — Limited browser support (Chrome-only stable, Firefox experimental). WebGLRenderer handles everything this project needs. WebGPU adds complexity with zero benefit for low-poly rendering.

- **TypeScript** — Project constraint requires pure JavaScript. TypeScript would also require a build step, violating the "no bundler" constraint.

- **React / Vue / Svelte / any framework** — Massive overhead for zero benefit. This is a game, not a web app. Raw DOM manipulation for HUD elements is trivial.

- **Webpack / Vite / Rollup / any bundler** — Project constraint. ES module import maps + CDN provide everything needed. A local dev server (e.g., `python -m http.server`) handles CORS for local module imports.

- **Cannon.js / Ammo.js / Rapier** — General-purpose physics engines are overkill. They add 100-500KB of payload, don't model helicopter aerodynamics out of the box, and the "sim-lite" physics needed here are ~100 lines of custom code. The integration overhead exceeds the implementation effort.

- **cannon-es** — Fork of Cannon.js. Same reasoning — unnecessary for this project.

- **dat.GUI / lil-gui** — Tempting for debug controls, but adds a dependency. Use simple HTML inputs during development, remove for production.

- **GSAP / Tween.js** — No animation library needed. All movement is physics-driven. Simple `lerp()` and `Math.sin()` handle any easing needs.

- **Post-processing (EffectComposer)** — Doubles render cost (already 2x from split-screen). Bloom, SSAO, etc. are luxuries this project cannot afford at 60fps with dual viewports.

- **Shadow maps** — Expensive with two viewports. Use simple blob shadows (dark circle projected under helicopters) or skip shadows entirely. The low-poly aesthetic doesn't demand realistic shadows.

- **glTF model loading** — All models should be procedurally generated in code using Three.js primitives (BoxGeometry, CylinderGeometry, SphereGeometry, etc.). This eliminates asset loading, reduces total file size, and fits the low-poly aesthetic perfectly.

- **Octree (from Three.js addons)** — Overkill for the object count in this game. With ~2 helicopters, ~50 projectiles, and ~20 buildings, brute-force distance checks are faster than octree overhead.

## Confidence Levels

- **Three.js r183 via CDN import map**: HIGH — Industry standard, project requirement, well-tested pattern for bundler-free projects
- **WebGLRenderer (not WebGPU)**: HIGH — Broad compatibility, sufficient performance, simpler API
- **Custom sim-lite physics**: HIGH — Helicopter flight doesn't map to general rigid body physics; custom code is simpler and more tunable
- **SimplexNoise from Three.js addons for terrain**: HIGH — Built-in, no extra dependency, well-documented pattern
- **PlaneGeometry + vertex displacement for terrain**: HIGH — Standard Three.js terrain technique, used in countless examples
- **HTML/CSS overlay for HUD**: HIGH — Standard game-in-browser pattern, zero GPU cost, easy to iterate
- **MeshLambertMaterial with FlatShading**: HIGH — Perfect match for low-poly aesthetic + performance requirements
- **Bounding sphere/AABB collisions (no physics engine)**: HIGH — Sufficient for game scope, vastly simpler than physics engine integration
- **No post-processing**: HIGH — Cannot afford the render cost with dual viewports at 60fps target
- **No shadow maps**: MEDIUM — Could potentially use a single low-res directional shadow map if performance allows, but start without
- **Canvas 2D for radar**: MEDIUM — Could also use HTML/CSS with transforms, but Canvas gives more drawing flexibility
- **Web Audio API for future audio**: MEDIUM — Depends on complexity of audio needs; may want Howler.js if spatial audio becomes complex

## Performance Budget

With dual viewports, every draw call and shader invocation happens **twice per frame**. Target budget per viewport at 60fps:

| Resource | Budget | Notes |
|----------|--------|-------|
| Draw calls | < 100 per viewport | Use merged geometries where possible |
| Triangles | < 50K per viewport | Low-poly aesthetic naturally keeps this low |
| Texture memory | < 32MB total | Procedural materials, no large textures |
| JavaScript frame time | < 4ms | Physics + input + game logic (shared, not per viewport) |
| GPU frame time | < 12ms total | ~6ms per viewport render |

## File Structure (Recommended)

```
index.html              — Entry point, import map, canvas setup
js/
  main.js              — Game initialization, render loop
  game.js              — Game state, scoring, round management
  helicopter.js        — Helicopter class (model, physics, controls)
  terrain.js           — Procedural terrain generation
  weapons.js           — Projectile systems (bullets, rockets, bombs)
  hud.js               — HUD overlay management
  input.js             — Keyboard input manager
  particles.js         — Particle effects system
  buildings.js         — Procedural building generation
  utils.js             — Shared utilities (lerp, clamp, etc.)
  constants.js         — Game constants (speeds, damages, etc.)
```

## Version Notes

- Research date: 2026-03-21
- Three.js latest: r183 (v0.183.2), released March 2026
- CDN: jsDelivr (npm mirror, reliable, supports import maps)
- Browser targets: Chrome 120+, Firefox 120+, Edge 120+ (all support import maps + WebGL2)
- All Three.js addons referenced are bundled with Three.js (no separate packages)
