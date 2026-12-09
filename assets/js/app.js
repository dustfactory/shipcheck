/* ShipCheck — app wiring. Zero build step, ES modules only. */

import { CONFIG } from './config.js';
import { initLang, getLang, t, onLangChange } from './i18n.js';
import {
  $, $$, debounce, downloadBlob, downloadCanvas, canvasToBytes, copyText,
  toast, loadState, saveState, normalizeHex,
} from './utils.js';
import { drawOG, TEMPLATES, FREE_TEMPLATE, getTemplate, normalizeDesign } from './og-templates.js';
import { createZip } from './zip.js';
import { buildMeta, domainOf, resolveAsset } from './meta-generator.js';
import { ICON_SIZES, ICON_FILES, drawIcon, loadImage, buildManifest, buildTags } from './favicon.js';
import { updateSocial, initSocialTabs } from './social.js';
import * as license from './license.js';

/* ---------- default copy per language ---------- */
const COPY = {
  en: {
    ogTitle: 'Ship your idea before the weekend',
    ogSub: 'OG image, meta tags and favicon pack — one pass.',
    ogBadge: 'PRE-LAUNCH KIT',
    metaTitle: 'ShipCheck — Pre-launch kit for solo developers',
    metaDesc: 'Generate OG images, meta tags and favicon packs for your launch in one pass. No backend, no design tools.',
  },
  ko: {
    ogTitle: '주말 전에 아이디어를 세상에',
    ogSub: 'OG 이미지·메타 태그·파비콘을 한 번에.',
    ogBadge: '출시 전 점검 키트',
    metaTitle: 'ShipCheck — 혼자 만드는 사람의 출시 전 점검 키트',
    metaDesc: 'OG 이미지, 메타 태그, 파비콘 팩을 한 번에 만드세요. 서버도 디자인 툴도 필요 없습니다.',
  },
};

const ACCENT_PRESETS = ['#C9F76F', '#7DD3FC', '#A78BFA', '#FB7185', '#FDBA74', '#E9E4D8'];
const FAV_GRADIENTS = [
  ['#C9F76F', '#4ADE80'],
  ['#7DD3FC', '#818CF8'],
  ['#F0ABFC', '#FB7185'],
  ['#FDBA74', '#EF4444'],
  ['#E9E4D8', '#A3A29B'],
];

const saved = loadState(CONFIG.STORAGE_KEY) || {};
const initialCopy = COPY[saved.lang === 'ko' ? 'ko' : 'en'];
const state = {
  lang: saved.lang === 'ko' ? 'ko' : 'en',
  theme: saved.theme === 'light' ? 'light' : 'dark',
  og: {
    template: saved.og?.template || FREE_TEMPLATE,
    title: saved.og?.title ?? initialCopy.ogTitle,
    subtitle: saved.og?.subtitle ?? initialCopy.ogSub,
    badge: saved.og?.badge ?? initialCopy.ogBadge,
    domain: saved.og?.domain ?? 'dustfactory.github.io/shipcheck',
    accent: normalizeHex(saved.og?.accent || '#C9F76F'),
    font: ['auto', 'sans', 'serif', 'mono'].includes(saved.og?.font) ? saved.og.font : 'auto',
  },
  meta: {
    title: saved.meta?.title ?? initialCopy.metaTitle,
    description: saved.meta?.description ?? initialCopy.metaDesc,
    url: saved.meta?.url ?? 'https://dustfactory.github.io/shipcheck/',
    handle: saved.meta?.handle ?? '',
    theme: saved.meta?.theme ?? '#08090B',
    image: saved.meta?.image ?? '/og-image.png',
    robots: saved.meta?.robots ?? 'index, follow',
    jsonld: saved.meta?.jsonld ?? 'SoftwareApplication',
  },
  fav: {
    emoji: saved.fav?.emoji ?? '🚀',
    initials: saved.fav?.initials ?? 'S',
    colorA: normalizeHex(saved.fav?.colorA || '#C9F76F'),
    colorB: normalizeHex(saved.fav?.colorB || '#4ADE80'),
    shape: saved.fav?.shape ?? 'rounded',
  },
};

const uploaded = { logo: null, name: '' };
let built = null;             // last meta build
let metaTab = 'html';

const ogCanvas = $('#og-canvas');
const heroCanvas = $('#hero-canvas');

