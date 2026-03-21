# Plan: Terrain Generation

**Phase**: 2 — Procedural World
**Order**: 1 of 4
**Requirements**: RNDR-04 (partial)

## Objective

Generate a procedural 3D terrain mesh using simplex noise with visible mountains, valleys, and flat areas. Provide a `getHeightAt(x, z)` lookup function for use by building placement (Plan 2) and future helicopter collision (Phase 3).

## What This Delivers

- `js/terrain.js` — terrain generation module with heightmap and mesh creation
- Simplex noise implementation (lightweight, no external dependency)
- 128x128 vertex grid covering 500x500 world units
- Height-based vertex coloring (green lowlands, brown hills, white peaks)
- `getHeightAt(x, z)` with bilinear interpolation for sub-grid queries
- Terrain mesh added to the existing scene, visible in both viewports
- New terrain constants in `constants.js`

## Implementation Details

### Simplex Noise

- Implement a minimal 2D simplex noise function (public domain reference implementations exist, ~100 lines)
- No external library — keep the zero-dependency constraint
- Must accept a seed parameter for deterministic output

### Heightmap Generation

- Grid: 128x128 vertices = 127x127 quads = ~32K triangles (within 50K per-viewport budget)
- World size: 500x500 units, centered at origin (-250 to +250 on X and Z)
- Multi-octave noise: 2-3 octaves with decreasing amplitude (lacunarity ~2.0, persistence ~0.5)
- Height range: 0 to ~60 units (mountains shouldn't exceed fog far plane of 300)
- Edge falloff: multiply height by a radial falloff near world edges so terrain descends to ~0 at boundaries
- Store raw heights in a `Float32Array(129 * 129)` for fast `getHeightAt()` lookup

### Terrain Mesh

- `PlaneGeometry(500, 500, 128, 128)` rotated to XZ plane
- Displace Y vertices from the heightmap
- Vertex colors: height-based gradient using `BufferAttribute`:
  - Low (0-10): green (`0x4a7c3f` — reuse `COLORS.GROUND`)
  - Mid (10-30): brown (`0x8B6914`)
  - High (30+): light gray/white (`0xd0d0d0`)
  - Interpolate smoothly between thresholds
- Material: `MeshLambertMaterial({ vertexColors: true, flatShading: true })` — consistent with Phase 1 patterns
- Single mesh, single draw call

### getHeightAt(x, z)

- Convert world coordinates to grid indices
- Bilinear interpolation between 4 surrounding grid points
- Clamp queries outside terrain bounds to edge values
- Must be allocation-free (no `new` calls) for use in game loop

### Constants (additions to constants.js)

```js
export const TERRAIN = Object.freeze({
  SIZE: 500,
  SEGMENTS: 128,
  MAX_HEIGHT: 60,
  OCTAVES: 3,
  LACUNARITY: 2.0,
  PERSISTENCE: 0.5,
  FREQUENCY: 0.003,      // base frequency for noise
  EDGE_FALLOFF: 0.85,    // fraction of half-size where falloff starts
});
```

### Integration

- Scene.js: Remove the old flat ground plane, add terrain mesh in its place
- Keep existing lights, fog, cameras — terrain should just work with current rendering
- Test buildings and landmarks from Phase 1 can be removed (they'll be replaced in Plan 2)

## Verification

1. Both viewports show a terrain with visible height variation (mountains, valleys, flat areas)
2. Terrain has green/brown/white coloring that follows elevation
3. `getHeightAt(0, 0)` returns a sensible height value (accessible from console via `window.__terrain`)
4. `renderer.info.render.triangles` stays under 50K per viewport
5. 60fps maintained with terrain rendered in both viewports
6. Terrain edges descend smoothly rather than having sharp cliffs at world boundary

## Files Created/Modified

- `js/terrain.js` (create)
- `js/constants.js` (modify — add TERRAIN config)
- `js/scene.js` (modify — replace ground plane with terrain mesh)
- `js/main.js` (modify — import terrain, wire up)

## Estimated Complexity

Medium — simplex noise implementation is the bulk of the work. Mesh generation is straightforward Three.js.
