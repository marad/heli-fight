# Plan: Seed System & Phase Validation

**Phase**: 2 — Procedural World
**Order**: 4 of 4
**Requirements**: RNDR-04, RNDR-05, RNDR-06 (validation of all Phase 2 requirements)
**Depends on**: Plans 1-3 (terrain, buildings, destruction must all be working)

## Objective

Implement a seeded random number generator so every page refresh produces a unique map, with optional URL-based seed sharing. Clean up scene integration, verify all Phase 2 success criteria, and ensure performance targets are met.

## What This Delivers

- Seeded PRNG used consistently by terrain and building generation
- New seed on every page refresh (via `Math.random()` or `Date.now()`)
- URL hash seed override (`#seed=12345` → deterministic map)
- Seed displayed in stats overlay (for shareability)
- Scene.js fully cleaned of Phase 1 test geometry
- Camera positions adjusted for terrain scale (500x500 world vs old 200x200 ground)
- All Phase 2 success criteria validated
- Updated scene animation (cameras orbit terrain meaningfully until Phase 3 adds helicopters)

## Implementation Details

### Seeded PRNG

- Create a `js/random.js` module (or add to `utils.js`) with:
  ```js
  // Mulberry32 — fast, good distribution, 32-bit seed
  function createRNG(seed) {
    return function() {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  ```
- Export `initSeed(seed?)` — initializes global RNG, returns the seed used
- Export `random()` — returns next random number (0-1) from seeded sequence
- Export `randomRange(min, max)`, `randomInt(min, max)` helpers

### Seed Resolution

- On init:
  1. Check `window.location.hash` for `#seed=<number>`
  2. If present, use that seed
  3. If absent, generate from `Math.floor(Math.random() * 2147483647)`
- Pass resolved seed to `initSeed()`
- Both terrain and building generators must use the seeded `random()` instead of `Math.random()`

### Seed Display

- Show current seed in the stats overlay (when visible via F3)
- Format: `seed: 1234567`
- Allows players to share seeds by reading from overlay and adding `#seed=1234567` to URL

### Scene Integration Cleanup

- Remove ALL Phase 1 test geometry from `scene.js`:
  - Flat ground plane (replaced by terrain)
  - 25 instanced test buildings (replaced by building system)
  - Cone landmark, cylinder landmark
  - Orbiting spheres
  - `seededRandom()` function (replaced by proper PRNG in random.js)
- Keep: scene, fog, lights, cameras, `resizeCameras()`
- `scene.js` becomes a thin scene owner that other modules add meshes to

### Camera Adjustments

- Update camera positions for 500x500 world scale:
  - Camera 1: `(80, 50, 100)` looking at center
  - Camera 2: `(-80, 40, -90)` looking at center
- Update camera orbit in `updateScene()` to use larger radius (~120-150 units) and appropriate height
- Fog far plane is 300 — cameras should stay within a meaningful distance of terrain features

### World Initialization Flow

Update `main.js` to orchestrate world generation:
```
1. initSeed()           — resolve and initialize seed
2. generateTerrain()    — create heightmap and mesh
3. generateBuildings()  — place buildings on terrain
4. Add meshes to scene
5. Start game loop
```

### Phase Validation

Run through all 5 success criteria:

1. **"A low-poly terrain with visible mountains, valleys, and flat areas renders in both viewports"**
   - Visual check: both viewports show height-varied terrain
   - Flat areas exist (building placement proves this)

2. **"Refreshing the page (or re-seeding) produces a visibly different terrain layout"**
   - Refresh page 3 times, terrain differs each time
   - Test with `#seed=42` and `#seed=99` — different terrains
   - Test with `#seed=42` twice — identical terrain

3. **"Ground structures (buildings) are placed on the terrain surface at appropriate locations"**
   - Buildings visible in clusters on flat areas
   - No floating buildings, no buildings on steep slopes

4. **"Buildings have at least two visual states (intact and destroyed/rubble) that can be triggered"**
   - Press `B` to destroy buildings, visual state changes
   - Rubble/debris visible

5. **"60fps is maintained with terrain + structures rendered in both viewports"**
   - F3 shows consistent 60fps
   - `renderer.info.render.calls` and `.triangles` within budget

## Verification

1. Refreshing the page shows a different terrain each time
2. Adding `#seed=42` to URL produces the same terrain every time
3. Two different seed values produce visibly different maps
4. Stats overlay shows the current seed value (when F3 toggled on)
5. All Phase 1 test geometry is gone (no floating cubes, cones, or orbiting spheres)
6. Cameras orbit at appropriate scale for the 500x500 terrain
7. All 5 Phase 2 success criteria pass

## Files Created/Modified

- `js/random.js` (create — seeded PRNG)
- `js/scene.js` (modify — remove all test geometry, thin down to scene owner)
- `js/main.js` (modify — orchestrate world generation, seed init, display seed in stats)
- `js/terrain.js` (modify — use seeded random instead of Math.random)
- `js/buildings.js` (modify — use seeded random instead of Math.random)

## Estimated Complexity

Small — mostly wiring and cleanup. Seeded PRNG is ~20 lines. Scene cleanup is deletion.
