/* Seven hand-drawn OG templates. Each draws in a 1200×630 space and is
   scaled to the target canvas, so thumbnails match the export exactly.
   Titles are fitted into a vertical band, so a one-line headline and a
   three-line headline both compose without touching badges or footers. */

import {
  setFont, drawFittedIn, drawSub, drawText, drawLines, fitText, roundRect, dot, measure, clipToWidth,
} from './canvas-kit.js';
import { withAlpha, mix, normalizeHex } from './utils.js';

const W = 1200;
const H = 630;

/* ---------- shared bits ---------- */
const fam = (d, fallback = 'sans') => (d.font === 'auto' ? fallback : d.font);

const HAS_HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;

/* Canvas font fallback only walks the stack for glyphs it can see, so Korean
   text in a serif template needs the Korean serif named first. */
/* Korean headline lines need more air than Latin display type. */
const lh = (d, base) => (HAS_HANGUL.test(d.title) ? Math.max(base, 1.14) : base);

function headFamily(d, fallback = 'sans') {
  const family = fam(d, fallback);
  if (family === 'serif' && HAS_HANGUL.test(d.title)) return 'serifKo';
  return family;
}

function plate(ctx, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, W, H);
}

function rule(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function softShadow(ctx, blur, alpha, offsetY = 18, color = '0,0,0') {
  ctx.shadowColor = `rgba(${color},${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = offsetY;
}
function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const safe = (text, max = 140) => String(text || '').slice(0, max);

/* ---------- 1. Minimal Dark (free) ---------- */
function minimalDark(ctx, d) {
  plate(ctx, '#08090B');
  radial(ctx, 200, 40, 660, [
    [0, withAlpha(d.accent, 0.17)],
    [0.45, withAlpha(d.accent, 0.045)],
    [1, 'rgba(0,0,0,0)'],
  ]);

  // ghost rings
  ctx.beginPath();
  ctx.arc(1030, 330, 250, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(d.accent, 0.13);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1030, 330, 330, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, 24.5, 24.5, W - 49, H - 49, 22);
  ctx.stroke();

  const pad = 88;
  if (d.domain) {
    drawText(ctx, `// ${safe(d.domain, 32).toUpperCase()}`, {
      x: W - 64, baseline: 92, size: 15, family: 'mono', tracking: 2.4,
      color: 'rgba(255,255,255,0.32)', align: 'right',
    });
  }

  if (d.badge) {
    ctx.fillStyle = d.accent;
    ctx.fillRect(pad, 86, 9, 9);
    drawText(ctx, safe(d.badge, 48).toUpperCase(), {
      x: pad + 22, baseline: 100, size: 19, family: 'mono', weight: 500,
      tracking: 3.4, color: withAlpha(d.accent, 0.94), maxWidth: 560,
    });
  }

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 158, bottom: 410, maxWidth: 900, maxLines: 3, size: 88, weight: 600,
    family: headFamily(d, 'sans'), tracking: -2.2, lineHeight: lh(d, 1.07), color: '#F5F7F9',
  });

  const ruleY = Math.min(box.bottom + 30, 470);
  ctx.fillStyle = d.accent;
  ctx.fillRect(pad, ruleY, 84, 5);

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: ruleY + 72, maxWidth: 760, size: 25, family: fam(d, 'sans'),
      color: '#9AA2AC', maxLines: 2,
    });
  }

  if (d.domain) {
    dot(ctx, pad + 4, 561, 4, d.accent);
    drawText(ctx, safe(d.domain, 40), {
      x: pad + 18, baseline: 568, size: 19, family: 'mono', color: '#737B85', tracking: 0.6,
    });
  }
}

