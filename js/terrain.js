/**
 * Terrain generation — simplex noise heightmap, mesh creation, height lookup.
 *
 * Generates a 128x128 vertex grid covering 500x500 world units with
 * multi-octave simplex noise for natural-looking mountains, valleys, and
 * flat areas. Height-based vertex coloring (green → brown → white).
 */

import {
  PlaneGeometry,
  MeshLambertMaterial,
  Mesh,
  Color,
  Float32BufferAttribute,
} from 'three';

import { TERRAIN } from './constants.js';
import { clamp } from './utils.js';

// ── 2D Simplex noise ───────────────────────────────────────────────────
// Minimal implementation (~100 lines), public domain reference.
// Accepts external seed for deterministic output.

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

const grad2 = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

let perm = new Uint8Array(512);
let permMod8 = new Uint8Array(512);

/**
 * Seed the simplex noise permutation table.
 * @param {() => number} rng — seeded random returning 0-1
 */
function seedNoise(rng) {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  // Fisher-Yates shuffle with seeded RNG
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255];
    permMod8[i] = perm[i] & 7;
  }
}

/**
 * 2D simplex noise. Returns value in approximately [-1, 1].
 */
function simplex2(x, y) {
  const s = (x + y) * F2;
  const i = Math.floor(x + s);
  const j = Math.floor(y + s);
  const t = (i + j) * G2;
  const X0 = i - t;
  const Y0 = j - t;
  const x0 = x - X0;
  const y0 = y - Y0;

  let i1, j1;
  if (x0 > y0) { i1 = 1; j1 = 0; }
  else { i1 = 0; j1 = 1; }

  const x1 = x0 - i1 + G2;
  const y1 = y0 - j1 + G2;
  const x2 = x0 - 1 + 2 * G2;
  const y2 = y0 - 1 + 2 * G2;

  const ii = i & 255;
  const jj = j & 255;

  let n0 = 0, n1 = 0, n2 = 0;

  let t0 = 0.5 - x0 * x0 - y0 * y0;
  if (t0 >= 0) {
    t0 *= t0;
    const gi = permMod8[ii + perm[jj]];
    n0 = t0 * t0 * (grad2[gi][0] * x0 + grad2[gi][1] * y0);
  }

  let t1 = 0.5 - x1 * x1 - y1 * y1;
  if (t1 >= 0) {
    t1 *= t1;
    const gi = permMod8[ii + i1 + perm[jj + j1]];
    n1 = t1 * t1 * (grad2[gi][0] * x1 + grad2[gi][1] * y1);
  }

  let t2 = 0.5 - x2 * x2 - y2 * y2;
  if (t2 >= 0) {
    t2 *= t2;
    const gi = permMod8[ii + 1 + perm[jj + 1]];
    n2 = t2 * t2 * (grad2[gi][0] * x2 + grad2[gi][1] * y2);
  }

  // Scale to roughly [-1, 1]
  return 70 * (n0 + n1 + n2);
}

// ── Heightmap ──────────────────────────────────────────────────────────

const VERTS = TERRAIN.SEGMENTS + 1;  // 129
/** Raw height values — flat Float32Array for fast lookup. */
let heights = new Float32Array(VERTS * VERTS);

/** The terrain mesh (set after generation). */
let terrainMesh = null;

/**
 * Generate the heightmap using multi-octave simplex noise.
 * @param {() => number} rng — seeded random function
 */
function generateHeightmap(rng) {
  seedNoise(rng);

  const halfSize = TERRAIN.SIZE / 2;
  const step = TERRAIN.SIZE / TERRAIN.SEGMENTS;
  const falloffStart = halfSize * TERRAIN.EDGE_FALLOFF;

  for (let iz = 0; iz < VERTS; iz++) {
    for (let ix = 0; ix < VERTS; ix++) {
      const wx = -halfSize + ix * step;
      const wz = -halfSize + iz * step;

      // Multi-octave noise
      let amplitude = 1;
      let frequency = TERRAIN.FREQUENCY;
      let noiseVal = 0;
      let maxAmp = 0;

      for (let o = 0; o < TERRAIN.OCTAVES; o++) {
        noiseVal += amplitude * simplex2(wx * frequency, wz * frequency);
        maxAmp += amplitude;
        amplitude *= TERRAIN.PERSISTENCE;
        frequency *= TERRAIN.LACUNARITY;
      }

      // Normalize to [0, 1]
      noiseVal = (noiseVal / maxAmp + 1) * 0.5;

      // Edge falloff — radial distance from center
      const dx = Math.abs(wx);
      const dz = Math.abs(wz);
      const edgeDist = Math.max(dx, dz);
      let falloff = 1;
      if (edgeDist > falloffStart) {
        falloff = 1 - (edgeDist - falloffStart) / (halfSize - falloffStart);
        falloff = clamp(falloff, 0, 1);
        falloff = falloff * falloff;  // smooth curve
      }

      heights[iz * VERTS + ix] = noiseVal * TERRAIN.MAX_HEIGHT * falloff;
    }
  }
}