/* ---------- persistence ---------- */
const persist = debounce(() => {
  saveState(CONFIG.STORAGE_KEY, {
    lang: state.lang,
    theme: state.theme,
    og: state.og,
    meta: state.meta,
    fav: state.fav,
  });
}, 350);

/* ---------- theme ---------- */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  $('#theme-toggle')?.setAttribute('aria-pressed', String(theme === 'light'));
  persist();
}

/* ---------- template grid ---------- */
function templateLabel(tpl) {
  return tpl.name[getLang()] || tpl.name.en;
}

function buildTemplateGrid() {
  const host = $('#og-templates');
  host.innerHTML = '';
  TEMPLATES.forEach((tpl) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tpl';
    btn.dataset.template = tpl.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.og.template === tpl.id));
    btn.setAttribute('aria-label', `${templateLabel(tpl)}${tpl.pro ? ' — Pro' : ''}`);

    const thumb = document.createElement('span');
    thumb.className = 'tpl__thumb';
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 252;
    thumb.appendChild(canvas);
    if (tpl.pro && !license.isPro()) {
      const lock = document.createElement('span');
      lock.className = 'tpl__lock';
      lock.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8.2 10.5V8a3.8 3.8 0 017.6 0v2.5"/></svg>';
      thumb.appendChild(lock);
    }

    const row = document.createElement('span');
    row.className = 'tpl__row';
    const name = document.createElement('span');
    name.className = 'tpl__name';
    name.textContent = templateLabel(tpl);
    const flag = document.createElement('span');
    flag.className = `tpl__flag ${tpl.pro ? 'tpl__flag--pro' : 'tpl__flag--free'}`;
    flag.textContent = tpl.pro ? 'PRO' : 'FREE';
    row.append(name, flag);
    btn.append(thumb, row);

    btn.addEventListener('click', () => selectTemplate(tpl.id));
    host.appendChild(btn);

    drawOG(canvas, { ...state.og, template: tpl.id });
  });
}

function selectTemplate(id) {
  state.og.template = id;
  $$('#og-templates .tpl').forEach((el) => {
    el.setAttribute('aria-checked', String(el.dataset.template === id));
  });
  renderAll();
  persist();
}

/* ---------- swatches ---------- */
function buildSwatches() {
  const host = $('#og-swatches');
  host.innerHTML = '';
  ACCENT_PRESETS.forEach((color) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.style.background = color;
    b.dataset.color = color;
    b.setAttribute('aria-label', `Accent ${color}`);
    b.setAttribute('aria-pressed', String(state.og.accent.toLowerCase() === color.toLowerCase()));
    b.addEventListener('click', () => {
      state.og.accent = color;
      $('#og-accent').value = color;
      buildSwatches();
      renderAll();
      persist();
    });
    host.appendChild(b);
  });

  const favHost = $('#fav-swatches');
  if (!favHost) return;
  favHost.innerHTML = '';
  FAV_GRADIENTS.forEach(([a, b]) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'swatch';
    sw.style.background = `linear-gradient(135deg, ${a}, ${b})`;
    sw.setAttribute('aria-label', `Gradient ${a} to ${b}`);
    sw.setAttribute('aria-pressed', String(state.fav.colorA === a && state.fav.colorB === b));
    sw.addEventListener('click', () => {
      state.fav.colorA = a;
      state.fav.colorB = b;
      $('#fav-color-a').value = a;
      $('#fav-color-b').value = b;
      buildSwatches();
      renderFavicons();
      persist();
    });
    favHost.appendChild(sw);
  });
}

/* ---------- OG render ---------- */
function readDesign() {
  return normalizeDesign({ ...state.og });
}

function renderOG() {
  const design = readDesign();
  drawOG(ogCanvas, design);
  drawOG(heroCanvas, design);
  updateEchoes(design);

  const tpl = getTemplate(design.template);
  const locked = tpl.pro && !license.isPro();
  $('#og-lock').hidden = !locked;
  const hint = $('#og-hint');
  if (locked) hint.textContent = t('og.locked');
  else if (license.isPro()) hint.textContent = t('og.proHint');
  else hint.textContent = t('og.freeHint');

  updateSocialDebounced();
}

function updateEchoes(design = readDesign()) {
  $('#hero-domain').textContent = design.domain || 'your.site';
  $('#hero-title-echo').textContent = design.title || 'Your launch';
  $('#hero-desc-echo').textContent = state.meta.description || design.subtitle || '';
}

