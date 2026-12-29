// =========================================================
// SILKSONG-GRADE 8-LAYER TWILIGHT ENVIRONMENT ENGINE
// L0 Dusk Sky -> L1 Far Vista -> L2 Distant Mist Silhouettes ->
// L3 Mid-Depth Silhouettes + Feathered God-Rays -> L4 Pure-Black Mass ->
// L5 Crust, Landmarks, Platforms & Hero Backlight -> L6 Foot-Overlap Moss ->
// L7 Pure-Black Foreground Silhouettes -> L8 Spores, Vignette & Grade
// =========================================================
import { WORLD_H } from './config.js';

const SS_FILES = [
  'bg_far',
  'bg_mid_bamboo', 'bg_mid_pillar', 'bg_mid_torii', 'bg_mid_arch',
  'crust_floor_1', 'crust_floor_2', 'crust_ceil',
  'crust_corner_l', 'crust_corner_r', 'crust_wall',
  'plat_lg', 'plat_sm',
  'foot_moss_1', 'foot_moss_2', 'foot_fern', 'ceil_vine',
  'lm_torii', 'lm_shrine', 'lm_lantern',
  'fg_vine_cross', 'fg_bamboo_tall', 'fg_canopy_top', 'fg_mush_1', 'fg_mush_2'
];

export const ss = {};
for (const key of SS_FILES) {
  const entry = { img: new Image(), ready: false, w: 128, h: 128 };
  entry.img.onload = () => {
    entry.w = entry.img.naturalWidth || 128;
    entry.h = entry.img.naturalHeight || 128;
    entry.ready = true;
  };
  entry.img.src = `./assets/silksong/${key}.webp`;
  ss[key] = entry;
}

// Deterministic seeded pseudo-random helper
function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Helper: draw bottom-centered sprite
function drawBC(ctx, key, x, y, targetH, flip = 1, alpha = 1) {
  const a = ss[key];
  if (!a || !a.ready) return;
  const w = targetH * (a.w / a.h);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -w * 0.5, -targetH, w, targetH);
  ctx.restore();
}

// Helper: draw top-centered sprite
function drawTC(ctx, key, x, y, targetH, flip = 1, alpha = 1) {
  const a = ss[key];
  if (!a || !a.ready) return;
  const w = targetH * (a.w / a.h);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -w * 0.5, 0, w, targetH);
  ctx.restore();
}