/* ---------- 2. Gradient SaaS ---------- */
function gradientSaaS(ctx, d) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, mix('#0A0E1A', d.accent, 0.16));
  g.addColorStop(0.5, '#06080E');
  g.addColorStop(1, mix('#05060A', d.accent, 0.08));
  plate(ctx, g);

  radial(ctx, 1040, 80, 560, [
    [0, withAlpha(d.accent, 0.42)],
    [0.4, withAlpha(d.accent, 0.11)],
    [1, 'rgba(0,0,0,0)'],
  ]);
  radial(ctx, 60, 640, 520, [
    [0, withAlpha(mix(d.accent, '#38BDF8', 0.55), 0.20)],
    [1, 'rgba(0,0,0,0)'],
  ]);

  // dot matrix
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      dot(ctx, 830 + col * 26, 452 + row * 26, 1.7, 'rgba(255,255,255,0.13)');
    }
  }

  // ring
  ctx.beginPath();
  ctx.arc(1090, 566, 236, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(d.accent, 0.22);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pad = 88;
  if (d.badge) {
    setFont(ctx, 500, 17, 'mono', 3);
    const label = clipToWidth(ctx, safe(d.badge, 48).toUpperCase(), 520);
    const tw = measure(ctx, label);
    const bw = tw + 52;
    roundRect(ctx, pad, 82, bw, 44, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    dot(ctx, pad + 22, 104, 4, d.accent);
    drawText(ctx, label, {
      x: pad + 36, baseline: 111, size: 17, family: 'mono', weight: 500,
      tracking: 3, color: '#E4E9EF', maxWidth: 480,
    });
  }

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 172, bottom: 402, maxWidth: 880, maxLines: 3, size: 92, weight: 700,
    family: headFamily(d, 'sans'), tracking: -2.8, lineHeight: lh(d, 1.05), color: '#FFFFFF',
  });

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: box.bottom + 72, maxWidth: 740, size: 26,
      family: fam(d, 'sans'), color: 'rgba(255,255,255,0.72)', maxLines: 2,
    });
  }

  if (d.domain) {
    drawText(ctx, safe(d.domain, 40), {
      x: W - 88, baseline: 566, size: 19, family: 'mono',
      color: 'rgba(255,255,255,0.5)', align: 'right', tracking: 0.6,
    });
  }
}

/* ---------- 3. Terminal / Code ---------- */
function terminalCode(ctx, d) {
  plate(ctx, '#0A0C0E');
  radial(ctx, 600, -120, 780, [
    [0, withAlpha(d.accent, 0.10)],
    [1, 'rgba(0,0,0,0)'],
  ]);

  // window
  softShadow(ctx, 60, 0.45, 24);
  roundRect(ctx, 40, 40, W - 80, H - 88, 24);
  ctx.fillStyle = '#0F1317';
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // title bar
  ctx.save();
  roundRect(ctx, 40, 40, W - 80, H - 88, 24);
  ctx.clip();
  ctx.fillStyle = '#151A20';
  ctx.fillRect(40, 40, W - 80, 58);
  rule(ctx, 40, 98, W - 40, 98, 'rgba(255,255,255,0.08)');
  ctx.restore();

  dot(ctx, 74, 69, 6, '#FF5F57');
  dot(ctx, 96, 69, 6, '#FEBC2E');
  dot(ctx, 118, 69, 6, '#28C840');

  drawText(ctx, safe(d.domain ? `${d.domain} — ship` : 'launch — ship', 46), {
    x: 148, baseline: 75, size: 15, family: 'mono', color: '#7C8794',
  });
  drawText(ctx, 'zsh', { x: W - 66, baseline: 75, size: 14, family: 'mono', color: '#5B646F', align: 'right' });

  const pad = 92;
  drawText(ctx, '$ npx shipcheck build --prod', {
    x: pad, baseline: 176, size: 19, family: 'mono', color: '#79838F',
  });
  drawText(ctx, '✓ og-image · meta · favicon  ready', {
    x: pad, baseline: 208, size: 19, family: 'mono', color: withAlpha(d.accent, 0.95),
  });
  drawText(ctx, '  og-image.png   meta.html   5 icons   0.4s', {
    x: pad, baseline: 240, size: 18, family: 'mono', color: '#5D6772',
  });

  if (d.badge) {
    setFont(ctx, 500, 15, 'mono', 2.6);
    const label = clipToWidth(ctx, safe(d.badge, 40), 300);
    const tw = measure(ctx, label);
    roundRect(ctx, W - 92 - (tw + 34), 156, tw + 34, 34, 8);
    ctx.strokeStyle = withAlpha(d.accent, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    drawText(ctx, label, {
      x: W - 92 - (tw + 34) + 17, baseline: 179, size: 15, family: 'mono',
      tracking: 2.6, color: withAlpha(d.accent, 0.9),
    });
  }

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 282, bottom: 436, maxWidth: 940, maxLines: 2, size: 62, weight: 600,
    family: headFamily(d, 'mono'), tracking: -1.4, lineHeight: lh(d, 1.16), color: '#F2F5F8',
  });

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: box.bottom + 50, maxWidth: 900, size: 21,
      family: fam(d, 'mono'), color: '#98A2AD', maxLines: 2,
    });
  }

  if (d.domain) {
    drawText(ctx, `~/ ${safe(d.domain, 36)}`, {
      x: pad, baseline: 548, size: 17, family: 'mono', color: '#626C77',
    });
  }
  ctx.fillStyle = d.accent;
  ctx.fillRect(pad - 40, 524, 10, 24);
}

