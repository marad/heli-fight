/**
 * Building placement, clustering & destruction — procedurally places 15-25
 * buildings in 2-3 town clusters on flat terrain areas.
 *
 * Uses InstancedMesh for efficient rendering (one draw call per building type).
 * Destruction system: intact → rubble with debris scatter.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  MeshLambertMaterial,
  InstancedMesh,
  Object3D,
  Color,
} from 'three';

import { BUILDINGS, TERRAIN } from './constants.js';
import { getHeightAt } from './terrain.js';
import { emit } from './events.js';

// ── Building type definitions ──────────────────────────────────────────

const TYPES = [
  { name: 'small',     weight: 0.35, geo: () => new BoxGeometry(1, 1, 1),       wRange: [6, 10],   hRange: [8, 15],   dRange: [6, 10] },
  { name: 'warehouse', weight: 0.30, geo: () => new BoxGeometry(1, 1, 1),       wRange: [12, 18],  hRange: [6, 10],   dRange: [10, 16] },
  { name: 'silo',      weight: 0.15, geo: () => new CylinderGeometry(1, 1, 1, 8), wRange: [3, 5],   hRange: [12, 20],  dRange: [3, 5] },
  { name: 'tower',     weight: 0.20, geo: () => new BoxGeometry(1, 1, 1),       wRange: [5, 7],   hRange: [18, 30],  dRange: [5, 7] },
];

// ── State ──────────────────────────────────────────────────────────────

/** @type {Array<{id: number, type: number, x: number, z: number, y: number, width: number, height: number, depth: number, rotation: number, intact: boolean, instanceIndex: number, meshRef: InstancedMesh, debrisStartIndex: number, debrisCount: number}>} */
let buildings = [];

/** @type {InstancedMesh[]} */
let buildingMeshes = [];

/** Debris InstancedMesh — pre-allocated for all possible debris. */
let debrisMesh = null;
/** Next available debris slot index. */
let debrisNextIndex = 0;

/** Store original building colors for reset */
const originalColors = new Map();

/** Scratch Object3D for matrix manipulation */
const dummy = new Object3D();
const tmpColor = new Color();

// Building colors — muted military palette
const BUILDING_COLORS = [0x666666, 0x777777, 0x556b2f, 0x6b5b3a, 0x5a5a5a, 0x4a5a4a];

// ── Flat area detection ────────────────────────────────────────────────

/**
 * Calculate terrain slope at a world position using finite differences.
 * @param {number} x
 * @param {number} z
 * @param {number} sampleDist — distance for slope sampling
 * @returns {number} maximum height difference (slope proxy)
 */
function getSlope(x, z, sampleDist = 5) {
  const hCenter = getHeightAt(x, z);
  const hN = getHeightAt(x, z - sampleDist);
  const hS = getHeightAt(x, z + sampleDist);
  const hE = getHeightAt(x + sampleDist, z);
  const hW = getHeightAt(x - sampleDist, z);

  return Math.max(
    Math.abs(hN - hCenter),
    Math.abs(hS - hCenter),
    Math.abs(hE - hCenter),
    Math.abs(hW - hCenter),
  ) / sampleDist;
}

/**
 * Find flat candidate positions by sampling terrain on a coarse grid.
 * @param {() => number} rng
 * @returns {Array<{x: number, z: number, h: number}>}
 */
function findFlatCandidates(rng) {
  const candidates = [];
  const halfSize = TERRAIN.SIZE / 2;
  const margin = halfSize * BUILDINGS.EDGE_MARGIN;
  const min = -halfSize + margin;
  const max = halfSize - margin;
  const step = 20;

  for (let z = min; z <= max; z += step) {
    for (let x = min; x <= max; x += step) {
      // Add small jitter for natural distribution
      const jx = x + (rng() - 0.5) * step * 0.5;
      const jz = z + (rng() - 0.5) * step * 0.5;
      const slope = getSlope(jx, jz);
      if (slope < BUILDINGS.SLOPE_THRESHOLD) {
        candidates.push({ x: jx, z: jz, h: getHeightAt(jx, jz) });
      }
    }
  }
  return candidates;
}

