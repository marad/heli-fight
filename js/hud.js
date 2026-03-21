/**
 * HUD overlay system — HTML/CSS-based heads-up display per viewport.
 *
 * Provides health bar, ammo/reload indicators, crosshair, minimap,
 * score display, altitude indicator, respawn text, and controls overlay.
 * All elements rendered as positioned HTML within per-viewport containers.
 *
 * Usage:
 *   import { initHUD, updateHUD, initControlsOverlay } from './hud.js';
 *   initHUD();
 *   initControlsOverlay();
 *   // In render loop:
 *   updateHUD(helicopters);
 */

import { WEAPONS, COMBAT, COLLISION, TERRAIN } from './constants.js';
import { getHeightAt } from './terrain.js';
import { getBuildingStates } from './buildings.js';
import { on, emit } from './events.js';
import { getScores, getMatchTimer, isMatchActive } from './scoring.js';

// ── HUD DOM cache ──────────────────────────────────────────────────────

/** @type {Array<{container: HTMLElement, healthBar: HTMLElement, healthText: HTMLElement, ammoMGStatus: HTMLElement, ammoRocketCount: HTMLElement, reloadProgress: HTMLElement, crosshair: HTMLElement, ammoContainer: HTMLElement, minimapCanvas: HTMLCanvasElement, minimapCtx: CanvasRenderingContext2D, scoreP1: HTMLElement, scoreP2: HTMLElement, timerEl: HTMLElement, altitudeEl: HTMLElement, respawnText: HTMLElement}>} */
let hudContainers = [];

// ── Minimap constants ──────────────────────────────────────────────────

const MINIMAP_RADIUS = 200;           // world units visible
const MINIMAP_SIZE = 100;             // canvas pixels (CSS size)
const MINIMAP_UPDATE_INTERVAL = 100;  // ms

let lastMinimapUpdate = 0;

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Initialize the HUD system — cache DOM references for both players.
 */
export function initHUD() {
  hudContainers = [];

  for (let i = 0; i < 2; i++) {
    const id = i === 0 ? 'hud-p1' : 'hud-p2';
    const container = document.getElementById(id);

    const healthBar = container.querySelector('.hud-health-bar');
    const healthText = container.querySelector('.hud-health-text');
    const ammoMGStatus = container.querySelector('.hud-ammo-mg-status');
    const ammoRocketCount = container.querySelector('.hud-ammo-rocket-count');
    const reloadProgress = container.querySelector('.hud-reload-progress');
    const crosshair = container.querySelector('.hud-crosshair');
    const ammoContainer = container.querySelector('.hud-ammo');
    const minimapCanvas = container.querySelector('.hud-minimap');
    const minimapCtx = minimapCanvas.getContext('2d');
    const scoreP1 = container.querySelector('.hud-score-p1');
    const scoreP2 = container.querySelector('.hud-score-p2');
    const timerEl = container.querySelector('.hud-timer');
    const altitudeEl = container.querySelector('.hud-altitude');
    const respawnText = container.querySelector('.hud-respawn');

    hudContainers.push({
      container,
      healthBar,
      healthText,
      ammoMGStatus,
      ammoRocketCount,
      reloadProgress,
      crosshair,
      ammoContainer,
      minimapCanvas,
      minimapCtx,
      scoreP1,
      scoreP2,
      timerEl,
      altitudeEl,
      respawnText,
    });
  }

  // Listen to resize events for minimap DPR scaling
  on('resize', onResize);
}

// ── Resize handling ────────────────────────────────────────────────────