const updateSocialDebounced = debounce(() => {
  const design = readDesign();
  const brand = brandName();
  updateSocial({
    image: ogCanvas.toDataURL('image/png'),
    title: design.title || state.meta.title,
    description: state.meta.description || design.subtitle,
    domain: domainOf(state.meta.url) || design.domain,
    brand,
    initials: state.fav.initials || brand.slice(0, 2),
    handle: state.meta.handle,
  });
}, 160);

/* ---------- meta ---------- */
function brandName() {
  const raw = String(state.meta.title || '').split(/\s[—–|·]\s|\s-\s/)[0].trim();
  return raw || domainOf(state.meta.url) || 'ShipCheck';
}

function metaInput() {
  return { ...state.meta, locale: getLang() };
}

function renderMeta() {
  built = buildMeta(metaInput());
  const map = { html: built.html, robots: built.robots, sitemap: built.sitemap };
  $('#meta-output').textContent = map[metaTab];
  $('#meta-foot').textContent = built.url
    ? t('meta.footOk', { url: built.url })
    : t('meta.footNoUrl');

  const mt = $('#meta-title-count');
  mt.textContent = `${state.meta.title.length}/60`;
  mt.classList.toggle('is-over', state.meta.title.length > 60);
  const md = $('#meta-desc-count');
  md.textContent = `${state.meta.description.length}/160`;
  md.classList.toggle('is-over', state.meta.description.length > 160);
}

function setMetaTab(tab) {
  metaTab = tab;
  $$('#meta-tabs .tab').forEach((el) => {
    const on = el.dataset.tab === tab;
    el.classList.toggle('is-active', on);
    el.setAttribute('aria-selected', String(on));
  });
  renderMeta();
}

/* ---------- favicon ---------- */
const DISPLAY = { 16: 16, 32: 32, 180: 64, 192: 64, 512: 72 };
const favCanvases = new Map();

function buildFaviconGrid() {
  const host = $('#fav-previews');
  host.innerHTML = '';
  ICON_SIZES.forEach((size) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-item';
    btn.title = `${ICON_FILES[size]} · ${size}×${size}`;
    const box = document.createElement('span');
    box.className = 'icon-item__box';
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const d = DISPLAY[size] || size;
    canvas.style.width = `${d}px`;
    canvas.style.height = `${d}px`;
    box.appendChild(canvas);
    const label = document.createElement('span');
    label.className = 'icon-item__label';
    label.textContent = `${size}×${size}`;
    btn.append(box, label);
    btn.addEventListener('click', async () => {
      await downloadCanvas(canvas, ICON_FILES[size]);
      toast(t('toast.downloaded', { file: ICON_FILES[size] }));
    });
    host.appendChild(btn);
    favCanvases.set(size, canvas);
  });
}

function favSpec(size) {
  return {
    size,
    emoji: state.fav.emoji.trim(),
    initials: state.fav.initials,
    colorA: state.fav.colorA,
    colorB: state.fav.colorB,
    shape: state.fav.shape,
    image: uploaded.logo,
  };
}

function renderFavicons() {
  ICON_SIZES.forEach((size) => {
    const canvas = favCanvases.get(size);
    if (canvas) drawIcon(canvas, favSpec(size));
  });
  const manifest = buildManifest({
    name: brandName(),
    shortName: brandName().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 12),
    colorA: state.fav.colorA,
    colorB: state.fav.colorB,
  });
  $('#fav-manifest').textContent = manifest;
  $('#fav-tags').textContent = buildTags({ themeColor: state.meta.theme });
  $('#fav-file-label').textContent = uploaded.name || t('fav.upload');
  $('#fav-clear-image').hidden = !uploaded.logo;
}

/* ---------- render all ---------- */
function renderAll() {
  renderOG();
  renderMeta();
  renderFavicons();
  updateLicenseStatus();
}

/* ---------- license / pro ---------- */
function updateLicenseStatus() {
  const pro = license.isPro();
  const demo = license.isDemo();
  const text = pro
    ? (demo ? t('license.demoActive') : t('license.active', { key: license.licenseKey() }))
    : t('license.free');
  ['#license-status', '#license-status-modal'].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-ok', pro);
    el.classList.remove('is-err');
  });
  const pageInput = $('#license-input');
  if (pageInput && document.activeElement !== pageInput) pageInput.value = license.licenseKey();
  const modalInput = $('#license-input-modal');
  if (modalInput && !modalInput.value && document.activeElement !== modalInput) modalInput.value = license.licenseKey();  $$('[data-gate="pro"]').forEach((el) => el.classList.toggle('is-locked', !pro));
  document.documentElement.dataset.pro = pro ? 'on' : 'off';
}

