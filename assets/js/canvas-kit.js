/* Canvas typography kit — used by every OG template. All templates draw
   in a 1200×630 coordinate space and are scaled to whatever canvas they
   land on, so thumbnails and the full export are pixel-identical. */

export const FONTS = {
  sans: 'Inter, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, -apple-system, sans-serif',
  serif: '"Instrument Serif", Georgia, "Times New Roman", serif',
  serifKo: '"Nanum Myeongjo", "Instrument Serif", Georgia, serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

export function fontString(weight, size, family = 'sans') {
  return `${weight} ${size}px ${FONTS[family] || FONTS.sans}`;
}

export const supportsLetterSpacing = (() => {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!('letterSpacing' in ctx)) return false;
    ctx.font = '20px sans-serif';
    const before = ctx.measureText('iii').width;
    ctx.letterSpacing = '10px';
    return ctx.measureText('iii').width > before;
  } catch { return false; }
})();

export function setFont(ctx, weight, size, family = 'sans', tracking = 0) {
  ctx.font = fontString(weight, size, family);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking}px`;
  return ctx;
}

export function measure(ctx, text) {
  return ctx.measureText(text).width;
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** Greedy wrap with a character-level fallback (Korean / long URLs). */
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
  if (!words[0]) return [];
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(ctx, candidate) <= maxWidth) { line = candidate; continue; }
    if (line) lines.push(line);
    if (measure(ctx, word) > maxWidth) {
      let chunk = '';
      for (const ch of word) {
        if (chunk && measure(ctx, chunk + ch) > maxWidth) { lines.push(chunk); chunk = ch; }
        else chunk += ch;
      }
      line = chunk;
    } else {
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function clipToWidth(ctx, text, maxWidth) {
  if (measure(ctx, text) <= maxWidth) return text;
  const chars = [...text];
  while (chars.length && measure(ctx, `${chars.join('')}…`) > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

/**
 * Shrinks until the text fits the box, then clips to maxLines.
 * @returns {{size:number, lines:string[], lineHeight:number}}
 */
export function fitText(ctx, text, opts) {
  const {
    maxWidth, maxLines = 3, size = 80,
    minSize = Math.max(12, Math.round(size * 0.42)),
    weight = 600, family = 'sans', tracking = 0, lineHeight = 1.08,
  } = opts;
  if (!String(text || '').trim()) return { size, lines: [], lineHeight: size * lineHeight };
  let current = size;
  for (;;) {
    setFont(ctx, weight, current, family, tracking);
    const lines = wrapText(ctx, text, maxWidth);
    let widest = 0;
    for (const line of lines) widest = Math.max(widest, measure(ctx, line));
    if ((lines.length <= maxLines && widest <= maxWidth + 0.5) || current <= minSize) {
      let out = lines;
      if (out.length > maxLines) {
        out = out.slice(0, maxLines);
        out[maxLines - 1] = clipToWidth(ctx, `${out[maxLines - 1]} `, maxWidth);
      }
      return { size: current, lines: out, lineHeight: current * lineHeight };
    }
    current = Math.max(minSize, Math.round(current * 0.945));
  }
}

/** Draws fitting text so its last baseline sits at `bottom`; returns the box. */
export function drawFitted(ctx, text, opts) {
  const fit = fitText(ctx, text, opts);
  const { x, bottom, color, align = 'left', weight = 600, family = 'sans', tracking = 0 } = opts;
  if (!fit.lines.length) return { ...fit, top: bottom, height: 0 };
  setFont(ctx, weight, fit.size, family, tracking);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  const first = bottom - (fit.lines.length - 1) * fit.lineHeight;
  fit.lines.forEach((line, i) => ctx.fillText(line, x, first + i * fit.lineHeight));
  ctx.textAlign = 'left';
  return { ...fit, top: first - fit.size * 0.78, height: (fit.lines.length - 1) * fit.lineHeight + fit.size * 0.78 };
}

/**
 * Fits text inside a vertical band and centers it there. Shrinks the type
 * until the block fits `top..bottom`, so long headlines never collide with
 * badges or footer elements.
 */
export function drawFittedIn(ctx, text, opts) {
  const {
    x, top, bottom, color, align = 'left', weight = 600, family = 'sans', tracking = 0,
    maxWidth, maxLines = 3, lineHeight = 1.08,
  } = opts;
  const minSize = opts.minSize ?? Math.max(12, Math.round((opts.size || 80) * 0.42));
  let size = opts.size || 80;
  let fit = fitText(ctx, text, { maxWidth, maxLines, size, weight, family, tracking, lineHeight, minSize });
  const heightOf = (f) => (f.lines.length ? (f.lines.length - 1) * f.lineHeight + f.size * 0.78 : 0);
  let blockH = heightOf(fit);
  let guard = 0;
  while (blockH > bottom - top && fit.size > minSize && guard < 24) {
    size = Math.max(minSize, Math.round(fit.size * 0.94));
    fit = fitText(ctx, text, { maxWidth, maxLines, size, weight, family, tracking, lineHeight, minSize });
    blockH = heightOf(fit);
    guard += 1;
  }
  const boxTop = top + Math.max(0, (bottom - top - blockH) / 2);
  if (!fit.lines.length) return { ...fit, top: boxTop, bottom: boxTop, height: 0 };
  setFont(ctx, weight, fit.size, family, tracking);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  const first = boxTop + fit.size * 0.78;
  fit.lines.forEach((line, i) => ctx.fillText(line, x, first + i * fit.lineHeight));
  ctx.textAlign = 'left';
  return { ...fit, top: boxTop, bottom: boxTop + blockH, height: blockH };
}

/** Two-line subtitle that starts just under a title box; returns the bottom baseline. */
export function drawSub(ctx, text, opts) {
  const { x, baseline, maxWidth, size = 25, family = 'sans', color = '#9AA2AC', maxLines = 2, align = 'left', weight = 400, lineHeight = 1.5 } = opts;
  const sub = fitText(ctx, text, { maxWidth, maxLines, size, weight, family, lineHeight });
  if (!sub.lines.length) return baseline;
  drawLines(ctx, sub.lines, { x, baseline, size: sub.size, lineHeight: sub.lineHeight, weight, family, color, align });
  return baseline + (sub.lines.length - 1) * sub.lineHeight;
}

/** Draws lines from a top baseline (first line baseline = `baseline`). */
export function drawLines(ctx, lines, opts) {
  const { x, baseline, size, lineHeight, weight = 500, family = 'sans', color = '#fff', align = 'left', tracking = 0 } = opts;
  if (!lines.length) return baseline;
  setFont(ctx, weight, size, family, tracking);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  lines.forEach((line, i) => ctx.fillText(line, x, baseline + i * lineHeight));
  ctx.textAlign = 'left';
  return baseline + (lines.length - 1) * lineHeight + size * 0.78;
}

export function drawText(ctx, text, opts) {
  const {
    x = 0, baseline = 0, size = 24, weight = 500, family = 'sans',
    color = '#fff', align = 'left', tracking = 0, maxWidth,
  } = opts;
  setFont(ctx, weight, size, family, tracking);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  const str = maxWidth ? clipToWidth(ctx, text, maxWidth) : text;
  ctx.fillText(str, x, baseline);
  ctx.textAlign = 'left';
  return measure(ctx, str);
}

export function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/* Relative luminance, for picking text on arbitrary accents. */
export function contrastInk(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55 ? '#101215' : '#FFFFFF';
}