function onResize() {
  const dpr = Math.min(window.devicePixelRatio, 2);
  for (const hud of hudContainers) {
    hud.minimapCanvas.width = MINIMAP_SIZE * dpr;
    hud.minimapCanvas.height = MINIMAP_SIZE * dpr;
    hud.minimapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

// ── Health bar color ───────────────────────────────────────────────────

function hpColor(pct) {
  if (pct > 0.6) return '#4caf50';   // green
  if (pct > 0.3) return '#ff9800';   // orange
  return '#f44336';                    // red
}

// ── Minimap rendering ──────────────────────────────────────────────────

/**
 * Draw a minimap for one player.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} selfHeli
 * @param {object} opponentHeli
 * @param {Array} buildings
 */
function drawMinimap(ctx, selfHeli, opponentHeli, buildings) {
  const size = MINIMAP_SIZE;
  const half = size / 2;
  const scale = half / MINIMAP_RADIUS;

  ctx.clearRect(0, 0, size, size);

  // Clip to circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half - 1, 0, Math.PI * 2);
  ctx.clip();

  // Background
  ctx.fillStyle = 'rgba(0, 20, 0, 0.6)';
  ctx.fillRect(0, 0, size, size);

  // Translate to center on self, rotate to heading-up
  ctx.translate(half, half);
  ctx.rotate(-selfHeli.rotation.yaw);

  // World boundary circle
  const worldRadius = TERRAIN.SIZE / 2;
  const bx = (0 - selfHeli.position.x) * scale;
  const bz = (0 - selfHeli.position.z) * scale;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(bx, bz, worldRadius * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Buildings
  for (const b of buildings) {
    const dx = (b.x - selfHeli.position.x) * scale;
    const dz = (b.z - selfHeli.position.z) * scale;
    // Skip if outside radar range
    if (dx * dx + dz * dz > half * half) continue;

    ctx.fillStyle = b.intact ? 'rgba(255, 255, 255, 0.6)' : 'rgba(100, 100, 100, 0.4)';
    ctx.fillRect(dx - 1.5, dz - 1.5, 3, 3);
  }

  // Opponent
  if (opponentHeli.alive) {
    const ox = (opponentHeli.position.x - selfHeli.position.x) * scale;
    const oz = (opponentHeli.position.z - selfHeli.position.z) * scale;
    if (ox * ox + oz * oz <= half * half) {
      ctx.fillStyle = opponentHeli.id === 0 ? '#2196f3' : '#f44336';
      ctx.beginPath();
      ctx.arc(ox, oz, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Self dot (always at center, drawn after rotation reset)
  ctx.fillStyle = selfHeli.id === 0 ? '#2196f3' : '#f44336';
  ctx.beginPath();
  ctx.arc(half, half, 3, 0, Math.PI * 2);
  ctx.fill();

  // Direction indicator (small triangle at top of self dot)
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(half, half - 5);
  ctx.lineTo(half - 2, half - 2);
  ctx.lineTo(half + 2, half - 2);
  ctx.closePath();
  ctx.fill();
}

// ── Main HUD update ────────────────────────────────────────────────────

/**
 * Update all HUD elements for both players.
 * Called from the render loop (variable rate) for smooth visual updates.
 * @param {object[]} helicopters
 */
export function updateHUD(helicopters) {
  const now = performance.now();
  const buildingStates = getBuildingStates();

  for (let i = 0; i < 2; i++) {
    const heli = helicopters[i];
    const hud = hudContainers[i];

    // ── Death / Respawn state ──────────────────────────────────────
    if (!heli.alive) {
      hud.respawnText.style.display = 'block';
      const remaining = Math.ceil(heli.respawnTimer);
      hud.respawnText.textContent = `RESPAWNING... ${remaining}`;
      hud.crosshair.style.opacity = '0.2';
      hud.ammoContainer.style.opacity = '0.2';
      hud.altitudeEl.style.display = 'none';
    } else {
      hud.respawnText.style.display = 'none';
      hud.crosshair.style.opacity = '0.8';
      hud.ammoContainer.style.opacity = '1';
      hud.altitudeEl.style.display = 'block';

      // Invulnerability blink
      if (heli.invulnerableTimer > 0) {
        const blinkOn = Math.floor(heli.invulnerableTimer / COLLISION.BLINK_INTERVAL) % 2 === 0;
        hud.healthBar.style.opacity = blinkOn ? '1' : '0.3';
      } else {
        hud.healthBar.style.opacity = '1';
      }
    }

    // ── Health ─────────────────────────────────────────────────────
    const pct = heli.alive ? (heli.health / heli.maxHealth) : 0;
    const pctStr = `${Math.round(pct * 100)}%`;
    hud.healthBar.style.setProperty('--hp-pct', pctStr);
    hud.healthBar.style.setProperty('--hp-color', hpColor(pct));
    hud.healthText.textContent = `${Math.ceil(heli.health)}/${heli.maxHealth}`;

    // Low HP pulse
    hud.healthBar.classList.toggle('critical', pct > 0 && pct <= COMBAT.SMOKE_THRESHOLD);

    // ── MG status ──────────────────────────────────────────────────
    const mgReady = heli.mgCooldown <= 0;
    hud.ammoMGStatus.textContent = mgReady ? 'RDY' : '\u00B7\u00B7\u00B7';
    hud.ammoMGStatus.classList.toggle('cooldown', !mgReady);

    // ── Rocket ammo ────────────────────────────────────────────────
    hud.ammoRocketCount.textContent = `${heli.rocketAmmo}/${WEAPONS.ROCKET.MAX_AMMO}`;
    hud.ammoRocketCount.classList.toggle('empty', heli.rocketAmmo === 0);

    // ── Reload progress ────────────────────────────────────────────
    if (heli.rocketAmmo < WEAPONS.ROCKET.MAX_AMMO) {
      const reloadPct = (heli.rocketReloadTimer / WEAPONS.ROCKET.RELOAD_TIME) * 100;
      hud.reloadProgress.style.width = `${reloadPct}%`;
    } else {
      hud.reloadProgress.style.width = '0%';
    }

    // ── Score ──────────────────────────────────────────────────────
    const currentScores = getScores();
    hud.scoreP1.textContent = `P1: ${currentScores[0]}`;
    hud.scoreP2.textContent = `P2: ${currentScores[1]}`;

    // ── Match Timer ────────────────────────────────────────────────
    if (hud.timerEl) {
      const timer = getMatchTimer();
      const mins = Math.floor(timer / 60);
      const secs = Math.floor(timer % 60);
      hud.timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
      hud.timerEl.style.color = timer <= 30 && isMatchActive() ? '#f44336' : '#fff';
    }

    // ── Altitude (AGL) ─────────────────────────────────────────────
    if (heli.alive) {
      const terrainH = getHeightAt(heli.position.x, heli.position.z);
      const agl = Math.max(0, heli.position.y - terrainH);
      hud.altitudeEl.textContent = `ALT: ${Math.round(agl)}`;
    }

    // ── Minimap (throttled) ────────────────────────────────────────
    if (now - lastMinimapUpdate > MINIMAP_UPDATE_INTERVAL) {
      const opponent = helicopters[1 - i];
      drawMinimap(hud.minimapCtx, heli, opponent, buildingStates);
    }
  }

  // Update minimap timestamp after both are drawn
  if (now - lastMinimapUpdate > MINIMAP_UPDATE_INTERVAL) {
    lastMinimapUpdate = now;
  }
}

// ── Controls overlay ───────────────────────────────────────────────────

let controlsVisible = true;
let controlsDismissTimer = null;

/**
 * Initialize the controls overlay — auto-hides after 5s or on key press.
 */
export function initControlsOverlay() {
  const overlay = document.getElementById('controls-overlay');
  if (!overlay) return;

  // Auto-hide after 5 seconds
  controlsDismissTimer = setTimeout(() => dismissControls(overlay), 5000);

  // Dismiss on any key
  function onKey() {
    dismissControls(overlay);
    window.removeEventListener('keydown', onKey);
  }
  window.addEventListener('keydown', onKey);
}

function dismissControls(overlay) {
  if (!controlsVisible) return;
  controlsVisible = false;
  clearTimeout(controlsDismissTimer);
  overlay.classList.add('hidden');
  // Remove from DOM after transition, then notify
  setTimeout(() => {
    overlay.remove();
    emit('controls-dismissed');
  }, 300);
}

// ── Query API ──────────────────────────────────────────────────────────

/**
 * Get the HUD container objects for state-based visibility control.
 * @returns {typeof hudContainers}
 */
export function getHudContainers() {
  return hudContainers;
}
