# Pitfalls Research: Heli-Fight

## Critical Pitfalls

### 1. Split-Screen Rendering Kills Framerate
- **Risk**: Two viewports means two full render passes per frame. Naive implementation (two separate scenes, two renderers) will halve your FPS immediately. On mid-range GPUs this drops you from 60fps to 30fps or worse, violating the core constraint.
- **Warning signs**: FPS dips below 45 as soon as second viewport is enabled. GPU usage spikes to 100% during camera rotation. Frame times exceed 16ms consistently in profiling.
- **Prevention**: Use a single `WebGLRenderer` with `setScissor()` and `setViewport()` to render two views of the same scene — never two renderers. Share geometry, materials, and textures between viewports. Budget a strict polygon cap (e.g., 50k triangles total scene) and enforce it from day one. Profile with both viewports active from the very first prototype — never develop with one camera and "add split-screen later."
- **Phase**: Phase 1 (core rendering setup). This must be the foundation, not bolted on.

### 2. Helicopter Physics Feels Wrong or Uncontrollable
- **Risk**: Helicopter flight physics is notoriously hard to make feel good. Too realistic = unplayable (real helicopters are inherently unstable). Too arcade = boring, no sense of weight. The "sim-lite" sweet spot is extremely narrow and hard to find without iteration. Most projects either ship with frustrating controls or give up and make it feel like a spaceship.
- **Warning signs**: Playtesters overshoot targets consistently. Hovering feels impossible or trivially easy. Helicopter doesn't feel different from a plane or a drone. Turning feels laggy or twitchy with no middle ground. Players crash into terrain within seconds of spawning.
- **Prevention**: Start with a simple force-based model: gravity + collective (up force) + cyclic (tilt-based lateral force) + drag. Add a strong auto-stabilization bias that dampens roll/pitch toward neutral — this is the secret to "sim-lite." Tune inertia/damping as separate parameters from force magnitudes. Build a physics playground (single helicopter, no combat) and iterate on feel for 2-3 sessions before adding any weapons. Expose tuning parameters as runtime-adjustable constants. Study Battlefield-style helicopter feel, not DCS.
- **Phase**: Phase 1-2 (must be playable before any combat is added).

### 3. Keyboard Ghosting Breaks Simultaneous Play
- **Risk**: Standard keyboards have hardware limitations on simultaneous key detection (N-key rollover). Two players pressing 4-6 keys each simultaneously will hit ghosting — some keypresses simply won't register. This makes the game unplayable at the worst possible moment (during combat). Common WASD+Arrow combos like `W+A+Space` + `Up+Left+Enter` may ghost on many keyboards.
- **Warning signs**: Certain key combinations silently fail. One player's actions stop registering when the other player is pressing many keys. Bug reports of "controls randomly stop working."
- **Prevention**: Choose key bindings deliberately — test the exact simultaneous combinations on 3+ different keyboards. Avoid key clusters that share matrix columns (varies by keyboard, but generally: spread bindings across the keyboard). Use `keydown`/`keyup` event tracking (not polling) with a key-state map. Document minimum keyboard requirements. Consider offering rebindable keys or alternative layouts. Fire/weapon keys are the most critical — ensure they never ghost with movement.
- **Phase**: Phase 1 (input system design). Must validate key combos before committing to control scheme.

### 4. Procedural Terrain Generates Unplayable Maps
- **Risk**: Procedural terrain with no constraints produces maps that are terrible for helicopter combat — mountains too tall (no room to maneuver), valleys too narrow (instant crashes), terrain too flat (boring), or buildings placed in impossible locations. Players blame "bad controls" when the real problem is bad terrain.
- **Warning signs**: Helicopters spawn inside terrain. Large areas of map are functionally unusable. No open areas for dogfighting. Terrain looks good in screenshots but plays terribly. Collision deaths outnumber combat deaths.
- **Prevention**: Define a "gameplay envelope" — minimum ceiling height, minimum valley width, maximum slope gradient for building placement. Generate terrain with noise functions but clamp/sculpt to stay within the envelope. Create a flat "arena" zone guaranteed to exist in every map for reliable combat space. Test terrain generation with 100+ seeds before shipping. Validate spawn points are above terrain with clearance. Consider hybrid approach: procedural base terrain + hand-tuned rules for playability.
- **Phase**: Phase 2-3 (after flight physics work, terrain needs playtesting with actual helicopters).

### 5. GC Stalls Cause Frame Hitches
- **Risk**: JavaScript's garbage collector pauses the main thread. In a game allocating objects every frame (vectors, matrices, raycasts, particle positions), GC pauses cause visible stutters every few seconds — even if average FPS is 60. This is the #1 performance issue in JS games that "should" run smoothly but don't.
- **Warning signs**: FPS counter shows 60 but gameplay feels choppy. Periodic micro-freezes every 2-5 seconds. Chrome DevTools shows sawtooth memory pattern with GC pauses > 5ms. Frame time histogram has a long tail.
- **Prevention**: Pre-allocate and reuse all math objects (`Vector3`, `Matrix4`, `Quaternion`, `Euler`). Use object pools for bullets, particles, and explosions — never `new` during gameplay. Avoid array methods that allocate (`map`, `filter`, `slice`) in the game loop — use `for` loops. Cache raycaster objects. Pre-allocate typed arrays for particle systems. Profile with Chrome Performance tab specifically looking for GC events from day one.
- **Phase**: Phase 1 (architecture). Object pooling must be designed in, not retrofitted. Retrofitting object pools into existing code is extremely painful.

