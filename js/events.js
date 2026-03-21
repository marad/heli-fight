/**
 * Simple synchronous event bus for inter-system communication.
 * ~30 lines, no async, no priority — just pub/sub.
 *
 * Events used so far:
 *   'resize' — { width, height }
 *
 * Future events (Phase 4+):
 *   'helicopter-hit', 'helicopter-destroyed', 'projectile-fired', etc.
 */

/** @type {Record<string, Function[]>} */
const listeners = {};

/**
 * Subscribe to an event.
 * @param {string} event
 * @param {Function} callback
 */
export function on(event, callback) {
  if (!listeners[event]) listeners[event] = [];
  listeners[event].push(callback);
}

/**
 * Unsubscribe from an event.
 * @param {string} event
 * @param {Function} callback
 */
export function off(event, callback) {
  if (!listeners[event]) return;
  const idx = listeners[event].indexOf(callback);
  if (idx !== -1) listeners[event].splice(idx, 1);
}

/**
 * Emit an event to all subscribers.
 * @param {string} event
 * @param {*} data
 */
export function emit(event, data) {
  if (!listeners[event]) return;
  for (let i = 0; i < listeners[event].length; i++) {
    listeners[event][i](data);
  }
}