/* ---------- 4. Bold Editorial ---------- */
function boldEditorial(ctx, d) {
  plate(ctx, '#F3EFE6');
  ctx.fillStyle = d.accent;
  ctx.fillRect(0, 0, W, 9);

  // decorative rings, bottom right
  ctx.beginPath();
  ctx.arc(1120, 600, 250, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(d.accent, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  dot(ctx, 1120, 600, 7, withAlpha(d.accent, 0.8));
  ctx.beginPath();
  ctx.arc(1120, 600, 150, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,19,15,0.09)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const pad = 88;
  const kicker = safe(d.badge || 'THE LAUNCH ISSUE', 44).toUpperCase();
  drawText(ctx, kicker, {
    x: pad, baseline: 106, size: 16, family: 'mono', weight: 500,
    tracking: 4.2, color: '#8B8477', maxWidth: 620,
  });
  rule(ctx, pad, 126, pad + 46, 126, 'rgba(20,19,15,0.4)', 2);

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 180, bottom: 420, maxWidth: 930, maxLines: 3, size: 118, weight: 400,
    family: headFamily(d, 'serif'), tracking: -1.6, lineHeight: lh(d, 1.02), color: '#16150F',
  });

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: box.bottom + 78, maxWidth: 760, size: 30, weight: 'italic 400',
      family: headFamily(d, 'serif'), color: '#5C564A', maxLines: 2, lineHeight: 1.4,
    });
  }

  rule(ctx, pad, 536, W - pad, 536, 'rgba(20,19,15,0.16)', 1);
  if (d.domain) {
    drawText(ctx, safe(d.domain, 40), {
      x: pad, baseline: 574, size: 18, family: 'mono', color: '#7A7365', tracking: 0.4,
    });
  }
  setFont(ctx, 500, 13, 'mono', 3);
  drawText(ctx, 'VOL. 01', {
    x: W - pad, baseline: 574, size: 13, family: 'mono', tracking: 3,
    color: '#A29B8C', align: 'right',
  });
}

/* ---------- 5. Launch Day (Product Hunt style) ---------- */
function launchDay(ctx, d) {
  plate(ctx, d.accent);

  // darker diagonal texture
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 34;
  for (let x = -240; x < 1500; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 300, H);
    ctx.stroke();
  }
  ctx.restore();

  // card
  softShadow(ctx, 48, 0.22, 22);
  roundRect(ctx, 56, 48, W - 112, H - 96, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  clearShadow(ctx);

  const pad = 112;

  // logo tile
  roundRect(ctx, pad, 96, 68, 68, 18);
  ctx.fillStyle = '#101215';
  ctx.fill();
  const initial = (d.domain || d.title || 'S').trim().charAt(0).toUpperCase();
  drawText(ctx, initial, {
    x: pad + 34, baseline: 96 + 47, size: 32, weight: 700, family: 'sans',
    color: '#FFFFFF', align: 'center',
  });

  // launch chip
  const chipLabel = 'LAUNCH DAY';
  setFont(ctx, 600, 15, 'mono', 2.6);
  const cw = measure(ctx, chipLabel) + 36;
  roundRect(ctx, W - pad - cw, 106, cw, 40, 20);
  ctx.fillStyle = withAlpha(d.accent, 0.3);
  ctx.fill();
  drawText(ctx, chipLabel, {
    x: W - pad - cw + 18, baseline: 131, size: 15, family: 'mono', weight: 600,
    tracking: 2.6, color: mix(d.accent, '#000000', 0.72),
  });

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 196, bottom: 384, maxWidth: 900, maxLines: 3, size: 82, weight: 700,
    family: headFamily(d, 'sans'), tracking: -2.6, lineHeight: lh(d, 1.04), color: '#0E1114',
  });

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: box.bottom + 64, maxWidth: 820, size: 25,
      family: fam(d, 'sans'), color: '#5C636B', maxLines: 2,
    });
  }

  rule(ctx, pad, 478, W - pad, 478, '#E7E9EB', 1);

  if (d.domain) {
    drawText(ctx, safe(d.domain, 40), {
      x: pad, baseline: 528, size: 19, family: 'mono', color: '#6B737B', tracking: 0.4,
    });
  }
  const bx = W - pad - 52;
  roundRect(ctx, bx, 498, 52, 52, 26);
  ctx.fillStyle = '#101215';
  ctx.fill();
  drawText(ctx, '↗', {
    x: bx + 26, baseline: 532, size: 23, family: 'sans', weight: 500, color: '#FFFFFF', align: 'center',
  });
}

