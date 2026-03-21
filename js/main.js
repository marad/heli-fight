/**
 * Main entry point — wires together all game systems including the
 * complete game flow: menu → playing → paused → post-match → menu.
 *
 * Architecture:
 *   - gamestate.js: state machine (menu/playing/paused/post-match)
 *   - scoring.js: score tracking, match timer, win conditions
 *   - menu.js: helicopter class selection screen
 *   - postmatch.js: post-match statistics screen
 *   - random.js: seeded PRNG for deterministic world generation
 *   - renderer.js: WebGLRenderer with scissor/viewport
 *   - scene.js: shared Scene + dual cameras
 *   - terrain.js: procedural terrain generation
 *   - buildings.js: building placement and destruction
 *   - input.js: dual-player keyboard input
 *   - helicopter.js: procedural helicopter models + state
 *   - physics.js: flight physics
 *   - camera.js: third-person chase cameras
 *   - collision.js: terrain/building collision, respawn
 *   - weapons.js: MG + rockets with projectile pooling
 *   - effects.js: explosions, smoke trails, damage flash
 *   - hud.js: heads-up display
 *   - gameloop.js: fixed-timestep accumulator + variable render
 *   - events.js: pub/sub event bus
 */

import { REVISION } from 'three';

import { initSeed, resolveSeed, getSeed, random } from './random.js';
import { createRenderer, renderSplitScreen, getRenderer } from './renderer.js';
import { scene, camera1, camera2, resizeCameras } from './scene.js';
import { generateTerrain, getHeightAt } from './terrain.js';
import { generateBuildings, getBuildingStates, getDestroyedCount, destroyBuilding, destroyRandomBuilding, isIntact, resetBuildings } from './buildings.js';
import { startLoop, getFrameStats } from './gameloop.js';
import { on, emit } from './events.js';
import { initInput, getInput } from './input.js';
import { createHelicopter, updateRotors } from './helicopter.js';
import { updatePhysics } from './physics.js';
import { updateCameras } from './camera.js';
import { updateCollisions } from './collision.js';
import { initWeapons, updateWeapons, updateProjectiles, checkProjectileHits, getActiveProjectileCount, getPoolStats, resetProjectiles } from './weapons.js';
import { initEffects, updateEffects, updateSmokeTrails, spawnExplosion, triggerDamageFlash, resetEffects } from './effects.js';
import { initHUD, updateHUD, initControlsOverlay, getHudContainers } from './hud.js';
import { PERFORMANCE } from './constants.js';
import { getState, startPlaying, pauseGame, resumeGame, endMatch, returnToMenu } from './gamestate.js';
import { initScoring, startMatch, stopMatch, updateScoring, resetScoring, getScores } from './scoring.js';
import { initMenu } from './menu.js';
import { initPostMatch, showPostMatch } from './postmatch.js';

// ── Renderer ───────────────────────────────────────────────────────────

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);

// ── Initial world generation ───────────────────────────────────────────

resolveSeed();   // use URL hash seed or random seed for first match

let terrainMesh = generateTerrain(random);
scene.add(terrainMesh);

let allBuildingMeshes = generateBuildings(random);
for (const mesh of allBuildingMeshes) {
  scene.add(mesh);
}

// ── Input system ───────────────────────────────────────────────────────

initInput();

// ── Helicopters ────────────────────────────────────────────────────────

/** @type {object[]} */
let helicopters = [
  createHelicopter(0, 1),  // Default: Fighter (will be recreated on class selection)
  createHelicopter(1, 1),
];

for (const heli of helicopters) {
  scene.add(heli.group);
}

// ── Weapon system initialization ───────────────────────────────────────

initWeapons(scene);

// ── Effects system initialization ──────────────────────────────────────

initEffects(scene);

// ── HUD initialization ────────────────────────────────────────────────

initHUD();

// ── Scoring initialization ─────────────────────────────────────────────

initScoring();

// ── Menu initialization ────────────────────────────────────────────────

initMenu();

// ── Post-match initialization ──────────────────────────────────────────

initPostMatch();

// ── Controls overlay (first launch only) ───────────────────────────────

initControlsOverlay();

// ── Resize — listen to event bus ───────────────────────────────────────

on('resize', ({ width, height }) => {
  resizeCameras(width, height);
});

// ── Stats overlay ──────────────────────────────────────────────────────

const statsEl = document.getElementById('stats-overlay');
let statsVisible = false;
let lastStatsUpdate = 0;

function updateStatsDOM(timestamp) {
  if (!statsVisible) return;
  if (timestamp - lastStatsUpdate < PERFORMANCE.STATS_UPDATE_INTERVAL) return;
  lastStatsUpdate = timestamp;

  const s = getFrameStats();
  statsEl.textContent =
    `FPS: ${s.fps}  |  ` +
    `frame: ${s.frameTimeMs.toFixed(1)}ms  |  ` +
    `draw: ${s.drawCalls}  |  ` +
    `tris: ${s.triangles}  |  ` +
    `seed: ${getSeed()}`;
}

// Toggle stats with F3
window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    statsVisible = !statsVisible;
    statsEl.classList.toggle('visible', statsVisible);
  }
});

// ── Combat events — effects ────────────────────────────────────────────

on('building-destroyed', ({ buildingId, x, z }) => {
  spawnExplosion(x, getHeightAt(x, z) + 2, z);
});

on('helicopter-crashed', ({ playerId, x, y, z, cause }) => {
  spawnExplosion(x, y, z);
});

on('helicopter-destroyed', ({ playerId, killerId, x, y, z, cause }) => {
  if (cause === 'combat') {
    spawnExplosion(x, y, z);
  }
});