function onLicenseChange() {
  buildTemplateGrid();
  renderOG();
  updateLicenseStatus();
}

function openPro() {
  const modal = $('#pro-modal');
  if (!modal) return;
  if (typeof modal.showModal === 'function' && !modal.open) modal.showModal();
  else modal.setAttribute('open', '');
}

function wantPro() {
  openPro();
  toast(t('toast.proRequired'));
}

const LICENSE_ERRORS = {
  format: 'toast.invalidKey',
  invalid: 'toast.licenseInvalid',
  refunded: 'toast.licenseRefunded',
  network: 'toast.licenseNetwork',
};

function setLicenseStatus(statusEl, text, state) {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.classList.remove('is-ok', 'is-err');
  if (state) statusEl.classList.add(`is-${state}`);
}

function setLicenseBusy(input, statusEl, button, busy) {
  if (button) {
    button.disabled = busy;
    button.classList.toggle('is-loading', busy);
  }
  if (input) {
    input.disabled = busy;
    input.setAttribute('aria-busy', busy ? 'true' : 'false');
  }
  if (busy) setLicenseStatus(statusEl, t('license.checking'));
}

/* Gumroad keys are verified with their API, so this is async: the button
   spins while we wait, and each failure reason gets its own message. */
async function applyLicenseFrom(input, statusEl, button) {
  if (!input) return;
  const raw = String(input.value || '').trim();
  const looksLikeGumroad = license.isGumroadKeyFormat(raw);
  if (looksLikeGumroad) setLicenseBusy(input, statusEl, button, true);

  let res;
  try {
    res = await license.applyKey(raw);
  } catch {
    res = { ok: false, reason: 'network' };
  }

  setLicenseBusy(input, statusEl, button, false);

  if (!res.ok) {
    const message = t(LICENSE_ERRORS[res.reason] || 'toast.invalidKey');
    setLicenseStatus(statusEl, message, 'err');
    toast(message, 'error');
    return;
  }

  onLicenseChange();
  setLicenseStatus(
    statusEl,
    res.demo ? t('license.demoActive') : t('license.active', { key: license.licenseKey() }),
    'ok',
  );
  toast(res.demo ? t('toast.demoUnlocked') : t('toast.proUnlocked'));
}

/* ---------- exports ---------- */
function ogCanvasFor(design, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = CONFIG.OG.width * scale;
  canvas.height = CONFIG.OG.height * scale;
  drawOG(canvas, design);
  return canvas;
}

async function downloadPNG(target, filename) {
  await downloadCanvas(target, filename);
  toast(t('toast.downloaded', { file: filename }));
}

async function downloadCurrentOG() {
  const design = readDesign();
  const tpl = getTemplate(design.template);
  if (tpl.pro && !license.isPro()) return wantPro();
  await downloadPNG(ogCanvas, 'og-image.png');
}

async function downloadAllVariants() {
  if (!license.isPro()) return wantPro();
  const design = readDesign();
  const files = [];
  for (const tpl of TEMPLATES) {
    const canvas = ogCanvasFor({ ...design, template: tpl.id });
    files.push({ name: `og/og-${tpl.id}.png`, data: await canvasToBytes(canvas) });
    canvas.width = 1; canvas.height = 1;
  }
  downloadBlob(createZip(files), 'og-variants.zip');
  toast(t('toast.downloaded', { file: 'og-variants.zip' }));
}

async function downloadIconPack() {
  if (!license.isPro()) return wantPro();
  const files = [];
  for (const size of ICON_SIZES) {
    const canvas = document.createElement('canvas');
    drawIcon(canvas, favSpec(size));
    files.push({ name: ICON_FILES[size], data: await canvasToBytes(canvas) });
  }
  const manifest = buildManifest({
    name: brandName(),
    shortName: brandName().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 12),
    colorA: state.fav.colorA,
    colorB: state.fav.colorB,
  });
  files.push({ name: 'site.webmanifest', data: manifest });
  downloadBlob(createZip(files), 'favicons.zip');
  toast(t('toast.downloaded', { file: 'favicons.zip' }));
}