// ── Terrain mesh ───────────────────────────────────────────────────────

// Color thresholds
const COLOR_LOW = new Color(0x4a7c3f);   // green lowlands
const COLOR_MID = new Color(0x8B6914);   // brown hills
const COLOR_HIGH = new Color(0xd0d0d0);  // white peaks
const tmpColor = new Color();

/**
 * Create the terrain Three.js mesh from the generated heightmap.
 * @returns {Mesh}
 */
function createTerrainMesh() {
  const geo = new PlaneGeometry(
    TERRAIN.SIZE, TERRAIN.SIZE,
    TERRAIN.SEGMENTS, TERRAIN.SEGMENTS,
  );

  // PlaneGeometry is in XY — rotate to XZ plane
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colorArray = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    // PlaneGeometry after rotateX(-PI/2): x stays, y=0, z from former y
    // Vertex order matches our height grid (row-major)
    const h = heights[i];
    pos.setY(i, h);

    // Height-based vertex color
    let r, g, b;
    if (h < 10) {
      const t = clamp(h / 10, 0, 1);
      tmpColor.copy(COLOR_LOW).lerp(COLOR_MID, t * 0.3);
    } else if (h < 30) {
      const t = (h - 10) / 20;
      tmpColor.copy(COLOR_LOW).lerp(COLOR_MID, 0.3 + t * 0.7);
    } else {
      const t = clamp((h - 30) / 30, 0, 1);
      tmpColor.copy(COLOR_MID).lerp(COLOR_HIGH, t);
    }
    colorArray[i * 3] = tmpColor.r;
    colorArray[i * 3 + 1] = tmpColor.g;
    colorArray[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new Float32BufferAttribute(colorArray, 3));
  geo.computeVertexNormals();

  const mat = new MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });

  terrainMesh = new Mesh(geo, mat);
  return terrainMesh;
}

// ── Height lookup ──────────────────────────────────────────────────────

/**
 * Get terrain height at world coordinates (x, z) with bilinear interpolation.
 * Allocation-free — safe for per-frame use.
 * @param {number} x — world X
 * @param {number} z — world Z
 * @returns {number} height at that position
 */
export function getHeightAt(x, z) {
  const halfSize = TERRAIN.SIZE / 2;
  const step = TERRAIN.SIZE / TERRAIN.SEGMENTS;

  // Convert world to grid coordinates
  const gx = (x + halfSize) / step;
  const gz = (z + halfSize) / step;

  // Clamp to valid grid range
  const maxIdx = TERRAIN.SEGMENTS;  // 128
  const ix = clamp(Math.floor(gx), 0, maxIdx - 1);
  const iz = clamp(Math.floor(gz), 0, maxIdx - 1);

  const fx = clamp(gx - ix, 0, 1);
  const fz = clamp(gz - iz, 0, 1);

  // Four surrounding heights
  const h00 = heights[iz * VERTS + ix];
  const h10 = heights[iz * VERTS + ix + 1];
  const h01 = heights[(iz + 1) * VERTS + ix];
  const h11 = heights[(iz + 1) * VERTS + ix + 1];

  // Bilinear interpolation
  const h0 = h00 + (h10 - h00) * fx;
  const h1 = h01 + (h11 - h01) * fx;
  return h0 + (h1 - h0) * fz;
}

// ── Public API ─────────────────────────────────────────────────────────

/**
 * Generate terrain heightmap and mesh.
 * @param {() => number} rng — seeded random function
 * @returns {Mesh} the terrain mesh to add to the scene
 */
export function generateTerrain(rng) {
  generateHeightmap(rng);
  return createTerrainMesh();
}

/**
 * Get the terrain mesh (after generation).
 * @returns {Mesh | null}
 */
export function getTerrainMesh() {
  return terrainMesh;
}
