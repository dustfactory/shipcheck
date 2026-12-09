/* License handling.

   Two ways in:
   - the demo key (CONFIG.DEMO_LICENSE) unlocks the preview locally, no
     payment, for screenshots and for anyone comparing before buying;
   - a real Gumroad license key is checked against Gumroad's public
     licenses/verify API (product_id = ShipCheck Pro) and Pro opens here
     only when Gumroad says the key belongs to a live, unrefunded sale.

   The rest of the app only asks isPro(), so the async step stays inside
   applyKey(). A verified key is remembered in localStorage, which is what
   makes the license survive a reload without calling Gumroad every time. */

import { CONFIG } from './config.js';
import { loadState, saveState } from './utils.js';

const STORAGE = `${CONFIG.STORAGE_KEY}.license`;
const VERIFY_TIMEOUT_MS = 12000;
let listeners = new Set();
let current = loadState(STORAGE) || { key: '', demo: false, verified: false };

export function isPro() {
  if (!current || !current.key) return false;
  if (current.demo) return isDemoKey(current.key);
  return Boolean(current.verified);
}

export function isDemoKey(key) {
  return String(key || '').trim().toUpperCase() === CONFIG.DEMO_LICENSE.toUpperCase();
}

export function isGumroadKeyFormat(key) {
  return CONFIG.GUMROAD_LICENSE_PATTERN.test(String(key || '').trim());
}

export function isValidKey(key) {
  return isDemoKey(key) || isGumroadKeyFormat(key);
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

/** Checks a Gumroad key. Resolves to { ok, reason, purchase }. */
async function verifyWithGumroad(key) {
  const body = new URLSearchParams();
  body.set('product_id', CONFIG.GUMROAD_PRODUCT_ID);
  body.set('license_key', key);

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS) : null;

  let res;
  try {
    res = await fetch(CONFIG.GUMROAD_VERIFY_URL, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: controller ? controller.signal : undefined,
    });
  } catch {
    return { ok: false, reason: 'network' };
  } finally {
    if (timer) clearTimeout(timer);
  }

  /* Gumroad answers an unknown key with HTTP 404 and a JSON body
     {success:false, message:"That license does not exist…"}, so the body
     decides, not the status code. */
  let data = null;
  try {
    data = await res.json();
  } catch {
    return { ok: false, reason: 'network' };
  }

  if (!data || data.success !== true) return { ok: false, reason: 'invalid' };

  const purchase = data.purchase || {};
  if (purchase.refunded || purchase.chargebacked || purchase.disputed || purchase.subscription_cancelled) {
    return { ok: false, reason: 'refunded' };
  }
  return { ok: true, purchase };
}

/** Applies a typed key. Demo keys unlock at once; Gumroad keys are verified. */
export async function applyKey(raw) {
  const key = String(raw || '').trim().toUpperCase();
  if (!key) return { ok: false, reason: 'format' };

  if (isDemoKey(key)) {
    commit({ key, demo: true, verified: true });
    return { ok: true, demo: true };
  }

  if (!isGumroadKeyFormat(key)) return { ok: false, reason: 'format' };

  const result = await verifyWithGumroad(key);
  if (!result.ok) return result;

  const purchase = result.purchase;
  commit({
    key,
    demo: false,
    verified: true,
    verifiedAt: Date.now(),
    product: purchase.product_name || 'ShipCheck Pro',
    email: purchase.email || '',
  });
  return { ok: true, demo: false };
}

export function unlockDemo() {
  commit({ key: CONFIG.DEMO_LICENSE, demo: true, verified: true });
  return true;
}

export function clearLicense() {
  commit({ key: '', demo: false, verified: false });
}
