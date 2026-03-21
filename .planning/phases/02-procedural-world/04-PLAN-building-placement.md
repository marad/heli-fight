# Plan: Building Placement & Clustering

**Phase**: 2 — Procedural World
**Order**: 2 of 4
**Requirements**: RNDR-05
**Depends on**: Plan 1 (Terrain Generation) — needs `getHeightAt()` and terrain heightmap for slope detection

## Objective

Place 15-25 procedurally varied buildings in 2-3 town clusters on flat areas of the terrain. Buildings sit on the terrain surface at appropriate locations with realistic grounding.

## What This Delivers

- `js/buildings.js` — building generation, placement, and management module
- Flat-area detection algorithm using terrain slope analysis
- 2-3 cluster seed points on valid flat areas
- 15-25 buildings distributed across clusters with minimum spacing
- 3-4 building shape varieties (box, wide box, cylinder, tall tower) using InstancedMesh
- Buildings positioned on terrain surface (Y = terrain height at building center)
- Muted military color palette (grays, dark browns, olive)
- Building state array for future destruction system (Plan 3)

## Implementation Details

### Flat Area Detection

- Sample terrain slope at candidate positions using `getHeightAt()` finite differences
- Slope = max height difference between a point and its 4 cardinal neighbors (sampled ~5 units apart)
- Flat threshold: slope < 0.15 (tunable constant)
- Build a list of valid flat candidate positions by sampling the terrain on a coarse grid (~20 unit spacing)
- Exclude positions too close to world edge (within `TERRAIN.SIZE * 0.15` of boundary)

### Cluster Placement

- Pick 2-3 cluster center points from the flat candidates, ensuring they're well-separated (minimum ~80 units apart)
- Use seeded random selection (shared seed from terrain generation)
- Each cluster gets a radius (30-50 units) within which buildings are placed

### Building Generation

- Total: 15-25 buildings (constant range, actual count varies with available flat space)
- Distribute buildings across clusters (roughly equal, ±3)
- Per building:
  - Pick a random position within cluster radius
  - Verify position is flat (local slope check)
  - Enforce minimum spacing (8-12 units from nearest building)
  - Retry up to 5 times if position invalid, skip if all retries fail
- Building variety (3-4 types):
  1. **Small box** — width 2-3, height 3-5, depth 2-3
  2. **Wide warehouse** — width 4-6, height 2-3, depth 3-5
  3. **Cylinder silo** — radius 1-2, height 4-6
  4. **Tall tower** — width 1.5-2, height 6-10, depth 1.5-2
- Type selected randomly per building with weighted distribution (more small/wide, fewer towers)

### Rendering

- Use InstancedMesh for each building type (one draw call per type = 3-4 draw calls total)
- Each instance:
  - Position: X/Z from placement, Y = `getHeightAt(x, z)` + halfHeight
  - Rotation: random Y rotation
  - Color: per-instance color variation within muted palette (dark gray `0x666666` to olive `0x556b2f`)
- Materials: `MeshLambertMaterial({ flatShading: true })` — consistent with project patterns

### Building State Data

- Maintain a `buildings` array of state objects:
  ```js
  { id, type, x, z, y, width, height, depth, rotation, intact: true, instanceIndex, meshRef }
  ```
- Export `getBuildingStates()` for future systems (destruction, collision, scoring)
- Export `getBuildingAt(x, z, radius)` for spatial queries

### Constants (additions to constants.js)

```js
export const BUILDINGS = Object.freeze({
  MIN_COUNT: 15,
  MAX_COUNT: 25,
  CLUSTER_COUNT: 3,          // target number of clusters (may reduce if not enough flat space)
  CLUSTER_MIN_SEPARATION: 80,
  CLUSTER_RADIUS_MIN: 30,
  CLUSTER_RADIUS_MAX: 50,
  MIN_SPACING: 10,           // minimum distance between buildings
  SLOPE_THRESHOLD: 0.15,     // max terrain slope for building placement
  EDGE_MARGIN: 0.15,         // fraction of terrain half-size to exclude at edges
});
```

### Integration

- `scene.js`: Remove Phase 1 test buildings and landmarks (instanced boxes, cone, cylinder, orbiting spheres)
- Add new building meshes to the scene
- `main.js`: Import buildings module, generate after terrain

## Verification

1. 15-25 buildings are visible in both viewports, clustered in 2-3 distinct groups
2. Buildings sit on the terrain surface (no floating, no sinking)
3. Buildings appear only on flat areas (not on steep mountain slopes)
4. At least 3 visually distinct building shapes are present
5. Buildings have slight color variation (not all identical)
6. `renderer.info.render.calls` increase is ≤ 4 (one per building type)
7. 60fps maintained with terrain + buildings in both viewports

## Files Created/Modified

- `js/buildings.js` (create)
- `js/constants.js` (modify — add BUILDINGS config)
- `js/scene.js` (modify — remove test geometry, add building meshes)
- `js/main.js` (modify — wire up building generation)

## Estimated Complexity

Medium — flat area detection and cluster placement require some algorithmic thought. InstancedMesh setup is proven from Phase 1.
