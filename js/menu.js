/**
 * Helicopter class selection menu — pre-match screen where each player
 * sequentially picks their helicopter class.
 *
 * P1 picks first (W/S + Enter), then P2 picks (Up/Down + Enter).
 * Emits 'selections-confirmed' with both class indices when complete.
 *
 * Usage:
 *   import { initMenu, showMenu, getSelections } from './menu.js';
 *   initMenu();
 *   // state-change to 'menu' triggers showMenu automatically
 */

import { HELI_CLASSES } from './helicopter.js';
import { getState } from './gamestate.js';
import { on, emit } from './events.js';

// ── Class data for UI ──────────────────────────────────────────────────

const CLASS_STATS = [
  { name: 'SCOUT',   desc: 'Fast & agile. Fragile but hard to hit.',     speed: 1.0,  armor: 0.5,  agility: 1.0 },
  { name: 'FIGHTER', desc: 'Balanced all-rounder. Jack of all trades.',   speed: 0.75, armor: 0.67, agility: 0.8 },
  { name: 'GUNSHIP', desc: 'Heavy & tough. Slow but devastating.',       speed: 0.5,  armor: 1.0,  agility: 0.48 },
];

// ── State ──────────────────────────────────────────────────────────────

let currentPicker = 0;   // 0 = P1 picking, 1 = P2 picking
let cursor = 1;          // start on Fighter (middle)
let selections = [-1, -1];

// ── DOM refs ───────────────────────────────────────────────────────────

let overlayEl = null;
let turnEl = null;
let hintEl = null;
let cardEls = [];

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Initialize the menu system — build class cards and wire keyboard.
 */
export function initMenu() {
  overlayEl = document.getElementById('menu-overlay');
  turnEl = document.getElementById('menu-turn');
  hintEl = document.getElementById('menu-hint');
  const classesContainer = document.getElementById('menu-classes');

  // Build class cards
  cardEls = [];
  classesContainer.innerHTML = '';

  for (let i = 0; i < CLASS_STATS.length; i++) {
    const cls = CLASS_STATS[i];
    const card = document.createElement('div');
    card.className = 'menu-class-card';
    card.dataset.classIdx = i;
    card.innerHTML = `
      <h3>${cls.name}</h3>
      <p class="menu-class-desc">${cls.desc}</p>
      <div class="menu-stat"><span>SPD</span><div class="menu-stat-bar"><div style="width: ${cls.speed * 100}%"></div></div></div>
      <div class="menu-stat"><span>ARM</span><div class="menu-stat-bar"><div style="width: ${cls.armor * 100}%"></div></div></div>
      <div class="menu-stat"><span>AGL</span><div class="menu-stat-bar"><div style="width: ${cls.agility * 100}%"></div></div></div>
    `;
    classesContainer.appendChild(card);
    cardEls.push(card);
  }

  // Wire keyboard input
  window.addEventListener('keydown', onMenuKeyDown);

  // React to state changes
  on('state-change', ({ to }) => {
    if (to === 'menu') {
      showMenu();
    } else {
      hideMenu();
    }
  });
}

// ── Show / Hide ────────────────────────────────────────────────────────

/**
 * Show the menu overlay and reset selection state.
 */
export function showMenu() {
  currentPicker = 0;
  cursor = 1;
  selections = [-1, -1];
  overlayEl.style.display = 'flex';
  updateMenuUI();
}

function hideMenu() {
  overlayEl.style.display = 'none';
}

// ── Keyboard handler ───────────────────────────────────────────────────

function onMenuKeyDown(e) {
  if (getState() !== 'menu') return;
  // Guard: only respond when menu overlay is actually visible
  if (!overlayEl || overlayEl.style.display === 'none') return;

  // Determine which keys to respond to based on current picker
  let navUp = false;
  let navDown = false;
  let confirm = false;

  if (currentPicker === 0) {
    // P1: W/S to navigate, Enter to confirm
    navUp = e.code === 'KeyW';
    navDown = e.code === 'KeyS';
    confirm = e.code === 'Enter' || e.code === 'Space';
  } else {
    // P2: ArrowUp/ArrowDown to navigate, Enter to confirm
    navUp = e.code === 'ArrowUp';
    navDown = e.code === 'ArrowDown';
    confirm = e.code === 'Enter' || e.code === 'Space';
  }

  if (navUp) {
    e.preventDefault();
    cursor = (cursor - 1 + CLASS_STATS.length) % CLASS_STATS.length;
    updateMenuUI();
  } else if (navDown) {
    e.preventDefault();
    cursor = (cursor + 1) % CLASS_STATS.length;
    updateMenuUI();
  } else if (confirm) {
    e.preventDefault();
    confirmSelection();
  }
}

// ── Selection logic ────────────────────────────────────────────────────

function confirmSelection() {
  selections[currentPicker] = cursor;

  if (currentPicker === 0) {
    // P1 done, P2's turn
    currentPicker = 1;
    cursor = 1; // reset cursor to middle
    updateMenuUI();
  } else {
    // Both confirmed — emit event and hide
    hideMenu();
    emit('selections-confirmed', { selections: [...selections] });
  }
}

// ── UI update ──────────────────────────────────────────────────────────

function updateMenuUI() {
  // Update turn text
  if (currentPicker === 0) {
    turnEl.textContent = 'PLAYER 1 — Choose your helicopter';
    turnEl.style.color = '#2196f3';
    hintEl.textContent = 'W/S to navigate | ENTER to confirm';
  } else {
    turnEl.textContent = 'PLAYER 2 — Choose your helicopter';
    turnEl.style.color = '#f44336';
    hintEl.textContent = '\u2191/\u2193 to navigate | ENTER to confirm';
  }

  // Update card states
  for (let i = 0; i < cardEls.length; i++) {
    const card = cardEls[i];
    card.classList.remove('active', 'selected-p1', 'selected-p2');

    if (i === cursor) {
      card.classList.add('active');
    }
    if (selections[0] === i) {
      card.classList.add('selected-p1');
    }
    if (selections[1] === i) {
      card.classList.add('selected-p2');
    }
  }
}

// ── Query API ──────────────────────────────────────────────────────────

/**
 * Get the selected class indices [P1, P2].
 * @returns {number[]}
 */
export function getSelections() {
  return selections;
}