function bundleReadme() {
  return `ShipCheck kit
Generated ${new Date().toISOString().slice(0, 10)}

og-image.png           1200x630 social card (current template)
og/                    every template at 1200x630
favicon-16x16.png
favicon-32x32.png
apple-touch-icon.png   180x180
android-chrome-192x192.png
android-chrome-512x512.png
site.webmanifest
meta.html              paste inside <head>
robots.txt
sitemap.xml

Deploy: drop the PNGs at the site root, paste meta.html into <head>,
and keep robots.txt / sitemap.xml at the root too.
`;
}

async function downloadBundle(button) {
  if (!license.isPro()) return wantPro();
  const design = readDesign();
  button?.classList.add('is-loading');
  toast(t('toast.bundleStart'));
  try {
    const files = [];
    for (const tpl of TEMPLATES) {
      const canvas = ogCanvasFor({ ...design, template: tpl.id });
      files.push({ name: `og/og-${tpl.id}.png`, data: await canvasToBytes(canvas) });
      canvas.width = 1; canvas.height = 1;
    }
    const current = ogCanvasFor(design);
    files.push({ name: 'og-image.png', data: await canvasToBytes(current) });

    for (const size of ICON_SIZES) {
      const canvas = document.createElement('canvas');
      drawIcon(canvas, favSpec(size));
      files.push({ name: ICON_FILES[size], data: await canvasToBytes(canvas) });
    }

    const manifest = buildManifest({
      name: brandName(),
      shortName: brandName().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 12),
      colorA: state.fav.colorA,
      colorB: state.fav.colorB,
    });
    files.push({ name: 'site.webmanifest', data: manifest });
    files.push({ name: 'meta.html', data: built.html });
    files.push({ name: 'robots.txt', data: built.robots });
    files.push({ name: 'sitemap.xml', data: built.sitemap });
    files.push({ name: 'README.txt', data: bundleReadme() });

    const name = 'shipcheck-kit.zip';
    downloadBlob(createZip(files), name);
    toast(t('toast.bundleDone', { file: name }));
  } catch (err) {
    console.error(err);
    toast(t('toast.bundleFailed'), 'error');
  } finally {
    button?.classList.remove('is-loading');
  }
}

/* ---------- field binding ---------- */
function bindText(selector, obj, key, after) {
  const el = $(selector);
  if (!el) return;
  el.value = obj[key] ?? '';
  el.addEventListener('input', () => {
    obj[key] = el.value;
    after();
  });
}

function fillOGFromCopy() {
  const copy = COPY[getLang()] || COPY.en;
  state.og.title = copy.ogTitle;
  state.og.subtitle = copy.ogSub;
  state.og.badge = copy.ogBadge;
  $('#og-title').value = state.og.title;
  $('#og-subtitle').value = state.og.subtitle;
  $('#og-badge').value = state.og.badge;
  renderAll();
  persist();
}

