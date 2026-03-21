# Phase 1: Split-Screen Foundation - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver two side-by-side 3D viewports using a single Three.js WebGLRenderer with scissor/viewport technique, rendering at stable 60fps with independent cameras and responsive resize handling. This establishes the rendering architecture for all subsequent phases.

</domain>

<decisions>
## Implementation Decisions

### Agent's Discretion
All implementation choices are at the agent's discretion — pure infrastructure phase. Key technical decisions to be made during planning:
- Single WebGLRenderer with scissor/viewport (per goal specification)
- Code file structure (single vs modular)
- Test scene content (placeholder geometry for viewport verification)
- Divider implementation (CSS vs rendered line)
- Stats overlay approach for FPS verification

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- No existing codebase — greenfield project
- Three.js from CDN (per PROJECT.md constraint: no bundlers, no npm)

### Established Patterns
- Pure JavaScript + HTML — no TypeScript, no frameworks, no bundlers
- Static files only — one HTML file or a few static files
- Three.js is the sole external dependency (CDN)

### Integration Points
- index.html is the entry point (per success criteria)
- Must establish the rendering loop pattern all future phases will use
- Camera management must support per-player cameras (Phase 3+)
- Scene graph must be shared between viewports (Phase 2+ adds terrain/objects)

</code_context>

<specifics>
## Specific Ideas

No specific requirements — infrastructure phase. Key constraints from PROJECT.md:
- Must maintain 60fps with both viewports active
- Low-poly aesthetic is both a style and performance requirement
- Object pools from the start to avoid GC stalls (STATE.md concern)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>