### 6. Draw Calls Explode With Projectiles and Particles
- **Risk**: Each bullet, rocket trail, explosion particle, and ground target is a separate draw call. Two players firing machine guns + rockets + explosions easily creates 200+ draw calls per viewport (400+ total), which tanks the GPU. This is the most common Three.js performance wall.
- **Warning signs**: FPS drops during combat but is fine when flying around. `renderer.info.render.calls` exceeds 100 per viewport. Adding more visual effects causes disproportionate slowdown.
- **Prevention**: Use `InstancedMesh` for bullets and particles — one draw call for all bullets regardless of count. Use `BufferGeometry` with merged meshes for static terrain features. Limit active projectile count (e.g., max 50 bullets, 4 rockets per player). Implement frustum culling (Three.js does this automatically, but verify it's working). Use `Points` / `InstancedBufferGeometry` for particle effects, not individual meshes. Budget: aim for < 50 draw calls per viewport.
- **Phase**: Phase 1-2 (projectile system architecture). Must design instanced rendering from the start.

---

## Medium Pitfalls

### 7. Collision Detection Is Inaccurate or Expensive
- **Risk**: Precise mesh-to-mesh collision for fast-moving projectiles against terrain is too expensive. But simple bounding-box checks miss narrow objects and allow bullets to pass through terrain. Fast projectiles "tunnel" through thin geometry entirely.
- **Prevention**: Use raycasting for projectiles (cast a ray from previous position to current position each frame — this prevents tunneling). Use bounding spheres for helicopter-to-terrain collision (cheap and good enough for low-poly). Implement a spatial grid or octree for ground targets to avoid O(n^2) checks. Keep collision geometry simpler than visual geometry — use a lower-resolution heightmap for terrain collisions.

### 8. Camera System Creates Motion Sickness or Disorientation
- **Risk**: Third-person helicopter cameras that rigidly follow the helicopter make pitch/roll changes nauseating. Cameras that lag too much make aiming impossible. Split-screen cameras that show the other player's helicopter at screen edge cause confusion about which viewport is which.
- **Prevention**: Use a spring-follow camera with configurable damping — camera loosely follows helicopter position/rotation with interpolation. Lock camera yaw to helicopter heading but soften pitch/roll following. Add clear visual differentiation between left and right viewports (colored HUD borders, different minimap positions). Test camera feel as early as flight physics — they are deeply coupled.

### 9. HUD Rendering Competes With 3D Performance
- **Risk**: Rendering HUD elements (health bars, ammo counters, radar, crosshairs) as Three.js objects in the 3D scene adds draw calls and complexity. Using HTML/CSS overlays causes layout thrashing and compositing overhead. Either approach can cost 2-5ms per frame if done wrong.
- **Prevention**: Use a second `Scene` with an `OrthographicCamera` rendered on top (with `autoClear: false`) for HUD elements. This keeps HUD in WebGL (no HTML overhead) but separates it from 3D scene complexity. Alternatively, use a 2D canvas overlay composited by the browser — simpler but slightly less performant. Do NOT use HTML DOM elements positioned over the WebGL canvas for frequently-updating elements like ammo counts.

### 10. Game Loop Timing Is Frame-Rate Dependent
- **Risk**: Using fixed physics steps tied to `requestAnimationFrame` means physics behaves differently at 30fps vs 60fps. Helicopters fly faster on high-refresh monitors. Bullets travel different distances per frame. This is subtle and devastating — the game "works" in development but physics breaks on different hardware.
- **Prevention**: Implement a fixed-timestep physics loop with accumulator pattern: accumulate real elapsed time, step physics in fixed increments (e.g., 1/120s), interpolate rendering between states. Use `performance.now()` for timing, not frame count. Test by artificially throttling to 30fps and verifying identical behavior.

### 11. Low-Poly Models Look Bad at Close Range
- **Risk**: Low-poly helicopter models that look charming at distance become ugly flat-shaded blobs up close — especially in split-screen where viewports are smaller. Hard edges and faceted surfaces look like bugs, not style.
- **Prevention**: Use `FlatShading` deliberately as an aesthetic choice with consistent polygon density. Add subtle outline/edge rendering (e.g., wireframe overlay or edge detection post-process) to reinforce the low-poly look as intentional. Use vertex colors or simple gradients instead of flat single-color faces. Study games like Totally Accurate Battle Simulator or Superflight for effective low-poly style.

### 12. Weapon Balance Makes One Strategy Dominant
- **Risk**: Machine gun + circle-strafe becomes the only viable tactic. Rockets are either useless (too slow, easy to dodge) or overpowered (one-hit kill, no counterplay). Bombs against ground targets are either trivially easy or impossibly hard. Helicopter class choice becomes "always pick fast."
- **Prevention**: Design weapons with distinct roles: machine gun (close range, sustained), rockets (mid range, burst), bombs (ground targets only). Use damage falloff, reload times, and ammo limits as balancing levers. Make ground target scoring significant enough that ignoring them is a real strategic cost. Playtest with forced class/weapon restrictions to isolate balance issues.

### 13. Procedural Geometry Creates Visible Seams and Artifacts
- **Risk**: Terrain chunks generated independently show visible seams at boundaries. Heightmap-based terrain has stretched textures on steep slopes. Buildings floating above or sinking into terrain at placement points.
- **Prevention**: Generate terrain as one continuous heightmap, not independent chunks (at this scale, chunking isn't needed). Use triplanar mapping or vertex colors instead of UV-mapped textures to avoid stretching. Snap building placement to terrain height and verify with a downward raycast. Add a small foundation/rubble mesh at building bases to hide minor floating.

### 14. Event System Becomes Spaghetti
- **Risk**: Without a clear architecture, game events (hit detection, scoring, respawn, explosions) become a web of direct function calls between systems. Adding features breaks existing ones. "Helicopter hit" needs to update HP, trigger particles, play screen shake, update HUD, check for kill, update score — and the code becomes unmaintainable.
- **Prevention**: Implement a simple pub/sub event bus early. Systems publish events (`helicopter-hit`, `helicopter-destroyed`, `ground-target-destroyed`) and other systems subscribe. Keep the event bus simple — no async, no priority, just synchronous dispatch. This is ~30 lines of code but saves hours of debugging.

---

## Low Pitfalls

### 15. Respawn System Creates Spawn-Killing
- **Risk**: Fixed spawn points let the surviving player camp the respawn location. Random spawn points may place helicopters inside terrain or directly in front of the enemy.
- **Prevention**: Spawn with brief invulnerability (2-3 seconds with visual indicator). Choose spawn point furthest from the enemy player. Validate spawn point is above terrain with clearance. Spawn at altitude (not ground level) to give time to orient.

### 16. Minimap/Radar Is Useless or Overpowered
- **Risk**: A minimap showing exact enemy position removes the skill of visual tracking. No minimap means players lose each other in 3D space and spend minutes searching.
- **Prevention**: Show enemy direction on radar but not exact distance. Or show enemy blip only intermittently. Or show only when enemy is firing (muzzle flash reveals position). Tune after playtesting — start with full radar and reduce information if it trivializes tracking.

### 17. Single HTML File Becomes Unmaintainable
- **Risk**: Constraint says "one file or few static files" but cramming everything into one file makes development painful past ~2000 lines. No module system means global namespace pollution, variable conflicts, and difficulty reasoning about code.
- **Prevention**: Use ES modules (`<script type="module">`) with separate `.js` files during development — this works in browsers natively with no bundler. Keep the "ship as few files" constraint for distribution, not development. Organize into clear modules: `physics.js`, `renderer.js`, `input.js`, `weapons.js`, `terrain.js`, `hud.js`, `game.js`.

### 18. Three.js Version/CDN Dependency Breaks
- **Risk**: Loading Three.js from a CDN means the game breaks if the CDN goes down, or if the version URL changes. Different Three.js versions have breaking API changes (especially r125+ migration to ES modules).
- **Prevention**: Pin a specific Three.js version. Use ES module import maps or a specific versioned CDN URL (e.g., `https://cdn.jsdelivr.net/npm/three@0.160.0/`). Test with that exact version. Consider vendoring the Three.js file locally for offline play.

### 19. No Visual Feedback for Hits and Damage
- **Risk**: Players can't tell if their shots are landing. No damage indicators means combat feels random and unsatisfying. This is a "feel" problem that tanks perceived quality even if mechanics are solid.
- **Prevention**: Add hit markers on the crosshair (flash when shot lands). Show damage numbers or directional damage indicators. Flash the damaged helicopter's model. Add screen shake on both hit and being-hit. Subtle camera punch on firing. These small effects are cheap to implement and dramatically improve game feel.

### 20. Altitude and Spatial Awareness Is Hard in 3D
- **Risk**: Without strong visual cues, players can't judge their altitude, distance to terrain, or relative position to the enemy. 3D spatial awareness through a 2D screen is inherently difficult — doubly so in a small split-screen viewport.
- **Prevention**: Add an altimeter to the HUD. Draw a ground shadow directly below each helicopter (projects downward, scales with altitude). Add distance markers or a line to target. Use fog/atmosphere to give depth cues. Color-code terrain by altitude. Add a horizon line reference in the HUD.

---

*Researched 2026-03-21. Sources: Three.js performance guides, browser game development post-mortems, helicopter sim design discussions, split-screen WebGL implementations.*