function bindFields() {
  bindText('#og-title', state.og, 'title', () => {
    $('#og-title-count').textContent = String(state.og.title.length);
    renderOG();
    persist();
  });
  bindText('#og-subtitle', state.og, 'subtitle', () => {
    $('#og-sub-count').textContent = String(state.og.subtitle.length);
    renderOG();
    persist();
  });
  bindText('#og-badge', state.og, 'badge', () => { renderOG(); persist(); });
  bindText('#og-domain', state.og, 'domain', () => { renderOG(); persist(); });
  $('#og-title-count').textContent = String(state.og.title.length);
  $('#og-sub-count').textContent = String(state.og.subtitle.length);

  const accent = $('#og-accent');
  accent.value = state.og.accent;
  accent.addEventListener('input', () => {
    state.og.accent = normalizeHex(accent.value);
    buildSwatches();
    renderAll();
    persist();
  });

  const font = $('#og-font');
  font.value = state.og.font;
  font.addEventListener('change', () => { state.og.font = font.value; renderAll(); persist(); });

  // meta fields
  bindText('#meta-title', state.meta, 'title', () => { renderMeta(); updateSocialDebounced(); persist(); });
  bindText('#meta-desc', state.meta, 'description', () => { renderMeta(); updateEchoes(); updateSocialDebounced(); persist(); });
  bindText('#meta-url', state.meta, 'url', () => { renderMeta(); updateSocialDebounced(); persist(); });
  bindText('#meta-handle', state.meta, 'handle', () => { renderMeta(); updateSocialDebounced(); persist(); });
  bindText('#meta-image', state.meta, 'image', () => { renderMeta(); persist(); });

  const themeColor = $('#meta-theme-color');
  const themeText = $('#meta-theme');
  themeColor.value = normalizeHex(state.meta.theme, '#08090B');
  themeText.value = state.meta.theme;
  themeColor.addEventListener('input', () => {
    state.meta.theme = themeColor.value;
    themeText.value = themeColor.value;
    renderMeta(); renderFavicons(); persist();
  });
  themeText.addEventListener('input', () => {
    const v = themeText.value.trim();
    if (/^#?[0-9a-f]{6}$/i.test(v) || /^#?[0-9a-f]{3}$/i.test(v)) {
      const hex = normalizeHex(v, '#08090B');
      state.meta.theme = hex;
      themeColor.value = hex;
      renderMeta(); renderFavicons(); persist();
    } else {
      state.meta.theme = v;
      renderMeta();
      persist();
    }
  });

  const robots = $('#meta-robots');
  robots.value = state.meta.robots;
  robots.addEventListener('change', () => { state.meta.robots = robots.value; renderMeta(); persist(); });

  const jsonld = $('#meta-jsonld');
  jsonld.value = state.meta.jsonld;
  jsonld.addEventListener('change', () => { state.meta.jsonld = jsonld.value; renderMeta(); persist(); });

  // favicon fields
  bindText('#fav-emoji', state.fav, 'emoji', () => { renderFavicons(); persist(); });
  bindText('#fav-initials', state.fav, 'initials', () => { renderFavicons(); persist(); });
  const shape = $('#fav-shape');
  shape.value = state.fav.shape;
  shape.addEventListener('change', () => { state.fav.shape = shape.value; renderFavicons(); persist(); });

  ['colorA', 'colorB'].forEach((key) => {
    const input = $(`#fav-color-${key === 'colorA' ? 'a' : 'b'}`);
    input.value = state.fav[key];
    input.addEventListener('input', () => {
      state.fav[key] = normalizeHex(input.value);
      buildSwatches();
      renderFavicons();
      persist();
    });
  });

  const fileInput = $('#fav-file');
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      uploaded.logo = await loadImage(file);
      uploaded.name = file.name.length > 26 ? `${file.name.slice(0, 23)}…` : file.name;
      renderFavicons();
      toast(t('toast.imageLoaded'));
    } catch {
      uploaded.logo = null;
      toast(t('toast.imageError'), 'error');
    }
  });
  $('#fav-clear-image').addEventListener('click', () => {
    uploaded.logo = null;
    uploaded.name = '';
    fileInput.value = '';
    renderFavicons();
  });
}

/* ---------- meta actions ---------- */
function activeMetaText() {
  if (!built) built = buildMeta(metaInput());
  return { html: built.html, robots: built.robots, sitemap: built.sitemap }[metaTab];
}

/* ---------- fonts ---------- */
const CANVAS_FACES = [
  '400 26px Inter', '500 19px Inter', '600 80px Inter', '700 80px Inter',
  '400 19px "JetBrains Mono"', '500 19px "JetBrains Mono"', '600 58px "JetBrains Mono"',
  '400 100px "Instrument Serif"', 'italic 400 30px "Instrument Serif"',
  '400 100px "Nanum Myeongjo"',
];

function redrawCanvases() {
  const design = readDesign();
  drawOG(ogCanvas, design);
  drawOG(heroCanvas, design);
  TEMPLATES.forEach((tpl) => {
    const canvas = $(`#og-templates .tpl[data-template="${tpl.id}"] canvas`);
    if (canvas) drawOG(canvas, { ...design, template: tpl.id });
  });
  renderFavicons();
  updateSocialDebounced();
}

async function ensureCanvasFonts() {
  if (!document.fonts?.load) { redrawCanvases(); return; }
  try {
    await Promise.all(CANVAS_FACES.map((face) => document.fonts.load(face)));
  } catch { /* offline: system faces are already in place */ }
  redrawCanvases();
}

