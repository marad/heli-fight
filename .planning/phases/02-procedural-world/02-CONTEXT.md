# Phase 2: Procedural World - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a procedurally generated 3D terrain with mountains, valleys, and flat areas, plus 15-25 destructible buildings clustered in town areas. Every page refresh produces a unique map. Must maintain 60fps in both split-screen viewports.

</domain>

<decisions>
## Implementation Decisions

### Terrain Generation
- Terrain extent: 500x500 units — large enough for interesting flight, bounded by existing fog (near=50, far=300)
- Height generation: Simplex noise with 2-3 octaves for natural hills and valleys
- Polygon budget: 128x128 grid (~32K triangles) — good detail-to-performance ratio with dual viewport rendering
- Terrain coloring: Height-based gradient (green lowlands, brown hills, white peaks) with MeshLambertMaterial + flatShading (consistent with Phase 1 patterns)

### Buildings & Structures
- Count: 15-25 buildings per map, clustered in 2-3 "town" areas on flat terrain
- Variety: 3-4 procedural box/cylinder shapes with random height/width, using InstancedMesh (validated in Phase 1)
- Destruction: Intact to rubble (scale Y to ~20%, scatter debris boxes around base) — two visual states
- Placement: Flat-area detection on terrain (slope < threshold) + minimum spacing + cluster seeds

### Visual Style & Performance
- Color palette: Muted military greens/browns/grays fitting helicopter combat theme
- Water: No water in v1 — zero gameplay impact, keep scope tight
- Terrain seeding: Math.random() seed or URL hash — refreshing page = new map, optionally shareable via URL
- Sky: Gradient sky via scene background color + fog (matches Phase 1 setup, no extra draw calls)

### Agent's Discretion
- Specific simplex noise parameters (frequency, amplitude, lacunarity)
- Exact cluster placement algorithm details
- Rubble geometry specifics
- How to replace Phase 1 test scene geometry with real terrain

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/scene.js` — Scene graph with InstancedMesh pattern for buildings (25 instanced boxes already working)
- `js/utils.js` — ObjectPool class, math utilities (lerp, clamp)
- `js/constants.js` — Frozen config objects, color definitions
- `js/renderer.js` — Split-screen rendering with scissor/viewport
- `js/events.js` — Event bus for resize and future events

### Established Patterns
- MeshLambertMaterial + flatShading for all geometry
- InstancedMesh for repeated objects (buildings)
- Fixed-timestep game loop separating update/render
- FOV=70, fog near=50/far=300

### Integration Points
- `js/scene.js` must be refactored: replace test geometry with real terrain + buildings
- Terrain height lookup function needed for Phase 3 (helicopter collision) and Phase 2 (building placement)
- Building state management needed (intact/destroyed) for future combat system (Phase 4)
- Seed system should be accessible for potential UI display (Phase 6)

</code_context>

<specifics>
## Specific Ideas

No specific requirements — standard approaches accepted for all grey areas.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>
