# Research Summary: Heli-Fight

## Recommended Stack
- **Three.js r183** via CDN with ES module import maps — no bundler, no framework
- **Vanilla JavaScript (ES Modules)** — split across multiple `.js` files, single `index.html` entry point
- **WebGLRenderer** (not WebGPU) — with `setScissor()`/`setViewport()` for split-screen
- **MeshLambertMaterial + FlatShading** — low-poly aesthetic, GPU-friendly
- **Custom sim-lite physics** — no physics library; ~100 lines of helicopter-specific aerodynamics
- **SimplexNoise** from Three.js addons for procedural terrain
- **HTML/CSS overlay** for HUD; Canvas 2D for radar/minimap
- **No shadows, no post-processing, no glTF loading** — all models procedural from primitives

## Table Stakes Features
- Responsive helicopter controls with inertia/momentum and gravity
- Terrain and building collision with consequences (crash = damage/death)
- Projectile weapons with visible tracers (minimum 2 types: MG + rockets)
- Health system with visual feedback (screen shake, HUD bar)
- Split-screen with clear viewport separation and per-player HUD
- Crosshair, health bar, ammo indicator, score display
- Simultaneous 2-player keyboard input without ghosting
- Death/respawn cycle, score-based win condition, restart without reload
- Stable 60fps with dual viewports

## Key Differentiators
- **Helicopter class selection** (2-3 classes: scout/fighter/gunship) — asymmetric matchups
- **Three-tier weapon system** (MG + rockets + bombs) — real tactical decisions
- **Ground targets as scoring alternative** — risk/reward: fly low to bomb vs. stay high for dogfights
- **Procedural terrain that affects gameplay** — ridges for cover, valleys for ambush, each match different
- **Destructible structures** — world as interactive element, not static backdrop
- **Radar/minimap** — transforms gameplay from random searching to tactical positioning
- **Camera shake, smoke trails, damage states** — "juice" effects that separate functional from fun

## Architecture Overview
- **Game loop** orchestrates: Input → Physics → Weapons → Collision → Scoring → HUD → Render
- **Simulation/render separation** — physics runs once per frame, rendering runs twice (one per viewport)
- **13 system components**: Game Loop, Input Manager, Physics System, Terrain System, Helicopter Model Generator, Weapons System, Collision System, Scene Manager, Renderer, HUD System, Effects System, Scoring System, Respawn System
- **Key data structures**: `HeliState` (position, velocity, rotation, HP, ammo, class), `Projectile` (position, velocity, type, owner, lifetime), `GameState` (helicopters, projectiles, scores, phase)
- **One scene, two cameras** — geometry uploaded to GPU once, drawn twice with different view matrices
- **Event bus** for cross-system communication (hit, kill, destroy events)

## Suggested Build Order
1. **Phase 1 — Foundation**: Renderer + scene + split-screen viewports (validate dual-viewport early)
2. **Phase 2 — World**: Procedural terrain + ground structures
3. **Phase 3 — Flight**: Helicopter model + input manager + physics + chase camera (core fun mechanic)
4. **Phase 4 — Combat**: Weapons (MG → rockets → bombs) + collision detection + visual effects
5. **Phase 5 — Game Systems**: Scoring + respawn + HUD (health, ammo, score, radar, crosshair)
6. **Phase 6 — Polish**: Helicopter class selection, game flow (menus, round timer), performance tuning

## Critical Risks
1. **Split-screen framerate** — dual render passes halve FPS; must use single renderer with scissor/viewport from day one, enforce polygon budget (50K tri), never develop single-camera first
2. **Helicopter physics feel** — sim-lite sweet spot is narrow; build a flight playground and iterate 2-3 sessions before combat; strong auto-stabilization dampening is the secret
3. **Keyboard ghosting** — hardware key rollover limits break 2-player simultaneous input; test exact key combos on 3+ keyboards before committing to control scheme
4. **GC stalls** — per-frame object allocation causes periodic stutters; pre-allocate all math objects and use object pools from the start (painful to retrofit)
5. **Draw call explosion** — projectiles and particles create hundreds of draw calls; use `InstancedMesh` for bullets/particles, cap active projectile count, budget <50 draw calls per viewport
6. **Unplayable procedural terrain** — unconstrained noise produces maps that are terrible for combat; define a gameplay envelope (min ceiling, min valley width, max slope) and validate with 100+ seeds

## Key Recommendations
- **Validate split-screen in Phase 1** — it's the highest-risk architectural element and must be the foundation, not bolted on
- **Design for object pooling from the start** — retrofitting allocation-free patterns is extremely painful; pre-allocate projectiles, particles, math objects at init
- **Iterate on flight feel before building combat** — helicopter controls are the core experience; if they don't feel good, nothing else matters
- **Implement a simple event bus early** (~30 lines) — prevents spaghetti coupling between hit detection, scoring, respawn, effects, and HUD systems
- **Profile with both viewports active from first prototype** — single-viewport performance is irrelevant; always develop under real split-screen conditions
- **Use fixed-timestep physics with accumulator pattern** — prevents frame-rate-dependent behavior across different hardware
- **Ground target scoring is the strategic differentiator** — make it significant enough that ignoring ground targets is a real cost; this creates the risk/reward dynamic that elevates the game above simple dogfighting
- **Keep the performance budget visible**: <100 draw calls/viewport, <50K triangles/viewport, <4ms JS frame time, <12ms total GPU time

---
*Synthesized: 2026-03-21*