/* ---------- boot ---------- */
function boot() {
  applyTheme(state.theme);
  document.documentElement.dataset.pro = license.isPro() ? 'on' : 'off';

  initLang(state.lang);

  buildTemplateGrid();
  buildSwatches();
  buildFaviconGrid();
  bindFields();
  initSocialTabs();

  $('#og-accent').value = state.og.accent;
  $('#og-font').value = state.og.font;
  renderAll();

  /* language */
  onLangChange((lang) => {
    const prev = state.lang;
    state.lang = lang;
    const before = COPY[prev] || COPY.en;
    const after = COPY[lang] || COPY.en;
    const swap = (selector, from, to) => {
      const el = $(selector);
      if (el && el.value === from) {
        el.value = to;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    swap('#og-title', before.ogTitle, after.ogTitle);
    swap('#og-subtitle', before.ogSub, after.ogSub);
    swap('#og-badge', before.ogBadge, after.ogBadge);
    swap('#meta-title', before.metaTitle, after.metaTitle);
    swap('#meta-desc', before.metaDesc, after.metaDesc);
    buildTemplateGrid();
    renderAll();
    persist();
  });

  /* theme */
  $('#theme-toggle').addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  /* OG actions */
  $('#og-download').addEventListener('click', downloadCurrentOG);
  $('#og-download-all').addEventListener('click', downloadAllVariants);
  $('#og-example').addEventListener('click', () => { fillOGFromCopy(); toast(t('toast.reset')); });

  /* meta actions */
  $$('#meta-tabs .tab').forEach((tab) => tab.addEventListener('click', () => setMetaTab(tab.dataset.tab)));
  $('#meta-copy').addEventListener('click', async () => {
    const ok = await copyText(activeMetaText());
    toast(ok ? t('toast.copied') : t('toast.copyFailed'), ok ? 'default' : 'error');
  });
  $('#meta-download').addEventListener('click', () => {
    const map = {
      html: ['meta.html', 'text/html'],
      robots: ['robots.txt', 'text/plain'],
      sitemap: ['sitemap.xml', 'application/xml'],
    };
    const [name, type] = map[metaTab];
    downloadBlob(new Blob([activeMetaText()], { type: `${type};charset=utf-8` }), name);
    toast(t('toast.downloaded', { file: name }));
  });

  /* favicon actions */
  $('#fav-download-zip').addEventListener('click', downloadIconPack);
  $('#fav-copy-manifest').addEventListener('click', async () => {
    const ok = await copyText($('#fav-manifest').textContent);
    toast(ok ? t('toast.copied') : t('toast.copyFailed'), ok ? 'default' : 'error');
  });
  $('#fav-copy-tags').addEventListener('click', async () => {
    const ok = await copyText($('#fav-tags').textContent);
    toast(ok ? t('toast.copied') : t('toast.copyFailed'), ok ? 'default' : 'error');
  });

  /* bundle */
  const bundleBtn = $('#bundle-download');
  bundleBtn.addEventListener('click', () => downloadBundle(bundleBtn));

  /* pro modal */
  $$('[data-open-pro]').forEach((btn) => btn.addEventListener('click', openPro));
  const modal = $('#pro-modal');
  $('#pro-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
  $('#pro-checkout').addEventListener('click', () => {
    if (CONFIG.PRO_CHECKOUT_URL) window.open(CONFIG.PRO_CHECKOUT_URL, '_blank', 'noopener');
    else toast(t('toast.checkoutSoon'));
  });

  $('#license-apply').addEventListener('click', () => applyLicenseFrom($('#license-input'), $('#license-status'), $('#license-apply')));
  $('#license-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); applyLicenseFrom($('#license-input'), $('#license-status'), $('#license-apply')); }
  });
  $('#license-demo').addEventListener('click', () => {
    license.unlockDemo();
    onLicenseChange();
    toast(t('toast.demoUnlocked'));
  });
  $('#license-apply-modal').addEventListener('click', () => applyLicenseFrom($('#license-input-modal'), $('#license-status-modal'), $('#license-apply-modal')));
  $('#license-input-modal').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); applyLicenseFrom($('#license-input-modal'), $('#license-status-modal'), $('#license-apply-modal')); }
  });

  /* nav highlight */
  if ('IntersectionObserver' in window) {
    const links = $$('.nav a');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['og', 'meta', 'favicon', 'preview', 'pro'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* fonts arrive after first paint — redraw canvases with the real faces */
  ensureCanvasFonts();
  if (document.fonts?.ready) {
    const redraw = debounce(redrawCanvases, 150);
    document.fonts.ready.then(redraw);
    document.fonts.addEventListener?.('loadingdone', redraw);
  }
}

boot();
