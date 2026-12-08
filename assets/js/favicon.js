/* Favicon pack — draws every icon at its exact pixel size. */

import { readableOn, mix } from './utils.js';
import { roundRect } from './canvas-kit.js';

export const ICON_SIZES = [16, 32, 180, 192, 512];

export const ICON_FILES = {
  16: 'favicon-16x16.png',
  32: 'favicon-32x32.png',
  180: 'apple-touch-icon.png',
  192: 'android-chrome-192x192.png',
  512: 'android-chrome-512x512.png',
};

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const SANS = 'Inter, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

function shapePath(ctx, size, shape) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  } else if (shape === 'square') {
    ctx.rect(0, 0, size, size);
  } else {
    roundRect(ctx, 0, 0, size, size, size * 0.23);
  }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{size:number, emoji?:string, initials?:string, colorA:string, colorB:string, shape:string, image?:HTMLImageElement|null}} spec
 */
export function drawIcon(canvas, spec) {
  const { size, emoji, initials, colorA, colorB, shape = 'rounded', image = null } = spec;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.clearRect(0, 0, size, size);

  shapePath(ctx, size, shape);
  ctx.save();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // top-left sheen
  const sheen = ctx.createRadialGradient(size * 0.28, size * 0.16, 0, size * 0.28, size * 0.16, size * 1.05);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  if (image && image.width && image.height) {
    const pad = size * 0.16;
    const box = size - pad * 2;
    const ratio = Math.min(box / image.width, box / image.height);
    const w = image.width * ratio;
    const h = image.height * ratio;
    ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
  } else if (emoji) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(size * 0.62)}px ${EMOJI_FONT}`;
    ctx.fillText(emoji, size / 2, size * 0.53);
  } else {
    const text = (initials || 'S').trim().slice(0, 3).toUpperCase() || 'S';
    const ink = readableOn(mix(colorA, colorB, 0.5));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(size * (text.length > 1 ? 0.42 : 0.54));
    ctx.font = `700 ${fontSize}px ${SANS}`;
    ctx.fillStyle = ink;
    ctx.fillText(text, size / 2, size * 0.54);
  }
  ctx.restore();

  // hairline edge keeps light icons from bleeding into white backgrounds
  shapePath(ctx, size, shape);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = Math.max(1, size * 0.008);
  ctx.stroke();
  ctx.restore();
}

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image decode failed')); };
    img.src = url;
  });
}

export function buildManifest({ name, shortName, colorA, colorB }) {
  const data = {
    name: name || 'Your app',
    short_name: shortName || (name || 'App').slice(0, 12),
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
    theme_color: colorA,
    background_color: colorB,
    display: 'standalone',
    start_url: '/',
  };
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function buildTags({ themeColor, icon16 = true }) {
  return `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
${icon16 ? '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n' : ''}<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${themeColor}">`;
}

/** Small readable stand-in used in social previews / avatar chips. */
export function initialsOf(text, fallback = 'S') {
  const value = String(text || '').trim();
  if (!value) return fallback;
  const parts = value.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return value.slice(0, 2).toUpperCase();
}
