# AGENTS.md — Heli-Fight

## Project Overview

Local 2-player split-screen helicopter combat game. Vanilla JavaScript + Three.js (r183),
no build system, no bundler, no TypeScript. Single `index.html` loads `js/main.js` as an
ES module. Three.js is imported via browser-native import map from CDN.

## Build / Run / Test

**There is no build step, no test framework, and no linter configured.**

- **Run locally:** `npx serve .` (or `python3 -m http.server`), then open in browser.
- **No `package.json`** — no npm dependencies, no scripts, no CI.
- **Manual testing only:** Open in browser, press any key to dismiss controls overlay,
  select helicopter classes, and play. Press F3 for performance stats overlay.
  URL hash `#seed=42` forces a deterministic map seed for reproducible testing.

## Architecture

```
index.html       — Single HTML file (styles inline, import map, HUD DOM)
js/main.js       — Entry point, wires all systems together
js/constants.js  — All game constants (Object.freeze)
js/gamestate.js  — State machine: menu → playing → paused → post-match
js/gameloop.js   — Fixed-timestep accumulator (1/60s) + variable render
js/events.js     — Synchronous pub/sub event bus
js/input.js      — Polling-based dual-player keyboard input
js/random.js     — Seeded PRNG (Mulberry32)
js/scene.js      — Shared Scene + dual PerspectiveCameras
js/renderer.js   — WebGLRenderer with scissor/viewport split-screen
js/terrain.js    — Simplex noise heightmap + height lookup
js/buildings.js  — InstancedMesh building placement + destruction
js/helicopter.js — Procedural helicopter models + state + rotor animation
js/physics.js    — Flight physics (auto-hover, thrust, drag, movement)
js/camera.js     — Third-person chase cameras
js/collision.js  — Terrain/building/boundary collision + respawn
js/weapons.js    — MG + rockets with pre-allocated projectile pools
js/effects.js    — Explosions, smoke trails, damage flash (pooled particles)
js/hud.js        — HTML/CSS heads-up display per viewport
js/scoring.js    — Score tracking, match timer, win conditions
js/menu.js       — Pre-match helicopter class selection
js/postmatch.js  — Post-match statistics screen
js/utils.js      — Math helpers (lerp, clamp) + ObjectPool class
```

### Key Patterns

- **Game loop:** Fixed timestep (1/60s) for physics/logic, variable rate for rendering.
  `update(dt)` only runs in `'playing'` state. `render(alpha)` always runs.
- **Update order:** `updatePhysics → updateWeapons → updateProjectiles →
  checkProjectileHits → updateCollisions → updateCameras → updateScoring`
- **Event bus:** `emit()`/`on()` in `events.js` for inter-system communication.
- **State machine:** `gamestate.js` governs flow. All systems gate on `getState()`.
- **Seeded PRNG:** `random.js` (Mulberry32) drives all procedural generation.

## Code Style

### Formatting

- **2-space indentation** (spaces, not tabs)
- **Single quotes** for strings
- **Semicolons** required at end of statements
- **Trailing commas** in multi-line argument lists, arrays, and object literals
- **Max line length:** ~100 chars (soft limit, no linter enforcing)

### Naming Conventions

- `camelCase` for variables, functions, parameters
- `UPPER_SNAKE_CASE` for constants and constant object keys (e.g., `FLIGHT.MAX_ALTITUDE`)
- `PascalCase` for classes only (e.g., `ObjectPool`)
- File names are lowercase (e.g., `gamestate.js`, `postmatch.js`)
- Prefix scratch/temporary variables with underscore: `_forwardX`, `_desiredY`, `_dir`

### Imports

- ES module `import`/`export` exclusively (no CommonJS, no dynamic imports)
- Three.js imported from bare specifier `'three'` (resolved via import map in HTML)
- Local imports use relative paths with `.js` extension: `'./constants.js'`
- Group imports: Three.js first, then local modules
- Destructured imports preferred:
  ```js
  import { Vector3, Mesh, BoxGeometry } from 'three';
  import { FLIGHT, WEAPONS } from './constants.js';
  ```

### Functions

- **`function` keyword** for all exported and named functions (not arrow functions)
- **Arrow functions** only for inline callbacks (event handlers, `.map()`, `.filter()`)
- Always `export function name()` — never `export default` (no default exports)

### Documentation

- **JSDoc** on all exported functions: `@param`, `@returns` with types
- **Module-level docblock** at top of every file describing purpose and usage examples
- **Section headers** using comment banners: `// -- Section Name ----`

### Constants & Types

- All game-tuning values live in `constants.js`, wrapped in `Object.freeze()`
- Never hardcode magic numbers — extract to `constants.js`
- No TypeScript. Types via JSDoc: `/** @type {'menu' | 'playing' | 'paused'} */`

### Error Handling

- Minimal — no try/catch. Guard clauses: `if (!heli.alive) continue;`
- `console.warn()` for non-fatal issues. Idempotent ops (destroy is no-op if destroyed).

### Performance Conventions

- **Zero-allocation in hot paths:** Pre-allocate objects, reuse via pools
- **Scratch variables** at module scope for temporary math (prefixed with `_`)
- **Object pooling** for projectiles, particles, effects — toggle `mesh.visible`
- DOM updates throttled (stats: 500ms, minimap: 100ms)
- `InstancedMesh` for repeated geometry (buildings, debris)

### Three.js Conventions

- `MeshLambertMaterial` with `flatShading: true` for game objects (low-poly style)
- `MeshBasicMaterial` for self-illuminated objects (projectiles, fire particles)
- Camera rotation order: `'YXZ'` (yaw-pitch-roll)
- Always dispose geometry and materials when removing meshes from scene
- Single `WebGLRenderer` with scissor/viewport for split-screen

## Git Conventions

- **Conventional commits:** `type(scope): description`
- Types: `feat`, `fix`, `docs`, `chore`, `refactor`
- Scope is typically the plan number: `07-01`, `07-02`, or module name
- Examples:
  ```
  feat(07-01): rewrite physics.js with auto-hover flight model
  fix(07-03): improve aiming -- bigger projectiles, aligned crosshair
  docs(07): create flight controls redesign phase plan
  chore: cleanup v1.0 planning artifacts
  ```

## Tooling

- **Seeds** (`sd` CLI): Git-native issue tracking. Run `sd prime` at session start.
- **Mulch** (`mulch` CLI): Structured expertise management. Run `mulch prime` at session start.
- **Planning:** `.planning/` directory contains ROADMAP.md, STATE.md, and per-phase plans.

## Common Pitfalls

- No build step means syntax errors only surface at runtime in the browser console.
- `getInput()` returns a reused object — do not store references across frames.
- The menu keyboard handler needs a visibility guard (check `overlayEl.style.display`),
  not just a state check, because state may be `'menu'` while the controls overlay is showing.
- Match restart disposes terrain/building meshes but reuses pooled objects (projectiles,
  effects) — call `resetProjectiles()`/`resetEffects()`, not dispose.
- Gravity and hover thrust are both mass-scaled so they cancel for all helicopter classes.
  Additional thrust forces are NOT mass-scaled (lighter helis more responsive).