on('helicopter-hit', ({ playerId }) => {
  triggerDamageFlash(playerId);
});

// ── State-change reactions ─────────────────────────────────────────────

on('state-change', ({ from, to }) => {
  // Pause overlay
  document.getElementById('pause-overlay').style.display =
    to === 'paused' ? 'flex' : 'none';

  // HUD visibility
  const hudVisible = (to === 'playing' || to === 'paused');
  for (const hud of getHudContainers()) {
    hud.container.style.display = hudVisible ? '' : 'none';
  }
});

// ── Pause (Escape key) ────────────────────────────────────────────────

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    const state = getState();
    if (state === 'playing') {
      pauseGame();
    } else if (state === 'paused') {
      resumeGame();
    }
  }
});

// ── Match-over handling ────────────────────────────────────────────────

on('match-over', (data) => {
  stopMatch();
  endMatch();
  showPostMatch(data);
});

// ── Post-match → restart (Space key) ───────────────────────────────────

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && getState() === 'post-match') {
    e.preventDefault();
    resetMatch();
    returnToMenu();
  }
});

// ── Class selection → start match ──────────────────────────────────────

on('selections-confirmed', ({ selections }) => {
  createHelicoptersWithClasses(selections);
  resetScoring();
  startPlaying();
  startMatch();
});

// ── Helicopter creation with chosen classes ────────────────────────────

function createHelicoptersWithClasses(selections) {
  // Remove old helicopters from scene
  for (const heli of helicopters) {
    scene.remove(heli.group);
    // Dispose helicopter geometry/materials
    heli.group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }

  // Create new helicopters with chosen classes
  helicopters = [
    createHelicopter(0, selections[0]),
    createHelicopter(1, selections[1]),
  ];

  for (const heli of helicopters) {
    scene.add(heli.group);
  }
}

// ── World regeneration for restart ─────────────────────────────────────

function resetMatch() {
  // New random seed
  initSeed();

  // Remove old terrain
  scene.remove(terrainMesh);
  if (terrainMesh.geometry) terrainMesh.geometry.dispose();
  if (terrainMesh.material) terrainMesh.material.dispose();

  // Generate new terrain
  terrainMesh = generateTerrain(random);
  scene.add(terrainMesh);

  // Remove old buildings
  for (const mesh of allBuildingMeshes) {
    scene.remove(mesh);
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  }

  // Generate new buildings
  allBuildingMeshes = generateBuildings(random);
  for (const mesh of allBuildingMeshes) {
    scene.add(mesh);
  }

  // Reset game systems
  resetScoring();
  resetProjectiles();
  resetEffects();
}

// ── Game loop callbacks ────────────────────────────────────────────────

/**
 * Fixed-timestep update — game logic, animation, physics.
 * Only runs when in 'playing' state.
 * @param {number} dt — always FIXED_TIMESTEP seconds
 */
function update(dt) {
  if (getState() !== 'playing') return;

  updatePhysics(helicopters, dt);
  updateWeapons(helicopters, dt);
  updateProjectiles(dt);
  checkProjectileHits(helicopters);
  updateCollisions(helicopters, dt);
  updateCameras(helicopters, dt);
  updateScoring(dt);
}

/**
 * Variable-rate render — called once per requestAnimationFrame.
 * Always runs (overlays and HUD still need rendering).
 * @param {number} _alpha — interpolation factor (0..1)
 */
function render(_alpha) {
  const now = performance.now();
  const renderDt = (now - (render._lastTime || now)) / 1000;
  render._lastTime = now;
  const clampedDt = Math.min(renderDt, 0.05);

  // Visual updates only when playing or paused (scene is visible)
  const state = getState();
  if (state === 'playing' || state === 'paused') {
    updateRotors(helicopters, clampedDt);
    updateEffects(clampedDt);
    updateSmokeTrails(helicopters, clampedDt);
  }

  renderSplitScreen(scene, camera1, camera2);

  if (state === 'playing' || state === 'paused') {
    updateHUD(helicopters);
  }

  updateStatsDOM(now);
}

// ── Start ──────────────────────────────────────────────────────────────

startLoop(update, render);

// Start in menu state — show class selection after controls overlay
// On first launch, controls overlay is shown; menu appears after dismissal
// Hide HUD initially (we're in menu state)
for (const hud of getHudContainers()) {
  hud.container.style.display = 'none';
}

const controlsOverlay = document.getElementById('controls-overlay');
if (controlsOverlay) {
  // Wait for controls overlay dismissal, then show menu
  on('controls-dismissed', () => {
    // Import showMenu indirectly by emitting a synthetic state-change
    // The menu module listens for state-change to 'menu'
    document.getElementById('menu-overlay').style.display = 'flex';
    emit('state-change', { from: 'init', to: 'menu' });
  });
} else {
  // No controls overlay — show menu directly
  document.getElementById('menu-overlay').style.display = 'flex';
  emit('state-change', { from: 'init', to: 'menu' });
}

// Startup log
const r = getRenderer();
console.log(
  `[Heli-Fight] Three.js r${REVISION} | ` +
  `${r.domElement.clientWidth}x${r.domElement.clientHeight} | ` +
  `PR ${r.getPixelRatio().toFixed(1)} | ` +
  `seed: ${getSeed()} | ` +
  `Press F3 for stats`,
);

// Expose for console debugging
window.__renderer = renderer;
window.__stats = getFrameStats;
window.__terrain = { getHeightAt };
window.__buildings = { getBuildingStates, getDestroyedCount, destroyBuilding, destroyRandomBuilding, isIntact, resetBuildings };
window.__input = { getInput };
window.__helicopters = helicopters;
window.__weapons = { getActiveProjectileCount, getPoolStats };