// Soft feathered god-ray using a multi-stop horizontal alpha ellipse/strip (ZERO hard edges!)
function drawSoftRay(ctx, cx, topY, botY, halfWTop, halfWBot, tiltX, rgbStr, alpha) {
  ctx.save();
  ctx.translate(cx, topY);
  const h = botY - topY;
  const ang = Math.atan2(tiltX, h);
  ctx.rotate(-ang);
  const maxW = Math.max(halfWTop, halfWBot);
  // Radial squeeze vertically for silky zero-edge light shaft
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const w = maxW * (1.0 - i * 0.24);
    const a = alpha * (i === 0 ? 0.36 : (i === 1 ? 0.42 : 0.34));
    ctx.save();
    ctx.scale(w / (h * 0.5), 1.0);
    const grad = ctx.createRadialGradient(0, h * 0.48, h * 0.04, 0, h * 0.52, h * 0.55);
    grad.addColorStop(0.0, `rgba(${rgbStr}, ${a.toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(${rgbStr}, ${(a * 0.55).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${rgbStr}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, h * 0.52, h * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Curated Layer 2 (far soft misty silhouettes, 0.26x parallax, outline-less)
const L2_ITEMS = [
  { key: 'bg_mid_pillar', x: 240,  y: 590, h: 520, flip: 1,  alpha: 0.38 },
  { key: 'bg_mid_bamboo', x: 560,  y: 605, h: 540, flip: 1,  alpha: 0.34 },
  { key: 'bg_mid_torii',  x: 1020, y: 585, h: 420, flip: 1,  alpha: 0.32 },
  { key: 'bg_mid_bamboo', x: 1420, y: 605, h: 530, flip: -1, alpha: 0.40 },
  { key: 'bg_mid_pillar', x: 1810, y: 590, h: 510, flip: -1, alpha: 0.30 },
  { key: 'bg_mid_bamboo', x: 2240, y: 600, h: 550, flip: 1,  alpha: 0.38 },
  { key: 'bg_mid_arch',   x: 2620, y: 615, h: 490, flip: 1,  alpha: 0.36 }
];

// Curated Layer 3 (closer soft silhouettes, 0.48x parallax, outline-less)
const L3_ITEMS = [
  { key: 'bg_mid_bamboo', x: 160,  y: 605, h: 560, flip: -1, alpha: 0.58 },
  { key: 'bg_mid_arch',   x: 420,  y: 610, h: 500, flip: -1, alpha: 0.62 },
  { key: 'bg_mid_bamboo', x: 890,  y: 610, h: 490, flip: 1,  alpha: 0.52 },
  { key: 'bg_mid_pillar', x: 1210, y: 620, h: 540, flip: 1,  alpha: 0.64 },
  { key: 'bg_mid_bamboo', x: 1690, y: 615, h: 510, flip: -1, alpha: 0.54 },
  { key: 'bg_mid_pillar', x: 2150, y: 615, h: 560, flip: -1, alpha: 0.60 },
  { key: 'bg_mid_bamboo', x: 2560, y: 610, h: 540, flip: 1,  alpha: 0.58 }
];

// Precomputed ambient spores (multi-depth parallax feel)
const FAR_SPORES = Array.from({ length: 28 }, (_, i) => ({
  x: hash1(i + 1.3) * 3500,
  y: 70 + hash1(i + 5.7) * 480,
  r: 1.2 + hash1(i + 9.1) * 2.0,
  spd: 0.35 + hash1(i + 13.4) * 0.45,
  ph: hash1(i + 17.8) * Math.PI * 2
}));

const SCREEN_SPORES = Array.from({ length: 34 }, (_, i) => ({
  fx: hash1(i + 41.2),
  fy: hash1(i + 53.6),
  r: 1.1 + hash1(i + 67.3) * 2.9,
  vx: -0.008 + hash1(i + 71.9) * 0.016,
  vy: -0.014 - hash1(i + 83.4) * 0.018,
  ph: hash1(i + 91.7) * Math.PI * 2,
  warm: i % 5 === 0
}));

const RAIN_DROPS = Array.from({ length: 14 }, (_, i) => ({
  fx: hash1(i + 111.3),
  fy: hash1(i + 123.7),
  len: 12 + hash1(i + 139.1) * 18,
  spd: 0.42 + hash1(i + 151.4) * 0.38
}));

// Curated Layer 5 Landmarks (STRICTLY 1 hero centerpiece per screen + glowing Toro lanterns!)
const SS_LANDMARKS = [
  { key: 'lm_lantern', x: 710,  y: 564, h: 148, flip: 1,  glow: true },
  { key: 'lm_torii',   x: 880,  y: 566, h: 288, flip: 1,  glow: false },
  { key: 'lm_lantern', x: 1380, y: 496, h: 138, flip: -1, glow: true },
  { key: 'lm_lantern', x: 2760, y: 556, h: 148, flip: 1,  glow: true },
  { key: 'lm_shrine',  x: 2880, y: 556, h: 222, flip: 1,  glow: false }
];

// Curated Layer 5b Ceiling hanging vines (soft organic framing along overhang undersides & curved ends)
const SS_CEIL_VINES = [
  { x: 180,  y: 152, h: 138, flip: 1 },
  { x: 345,  y: 146, h: 126, flip: -1 },
  { x: 1185, y: 168, h: 128, flip: 1 },
  { x: 1365, y: 180, h: 142, flip: -1 },
  { x: 1495, y: 166, h: 118, flip: 1 },
  { x: 3325, y: 152, h: 134, flip: -1 },
  { x: 3490, y: 160, h: 116, flip: 1 }
];

// Curated Layer 6 Foot-Overlap Moss Mounds & Ferns (covers ground seam & softens every vertical step base!)
const SS_FOOT_DRESSING = [
  // Left raised ledge (y=492) & step base (x=390)
  { key: 'foot_moss_1', x: 150,  y: 560, h: 92, flip: 1  },
  { key: 'foot_fern',   x: 215,  y: 516, h: 52, flip: -1 },
  { key: 'foot_moss_2', x: 335,  y: 558, h: 88, flip: -1 },
  { key: 'foot_moss_1', x: 405,  y: 622, h: 96, flip: 1  },
  // Screen 1 hollow (y=562) & step base (x=1180)
  { key: 'foot_fern',   x: 525,  y: 586, h: 50, flip: 1  },
  { key: 'foot_moss_1', x: 640,  y: 632, h: 88, flip: -1 },
  { key: 'foot_fern',   x: 780,  y: 585, h: 52, flip: -1 },
  { key: 'foot_moss_2', x: 965,  y: 630, h: 90, flip: 1  },
  { key: 'foot_moss_1', x: 1145, y: 632, h: 98, flip: -1 },
  // Mid overhang terrace (y=494) & drop base (x=1540)
  { key: 'foot_fern',   x: 1235, y: 518, h: 52, flip: 1  },
  { key: 'foot_moss_1', x: 1345, y: 560, h: 92, flip: 1  },
  { key: 'foot_moss_2', x: 1475, y: 560, h: 90, flip: -1 },
  { key: 'foot_moss_2', x: 1575, y: 642, h: 100, flip: 1 },
  // Screen 2 open valley (y=576) — huge breathing room!
  { key: 'foot_fern',   x: 1705, y: 600, h: 54, flip: -1 },
  { key: 'foot_moss_1', x: 1850, y: 648, h: 92, flip: 1  },
  { key: 'foot_fern',   x: 1995, y: 600, h: 52, flip: 1  },
  { key: 'foot_moss_2', x: 2180, y: 642, h: 100, flip: -1 },
  // Elevated stone bluff (y=508) & drop base (x=2560)
  { key: 'foot_moss_1', x: 2305, y: 576, h: 92, flip: -1 },
  { key: 'foot_fern',   x: 2435, y: 530, h: 50, flip: 1  },
  { key: 'foot_moss_2', x: 2515, y: 572, h: 88, flip: 1  },
  { key: 'foot_moss_1', x: 2595, y: 620, h: 96, flip: 1  },
  // Screen 3 Shrine Clearing (y=554) — keep Well Shaft (3040..3155) wide open & clear!
  { key: 'foot_fern',   x: 2720, y: 578, h: 52, flip: 1  },
  { key: 'foot_moss_2', x: 2925, y: 622, h: 92, flip: -1 },
  { key: 'foot_fern',   x: 3235, y: 578, h: 54, flip: -1 },
  { key: 'foot_moss_1', x: 3440, y: 622, h: 98, flip: 1  }
];

// Curated Layer 7 Pure Pitch-Black Foreground Framing (world-space anchors at 1.14x parallax!)
// Every canopy trunk edge faces INTO the nearest cliff overhang or outer edge (zero floating cut lines!).
const SS_FG_TOP = [
  { key: 'fg_canopy_top', x: 235,  y: -14, h: 280, flip: 1  },
  { key: 'fg_canopy_top', x: 1360, y: -18, h: 295, flip: -1 },
  { key: 'fg_canopy_top', x: 3400, y: -16, h: 300, flip: -1 }
];

// No chopped-edge fg_vine_cross; frame the Mid Overhang passage cleanly with natural bamboo stalks!
const SS_FG_CROSS_VINES = [];

const SS_FG_BOTTOM = [
  { key: 'fg_bamboo_tall', x: 105,  y: 745, h: 480, flip: 1  },
  { key: 'fg_mush_1',      x: 345,  y: 718, h: 205, flip: 1  },
  { key: 'fg_mush_2',      x: 1075, y: 722, h: 235, flip: -1 },
  { key: 'fg_bamboo_tall', x: 1170, y: 735, h: 540, flip: 1  },
  { key: 'fg_bamboo_tall', x: 1585, y: 735, h: 540, flip: -1 },
  { key: 'fg_bamboo_tall', x: 2325, y: 748, h: 465, flip: -1 },
  { key: 'fg_mush_2',      x: 2515, y: 720, h: 215, flip: 1  },
  { key: 'fg_mush_1',      x: 3560, y: 724, h: 215, flip: 1  }
];

// =========================================================
// LAYERS 0, 1, 2, 3: SKY, FAR VISTA, SOFT SILHOUETTES & GOD-RAYS
// =========================================================
export function renderSilksongBackground(ctx, rm, camX, viewLeft, viewRight, viewWorldW, elapsed) {
  // L0: Twilight Dusk Slate-Teal Sky Gradient
  const sky = ctx.createLinearGradient(0, -60, 0, WORLD_H + 60);
  sky.addColorStop(0.0, '#070e12');
  sky.addColorStop(0.32, '#13282e');
  sky.addColorStop(0.66, '#234648');
  sky.addColorStop(1.0, '#091215');
  ctx.fillStyle = sky;
  ctx.fillRect(viewLeft - 80, -80, viewWorldW + 160, WORLD_H + 160);

  // L1: Out-of-focus seamlessly mirror-tiled distant misty ravine vista (0.12x parallax — ZERO seams!)
  const far = ss.bg_far;
  if (far && far.ready) {
    const targetH = 740;
    const tileW = Math.round(targetH * (far.w / far.h));
    const shift = camX * 0.88;
    const startIdx = Math.floor((viewLeft - shift) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shift) / tileW) + 1;
    ctx.save();
    ctx.globalAlpha = 0.88;
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const dx = idx * tileW + shift;
      if ((idx & 1) !== 0) {
        ctx.save();
        ctx.translate(dx + tileW + 2, -22);
        ctx.scale(-1, 1);
        ctx.drawImage(far.img, 0, 0, tileW + 2, targetH);
        ctx.restore();
      } else {
        ctx.drawImage(far.img, dx, -22, tileW + 2, targetH);
      }
    }
    ctx.restore();
  }

  // Luminous pale-jade mist glow pockets behind the 3 open clearings (Silksong key light!)
  const clearings = [
    { x: 740,  y: 265, r: 460, a: 0.34 },
    { x: 1875, y: 240, r: 520, a: 0.40 },
    { x: 2910, y: 260, r: 440, a: 0.34 }
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const cl of clearings) {
    const px = cl.x + (camX - cl.x) * 0.14;
    if (px < viewLeft - cl.r - 120 || px > viewRight + cl.r + 120) continue;
    const pulse = 0.92 + Math.sin(elapsed * 0.55 + cl.x * 0.01) * 0.08;
    const g = ctx.createRadialGradient(px, cl.y, 18, px, cl.y, cl.r * pulse);
    g.addColorStop(0.0, `rgba(176, 224, 206, ${cl.a.toFixed(3)})`);
    g.addColorStop(0.42, `rgba(116, 178, 162, ${(cl.a * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(30, 62, 62, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, cl.y, cl.r * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // L2: Distant soft blurred silhouettes (0.26x parallax, outline-less)
  const shiftL2 = camX * 0.74;
  for (const it of L2_ITEMS) {
    const wx = it.x + shiftL2;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    drawBC(ctx, it.key, wx, it.y, it.h, it.flip, it.alpha);
  }

  // Atmospheric mist haze dissolving L2 lower halves into pale-teal depth
  const haze2 = ctx.createLinearGradient(0, 260, 0, 620);
  haze2.addColorStop(0.0, 'rgba(130, 186, 172, 0)');
  haze2.addColorStop(0.55, 'rgba(84, 134, 128, 0.22)');
  haze2.addColorStop(1.0, 'rgba(22, 48, 50, 0.46)');
  ctx.fillStyle = haze2;
  ctx.fillRect(viewLeft - 60, 260, viewWorldW + 120, 380);

  // L3: Closer soft blurred silhouettes (0.48x parallax, outline-less)
  const shiftL3 = camX * 0.52;
  for (const it of L3_ITEMS) {
    const wx = it.x + shiftL3;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    drawBC(ctx, it.key, wx, it.y, it.h, it.flip, it.alpha);
  }

  // Soft feathered volumetric moonlight/jade god-rays (ZERO hard trapezoid edges!)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const rays = [
    { x: 640,  w: 155, tilt: 75,  a: 0.22, rgb: '190, 232, 214' },
    { x: 910,  w: 120, tilt: 60,  a: 0.16, rgb: '165, 216, 198' },
    { x: 1740, w: 185, tilt: 85,  a: 0.26, rgb: '188, 236, 216' },
    { x: 1965, w: 145, tilt: 68,  a: 0.20, rgb: '170, 224, 206' },
    { x: 2860, w: 170, tilt: 80,  a: 0.23, rgb: '188, 232, 212' }
  ];
  for (const ry of rays) {
    const wx = ry.x + (camX - ry.x) * 0.16;
    if (wx < viewLeft - 380 || wx > viewRight + 380) continue;
    const pulse = 0.85 + Math.sin(elapsed * 0.6 + ry.x * 0.008) * 0.15;
    drawSoftRay(ctx, wx, -60, 620, ry.w * 0.72, ry.w * 1.15, ry.tilt, ry.rgb, ry.a * pulse);
  }
  ctx.restore();

  // Far tiny softly glowing spores drifting slowly in L3 depth
  ctx.save();
  for (const sp of FAR_SPORES) {
    const wx = (sp.x + Math.sin(elapsed * 0.35 * sp.spd + sp.ph) * 28) % 3400;
    if (wx < viewLeft - 20 || wx > viewRight + 20) continue;
    const wy = sp.y + Math.cos(elapsed * 0.45 * sp.spd + sp.ph) * 18;
    const a = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 1.4 + sp.ph));
    ctx.fillStyle = `rgba(176, 240, 208, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(wx, wy, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================
// LAYERS 4 & 5: PURE-BLACK ROOM MASS, TERRAIN CRUST,
//               HERO LANDMARKS, PLATFORMS & HERO BACKLIGHT
// =========================================================
export function renderSilksongWorld(ctx, rm, platforms, hero, viewLeft, viewRight, viewWorldW, worldW, elapsed) {
  const segs = rm.groundSegments || [{ x0: 0, x1: worldW, y: 546 }];
  const cbs = rm.ceilingBlocks || [];

  // L5b: Hero Backlight Mist Glow (drawn behind terrain crust & hero so the white fox pops like Hornet!)
  if (hero) {
    const bx = hero.x;
    const by = hero.y - 54;
    const hb = ctx.createRadialGradient(bx, by, 14, bx, by, 155);
    hb.addColorStop(0.0, 'rgba(182, 226, 212, 0.25)');
    hb.addColorStop(0.45, 'rgba(118, 178, 164, 0.10)');
    hb.addColorStop(1.0, 'rgba(30, 68, 66, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = hb;
    ctx.beginPath();
    ctx.arc(bx, by, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft low-lying valley floor mist hugging terrain hollows
  ctx.save();
  const mistShift = (elapsed * 14) % 900;
  const gMist = ctx.createLinearGradient(0, 440, 0, 620);
  gMist.addColorStop(0.0, 'rgba(142, 198, 182, 0)');
  gMist.addColorStop(0.55, 'rgba(128, 186, 170, 0.16)');
  gMist.addColorStop(1.0, 'rgba(20, 48, 48, 0)');
  ctx.fillStyle = gMist;
  ctx.fillRect(viewLeft - 40, 440, viewWorldW + 80, 180);
  // Extra drifting wisp pocket in Screen 2 open valley
  if (viewRight > 1480 && viewLeft < 2280) {
    const wx = 1860 + Math.sin(elapsed * 0.42 + mistShift * 0.002) * 80;
    const vg = ctx.createRadialGradient(wx, 560, 20, wx, 560, 320);
    vg.addColorStop(0.0, 'rgba(168, 224, 202, 0.20)');
    vg.addColorStop(1.0, 'rgba(100, 160, 148, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.ellipse(wx, 560, 320, 95, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // ---- L5b: HERO LANDMARKS (placed strictly behind gameplay floor lip so bases weld cleanly!) ----
  for (const lm of SS_LANDMARKS) {
    if (lm.x < viewLeft - 320 || lm.x > viewRight + 320) continue;
    if (lm.glow) {
      // Warm amber flame core painted BEHIND the Toro lantern's hollow window (center at 0.357*h from top = 0.643*h above base)
      const ly = lm.y - lm.h * 0.643;
      const flicker = 0.88 + Math.sin(elapsed * 6.3 + lm.x) * 0.07 + Math.sin(elapsed * 13.7 + lm.x) * 0.05;
      const coreG = ctx.createRadialGradient(lm.x, ly, 3, lm.x, ly, 24 * flicker);
      coreG.addColorStop(0.0, 'rgba(255, 244, 198, 0.96)');
      coreG.addColorStop(0.5, 'rgba(245, 168, 66, 0.78)');
      coreG.addColorStop(1.0, 'rgba(220, 118, 30, 0)');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(lm.x, ly, 24 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    drawBC(ctx, lm.key, lm.x, lm.y, lm.h, lm.flip);
    if (lm.glow) {
      // Soft warm atmospheric amber halo in FRONT of the lantern
      const ly = lm.y - lm.h * 0.643;
      const flicker = 0.90 + Math.sin(elapsed * 5.8 + lm.x) * 0.06 + Math.sin(elapsed * 11.4 + lm.x) * 0.04;
      const halo = ctx.createRadialGradient(lm.x, ly, 4, lm.x, ly, 138 * flicker);
      halo.addColorStop(0.0, 'rgba(255, 224, 146, 0.42)');
      halo.addColorStop(0.38, 'rgba(240, 178, 86, 0.16)');
      halo.addColorStop(1.0, 'rgba(200, 120, 40, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lm.x, ly, 138 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- L4: SOLID PURE-BLACK ROOM MASS (ground earth, outer walls, ceiling overhangs) ----
  ctx.fillStyle = '#000000';
  // Left & Right solid boundary rock cliffs
  if (viewLeft < 140) ctx.fillRect(-200, -140, 260, WORLD_H + 340);
  if (viewRight > worldW - 140) ctx.fillRect(worldW - 60, -140, 260, WORLD_H + 340);

  // Continuous earth mass underneath every stepped groundSegment
  for (const seg of segs) {
    if (seg.x1 < viewLeft - 60 || seg.x0 > viewRight + 60) continue;
    ctx.fillRect(seg.x0 - 2, seg.y + 8, (seg.x1 - seg.x0) + 4, WORLD_H + 220 - seg.y);
  }
  // Fill organic pure-black ceiling interior cleanly tucked INSIDE the mossy stone caps (zero box edges!)
  for (const cb of cbs) {
    if (cb.x1 < viewLeft - 140 || cb.x0 > viewRight + 140) continue;
    const openL = cb.x0 > 10;
    const openR = cb.x1 < worldW - 10;
    const insetL = openL ? 76 : 0;
    const insetR = openR ? 76 : 0;
    ctx.fillRect(cb.x0 + insetL, cb.y0 - 60, (cb.x1 - cb.x0) - insetL - insetR, (cb.y1 - cb.y0) + 12);
  }

  // ---- L5a: TERRAIN CRUST (flat mossy stone crust + cliff corners + walls + overhang ceilings) ----
  // 1) Horizontal floor crust tiles per segment
  const cf1 = ss.crust_floor_1;
  const cf2 = ss.crust_floor_2;
  if (cf1.ready && cf2.ready) {
    const drawH = 128;
    for (let sIdx = 0; sIdx < segs.length; sIdx++) {
      const seg = segs[sIdx];
      if (seg.x1 < viewLeft - 80 || seg.x0 > viewRight + 80) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(seg.x0 - 10, seg.y - 40, (seg.x1 - seg.x0) + 20, 260);
      ctx.clip();
      let tx = seg.x0 - 6;
      let ti = sIdx * 7;
      while (tx < seg.x1 + 10) {
        const sp = (ti % 2 === 0) ? cf1 : cf2;
        const topFrac = (ti % 2 === 0) ? 0.075 : 0.108;
        const drawW = Math.round(drawH * (sp.w / sp.h));
        const drawY = Math.round(seg.y - topFrac * drawH);
        ctx.drawImage(sp.img, 2, 0, sp.w - 4, sp.h, tx, drawY, drawW + 2, drawH);
        tx += drawW - 2;
        ti++;
      }
      ctx.restore();
    }
  }

  // 2) Raised step cliff corners (seat crust_corner_l / crust_corner_r tall enough to cover every vertical drop!)
  const cL = ss.crust_corner_l;
  const cR = ss.crust_corner_r;
  if (cL.ready && cR.ready) {
    const ch = 178;
    const cwL = Math.round(ch * (cL.w / cL.h));
    const cwR = Math.round(ch * (cR.w / cR.h));
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const prevSeg = i > 0 ? segs[i - 1] : null;
      const nextSeg = i < segs.length - 1 ? segs[i + 1] : null;
      // Left edge raised above previous segment?
      if (prevSeg && seg.y < prevSeg.y - 12 && seg.x0 > viewLeft - 240 && seg.x0 < viewRight + 240) {
        ctx.drawImage(cL.img, seg.x0 - Math.round(cwL * 0.18), Math.round(seg.y - ch * 0.068), cwL, ch);
      }
      // Right edge raised above next segment?
      if (nextSeg && seg.y < nextSeg.y - 12 && seg.x1 > viewLeft - 240 && seg.x1 < viewRight + 240) {
        ctx.drawImage(cR.img, seg.x1 - Math.round(cwR * 0.82), Math.round(seg.y - ch * 0.068), cwR, ch);
      }
    }
  }

  // 3) Outer Left & Right vertical rock wall crusts
  const wl = ss.crust_wall;
  if (wl.ready) {
    const wH = 240;
    const wW = Math.round(wH * (wl.w / wl.h));
    if (viewLeft < 240) {
      for (let y = -40; y < WORLD_H + 40; y += wH - 6) {
        ctx.drawImage(wl.img, 0, 2, wl.w, wl.h - 4, 60 - Math.round(wW * 0.72), y, wW, wH);
      }
    }
    if (viewRight > worldW - 240) {
      for (let y = -40; y < WORLD_H + 40; y += wH - 6) {
        ctx.save();
        ctx.translate(worldW - 60 + Math.round(wW * 0.72), y);
        ctx.scale(-1, 1);
        ctx.drawImage(wl.img, 0, 2, wl.w, wl.h - 4, 0, 0, wW, wH);
        ctx.restore();
      }
    }
  }

  // 4) Solid Overhanging Ceiling Crusts capped with vertically-flipped hand-drawn rocky cliff corners!
  const ce = ss.crust_ceil;
  if (ce.ready) {
    const cH = 148;
    const cW = Math.round(cH * (ce.w / ce.h));
    const capH = 235;
    const capWL = cL.ready ? Math.round(capH * (cL.w / cL.h)) : 200;
    const capWR = cR.ready ? Math.round(capH * (cR.w / cR.h)) : 200;
    for (const cb of cbs) {
      if (cb.x1 < viewLeft - 160 || cb.x0 > viewRight + 160) continue;
      const openL = cb.x0 > 10;
      const openR = cb.x1 < worldW - 10;
      const spanL = openL ? cb.x0 + 72 : cb.x0;
      const spanR = openR ? cb.x1 - 72 : cb.x1;
      // Inner ceiling tiles clipped strictly to inner span (never exposes black side edges!)
      if (spanR > spanL) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(spanL - 2, cb.y0 - 60, (spanR - spanL) + 4, (cb.y1 - cb.y0) + 150);
        ctx.clip();
        for (let tx = spanL - 8; tx < spanR + 12; tx += cW - 6) {
          ctx.drawImage(ce.img, 6, 0, ce.w - 12, ce.h, tx, cb.y1 - Math.round(cH * 0.76), cW + 2, cH);
        }
        ctx.restore();
      }
      // Organic rocky ceiling end-caps using upside-down crust_corner_l / crust_corner_r!
      if (openL && cL.ready) {
        ctx.save();
        ctx.translate(cb.x0 - 30, cb.y1 + 12);
        ctx.scale(1, -1);
        ctx.drawImage(cL.img, 0, 0, capWL, capH);
        ctx.restore();
      }
      if (openR && cR.ready) {
        ctx.save();
        ctx.translate(cb.x1 + 30 - capWR, cb.y1 + 12);
        ctx.scale(1, -1);
        ctx.drawImage(cR.img, 0, 0, capWR, capH);
        ctx.restore();
      }
    }
  }
  for (const cv of SS_CEIL_VINES) {
    if (cv.x < viewLeft - 140 || cv.x > viewRight + 140) continue;
    drawTC(ctx, 'ceil_vine', cv.x, cv.y, cv.h, cv.flip, 0.94);
  }

  // ---- L5c: FLOATING MOSSY ANCIENT STONE PLATFORMS (exact walkable top alignment!) ----
  for (const p of platforms) {
    if (p.x + p.w < viewLeft - 80 || p.x > viewRight + 80) continue;
    const useLg = p.size === 'lg' || p.w >= 190;
    const sp = useLg ? ss.plat_lg : ss.plat_sm;
    if (!sp || !sp.ready) continue;
    const drawW = p.w + (useLg ? 24 : 20);
    const drawH = Math.round(drawW * (sp.h / sp.w));
    const topFrac = useLg ? 0.058 : 0.044;
    const drawX = p.x - (drawW - p.w) * 0.5;
    const drawY = p.y - Math.round(drawH * topFrac);
    // Subtle soft atmospheric mist halo underneath floating island so it lifts gently off the background
    const underG = ctx.createRadialGradient(p.x + p.w * 0.5, p.y + 42, 12, p.x + p.w * 0.5, p.y + 42, p.w * 0.72);
    underG.addColorStop(0.0, 'rgba(6, 12, 14, 0.45)');
    underG.addColorStop(1.0, 'rgba(6, 12, 14, 0)');
    ctx.fillStyle = underG;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w * 0.5, p.y + 52, p.w * 0.72, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
  }

  // ---- L5d: UNDERGROUND WELL SHAFT OPENING (Screen 3, unmistakable mossy chasm + jade beacon!) ----
  if (rm.wellDown && rm.wellDown.x1 > viewLeft - 140 && rm.wellDown.x0 < viewRight + 140) {
    const cx = (rm.wellDown.x0 + rm.wellDown.x1) * 0.5;
    const wy = rm.wellDown.y;
    const ww = (rm.wellDown.x1 - rm.wellDown.x0) + 18;
    // Deep recessed ink well opening cut cleanly through floor crust
    const wG = ctx.createLinearGradient(0, wy - 8, 0, wy + 72);
    wG.addColorStop(0.0, '#010405');
    wG.addColorStop(0.45, '#072221');
    wG.addColorStop(1.0, '#000000');
    ctx.fillStyle = wG;
    ctx.beginPath();
    ctx.ellipse(cx, wy + 6, ww * 0.50, 18, 0, Math.PI, 0, true);
    ctx.lineTo(cx + ww * 0.48, wy + 76);
    ctx.lineTo(cx - ww * 0.48, wy + 76);
    ctx.closePath();
    ctx.fill();

    // Tall feathered vertical pale-jade beacon rising out of the sunken shaft!
    const pulse = 0.80 + Math.sin(elapsed * 2.1) * 0.20;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    drawSoftRay(ctx, cx, wy - 300, wy + 34, 48, 86, 0, '150, 240, 206', 0.34 * pulse);
    const mouthG = ctx.createRadialGradient(cx, wy + 2, 10, cx, wy - 20, 105 * pulse);
    mouthG.addColorStop(0.0, 'rgba(182, 250, 222, 0.72)');
    mouthG.addColorStop(0.42, 'rgba(104, 208, 176, 0.34)');
    mouthG.addColorStop(1.0, 'rgba(40, 110, 96, 0)');
    ctx.fillStyle = mouthG;
    ctx.beginPath();
    ctx.ellipse(cx, wy - 12, 86, 72 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rising glowing pale-jade mist motes streaming up from the well
    for (let m = 0; m < 7; m++) {
      const mt = ((elapsed * (0.28 + (m % 3) * 0.08) + m * 0.17) % 1);
      const mx = cx + Math.sin(elapsed * 1.9 + m * 2.1) * (ww * 0.28);
      const my = wy - mt * 210;
      const ma = Math.sin(mt * Math.PI) * 0.78;
      const mr = 2.0 + (1 - mt) * 2.2;
      ctx.fillStyle = `rgba(196, 252, 228, ${ma.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Organic hand-painted mossy stone rims flanking the well mouth (seated deep into black earth!)
    drawBC(ctx, 'foot_moss_2', cx - ww * 0.56, wy + 42, 78, 1, 1);
    drawBC(ctx, 'foot_moss_1', cx + ww * 0.56, wy + 44, 80, -1, 1);
  }
}

// =========================================================
// LAYER 6: FOOT-OVERLAP MOSS, FERNS & ORGANIC BLACK BOTTOM
// (Drawn AFTER hero/NPCs/enemies so feet sit INSIDE the scene!)
// =========================================================
export function renderSilksongFootOverlap(ctx, rm, viewLeft, viewRight, elapsed) {
  for (const d of SS_FOOT_DRESSING) {
    if (d.x < viewLeft - 180 || d.x > viewRight + 180) continue;
    drawBC(ctx, d.key, d.x, d.y, d.h, d.flip, 1);
  }
  // ONE continuous smooth undulating pitch-black earth contour across ALL stepped segments (zero 90° stair cuts!)
  const segs = rm.groundSegments || [];
  if (segs.length === 0) return;
  const smoothY = (x) => {
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (x >= s.x0 && x <= s.x1) {
        let y = s.y + 42;
        if (i > 0 && x - s.x0 < 56) {
          const t = (x - s.x0) / 56;
          const sm = t * t * (3 - 2 * t);
          const mid = (segs[i - 1].y + s.y) * 0.5 + 42;
          y = mid + (y - mid) * sm;
        }
        if (i < segs.length - 1 && s.x1 - x < 56) {
          const t = (s.x1 - x) / 56;
          const sm = t * t * (3 - 2 * t);
          const mid = (segs[i + 1].y + s.y) * 0.5 + 42;
          y = mid + (y - mid) * sm;
        }
        return y;
      }
    }
    return (x < segs[0].x0 ? segs[0].y : segs[segs.length - 1].y) + 42;
  };
  const xStart = Math.max(-60, Math.floor((viewLeft - 60) / 36) * 36);
  const xEnd = Math.min(rm.worldW + 60, Math.ceil((viewRight + 60) / 36) * 36);
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(xStart, WORLD_H + 160);
  for (let x = xStart; x <= xEnd; x += 28) {
    const bump = Math.sin(x * 0.025) * 9 + Math.cos(x * 0.062) * 5;
    ctx.lineTo(x, smoothY(x) + bump);
  }
  ctx.lineTo(xEnd, WORLD_H + 160);
  ctx.closePath();
  ctx.fill();
}

// =========================================================
// LAYER 7: PURE PITCH-BLACK FOREGROUND SILHOUETTES (1.14x PARALLAX)
// =========================================================
export function renderSilksongForeground(ctx, rm, camX, viewLeft, viewRight, elapsed) {
  const shift = (camX - 580) * -0.14;
  // Top overhanging pure-black weeping bamboo canopies
  for (const tp of SS_FG_TOP) {
    const wx = tp.x + shift;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    const sway = Math.sin(elapsed * 0.85 + tp.x * 0.01) * 4;
    drawTC(ctx, tp.key, wx + sway, tp.y, tp.h, tp.flip, 0.98);
  }
  // Signature Silksong crossing black vines across the tight mid passage (rotated cleanly to hide sheet borders!)
  for (const vn of SS_FG_CROSS_VINES) {
    const wx = vn.x + shift;
    if (wx < viewLeft - 280 || wx > viewRight + 280) continue;
    const a = ss.fg_vine_cross;
    if (!a || !a.ready) continue;
    const w = vn.h * (a.w / a.h);
    const sway = Math.sin(elapsed * 0.72 + vn.x * 0.015) * 5;
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.translate(wx + sway, vn.y + vn.h * 0.5);
    ctx.rotate(vn.rot || 0);
    if (vn.flip < 0) ctx.scale(-1, 1);
    ctx.drawImage(a.img, -w * 0.5, -vn.h * 0.5, w, vn.h);
    ctx.restore();
  }
  // Bottom-framing pure-black mushrooms, ferns & tall bamboo stalks
  for (const bt of SS_FG_BOTTOM) {
    const wx = bt.x + shift;
    if (wx < viewLeft - 320 || wx > viewRight + 320) continue;
    const sway = bt.key === 'fg_bamboo_tall' ? Math.sin(elapsed * 1.15 + bt.x * 0.01) * 3 : 0;
    drawBC(ctx, bt.key, wx + sway, bt.y, bt.h, bt.flip, 0.98);
  }
}

// =========================================================
// LAYER 8: SCREEN-SPACE SPORES, MIST RAIN, VIGNETTE & COLOR GRADE
// (Drawn right before HUD so HUD reads razor-sharp!)
// =========================================================
export function renderSilksongAtmosphere(ctx, vw, vh, elapsed) {
  // Subtle twilight teal-jade color grade glazing the whole frame together
  ctx.save();
  ctx.fillStyle = 'rgba(12, 38, 42, 0.08)';
  ctx.fillRect(0, 0, vw, vh);

  // Soft falling twilight mist droplets
  ctx.strokeStyle = 'rgba(176, 224, 212, 0.16)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const dr of RAIN_DROPS) {
    const x = dr.fx * vw;
    const y = ((dr.fy + elapsed * dr.spd) % 1.12 - 0.06) * vh;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 1.5, y + dr.len);
  }
  ctx.stroke();

  // Floating glowing pale-jade & occasional warm lantern-gold spores
  ctx.globalCompositeOperation = 'screen';
  for (const sp of SCREEN_SPORES) {
    const x = (((sp.fx + elapsed * sp.vx) % 1) + 1) % 1 * vw;
    const y = (((sp.fy + elapsed * sp.vy) % 1) + 1) % 1 * vh;
    const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + sp.ph));
    const r = sp.r * (0.85 + twinkle * 0.3);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    if (sp.warm) {
      g.addColorStop(0.0, `rgba(255, 232, 168, ${(0.72 * twinkle).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(240, 186, 98, ${(0.24 * twinkle).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(240, 186, 98, 0)');
    } else {
      g.addColorStop(0.0, `rgba(202, 250, 214, ${(0.68 * twinkle).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(116, 214, 168, ${(0.22 * twinkle).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(90, 180, 140, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Silksong deep edge Vignette + dark top-left corner backing for crisp HUD masks (full-screen fillRect = ZERO cutoff line!)
  const vig = ctx.createRadialGradient(vw * 0.52, vh * 0.48, Math.min(vw, vh) * 0.28, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.68, 'rgba(2, 6, 8, 0.28)');
  vig.addColorStop(1.0, 'rgba(0, 0, 0, 0.76)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);

  const hudCorner = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(vw, vh) * 0.34);
  hudCorner.addColorStop(0.0, 'rgba(0, 0, 0, 0.82)');
  hudCorner.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  hudCorner.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hudCorner;
  ctx.fillRect(0, 0, vw, vh);
}