// ── Cluster placement ──────────────────────────────────────────────────

/**
 * Select cluster center points from flat candidates.
 * @param {Array<{x: number, z: number, h: number}>} candidates
 * @param {() => number} rng
 * @returns {Array<{x: number, z: number, radius: number}>}
 */
function selectClusterCenters(candidates, rng) {
  if (candidates.length < 3) return [];

  const clusters = [];
  const shuffled = candidates.slice();
  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  for (const candidate of shuffled) {
    if (clusters.length >= BUILDINGS.CLUSTER_COUNT) break;

    // Check separation from existing clusters
    let tooClose = false;
    for (const c of clusters) {
      const dx = candidate.x - c.x;
      const dz = candidate.z - c.z;
      if (Math.sqrt(dx * dx + dz * dz) < BUILDINGS.CLUSTER_MIN_SEPARATION) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    clusters.push({
      x: candidate.x,
      z: candidate.z,
      radius: BUILDINGS.CLUSTER_RADIUS_MIN +
        rng() * (BUILDINGS.CLUSTER_RADIUS_MAX - BUILDINGS.CLUSTER_RADIUS_MIN),
    });
  }

  return clusters;
}

// ── Building generation ────────────────────────────────────────────────

/**
 * Pick a building type index using weighted random selection.
 * @param {() => number} rng
 * @returns {number}
 */
function pickBuildingType(rng) {
  const r = rng();
  let cumulative = 0;
  for (let i = 0; i < TYPES.length; i++) {
    cumulative += TYPES[i].weight;
    if (r < cumulative) return i;
  }
  return TYPES.length - 1;
}

/**
 * Check if a position is far enough from all existing buildings.
 * @param {number} x
 * @param {number} z
 * @returns {boolean}
 */
function hasSpacing(x, z) {
  for (const b of buildings) {
    const dx = b.x - x;
    const dz = b.z - z;
    if (dx * dx + dz * dz < BUILDINGS.MIN_SPACING * BUILDINGS.MIN_SPACING) {
      return false;
    }
  }
  return true;
}

/**
 * Generate all buildings and return InstancedMesh array.
 * @param {() => number} rng
 * @returns {InstancedMesh[]}
 */
export function generateBuildings(rng) {
  buildings = [];
  buildingMeshes = [];

  const flatCandidates = findFlatCandidates(rng);
  const clusters = selectClusterCenters(flatCandidates, rng);

  if (clusters.length === 0) {
    console.warn('[Buildings] No valid cluster positions found');
    return [];
  }

  // Determine building count
  const totalCount = BUILDINGS.MIN_COUNT +
    Math.floor(rng() * (BUILDINGS.MAX_COUNT - BUILDINGS.MIN_COUNT + 1));

  // Distribute buildings across clusters
  const perCluster = Math.floor(totalCount / clusters.length);
  const remainder = totalCount - perCluster * clusters.length;

  let buildingId = 0;

  for (let ci = 0; ci < clusters.length; ci++) {
    const cluster = clusters[ci];
    const count = perCluster + (ci < remainder ? 1 : 0);

    for (let bi = 0; bi < count; bi++) {
      let placed = false;

      for (let attempt = 0; attempt < 10; attempt++) {
        // Random position within cluster radius
        const angle = rng() * Math.PI * 2;
        const dist = rng() * cluster.radius;
        const bx = cluster.x + Math.cos(angle) * dist;
        const bz = cluster.z + Math.sin(angle) * dist;

        // Check flat and spacing
        if (getSlope(bx, bz) >= BUILDINGS.SLOPE_THRESHOLD) continue;
        if (!hasSpacing(bx, bz)) continue;

        const typeIdx = pickBuildingType(rng);
        const type = TYPES[typeIdx];
        const w = type.wRange[0] + rng() * (type.wRange[1] - type.wRange[0]);
        const h = type.hRange[0] + rng() * (type.hRange[1] - type.hRange[0]);
        const d = type.dRange[0] + rng() * (type.dRange[1] - type.dRange[0]);
        const rotation = rng() * Math.PI;

        buildings.push({
          id: buildingId++,
          type: typeIdx,
          x: bx,
          z: bz,
          y: getHeightAt(bx, bz),
          width: w,
          height: h,
          depth: d,
          rotation,
          intact: true,
          instanceIndex: -1,  // set during mesh creation
          meshRef: null,
          debrisStartIndex: -1,
          debrisCount: 0,
        });
        placed = true;
        break;
      }
      // If not placed after retries, skip this building
    }
  }

  // Group buildings by type and create InstancedMeshes
  for (let ti = 0; ti < TYPES.length; ti++) {
    const ofType = buildings.filter(b => b.type === ti);
    if (ofType.length === 0) continue;

    const geo = TYPES[ti].geo();
    const mat = new MeshLambertMaterial({ flatShading: true });
    const mesh = new InstancedMesh(geo, mat, ofType.length);

    for (let i = 0; i < ofType.length; i++) {
      const b = ofType[i];
      b.instanceIndex = i;
      b.meshRef = mesh;

      dummy.position.set(b.x, b.y + b.height / 2, b.z);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.rotation.set(0, b.rotation, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Color variation from military palette
      const colorHex = BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)];
      tmpColor.setHex(colorHex);
      // Slight per-building shade variation
      const shade = 0.85 + rng() * 0.3;
      tmpColor.multiplyScalar(shade);
      mesh.setColorAt(i, tmpColor);

      // Store original color for potential reset
      originalColors.set(b.id, tmpColor.clone());
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    buildingMeshes.push(mesh);
  }

  // Pre-allocate debris InstancedMesh
  const maxDebris = buildings.length * BUILDINGS.MAX_DEBRIS_PER_BUILDING;
  const debrisGeo = new BoxGeometry(1, 1, 1);
  const debrisMat = new MeshLambertMaterial({ flatShading: true });
  debrisMesh = new InstancedMesh(debrisGeo, debrisMat, Math.max(maxDebris, 1));
  debrisNextIndex = 0;

  // Hide all debris initially (scale 0)
  for (let i = 0; i < maxDebris; i++) {
    dummy.position.set(0, -1000, 0);
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    debrisMesh.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(0x444444);
    debrisMesh.setColorAt(i, tmpColor);
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  debrisMesh.count = 0;  // Start with zero visible debris

  // Return building meshes + debris mesh
  const allMeshes = [...buildingMeshes, debrisMesh];
  return allMeshes;
}

// ── Destruction system ─────────────────────────────────────────────────

/**
 * Destroy a building by ID. Collapses it to rubble and spawns debris.
 * Idempotent — no-op if already destroyed.
 * @param {number} buildingId
 */
export function destroyBuilding(buildingId) {
  const b = buildings.find(bl => bl.id === buildingId);
  if (!b || !b.intact) return;

  b.intact = false;

  // Collapse building: scale Y to 20%, reposition to sit on terrain
  const rubbleHeight = b.height * 0.2;
  dummy.position.set(b.x, b.y + rubbleHeight / 2, b.z);
  dummy.scale.set(b.width, rubbleHeight, b.depth);
  dummy.rotation.set(0, b.rotation, 0);
  dummy.updateMatrix();
  b.meshRef.setMatrixAt(b.instanceIndex, dummy.matrix);
  b.meshRef.instanceMatrix.needsUpdate = true;

  // Darken color to rubble tone
  tmpColor.setHex(0x444444);
  b.meshRef.setColorAt(b.instanceIndex, tmpColor);
  if (b.meshRef.instanceColor) b.meshRef.instanceColor.needsUpdate = true;

  // Spawn debris around building base
  if (debrisMesh) {
    const debrisCount = 3 + Math.floor(Math.random() * 3); // 3-5 pieces
    b.debrisStartIndex = debrisNextIndex;
    b.debrisCount = debrisCount;

    const footprintRadius = Math.max(b.width, b.depth) * 0.8;

    for (let i = 0; i < debrisCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * footprintRadius + 0.5;
      const dx = b.x + Math.cos(angle) * dist;
      const dz = b.z + Math.sin(angle) * dist;
      const dy = getHeightAt(dx, dz);

      const size = 0.8 + Math.random() * 1.5;
      dummy.position.set(dx, dy + size / 2, dz);
      dummy.scale.set(size, size * (0.5 + Math.random() * 0.5), size);
      dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      dummy.updateMatrix();
      debrisMesh.setMatrixAt(debrisNextIndex, dummy.matrix);

      // Slightly varied rubble color
      const shade = 0.35 + Math.random() * 0.2;
      tmpColor.setRGB(shade, shade * 0.9, shade * 0.8);
      debrisMesh.setColorAt(debrisNextIndex, tmpColor);

      debrisNextIndex++;
    }

    // Update debris mesh visible count
    debrisMesh.count = debrisNextIndex;
    debrisMesh.instanceMatrix.needsUpdate = true;
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  }

  // Emit destruction event
  emit('building-destroyed', { buildingId: b.id, x: b.x, z: b.z });
}

/**
 * Destroy a random intact building. Returns the building that was destroyed, or null.
 * @returns {object | null}
 */
export function destroyRandomBuilding() {
  const intact = buildings.filter(b => b.intact);
  if (intact.length === 0) return null;
  const target = intact[Math.floor(Math.random() * intact.length)];
  destroyBuilding(target.id);
  return target;
}

/**
 * Check if a building is still intact.
 * @param {number} buildingId
 * @returns {boolean}
 */
export function isIntact(buildingId) {
  const b = buildings.find(bl => bl.id === buildingId);
  return b ? b.intact : false;
}

/**
 * Reset all buildings to intact state. (For game restart in Phase 6.)
 * Note: This is a basic reset — full rebuild recommended for new maps.
 */
export function resetBuildings() {
  for (const b of buildings) {
    if (!b.intact) {
      b.intact = true;
      b.debrisStartIndex = -1;
      b.debrisCount = 0;

      // Restore intact transform
      dummy.position.set(b.x, b.y + b.height / 2, b.z);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.rotation.set(0, b.rotation, 0);
      dummy.updateMatrix();
      b.meshRef.setMatrixAt(b.instanceIndex, dummy.matrix);

      // Restore original color
      const origColor = originalColors.get(b.id);
      if (origColor) {
        b.meshRef.setColorAt(b.instanceIndex, origColor);
      }
    }
  }

  // Update all building meshes
  for (const mesh of buildingMeshes) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Hide all debris
  if (debrisMesh) {
    debrisMesh.count = 0;
    debrisNextIndex = 0;
  }
}

// ── Query API ──────────────────────────────────────────────────────────

/**
 * Get the full building state array.
 * @returns {typeof buildings}
 */
export function getBuildingStates() {
  return buildings;
}

/**
 * Find a building near the given world position.
 * @param {number} x
 * @param {number} z
 * @param {number} radius — search radius
 * @returns {object | null}
 */
export function getBuildingAt(x, z, radius = 5) {
  const r2 = radius * radius;
  for (const b of buildings) {
    const dx = b.x - x;
    const dz = b.z - z;
    if (dx * dx + dz * dz < r2) return b;
  }
  return null;
}

/**
 * Get count of destroyed buildings.
 * @returns {number}
 */
export function getDestroyedCount() {
  let count = 0;
  for (const b of buildings) {
    if (!b.intact) count++;
  }
  return count;
}

/**
 * Get the InstancedMesh array for the building meshes (excludes debris).
 * @returns {InstancedMesh[]}
 */
export function getBuildingMeshes() {
  return buildingMeshes;
}