/* ---------- 6. Retro Grid ---------- */
function retroGrid(ctx, d) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#08041A');
  g.addColorStop(0.55, '#180B33');
  g.addColorStop(1, '#0A0620');
  plate(ctx, g);

  // stars
  const rand = rng(7);
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * W;
    const y = rand() * 380;
    const a = 0.08 + rand() * 0.3;
    dot(ctx, x, y, rand() < 0.15 ? 1.8 : 1, `rgba(255,255,255,${a})`);
  }

  const horizon = 470;
  const sunX = 600;
  const sunY = 560;
  const sunR = 152;

  radial(ctx, sunX, sunY - 40, 420, [
    [0, withAlpha(d.accent, 0.22)],
    [1, 'rgba(0,0,0,0)'],
  ]);

  // sun with slit stripes
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.clip();
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, mix(d.accent, '#FFD9A0', 0.45));
  sunGrad.addColorStop(0.55, d.accent);
  sunGrad.addColorStop(1, mix(d.accent, '#FF2E63', 0.7));
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
  ctx.fillStyle = 'rgba(10,4,26,0.82)';
  for (let i = 0; i < 7; i += 1) {
    const y = sunY - 4 + i * 18;
    ctx.fillRect(sunX - sunR, y, sunR * 2, 6 + i * 1.4);
  }
  ctx.restore();

  // horizon glow
  rule(ctx, 0, horizon, W, horizon, withAlpha(d.accent, 0.55), 2);
  rule(ctx, 0, horizon, W, horizon, withAlpha(d.accent, 0.14), 12);

  // perspective grid
  for (let i = -12; i <= 12; i += 1) {
    const x = 600 + i * 110;
    ctx.beginPath();
    ctx.moveTo(600, horizon);
    ctx.lineTo(x, H + 40);
    ctx.strokeStyle = withAlpha(d.accent, 0.30);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = 0; i < 11; i += 1) {
    const y = horizon + 3 + Math.pow(1.42, i) * 5;
    if (y > H) break;
    ctx.strokeStyle = withAlpha(d.accent, Math.max(0.06, 0.36 - i * 0.026));
    ctx.beginPath();
    ctx.moveTo(0, horizon + (y - horizon) * 0.06);
    ctx.lineTo(W, horizon + (y - horizon) * 0.06);
    ctx.stroke();
  }

  // text
  if (d.badge) {
    setFont(ctx, 500, 15, 'mono', 3);
    const label = clipToWidth(ctx, safe(d.badge, 48).toUpperCase(), 520);
    const tw = measure(ctx, label);
    const bw = tw + 44;
    roundRect(ctx, 600 - bw / 2, 70, bw, 38, 4);
    ctx.fillStyle = 'rgba(10,4,26,0.55)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(d.accent, 0.75);
    ctx.lineWidth = 1;
    ctx.stroke();
    drawText(ctx, label, {
      x: 600, baseline: 95, size: 15, family: 'mono', weight: 500,
      tracking: 3, color: d.accent, align: 'center',
    });
  }

  ctx.save();
  ctx.shadowColor = withAlpha(d.accent, 0.4);
  ctx.shadowBlur = 22;
  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: 600, top: 132, bottom: 318, maxWidth: 980, maxLines: 2, size: 92, weight: 700,
    family: headFamily(d, 'sans'), tracking: -2.4, lineHeight: lh(d, 1.02), color: '#FFFFFF', align: 'center',
  });
  ctx.restore();

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: 600, baseline: box.bottom + 54, maxWidth: 820, size: 22,
      family: fam(d, 'mono'), color: 'rgba(255,255,255,0.66)', maxLines: 2, align: 'center',
    });
  }

  if (d.domain) {
    drawText(ctx, safe(d.domain, 40), {
      x: W - 64, baseline: 96, size: 17, family: 'mono', color: withAlpha(d.accent, 0.85), align: 'right', tracking: 0.6,
    });
  }
}

