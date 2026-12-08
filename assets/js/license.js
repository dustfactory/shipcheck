/* Local license handling for the MVP.

   This is deliberately offline: a key is checked by shape so the Pro flow
   can be demoed without a server. Before selling, swap `isValidKey` for a
   Polar/Gumroad license validation call (or a signed-key check) — the rest
   of the app only asks isPro(). */

import { CONFIG } from './config.js';
import { loadState, saveState } from './utils.js';

const STORAGE = `${CONFIG.STORAGE_KEY}.license`;
let listeners = new Set();
let current = loadState(STORAGE) || { key: '', demo: false };

export function isPro() {
  return Boolean(current && current.key && isValidKey(current.key));
}

export function isValidKey(key) {
  return CONFIG.LICENSE_PATTERN.test(String(key || '').trim());
}

export function isDemo() {
  return Boolean(current && current.demo);
}

export function licenseKey() {
  return current.key || '';
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function commit(next) {
  current = next;
  saveState(STORAGE, current);
  listeners.forEach((fn) => fn(current));
  return isPro();
}

/** Applies a typed key. Demo keys unlock the preview without a payment. */
export function applyKey(raw) {
  const key = String(raw || '').trim().toUpperCase();
  if (!isValidKey(key)) return { ok: false, reason: 'format' };
  const demo = key === CONFIG.DEMO_LICENSE.toUpperCase();
  commit({ key, demo });
  return { ok: true, demo };
}

export function unlockDemo() {
  commit({ key: CONFIG.DEMO_LICENSE, demo: true });
  return true;
}

export function clearLicense() {
  commit({ key: '', demo: false });
}