/* ---------- 7. Blueprint ---------- */
function blueprint(ctx, d) {
  plate(ctx, '#0B1F2A');

  // grid
  ctx.strokeStyle = 'rgba(160,210,230,0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(160,210,230,0.10)';
  for (let x = 0; x <= W; x += 200) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 200) {
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
  }

  radial(ctx, 980, 120, 620, [
    [0, withAlpha(d.accent, 0.12)],
    [1, 'rgba(0,0,0,0)'],
  ]);

  // frame
  ctx.strokeStyle = 'rgba(170,215,235,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(40.5, 40.5, W - 81, H - 81);
  ctx.strokeStyle = withAlpha(d.accent, 0.9);
  ctx.lineWidth = 2;
  [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]
    .forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y + sy * 26);
      ctx.lineTo(x, y);
      ctx.lineTo(x + sx * 26, y);
      ctx.stroke();
    });

  const pad = 76;
  drawText(ctx, 'FIG. 01 — LAUNCH SPEC', {
    x: pad, baseline: 96, size: 14, family: 'mono', tracking: 3.4, color: '#7FB0C4',
  });

  if (d.badge) {
    setFont(ctx, 500, 14, 'mono', 2.8);
    const label = clipToWidth(ctx, safe(d.badge, 44).toUpperCase(), 300);
    const tw = measure(ctx, label);
    const bw = tw + 30;
    ctx.strokeStyle = withAlpha(d.accent, 0.7);
    ctx.lineWidth = 1;
    ctx.strokeRect(W - pad - bw, 76, bw, 30);
    drawText(ctx, label, {
      x: W - pad - bw + 15, baseline: 96, size: 14, family: 'mono',
      tracking: 2.8, color: withAlpha(d.accent, 0.95),
    });
  }

  const box = drawFittedIn(ctx, safe(d.title, 120), {
    x: pad, top: 160, bottom: 384, maxWidth: 880, maxLines: 3, size: 78, weight: 600,
    family: headFamily(d, 'sans'), tracking: -1.8, lineHeight: lh(d, 1.1), color: '#EAF4F8',
  });

  if (d.subtitle) {
    drawSub(ctx, safe(d.subtitle, 160), {
      x: pad, baseline: box.bottom + 62, maxWidth: 820, size: 23,
      family: fam(d, 'sans'), color: '#A3C4D2', maxLines: 2,
    });
  }

  // dimension line
  const dimY = 524;
  rule(ctx, pad, dimY, W - pad, dimY, 'rgba(170,215,235,0.35)', 1);
  [pad, W - pad].forEach((x) => {
    rule(ctx, x, dimY - 9, x, dimY + 9, 'rgba(170,215,235,0.5)', 1);
  });
  ctx.fillStyle = '#0B1F2A';
  ctx.fillRect(600 - 52, dimY - 16, 104, 32);
  drawText(ctx, '1200 px', {
    x: 600, baseline: dimY + 6, size: 14, family: 'mono', tracking: 2.4,
    color: '#7FB0C4', align: 'center',
  });

  if (d.domain) {
    drawText(ctx, safe(d.domain, 40), {
      x: W - pad, baseline: 472, size: 17, family: 'mono',
      color: withAlpha(d.accent, 0.9), align: 'right', tracking: 0.6,
    });
  }
}

export const TEMPLATES = [
  { id: 'minimal-dark', pro: false, name: { en: 'Minimal Dark', ko: '미니멀 다크' }, draw: minimalDark },
  { id: 'gradient-saas', pro: true, name: { en: 'Gradient SaaS', ko: '그라디언트 SaaS' }, draw: gradientSaaS },
  { id: 'terminal-code', pro: true, name: { en: 'Terminal / Code', ko: '터미널 / 코드' }, draw: terminalCode },
  { id: 'bold-editorial', pro: true, name: { en: 'Bold Editorial', ko: '볼드 에디토리얼' }, draw: boldEditorial },
  { id: 'launch-day', pro: true, name: { en: 'Launch Day', ko: '런치 데이' }, draw: launchDay },
  { id: 'retro-grid', pro: true, name: { en: 'Retro Grid', ko: '레트로 그리드' }, draw: retroGrid },
  { id: 'blueprint', pro: true, name: { en: 'Blueprint', ko: '블루프린트' }, draw: blueprint },
];

export const FREE_TEMPLATE = TEMPLATES[0].id;

export function getTemplate(id) {
  return TEMPLATES.find((tpl) => tpl.id === id) || TEMPLATES[0];
}

export function normalizeDesign(design) {
  return {
    title: safe(design.title || '').trim(),
    subtitle: safe(design.subtitle || '').trim(),
    badge: safe(design.badge || '').trim(),
    domain: safe(design.domain || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
    accent: normalizeHex(design.accent || '#C9F76F'),
    font: ['auto', 'sans', 'serif', 'mono'].includes(design.font) ? design.font : 'auto',
    template: design.template || FREE_TEMPLATE,
  };
}

/** Renders `design` into `canvas` at its own pixel size. */
export function drawOG(canvas, design) {
  const d = normalizeDesign(design);
  const ctx = canvas.getContext('2d');
  const tpl = getTemplate(d.template);
  const sx = canvas.width / W;
  const sy = canvas.height / H;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(sx, 0, 0, sy, 0, 0);

  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  tpl.draw(ctx, d);
  ctx.restore();
  return d;
}

export { W as OG_WIDTH, H as OG_HEIGHT };
