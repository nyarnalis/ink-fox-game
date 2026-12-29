// =========================================================
// SILKSONG 2D ORTHOGRAPHIC ENVIRONMENT ENGINE (V2 — CLEAN REBUILD)
// Strict 0-deg elevation sprites, organic rock/stalactite silhouettes,
// layered front/back moss blankets, BlurPlane DoF, screen-rim L7 framing.
// =========================================================
import { WORLD_H } from './config.js';

const SS_VER = '?v=9';

const SS_FILES = {
  // L1 & L2/L2b: Distant misty vista & parallax midground silhouettes
  bg_far:           'assets/silksong/bg_far.webp',
  bg_mid_bamboo:    'assets/silksong/bg_mid_bamboo.webp',
  bg_mid_pillar:    'assets/silksong/bg_mid_pillar.webp',
  bg_mid_torii:     'assets/silksong/bg_mid_torii.webp',
  bg_mid_arch:      'assets/silksong/bg_mid_arch.webp',
  bg_mid_roots:     'assets/silksong/bg_mid_roots.webp',

  // NEW 0-deg Organic Cave Rock, Stalactite Ceiling, Cliff Lip, Monolith & Root Island Kit
  rock_ceil_arch:     'assets/silksong/rock_ceil_arch.webp',
  rock_ceil_overhang: 'assets/silksong/rock_ceil_overhang.webp',
  rock_wall_0deg:     'assets/silksong/rock_wall_0deg.webp',
  rock_cliff_lip:     'assets/silksong/rock_cliff_lip.webp',
  rock_pillar_0deg:   'assets/silksong/rock_pillar_0deg.webp',
  ledge_root_island:  'assets/silksong/ledge_root_island.webp',

  // Strict 0-deg Moss Mounds, Platforms, Bridge & Bedrock Lip
  moss_mound_1:     'assets/silksong/moss_mound_1.webp',
  moss_mound_2:     'assets/silksong/moss_mound_2.webp',
  moss_mound_3:     'assets/silksong/moss_mound_3.webp',
  moss_mound_4:     'assets/silksong/moss_mound_4.webp',
  ledge_0deg_sm:    'assets/silksong/ledge_0deg_sm.webp',
  ledge_0deg_lg:    'assets/silksong/ledge_0deg_lg.webp',
  ledge_0deg_root:  'assets/silksong/ledge_0deg_root.webp',
  bridge_0deg:      'assets/silksong/bridge_0deg.webp',
  crust_floor_1:    'assets/silksong/crust_floor_1.webp',
  crust_floor_2:    'assets/silksong/crust_floor_2.webp',

  // Architectural Landmarks & Interactive Setpieces
  lm_torii:           'assets/silksong/lm_torii.webp',
  lm_shrine:          'assets/silksong/lm_shrine.webp',
  lm_lantern:         'assets/silksong/lm_lantern.webp',
  sp_fox_bench:       'assets/silksong/sp_fox_bench.webp',
  sp_waystone:        'assets/silksong/sp_waystone.webp',
  sp_sanctum_pillar:  'assets/silksong/sp_sanctum_pillar.webp',
  sp_glow_fungus:     'assets/silksong/sp_glow_fungus.webp',
  sp_broken_cage:     'assets/silksong/sp_broken_cage.webp',
  sp_cracked_wall:    'assets/silksong/sp_cracked_wall.webp',
  sp_shard_cluster:   'assets/silksong/sp_shard_cluster.webp',
  sp_stone_grate:     'assets/silksong/sp_stone_grate.webp',
  sp_ancient_bell:    'assets/silksong/sp_ancient_bell.webp',
  sp_bell_lever:      'assets/silksong/sp_bell_lever.webp',
  sp_pogo_bloom:      'assets/silksong/sp_pogo_bloom.webp',
  sp_cracked_slab:    'assets/silksong/sp_cracked_slab.webp',
  sp_vine_barrier:    'assets/silksong/sp_vine_barrier.webp',
  sp_bamboo_hatch:    'assets/silksong/sp_bamboo_hatch.webp',
  sp_waterfall_stream:'assets/silksong/sp_waterfall_stream.webp',
  sp_long_vine_1:     'assets/silksong/sp_long_vine_1.webp',
  sp_long_vine_2:     'assets/silksong/sp_long_vine_2.webp',
  sp_fern_tuft:       'assets/silksong/sp_fern_tuft.webp',
  sp_base_moss_1:     'assets/silksong/sp_base_moss_1.webp',
  sp_base_moss_2:     'assets/silksong/sp_base_moss_2.webp',
  foot_fern:          'assets/silksong/foot_fern.webp',

  // L7: Pure-Black Camera-Close Foreground Silhouettes
  fg_shroom_pair:     'assets/silksong/fg_shroom_pair.webp',
  fg_moss_frame:      'assets/silksong/fg_moss_frame.webp',
  fg_vine_curtain:    'assets/silksong/fg_vine_curtain.webp',
  fg_stalactite_root: 'assets/silksong/fg_stalactite_root.webp'
};

export const ss = {};
for (const [k, src] of Object.entries(SS_FILES)) {
  const img = new Image();
  const entry = { img, ready: false, w: 0, h: 0 };
  img.onload = () => {
    entry.ready = true;
    entry.w = img.naturalWidth;
    entry.h = img.naturalHeight;
  };
  img.src = src + SS_VER;
  ss[k] = entry;
}

// ---- ZERO-COST OFFSCREEN BLURPLANE CACHE (Silksong Z-Axis Depth-of-Field) ----
const blurCache = new Map();
function getBlurred(key, blurPx = 0, seamless = false) {
  const sp = ss[key];
  if (!sp || !sp.ready) return null;
  if (!blurPx || blurPx <= 0.1 || typeof document === 'undefined') return sp;
  const ck = `${key}|${blurPx.toFixed(1)}|${seamless ? 1 : 0}`;
  if (blurCache.has(ck)) return blurCache.get(ck);
  const pad = seamless ? 0 : Math.ceil(blurPx * 3);
  const cw = sp.w + pad * 2;
  const ch = sp.h + pad * 2;
  const cv = document.createElement('canvas');
  cv.width = cw;
  cv.height = ch;
  const c = cv.getContext('2d');
  if (c) {
    c.filter = `blur(${blurPx}px)`;
    if (seamless) {
      c.drawImage(sp.img, -16, -16, cw + 32, ch + 32);
    } else {
      c.drawImage(sp.img, pad, pad, sp.w, sp.h);
    }
  }
  const res = { img: cv, ready: true, w: cw, h: ch, pad, origW: sp.w, origH: sp.h };
  blurCache.set(ck, res);
  return res;
}

// ---- DETERMINISTIC HELPERS & BIOME PALETTES ----
function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const BIOME_PALETTES = {
  hollow:    { s0: '#16282a', s1: '#2a4648', s2: '#426665', s3: '#263e40', mistRgb: '146, 206, 194', farAlpha: 0.50 },
  bridge:    { s0: '#193033', s1: '#315456', s2: '#507b79', s3: '#2d4c4d', mistRgb: '170, 224, 212', farAlpha: 0.56 },
  sanctuary: { s0: '#182d2f', s1: '#2e4e4f', s2: '#4a716f', s3: '#274243', mistRgb: '176, 224, 208', farAlpha: 0.52 },
  shaft:     { s0: '#142628', s1: '#274346', s2: '#3f6262', s3: '#1e3437', mistRgb: '150, 208, 198', farAlpha: 0.48 },
  canopy:    { s0: '#1c3438', s1: '#355c60', s2: '#588585', s3: '#2f4e52', mistRgb: '180, 232, 224', farAlpha: 0.58 },
  cavern:    { s0: '#0d1a1d', s1: '#193136', s2: '#29494c', s3: '#122427', mistRgb: '116, 196, 178', farAlpha: 0.34 },
  sanctum:   { s0: '#1a2f32', s1: '#335458', s2: '#557d7d', s3: '#2a4649', mistRgb: '188, 228, 218', farAlpha: 0.54 },
  grotto:    { s0: '#081519', s1: '#102930', s2: '#1b4348', s3: '#0b1e22', mistRgb: '104, 224, 196', farAlpha: 0.28 }
};

function getBiomePalette(subBiome) {
  return BIOME_PALETTES[subBiome] || BIOME_PALETTES.hollow;
}

const SCREEN_SPORES = Array.from({ length: 28 }, (_, i) => ({
  fx: hash1(i + 11.7),
  fy: hash1(i + 47.3),
  r: 1.6 + hash1(i + 73.1) * 3.0,
  vx: (hash1(i + 19.4) - 0.35) * 0.015,
  vy: -0.008 - hash1(i + 83.2) * 0.016,
  ph: hash1(i + 97.5) * Math.PI * 2,
  warm: i % 5 === 0
}));

const RAIN_DROPS = Array.from({ length: 14 }, (_, i) => ({
  fx: hash1(i + 111.3),
  fy: hash1(i + 123.7),
  len: 12 + hash1(i + 139.1) * 18,
  spd: 0.42 + hash1(i + 151.4) * 0.38
}));

// ---- CORE SPRITE DRAW HELPERS ----
function drawBC(ctx, key, cx, bottomY, targetH, flip = 1, alpha = 1, blurPx = 0) {
  const a = blurPx > 0 ? getBlurred(key, blurPx) : ss[key];
  if (!a || !a.ready) return;
  const origW = a.origW || a.w;
  const origH = a.origH || a.h;
  const pad = a.pad || 0;
  const sc = targetH / origH;
  const tw = a.w * sc;
  const th = a.h * sc;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, bottomY + pad * sc);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -tw * 0.5, -th, tw, th);
  ctx.restore();
}

function drawTC(ctx, key, cx, topY, targetH, flip = 1, alpha = 1, blurPx = 0) {
  const a = blurPx > 0 ? getBlurred(key, blurPx) : ss[key];
  if (!a || !a.ready) return;
  const origW = a.origW || a.w;
  const origH = a.origH || a.h;
  const pad = a.pad || 0;
  const sc = targetH / origH;
  const tw = a.w * sc;
  const th = a.h * sc;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, topY - pad * sc);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -tw * 0.5, 0, tw, th);
  ctx.restore();
}

const MOSS_KEYS = ['moss_mound_1', 'moss_mound_2', 'moss_mound_3', 'moss_mound_4'];
function drawMossBand(ctx, x0, x1, surfaceY, viewLeft, viewRight, opts = {}) {
  const { step = 110, baseH = 56, yOff = 44, alpha = 0.96, blurPx = 0, seed = 1 } = opts;
  if (x1 <= x0 + 18) return;
  const visL = Math.max(x0, viewLeft - 200);
  const visR = Math.min(x1, viewRight + 200);
  if (visR < visL) return;
  const startIdx = Math.max(0, Math.floor((visL - x0) / step) - 1);
  const endIdx = Math.ceil((visR - x0) / step) + 1;
  for (let idx = startIdx; idx <= endIdx; idx++) {
    const hVal = hash1(seed + idx * 17.3);
    const jitter = (hVal - 0.5) * step * 0.34;
    const cx = x0 + (idx + 0.5) * step + jitter;
    if (cx < x0 + 16 || cx > x1 - 16) continue;
    const key = MOSS_KEYS[(idx + Math.abs(seed)) % 4];
    const sp = ss[key];
    if (!sp || !sp.ready) continue;
    const mh = Math.round(baseH * (0.84 + hash1(seed + idx * 31.7) * 0.32));
    const flip = hash1(seed + idx * 53.1) > 0.5 ? 1 : -1;
    const yJit = Math.round((hash1(seed + idx * 71.9) - 0.5) * 10);
    drawBC(ctx, key, cx, surfaceY + yOff + yJit, mh, flip, alpha, blurPx);
  }
}

// ---- GEOMETRY INTERVAL & SPAN HELPERS ----
function subtractIntervals(start, end, holes) {
  let ranges = [[start, end]];
  for (const [h0, h1] of holes) {
    const next = [];
    for (const [r0, r1] of ranges) {
      if (h1 <= r0 || h0 >= r1) next.push([r0, r1]);
      else {
        if (h0 > r0) next.push([r0, h0]);
        if (h1 < r1) next.push([h1, r1]);
      }
    }
    ranges = next;
  }
  return ranges.filter(([r0, r1]) => r1 - r0 > 8);
}

function groupContiguousSpans(segs) {
  if (!segs || segs.length === 0) return [];
  const sorted = [...segs].sort((a, b) => a.x0 - b.x0);
  const spans = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const lastSpan = spans[spans.length - 1];
    const prev = lastSpan[lastSpan.length - 1];
    if (cur.x0 <= prev.x1 + 4 && Math.abs(cur.y - prev.y) <= 95) {
      lastSpan.push(cur);
    } else {
      spans.push([cur]);
    }
  }
  return spans;
}

// ---- NEW ORGANIC 0-DEG ROCK, CLIFF & CEILING PRIMITIVES ----

// Subtle dark slate bedrock strip underneath the plush moss blanket
function drawBedrockRow(ctx, x0, x1, topY, drawH = 112, seed = 0) {
  const cf1 = ss.crust_floor_1;
  const cf2 = ss.crust_floor_2;
  if (!cf1.ready || !cf2.ready || x1 <= x0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, topY - 20, x1 - x0, drawH + 30);
  ctx.clip();
  let tx = x0 - 4;
  let ti = seed;
  while (tx < x1 + 8) {
    const sp = (ti % 2 === 0) ? cf1 : cf2;
    const topFrac = (ti % 2 === 0) ? 0.08 : 0.11;
    const drawW = Math.round(drawH * (sp.w / sp.h));
    const drawY = Math.round(topY - topFrac * drawH);
    ctx.drawImage(sp.img, 2, 0, sp.w - 4, sp.h, tx, drawY, drawW + 2, drawH);
    tx += drawW - 3;
    ti++;
  }
  ctx.restore();
}

// Organic 0-deg vertical rock cliff column (using recleaned pure vertical shaft rock_wall_0deg!)
// faceRight = true -> cliff face faces right (left room wall / left cliff); false -> cliff face faces left.
function drawOrganicWallCol(ctx, faceX, y0, y1, faceRight = true, clipX0 = null, clipX1 = null) {
  const rw = ss.rock_wall_0deg;
  if (!rw.ready || y1 <= y0) return;
  const tileH = 220;
  const tileW = Math.round(tileH * (rw.w / rw.h));
  const step = tileH - 22;
  const idxStart = Math.floor((y0 - 16) / step);
  const idxEnd = Math.ceil((y1 + 16) / step);
  const cx0 = clipX0 !== null ? clipX0 : (faceX - tileW - 40);
  const cx1 = clipX1 !== null ? clipX1 : (faceX + tileW + 40);
  if (cx1 <= cx0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(cx0, y0 - 6, cx1 - cx0, (y1 - y0) + 12);
  ctx.clip();
  for (let idx = idxStart; idx <= idxEnd; idx++) {
    const y = idx * step;
    const flipY = (idx & 1) !== 0;
    ctx.save();
    if (faceRight) {
      ctx.translate(faceX + 18 - tileW, flipY ? (y + tileH) : y);
      ctx.scale(1, flipY ? -1 : 1);
    } else {
      ctx.translate(faceX - 18 + tileW, flipY ? (y + tileH) : y);
      ctx.scale(-1, flipY ? -1 : 1);
    }
    ctx.drawImage(rw.img, 0, 2, rw.w, rw.h - 4, 0, 0, tileW, tileH);
    ctx.restore();
  }
  ctx.restore();
}

// Organic 0-deg cliff corner lip (using new rock_cliff_lip — crisp flat top + rugged vertical cliff drop!)
// dropRight = true -> cliff drops down on the right side (e.g. left bank of a pit/chasm)
function drawOrganicCliffLip(ctx, cornerX, surfaceY, dropRight = true, maxW = 190, clipX0 = null, clipX1 = null) {
  const cl = ss.rock_cliff_lip;
  if (!cl.ready) return;
  const drawW = Math.min(205, Math.max(120, maxW));
  const drawH = Math.round(drawW * (cl.h / cl.w));
  const topY = surfaceY - Math.round(drawH * 0.155);
  ctx.save();
  if (clipX0 !== null && clipX1 !== null) {
    ctx.beginPath();
    ctx.rect(clipX0, topY - 24, clipX1 - clipX0, drawH + 48);
    ctx.clip();
  }
  if (dropRight) {
    ctx.drawImage(cl.img, cornerX + 16 - drawW, topY, drawW, drawH);
  } else {
    ctx.translate(cornerX - 16 + drawW, topY);
    ctx.scale(-1, 1);
    ctx.drawImage(cl.img, 0, 0, drawW, drawH);
  }
  ctx.restore();
}

// Organic undulating cave ceiling stalactite band (ZERO 90-deg box corners even on tall tunnel overhangs!)
function drawOrganicCeilingSpan(ctx, x0, x1, y0, y1, openL, openR, worldW) {
  const arch = ss.rock_ceil_arch;
  const over = ss.rock_ceil_overhang;
  const cw = x1 - x0;
  const bh = y1 - y0;
  if (cw <= 20) return;

  // 1. Deeply inset pure-black cave core tucked well ABOVE the undulating stalactite edge & INSIDE rock sides
  const insetL = openL ? Math.min(135, cw * 0.34) : -80;
  const insetR = openR ? Math.min(135, cw * 0.34) : -80;
  const coreX0 = x0 + insetL;
  const coreX1 = x1 - insetR;
  const coreBot = y1 - 68;
  if (coreX1 > coreX0 && coreBot > y0 - 80) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(coreX0, y0 - 80, coreX1 - coreX0, coreBot - (y0 - 80));
  }

  const midX = (x0 + x1) * 0.5;
  const oH = Math.min(255, Math.max(152, bh * 0.72));
  const oY = y1 - Math.round(oH * 0.80);

  // 1b. On tall hanging ceiling overhangs (e.g. R1 right tunnel), dress the upper vertical edge with organic rock!
  if (oY > y0 + 20) {
    if (openL) drawOrganicWallCol(ctx, x0 + 68, y0 - 40, oY + 86, false, x0 - 40, openR ? midX + 20 : x1 + 40);
    if (openR) drawOrganicWallCol(ctx, x1 - 68, y0 - 40, oY + 86, true, openL ? midX - 20 : x0 - 40, x1 + 40);
  }

  // 2. Undulating stalactite ceiling strip across the span interior
  if (arch.ready) {
    const aH = Math.min(168, Math.max(118, bh * 0.68));
    const aW = Math.round(aH * (arch.w / arch.h));
    const spanL = openL ? x0 + Math.min(140, cw * 0.32) : x0 - 40;
    const spanR = openR ? x1 - Math.min(140, cw * 0.32) : x1 + 40;
    if (spanR > spanL) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(spanL - 12, y0 - 80, (spanR - spanL) + 24, bh + 165);
      ctx.clip();
      let idx = 0;
      for (let tx = spanL - 24; tx < spanR + 24; tx += aW - 44) {
        const flipX = (idx & 1) !== 0;
        const drawY = y1 - Math.round(aH * 0.68);
        ctx.save();
        if (flipX) {
          ctx.translate(tx + aW, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(arch.img, 0, 0, aW, aH);
        } else {
          ctx.drawImage(arch.img, tx, drawY, aW, aH);
        }
        ctx.restore();
        idx++;
      }
      ctx.restore();
    }
  }

  // 3. Curved natural overhang rock bulges at open left & right ends (kills ALL 90-deg box corners!)
  if (over.ready) {
    const oW = Math.round(oH * (over.w / over.h));
    if (openL) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 - 60, y0 - 80, (openR ? midX + 36 : x1 + 60) - (x0 - 60), bh + 190);
      ctx.clip();
      ctx.drawImage(over.img, x0 - 20, oY, oW, oH);
      ctx.restore();
    }
    if (openR) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(openL ? midX - 36 : x0 - 60, y0 - 80, (x1 + 60) - (openL ? midX - 36 : x0 - 60), bh + 190);
      ctx.clip();
      ctx.translate(x1 + 20, oY);
      ctx.scale(-1, 1);
      ctx.drawImage(over.img, 0, 0, oW, oH);
      ctx.restore();
    }
  }
}

// =========================================================
// LAYERS 0, 1, 2: TWILIGHT SKY, BLURPLANE FAR VISTA & GOD-RAYS
// =========================================================
export function renderSilksongBackground(
  ctx, rm, camX, camY, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, viewWorldH, worldH, elapsed
) {
  const pal = getBiomePalette(rm.subBiome);
  const wW = rm.worldW || 2400;

  // L0: Sub-biome atmospheric twilight gradient
  const sky = ctx.createLinearGradient(0, viewTop - 60, 0, viewBottom + 60);
  sky.addColorStop(0.0, pal.s0);
  sky.addColorStop(0.32, pal.s1);
  sky.addColorStop(0.68, pal.s2);
  sky.addColorStop(1.0, pal.s3);
  ctx.fillStyle = sky;
  ctx.fillRect(viewLeft - 80, viewTop - 80, viewWorldW + 160, viewWorldH + 160);

  // L1: Pre-blurred seamlessly mirror-tiled far vista (BlurPlane 3.5px)
  const far = getBlurred('bg_far', 3.5, true);
  if (far) {
    const targetH = Math.max(760, Math.min(980, viewWorldH + 80));
    const tileW = Math.round(targetH * (far.w / far.h));
    const shiftX = camX * 0.88;
    const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;
    const shiftY = camY * 0.86 - 380;
    const startY = Math.floor((viewTop - shiftY) / targetH) - 1;
    const endY = Math.ceil((viewBottom - shiftY) / targetH) + 1;

    ctx.save();
    ctx.globalAlpha = pal.farAlpha;
    for (let idy = startY; idy <= endY; idy++) {
      const dy = Math.round(idy * targetH + shiftY);
      const flipY = (idy & 1) !== 0;
      for (let idx = startIdx; idx <= endIdx; idx++) {
        const dx = Math.round(idx * tileW + shiftX);
        const flipX = (idx & 1) !== 0;
        ctx.save();
        ctx.translate(dx + (flipX ? tileW : 0), dy + (flipY ? targetH : 0));
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.drawImage(far.img, 8, 8, far.w - 16, far.h - 16, 0, 0, tileW, targetH);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Luminous pale-jade mist clearings
  const clearings = rm.clearings || [];
  if (clearings.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const cl of clearings) {
      const px = cl.x + (camX - cl.x) * 0.12;
      const py = cl.y + (camY - cl.y) * 0.08;
      if (px < viewLeft - cl.r - 120 || px > viewRight + cl.r + 120) continue;
      if (py < viewTop - cl.r - 120 || py > viewBottom + cl.r + 120) continue;
      const pulse = 0.92 + Math.sin(elapsed * 0.55 + cl.x * 0.01) * 0.08;
      const g = ctx.createRadialGradient(px, py, 18, px, py, cl.r * pulse);
      g.addColorStop(0.0, `rgba(${pal.mistRgb}, ${cl.a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${pal.mistRgb}, ${(cl.a * 0.42).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(30, 62, 62, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, cl.r * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // L2: Far-midground blurred silhouettes (BlurPlane 2.4px)
  const shiftL2 = (camX - wW * 0.5) * 0.22;
  for (const b of (rm.bgMidL2 || [])) {
    const wx = b.x + shiftL2;
    if (wx < viewLeft - 480 || wx > viewRight + 480) continue;
    if (b.y - b.h > viewBottom + 120 || b.y < viewTop - 120) continue;
    drawBC(ctx, b.key, wx, b.y, b.h, b.flip, b.alpha ?? 0.34, 2.4);
  }

  // L2b: Near-midground softly blurred silhouettes (BlurPlane 1.2px)
  const shiftL3 = (camX - wW * 0.5) * 0.10;
  for (const b of (rm.bgMidL3 || [])) {
    const wx = b.x + shiftL3;
    if (wx < viewLeft - 460 || wx > viewRight + 460) continue;
    if (b.y - b.h > viewBottom + 120 || b.y < viewTop - 120) continue;
    drawBC(ctx, b.key, wx, b.y, b.h, b.flip, b.alpha ?? 0.50, 1.2);
  }

  // Volumetric atmospheric god-rays
  const rays = rm.godRays || [];
  if (rays.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayTop = viewTop - 40;
    const rayBot = viewBottom + 80;
    for (const r of rays) {
      const rx = r.x + (camX - r.x) * 0.08;
      if (rx < viewLeft - 420 || rx > viewRight + 420) continue;
      const pulse = 0.84 + Math.sin(elapsed * 0.52 + r.x * 0.01) * 0.16;
      const a0 = (r.a || 0.22) * pulse;
      const tilt = r.tilt || 85;
      const topW = r.w || 160;
      const botW = topW * 1.65;
      const rgb = r.rgb || pal.mistRgb;
      const rg = ctx.createLinearGradient(rx, rayTop, rx + tilt, rayBot);
      rg.addColorStop(0.0, `rgba(${rgb}, ${a0.toFixed(3)})`);
      rg.addColorStop(0.55, `rgba(${rgb}, ${(a0 * 0.44).toFixed(3)})`);
      rg.addColorStop(1.0, `rgba(${rgb}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - topW * 0.5, rayTop);
      ctx.lineTo(rx + topW * 0.5, rayTop);
      ctx.lineTo(rx + tilt + botW * 0.5, rayBot);
      ctx.lineTo(rx + tilt - botW * 0.5, rayBot);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

// =========================================================
// LAYERS 2c–5: BACK MOSS, LANDMARKS, ORGANIC ROCK TERRAIN,
//              WATER, STRICT 0-DEG PLATFORMS & SETPIECES
// =========================================================
export function renderSilksongWorld(
  ctx, rm, gameState, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, worldW, worldH, elapsed
) {
  const segs = gameState.groundSegments || rm.groundSegments || [{ x0: 0, x1: worldW, y: 546 }];
  const cbs = gameState.ceilingBlocks || rm.ceilingBlocks || [];
  const sbs = gameState.solidBlocks || [];
  const platforms = gameState.platforms || [];
  const hero = gameState.hero;
  const portals = gameState.portals || [];
  const wH = worldH || WORLD_H;

  // Hero subtle atmospheric rim backlight
  if (hero) {
    const hb = ctx.createRadialGradient(hero.x, hero.y - 54, 14, hero.x, hero.y - 54, 155);
    hb.addColorStop(0.0, 'rgba(182, 226, 212, 0.24)');
    hb.addColorStop(0.45, 'rgba(118, 178, 164, 0.09)');
    hb.addColorStop(1.0, 'rgba(30, 68, 66, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = hb;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y - 54, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft doorway mist glow along open room portals
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const pt of portals) {
    const pulse = 0.85 + Math.sin(elapsed * 2.1 + (pt.x0 || 0) * 0.01) * 0.15;
    if (pt.dir === 'left' && viewLeft < 260) {
      const cy = (pt.y0 + pt.y1) * 0.5;
      const dg = ctx.createRadialGradient(20, cy, 8, 65, cy, 220 * pulse);
      dg.addColorStop(0.0, 'rgba(176, 232, 218, 0.34)');
      dg.addColorStop(1.0, 'rgba(80, 140, 132, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(40, cy, 220 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.dir === 'right' && viewRight > worldW - 260) {
      const cy = (pt.y0 + pt.y1) * 0.5;
      const dg = ctx.createRadialGradient(worldW - 20, cy, 8, worldW - 65, cy, 220 * pulse);
      dg.addColorStop(0.0, 'rgba(176, 232, 218, 0.34)');
      dg.addColorStop(1.0, 'rgba(80, 140, 132, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(worldW - 40, cy, 220 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const spans = groupContiguousSpans(segs);
  const wPools = gameState.waterPools || [];

  // ---- L2c: BACK-RIM MOSS MOUNDS (softly rising BEHIND hero feet & landmarks) ----
  for (let spIdx = 0; spIdx < spans.length; spIdx++) {
    const span = spans[spIdx];
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 120 || first.x0 > viewRight + 120) continue;
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 < viewLeft - 120 || seg.x0 > viewRight + 120) continue;
      if (seg.y > viewBottom + 90 || seg.y < viewTop - 90) continue;
      const underWater = wPools.some(wp => seg.x0 >= wp.x0 - 20 && seg.x1 <= wp.x1 + 20 && seg.y >= wp.surfaceY);
      if (underWater) continue;
      const openL = (i === 0 && seg.x0 > 20);
      const openR = (i === span.length - 1 && seg.x1 < worldW - 20);
      const bx0 = openL ? seg.x0 + 38 : seg.x0 + 4;
      const bx1 = openR ? seg.x1 - 38 : seg.x1 - 4;
      if (bx1 - bx0 >= 48) {
        drawMossBand(ctx, bx0, bx1, seg.y, viewLeft, viewRight, {
          step: 124, baseH: 54, yOff: 12, alpha: 0.72, blurPx: 0.8, seed: (rm.id || 0) * 97 + spIdx * 31 + i * 11
        });
      }
    }
  }

  // ---- L3b: HERO LANDMARKS (grounded with ambient shadow & live warm/jade light) ----
  for (const lm of (rm.landmarks || [])) {
    if (lm.x < viewLeft - 360 || lm.x > viewRight + 360) continue;
    if (lm.y - lm.h > viewBottom + 120 || lm.y < viewTop - 120) continue;
    const baseY = lm.y + (lm.noSink ? 0 : 7);

    const spLm = ss[lm.key];
    const estW = spLm && spLm.ready ? lm.h * (spLm.w / spLm.h) : lm.h * 0.65;
    const shRx = Math.max(28, Math.min(130, estW * 0.46));
    const shG = ctx.createRadialGradient(lm.x, lm.y + 2, 4, lm.x, lm.y + 2, shRx);
    shG.addColorStop(0.0, 'rgba(3, 8, 10, 0.62)');
    shG.addColorStop(0.55, 'rgba(3, 8, 10, 0.28)');
    shG.addColorStop(1.0, 'rgba(3, 8, 10, 0)');
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.ellipse(lm.x, lm.y + 3, shRx, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (lm.glow) {
      const ly = baseY - lm.h * 0.643;
      const flk = 0.88 + Math.sin(elapsed * 6.3 + lm.x) * 0.07 + Math.sin(elapsed * 13.7 + lm.x) * 0.05;
      const cg = ctx.createRadialGradient(lm.x, ly, 3, lm.x, ly, 24 * flk);
      cg.addColorStop(0.0, 'rgba(255, 244, 198, 0.96)');
      cg.addColorStop(0.5, 'rgba(245, 168, 66, 0.78)');
      cg.addColorStop(1.0, 'rgba(220, 118, 30, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(lm.x, ly, 24 * flk, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lm.benchGlow) {
      const a = ss.sp_fox_bench;
      const bw = a && a.ready ? lm.h * (a.w / a.h) : lm.h * 2.24;
      const lx = lm.x + bw * 0.22;
      const ly = baseY - lm.h * 0.65;
      const flk = 0.90 + Math.sin(elapsed * 5.2 + lm.x) * 0.07;
      const cg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20 * flk);
      cg.addColorStop(0.0, 'rgba(255, 240, 190, 0.94)');
      cg.addColorStop(0.55, 'rgba(245, 162, 58, 0.70)');
      cg.addColorStop(1.0, 'rgba(210, 110, 26, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(lx, ly, 20 * flk, 0, Math.PI * 2);
      ctx.fill();
    }

    drawBC(ctx, lm.key, lm.x, baseY, lm.h, lm.flip);

    if (lm.glow || lm.benchGlow) {
      const a = lm.benchGlow ? ss.sp_fox_bench : null;
      const bw = a && a.ready ? lm.h * (a.w / a.h) : lm.h * 2.24;
      const lx = lm.benchGlow ? (lm.x + bw * 0.22) : lm.x;
      const ly = lm.benchGlow ? (baseY - lm.h * 0.65) : (baseY - lm.h * 0.643);
      const flk = 0.90 + Math.sin(elapsed * 5.8 + lm.x) * 0.06;
      const rad = (lm.benchGlow ? 115 : 138) * flk;
      const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
      halo.addColorStop(0.0, 'rgba(255, 224, 146, 0.42)');
      halo.addColorStop(0.38, 'rgba(240, 178, 86, 0.16)');
      halo.addColorStop(1.0, 'rgba(200, 120, 40, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (lm.glowJade) {
      const ly = baseY - lm.h * 0.56;
      const pulse = 0.86 + Math.sin(elapsed * 2.2 + lm.x * 0.02) * 0.14;
      const jRad = (lm.key === 'sp_glow_fungus' ? 148 : 108) * pulse;
      const jg = ctx.createRadialGradient(lm.x, ly, 6, lm.x, ly, jRad);
      jg.addColorStop(0.0, 'rgba(138, 246, 212, 0.36)');
      jg.addColorStop(0.45, 'rgba(68, 198, 168, 0.14)');
      jg.addColorStop(1.0, 'rgba(22, 92, 82, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.arc(lm.x, ly, jRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- L4: ORGANIC 0-DEG ROCK WALLS, GROUND SPANS, CEILINGS & SOLID FORMATIONS ----
  const leftHoles = portals.filter(p => p.dir === 'left').map(p => [p.y0 - 16, p.y1 + 10]);
  const rightHoles = portals.filter(p => p.dir === 'right').map(p => [p.y0 - 16, p.y1 + 10]);
  const leftWallRanges = subtractIntervals(-140, wH + 220, leftHoles);
  const rightWallRanges = subtractIntervals(-140, wH + 220, rightHoles);

  // 4a. Deeply inset pure-black outer room wall cores + organic vertical rock walls
  ctx.fillStyle = '#000000';
  if (viewLeft < 240) {
    for (const [ry0, ry1] of leftWallRanges) {
      if (ry1 < viewTop - 80 || ry0 > viewBottom + 80) continue;
      const topY = ry0 > -100 ? ry0 + 48 : ry0;
      const botY = ry1 < wH + 100 ? ry1 - 56 : ry1;
      if (botY > topY) ctx.fillRect(-200, topY, 224, botY - topY);
      const wallTop = ry0 > -100 ? ry0 + 52 : ry0;
      const wallBot = ry1 < wH + 100 ? ry1 - 52 : ry1;
      if (wallBot > wallTop) {
        drawOrganicWallCol(ctx, 56, Math.max(wallTop, viewTop - 220), Math.min(wallBot, viewBottom + 220), true);
      }
      if (ry1 < wH + 100 && ss.rock_ceil_overhang.ready) {
        // Curved organic overhang above left doorway
        const ov = ss.rock_ceil_overhang;
        const oh = 165, ow = Math.round(oh * (ov.w / ov.h));
        ctx.save();
        ctx.translate(92, ry1 - oh + 36);
        ctx.scale(-1, 1);
        ctx.drawImage(ov.img, 0, 0, ow, oh);
        ctx.restore();
      }
      if (ry0 > -100) {
        drawOrganicCliffLip(ctx, 56, ry0 + 6, true, 165);
      }
    }
  }
  if (viewRight > worldW - 240) {
    for (const [ry0, ry1] of rightWallRanges) {
      if (ry1 < viewTop - 80 || ry0 > viewBottom + 80) continue;
      const topY = ry0 > -100 ? ry0 + 48 : ry0;
      const botY = ry1 < wH + 100 ? ry1 - 56 : ry1;
      if (botY > topY) ctx.fillRect(worldW - 24, topY, 224, botY - topY);
      const wallTop = ry0 > -100 ? ry0 + 52 : ry0;
      const wallBot = ry1 < wH + 100 ? ry1 - 52 : ry1;
      if (wallBot > wallTop) {
        drawOrganicWallCol(ctx, worldW - 56, Math.max(wallTop, viewTop - 220), Math.min(wallBot, viewBottom + 220), false);
      }
      if (ry1 < wH + 100 && ss.rock_ceil_overhang.ready) {
        const ov = ss.rock_ceil_overhang;
        const oh = 165, ow = Math.round(oh * (ov.w / ov.h));
        ctx.drawImage(ov.img, worldW - 92, ry1 - oh + 36, ow, oh);
      }
      if (ry0 > -100) {
        drawOrganicCliffLip(ctx, worldW - 56, ry0 + 6, false, 165);
      }
    }
  }

  // 4b. Subterranean pure-black ground cores + bedrock lips + organic 0-deg cliff walls & corners
  for (let spIdx = 0; spIdx < spans.length; spIdx++) {
    const span = spans[spIdx];
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 140 || first.x0 > viewRight + 140) continue;
    const spanW = last.x1 - first.x0;
    const spanMidX = (first.x0 + last.x1) * 0.5;
    const openLeftSpan = first.x0 > 20;
    const openRightSpan = last.x1 < worldW - 20;

    // Pure-black subterranean core strictly tucked inside rock cliffs & moss blanket
    ctx.fillStyle = '#000000';
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 < viewLeft - 80 || seg.x0 > viewRight + 80) continue;
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      const openL = (i === 0 && openLeftSpan);
      const openR = (i === span.length - 1 && openRightSpan);
      const stepL = prevSeg && seg.y < prevSeg.y - 20;
      const stepR = nextSeg && seg.y < nextSeg.y - 20;
      const inL = (openL || stepL) ? Math.min(34, (seg.x1 - seg.x0) * 0.25) : -2;
      const inR = (openR || stepR) ? Math.min(34, (seg.x1 - seg.x0) * 0.25) : -2;
      const fx0 = seg.x0 + inL;
      const fx1 = seg.x1 - inR;
      if (fx1 > fx0) {
        ctx.fillRect(fx0, seg.y + 48, fx1 - fx0, wH + 260 - seg.y);
      }
      if (stepL) ctx.fillRect(seg.x0 - 2, prevSeg.y + 48, inL + 4, wH + 260 - prevSeg.y);
      if (stepR) ctx.fillRect(seg.x1 - inR - 2, nextSeg.y + 48, inR + 4, wH + 260 - nextSeg.y);
    }

    // Walkable bedrock lips & step-terrace transitions
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 >= viewLeft - 100 && seg.x0 <= viewRight + 100) {
        const fx0 = (i === 0 && openLeftSpan) ? seg.x0 + 14 : seg.x0;
        const fx1 = (i === span.length - 1 && openRightSpan) ? seg.x1 - 14 : seg.x1;
        if (fx1 > fx0) drawBedrockRow(ctx, fx0, fx1, seg.y, 118, spIdx * 11 + i * 7);
      }
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      const segMidX = (seg.x0 + seg.x1) * 0.5;
      if (prevSeg && seg.y < prevSeg.y - 12 && seg.x0 > viewLeft - 240 && seg.x0 < viewRight + 240) {
        const stepDrop = prevSeg.y - seg.y;
        if (stepDrop > 50) {
          drawOrganicWallCol(ctx, seg.x0 + 6, seg.y + 52, prevSeg.y + 30, false, seg.x0 - 40, segMidX + 4);
        }
        drawOrganicCliffLip(ctx, seg.x0 + 4, seg.y, false, Math.min(180, (seg.x1 - seg.x0) * 0.72), seg.x0 - 40, segMidX + 4);
      }
      if (nextSeg && seg.y < nextSeg.y - 12 && seg.x1 > viewLeft - 240 && seg.x1 < viewRight + 240) {
        const stepDrop = nextSeg.y - seg.y;
        if (stepDrop > 50) {
          drawOrganicWallCol(ctx, seg.x1 - 6, seg.y + 52, nextSeg.y + 30, true, segMidX - 4, seg.x1 + 40);
        }
        drawOrganicCliffLip(ctx, seg.x1 - 4, seg.y, true, Math.min(180, (seg.x1 - seg.x0) * 0.72), segMidX - 4, seg.x1 + 40);
      }
    }

    // Open vertical pit/chasm cliff faces & natural 0-deg cliff lips
    const lipW = Math.min(195, Math.max(110, Math.round(spanW * 0.58)));
    if (openLeftSpan && first.x0 > viewLeft - 260 && first.x0 < viewRight + 260) {
      const clipR = openRightSpan ? (spanMidX + 4) : (last.x1 + 60);
      drawOrganicWallCol(ctx, first.x0 + 6, first.y + 56, wH + 140, false, first.x0 - 44, clipR);
      drawOrganicCliffLip(ctx, first.x0 + 4, first.y, false, lipW, first.x0 - 44, clipR);
    }
    if (openRightSpan && last.x1 > viewLeft - 260 && last.x1 < viewRight + 260) {
      const clipL = openLeftSpan ? (spanMidX - 4) : (first.x0 - 60);
      drawOrganicWallCol(ctx, last.x1 - 6, last.y + 56, wH + 140, true, clipL, last.x1 + 44);
      drawOrganicCliffLip(ctx, last.x1 - 4, last.y, true, lipW, clipL, last.x1 + 44);
    }
  }

  // 4c. Solid Interior Rock Formations (ZERO 90-deg boxes, ZERO upside-down moss flips!)
  for (let sbIdx = 0; sbIdx < sbs.length; sbIdx++) {
    const sb = sbs[sbIdx];
    if (sb.x1 < viewLeft - 180 || sb.x0 > viewRight + 180) continue;
    if (sb.y1 < viewTop - 180 || sb.y0 > viewBottom + 180) continue;
    const bw = sb.x1 - sb.x0;
    const bh = sb.y1 - sb.y0;
    const openL = sb.x0 > 10;
    const openR = sb.x1 < worldW - 10;
    const openT = sb.y0 > 0;
    const openB = sb.y1 < wH;

    // Case A: Standalone vertical climbing stone monolith (e.g. R4 central column)
    if (sb.wallClimb && ss.rock_pillar_0deg.ready) {
      const sp = ss.rock_pillar_0deg;
      const drawW = bw + 44;
      const drawH = bh + 66;
      ctx.drawImage(sp.img, sb.x0 - 22, sb.y0 - 26, drawW, drawH);
      continue;
    }

    // Case B: Hanging rock lintel / roof overhang (!openT, e.g. R3 gatehouse lintel & R8 terrace roof)
    if (!openT && openB) {
      const midX = (sb.x0 + sb.x1) * 0.5;
      // Narrow hanging gatehouse rock column (bw <= 210, e.g. R3 above gate)
      if (bw <= 210 && openL && openR) {
        ctx.fillStyle = '#000000';
        const inX = Math.min(36, bw * 0.25);
        if (bw - inX * 2 > 0 && sb.y1 - 58 > sb.y0 - 40) {
          ctx.fillRect(sb.x0 + inX, sb.y0 - 40, bw - inX * 2, (sb.y1 - 58) - (sb.y0 - 40));
        }
        drawOrganicWallCol(ctx, sb.x0 + 8, sb.y0 - 40, sb.y1 - 36, false, sb.x0 - 40, midX + 6);
        drawOrganicWallCol(ctx, sb.x1 - 8, sb.y0 - 40, sb.y1 - 36, true, midX - 6, sb.x1 + 40);
        // Sculpted overhanging rock arch sealing seamlessly down onto the gate top (ZERO black flat notch!)
        if (ss.rock_ceil_arch.ready) {
          const sp = ss.rock_ceil_arch;
          const dw = bw + 66;
          const dh = Math.round(dw * (sp.h / sp.w));
          ctx.drawImage(sp.img, midX - dw * 0.5, sb.y1 - Math.round(dh * 0.62), dw, dh);
        }
      } else {
        // Wide cave roof overhang (e.g. R8 terrace roof)
        drawOrganicCeilingSpan(ctx, sb.x0, sb.x1, sb.y0, sb.y1, openL, openR, worldW);
      }
      continue;
    }

    // Case C: Floating cliff shelf / cave roof slab (openT && openB, e.g. R4 summit shelf & R4 secret roof)
    const inL = openL ? Math.min(48, bw * 0.22) : -80;
    const inR = openR ? Math.min(48, bw * 0.22) : -80;
    const coreY0 = sb.y0 + 38;
    const coreY1 = sb.y1 - 46;
    if (sb.x1 - inR > sb.x0 + inL && coreY1 > coreY0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(sb.x0 + inL, coreY0, (sb.x1 - inR) - (sb.x0 + inL), coreY1 - coreY0);
    }
    // Top walkable mossy bedrock + organic cliff corner lip
    drawBedrockRow(ctx, sb.x0 + (openL ? 14 : -10), sb.x1 - (openR ? 14 : -10), sb.y0, Math.min(108, bh * 0.65), sbIdx * 7);
    if (openL) {
      drawOrganicWallCol(ctx, sb.x0 + 6, sb.y0 + 46, sb.y1 - 36, false, sb.x0 - 40, sb.x0 + bw * 0.55);
      drawOrganicCliffLip(ctx, sb.x0 + 4, sb.y0, false, Math.min(165, bw * 0.5));
    }
    if (openR) {
      drawOrganicWallCol(ctx, sb.x1 - 6, sb.y0 + 46, sb.y1 - 36, true, sb.x1 - bw * 0.55, sb.x1 + 40);
      drawOrganicCliffLip(ctx, sb.x1 - 4, sb.y0, true, Math.min(165, bw * 0.5));
    }
    // Natural stalactite rock underside (NEVER flipped upside-down moss!)
    if (ss.rock_ceil_arch.ready) {
      const sp = ss.rock_ceil_arch;
      const aH = Math.min(124, Math.max(82, bh * 0.62));
      const aW = Math.round(aH * (sp.w / sp.h));
      ctx.save();
      ctx.beginPath();
      ctx.rect(sb.x0 - 18, sb.y0 + bh * 0.35, bw + 36, bh * 0.65 + 78);
      ctx.clip();
      let idx = 0;
      for (let tx = sb.x0 - 20; tx < sb.x1 + 20; tx += aW - 38) {
        ctx.save();
        const dy = sb.y1 - Math.round(aH * 0.64);
        if (idx & 1) {
          ctx.translate(tx + aW, dy);
          ctx.scale(-1, 1);
          ctx.drawImage(sp.img, 0, 0, aW, aH);
        } else {
          ctx.drawImage(sp.img, tx, dy, aW, aH);
        }
        ctx.restore();
        idx++;
      }
      ctx.restore();
    }
    // Lush upright top moss cushions
    drawMossBand(ctx, sb.x0 + (openL ? 22 : 0), sb.x1 - (openR ? 22 : 0), sb.y0, viewLeft, viewRight, {
      step: 92, baseH: 52, yOff: 38, alpha: 0.96, seed: (rm.id || 0) * 41 + sbIdx * 17
    });
  }

  // Slender hand-painted hanging moss vines tucked BEHIND ceiling stalactites (flat top hidden inside cave rock!)
  const ceilVines = rm.ceilVines || [];
  for (let vi = 0; vi < ceilVines.length; vi++) {
    const cv = ceilVines[vi];
    if (cv.x < viewLeft - 140 || cv.x > viewRight + 140) continue;
    if (cv.y > viewBottom + 60 || cv.y + cv.h < viewTop - 60) continue;
    const vKey = cv.key || ((vi % 2 === 0) ? 'sp_long_vine_1' : 'sp_long_vine_2');
    const sway = Math.sin(elapsed * 1.15 + cv.x * 0.015) * 3.0;
    const vh = Math.round(cv.h * (vKey === 'sp_long_vine_1' ? 1.32 : 1.14));
    drawTC(ctx, vKey, cv.x + sway, cv.y - 42, vh, cv.flip, 0.94);
  }

  // 4d. Overhanging Cave Ceilings (organic stalactite arches + curved rock overhangs, ZERO 90-deg boxes!)
  for (const cb of cbs) {
    if (cb.x1 < viewLeft - 220 || cb.x0 > viewRight + 220) continue;
    if (cb.y1 < viewTop - 240 || cb.y0 > viewBottom + 180) continue;
    const openL = cb.x0 > 10;
    const openR = cb.x1 < worldW - 10;
    drawOrganicCeilingSpan(ctx, cb.x0, cb.x1, cb.y0, cb.y1, openL, openR, worldW);
  }

  // ---- L3d: MISTY WATERFALLS & RECESSED WATER BASINS (ZERO bubble-dome glow!) ----
  const wfSp = ss.sp_waterfall_stream;
  for (const wf of (rm.waterfalls || [])) {
    if (wf.x < viewLeft - 260 || wf.x > viewRight + 260) continue;
    if (!wfSp || !wfSp.ready) continue;
    const drawH = wf.h || 280;
    const drawW = wf.w || Math.round(drawH * (wfSp.w / wfSp.h));
    const shimmer = 0.84 + Math.sin(elapsed * 4.2 + wf.x * 0.02) * 0.08;
    const flowY = Math.sin(elapsed * 6.0 + wf.x) * 2.2;
    ctx.save();
    ctx.translate(wf.x, wf.y + flowY);
    if (wf.flip < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = (wf.alpha || 0.76) * shimmer;
    ctx.drawImage(wfSp.img, -drawW * 0.5, 0, drawW, drawH);
    ctx.globalCompositeOperation = 'screen';
    const mg = ctx.createRadialGradient(0, 18, 4, 0, 18, drawW * 0.52);
    mg.addColorStop(0.0, 'rgba(174, 234, 224, 0.28)');
    mg.addColorStop(1.0, 'rgba(60, 140, 138, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(0, 18, drawW * 0.52, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const wp of wPools) {
    if (wp.x1 < viewLeft - 60 || wp.x0 > viewRight + 60) continue;
    const pw = Math.max(40, wp.x1 - wp.x0);
    const fadeL = Math.min(54, pw * 0.22);
    const fadeR = Math.min(54, pw * 0.22);
    const wg = ctx.createLinearGradient(0, wp.surfaceY, 0, wp.y + 34);
    if (wp.glow) {
      wg.addColorStop(0.0, 'rgba(102, 224, 198, 0.36)');
      wg.addColorStop(0.35, 'rgba(22, 92, 90, 0.62)');
      wg.addColorStop(1.0, 'rgba(2, 12, 14, 0.96)');
    } else {
      wg.addColorStop(0.0, 'rgba(92, 162, 158, 0.28)');
      wg.addColorStop(0.45, 'rgba(18, 56, 62, 0.56)');
      wg.addColorStop(1.0, 'rgba(2, 10, 14, 0.94)');
    }
    ctx.save();
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(wp.x0, wp.y + 34);
    ctx.quadraticCurveTo(wp.x0 + fadeL * 0.4, wp.surfaceY + 2, wp.x0 + fadeL, wp.surfaceY);
    ctx.lineTo(wp.x1 - fadeR, wp.surfaceY);
    ctx.quadraticCurveTo(wp.x1 - fadeR * 0.4, wp.surfaceY + 2, wp.x1, wp.y + 34);
    ctx.closePath();
    ctx.fill();

    // Soft horizontal bioluminescent surface shimmer (strictly flat mist band — ZERO sharp dome!)
    if (wp.glow) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const mistG = ctx.createLinearGradient(0, wp.surfaceY - 38, 0, wp.surfaceY + 14);
      mistG.addColorStop(0.0, 'rgba(110, 240, 206, 0.0)');
      mistG.addColorStop(0.72, 'rgba(110, 240, 206, 0.14)');
      mistG.addColorStop(1.0, 'rgba(40, 150, 136, 0.0)');
      ctx.fillStyle = mistG;
      ctx.fillRect(wp.x0 + fadeL * 0.5, wp.surfaceY - 38, pw - (fadeL + fadeR) * 0.5, 52);
      ctx.restore();
    }

    // Crisp animated water ripple line
    const lg = ctx.createLinearGradient(wp.x0, 0, wp.x1, 0);
    const cStr = wp.glow ? '186, 252, 232' : '184, 224, 218';
    const cAlpha = wp.glow ? 0.68 : 0.44;
    const fL = Math.min(0.24, 48 / pw);
    const fR = Math.min(0.24, 48 / pw);
    lg.addColorStop(0.0, `rgba(${cStr}, 0)`);
    lg.addColorStop(fL, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0 - fR, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0, `rgba(${cStr}, 0)`);
    ctx.strokeStyle = lg;
    ctx.lineWidth = wp.glow ? 2.2 : 1.6;
    ctx.beginPath();
    for (let wx = wp.x0; wx <= wp.x1; wx += 16) {
      const wave = Math.sin(elapsed * 2.5 + wx * 0.045) * 1.6 + Math.cos(elapsed * 1.7 - wx * 0.03) * 0.9;
      if (wx === wp.x0) ctx.moveTo(wx, wp.surfaceY + wave);
      else ctx.lineTo(wx, wp.surfaceY + wave);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ---- L3e: STRICT 0-DEG PLATFORMS, COMPLETE FLOATING ROOT ISLANDS & 0-DEG ARCH BRIDGE ----
  for (const p of platforms) {
    if (p.x + p.w < viewLeft - 160 || p.x > viewRight + 160) continue;
    if (p.y < viewTop - 320 || p.y > viewBottom + 180) continue;
    if (p.bridge && ss.bridge_0deg.ready) {
      const sp = ss.bridge_0deg;
      const drawW = p.drawW || (p.w + 22);
      const drawH = p.drawH || 236;
      const drawX = p.drawX !== undefined ? p.drawX : (p.x - 11);
      const drawY = p.drawY !== undefined ? p.drawY : (p.y - 10);
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      continue;
    }
    if (p.hatch && ss.sp_bamboo_hatch.ready) {
      const sp = ss.sp_bamboo_hatch;
      const drawW = p.w + 26;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      ctx.drawImage(sp.img, p.x - 13, p.y - Math.round(drawH * 0.22), drawW, drawH);
      continue;
    }
    // Wall-mounted root cantilever ONLY when explicitly attached to a cliff/wall!
    if (p.wallMount && ss.ledge_0deg_root.ready) {
      const sp = ss.ledge_0deg_root;
      const drawW = p.w + 28;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = p.wallMount === 'left' ? (p.x - 18) : (p.x - 10);
      const drawY = p.y - Math.round(drawH * 0.08);
      if (p.wallMount === 'left') {
        ctx.save();
        ctx.translate(drawX + drawW, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sp.img, 0, 0, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      }
      continue;
    }
    // Standalone floating root island (COMPLETE closed left+right roots — ZERO chopped trunks!)
    if (p.root && ss.ledge_root_island.ready) {
      const sp = ss.ledge_root_island;
      const drawW = p.w + 34;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = p.x - 17;
      const drawY = p.y - Math.round(drawH * 0.16);
      if (p.flipX) {
        ctx.save();
        ctx.translate(drawX + drawW, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sp.img, 0, 0, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      }
      continue;
    }
    const useLg = (p.size === 'lg' || p.w >= 190);
    const sp = useLg ? ss.ledge_0deg_lg : ss.ledge_0deg_sm;
    if (!sp || !sp.ready) continue;
    const drawW = p.w + (useLg ? 36 : 26);
    const drawH = Math.round(drawW * (sp.h / sp.w));
    const topFrac = useLg ? 0.25 : 0.24;
    const drawX = p.x - (drawW - p.w) * 0.5;
    const drawY = p.y - Math.round(drawH * topFrac);
    if (p.flipX) {
      ctx.save();
      ctx.translate(drawX + drawW, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(sp.img, 0, 0, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
    }
  }

  // ---- L5e: INTERACTIVE SETPIECES (Bells, Levers, Gates, Breakables, Pogo Blooms) ----
  for (const lv of (gameState.levers || [])) {
    if (lv.x < viewLeft - 220 || lv.x > viewRight + 220) continue;
    ctx.save();
    ctx.translate(lv.x, lv.y + 4);
    if (lv.hitTimer > 0) ctx.filter = 'brightness(1.5)';
    if (lv.kind === 'bell' && ss.sp_ancient_bell.ready) {
      const a = ss.sp_ancient_bell;
      const th = 192, tw = th * (a.w / a.h);
      const rot = lv.swing ? Math.sin(elapsed * 26) * 0.08 * lv.swing : 0;
      ctx.translate(0, -th * 0.85);
      ctx.rotate(rot);
      ctx.drawImage(a.img, -tw * 0.5, -th * 0.15, tw, th);
    } else if (lv.kind === 'lever' && ss.sp_bell_lever.ready) {
      const a = ss.sp_bell_lever;
      const th = 118, tw = th * (a.w / a.h);
      if (lv.activated) ctx.scale(-1, 1);
      ctx.drawImage(a.img, -tw * 0.5, -th, tw, th);
    }
    ctx.restore();
    if (!lv.activated) {
      const pulse = 0.72 + Math.sin(elapsed * 3.0 + lv.x) * 0.28;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(lv.x, lv.y - 78, 8, lv.x, lv.y - 78, 88 * pulse);
      g.addColorStop(0.0, 'rgba(255, 224, 152, 0.28)');
      g.addColorStop(1.0, 'rgba(200, 140, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lv.x, lv.y - 78, 88 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (const gt of (gameState.gates || [])) {
    if (gt.x < viewLeft - 200 || gt.x > viewRight + 200) continue;
    const sp = ss.sp_stone_grate;
    if (!sp || !sp.ready) continue;
    const th = (gt.h || 215) + 26;
    const tw = th * (sp.w / sp.h);
    const openFrac = gt.openFrac || 0;
    const sinkY = openFrac * (th * 0.80);
    if (openFrac < 0.99) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(gt.x - tw, gt.y - th - 40, tw * 2, th + 46);
      ctx.clip();
      ctx.drawImage(sp.img, gt.x - tw * 0.5, gt.y - th + 6 + sinkY, tw, th);
      ctx.restore();
    }
  }

  for (const br of (gameState.breakables || [])) {
    if (br.broken) continue;
    const shakeX = br.shake ? Math.sin(elapsed * 70) * br.shake : 0;
    if (br.kind === 'crackedFloor') {
      if (br.x1 < viewLeft - 120 || br.x0 > viewRight + 120) continue;
      const sp = ss.sp_cracked_slab;
      if (!sp || !sp.ready) continue;
      const drawW = (br.x1 - br.x0) + 24;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = br.x0 - 12 + shakeX;
      const drawY = br.y - Math.round(drawH * 0.048);
      const pulse = 0.65 + Math.sin(elapsed * 3.2) * 0.35;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const cg = ctx.createRadialGradient((br.x0 + br.x1) * 0.5, br.y + 18, 6, (br.x0 + br.x1) * 0.5, br.y + 18, drawW * 0.62);
      cg.addColorStop(0.0, `rgba(146, 250, 214, ${(0.34 * pulse).toFixed(3)})`);
      cg.addColorStop(1.0, 'rgba(60, 180, 150, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse((br.x0 + br.x1) * 0.5, br.y + 18, drawW * 0.62, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      if (br.hitTimer > 0) ctx.filter = 'brightness(1.65)';
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      if (br.x < viewLeft - 160 || br.x > viewRight + 160) continue;
      const key = br.kind === 'vineBarrier' ? 'sp_vine_barrier' : (br.kind === 'stoneWall' ? 'sp_cracked_wall' : 'sp_shard_cluster');
      const sp = ss[key];
      if (!sp || !sp.ready) continue;
      const th = (br.h || 180) + 16;
      const tw = th * (sp.w / sp.h);
      if (br.kind === 'stoneWall' || br.kind === 'shardCluster') {
        const pulse = 0.68 + Math.sin(elapsed * 3.0 + br.x * 0.02) * 0.32;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const rad = br.kind === 'shardCluster' ? th * 1.15 : th * 0.68;
        const g = ctx.createRadialGradient(br.x, br.y - th * 0.45, 6, br.x, br.y - th * 0.45, rad);
        g.addColorStop(0.0, `rgba(146, 252, 216, ${(0.34 * pulse).toFixed(3)})`);
        g.addColorStop(1.0, 'rgba(40, 150, 130, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(br.x, br.y - th * 0.45, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      if (br.hitTimer > 0) ctx.filter = 'brightness(1.68)';
      ctx.drawImage(sp.img, br.x - tw * 0.5 + shakeX, br.y - th + 6, tw, th);
      ctx.restore();
    }
  }

  for (const pn of (gameState.pogoNodes || [])) {
    if (pn.x < viewLeft - 140 || pn.x > viewRight + 140) continue;
    if (pn.y < viewTop - 140 || pn.y > viewBottom + 140) continue;
    const sp = ss.sp_pogo_bloom;
    if (!sp || !sp.ready) continue;
    const bob = Math.sin(elapsed * 2.7 + pn.x * 0.03) * 6;
    const sq = 1 + (pn.pulse || 0) * 0.24;
    const th = 86;
    const tw = th * (sp.w / sp.h);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pg = ctx.createRadialGradient(pn.x, pn.y + bob, 4, pn.x, pn.y + bob, 66);
    pg.addColorStop(0.0, `rgba(255, 132, 126, ${(0.34 + (pn.pulse || 0) * 0.35).toFixed(3)})`);
    pg.addColorStop(1.0, 'rgba(180, 40, 40, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(pn.x, pn.y + bob, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(pn.x, pn.y + bob);
    ctx.scale(sq, 1 / Math.sqrt(sq));
    if (pn.pulse > 0.4) ctx.filter = 'brightness(1.5)';
    ctx.drawImage(sp.img, -tw * 0.5, -th * 0.48, tw, th);
    ctx.restore();
  }
}

// =========================================================
// LAYER 5c & 6: FRONT MOSS BLANKET & PER-SEGMENT SHADOW FALLOFF
// =========================================================
const GROUNDED_LANDMARKS = new Set([
  'sp_sanctum_pillar', 'lm_lantern', 'lm_shrine', 'sp_fox_bench',
  'sp_waystone', 'lm_torii', 'sp_broken_cage'
]);

export function renderSilksongFootOverlap(
  ctx, rm, viewLeft, viewRight, viewTop, viewBottom, worldH, elapsed
) {
  // L5a: Grounding moss tufts hugging bases of architectural landmarks
  const landmarks = rm.landmarks || [];
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    if (lm.noBaseMoss || !GROUNDED_LANDMARKS.has(lm.key)) continue;
    if (lm.x < viewLeft - 200 || lm.x > viewRight + 200) continue;
    if (lm.y < viewTop - 80 || lm.y > viewBottom + 80) continue;
    const mKey = (i % 2 === 0) ? 'sp_base_moss_1' : 'sp_base_moss_2';
    const mh = lm.key === 'lm_torii' ? 54 : (lm.key === 'lm_shrine' || lm.key === 'sp_fox_bench' ? 46 : 38);
    drawBC(ctx, mKey, lm.x, lm.y + 18, mh, lm.flip || 1, 0.96);
  }

  // L5b: Delicate foot ferns
  for (const d of (rm.footDressing || [])) {
    if (d.key !== 'foot_fern') continue;
    if (d.x < viewLeft - 180 || d.x > viewRight + 180) continue;
    if (d.y - d.h > viewBottom + 60 || d.y < viewTop - 60) continue;
    drawBC(ctx, d.key, d.x, d.y, d.h, d.flip, 0.96);
  }

  const segs = rm.groundSegments || [];
  if (segs.length === 0) return;
  const worldW = rm.worldW || 2400;
  const spans = groupContiguousSpans(segs);
  const bottomY = Math.max(worldH || WORLD_H, viewBottom) + 180;
  const wPools = rm.waterPools || [];

  // L5c: Continuous double-row lush 0-deg front moss blanket
  for (let spIdx = 0; spIdx < spans.length; spIdx++) {
    const span = spans[spIdx];
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 120 || first.x0 > viewRight + 120) continue;
    const openLeftSpan = first.x0 > 20;
    const openRightSpan = last.x1 < worldW - 20;
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 < viewLeft - 120 || seg.x0 > viewRight + 120) continue;
      if (seg.y > viewBottom + 90 || seg.y < viewTop - 120) continue;
      const underWater = wPools.some(wp => seg.x0 >= wp.x0 - 20 && seg.x1 <= wp.x1 + 20 && seg.y >= wp.surfaceY);
      if (underWater) continue;
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      const dropL = (i === 0 && openLeftSpan) || (prevSeg && seg.y < prevSeg.y - 20);
      const dropR = (i === span.length - 1 && openRightSpan) || (nextSeg && seg.y < nextSeg.y - 20);
      const mx0 = dropL ? seg.x0 + 26 : seg.x0 - 6;
      const mx1 = dropR ? seg.x1 - 26 : seg.x1 + 6;
      if (mx1 - mx0 < 36) continue;
      drawMossBand(ctx, mx0, mx1, seg.y, viewLeft, viewRight, {
        step: 92, baseH: 56, yOff: 44, alpha: 0.96, seed: (rm.id || 0) * 131 + spIdx * 37 + i * 13
      });
      drawMossBand(ctx, mx0 + (dropL ? 10 : 0), mx1 - (dropR ? 10 : 0), seg.y, viewLeft, viewRight, {
        step: 112, baseH: 70, yOff: 72, alpha: 0.92, seed: (rm.id || 0) * 173 + spIdx * 43 + i * 19 + 5
      });
    }
  }

  // L6: Local per-segment soft shadow falloff into pure #000000 (NEVER shifts when stepping across elevations!)
  for (const span of spans) {
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 80 || first.x0 > viewRight + 80) continue;
    const openLeftSpan = first.x0 > 20;
    const openRightSpan = last.x1 < worldW - 20;

    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 < viewLeft - 80 || seg.x0 > viewRight + 80) continue;
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      const dropL = (i === 0 && openLeftSpan) || (prevSeg && seg.y < prevSeg.y - 20);
      const dropR = (i === span.length - 1 && openRightSpan) || (nextSeg && seg.y < nextSeg.y - 20);
      const sx0 = Math.max(dropL ? seg.x0 + 54 : seg.x0 - 2, viewLeft - 60);
      const sx1 = Math.min(dropR ? seg.x1 - 54 : seg.x1 + 2, viewRight + 60);
      if (sx1 - sx0 < 16) continue;

      const topBase = seg.y + 42;
      const sh = ctx.createLinearGradient(0, topBase, 0, topBase + 84);
      sh.addColorStop(0.0, 'rgba(0, 0, 0, 0.0)');
      sh.addColorStop(0.36, 'rgba(0, 0, 0, 0.56)');
      sh.addColorStop(0.74, 'rgba(0, 0, 0, 0.92)');
      sh.addColorStop(1.0, 'rgba(0, 0, 0, 1.0)');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx0, bottomY);
      const stepX = 28;
      for (let x = sx0; x <= sx1; x += stepX) {
        const wave = Math.sin(x * 0.025) * 8 + Math.cos(x * 0.06) * 4;
        ctx.lineTo(x, topBase + wave);
      }
      ctx.lineTo(sx1, topBase + Math.sin(sx1 * 0.025) * 8);
      ctx.lineTo(sx1, bottomY);
      ctx.closePath();
      ctx.fillStyle = sh;
      ctx.fill();
      ctx.restore();
    }
  }
}

// =========================================================
// LAYER 7: 2D SECRET CAVE MASKS & SCREEN-RIM BLURRED FOREGROUND
// =========================================================
export function renderSilksongForeground(
  ctx, rm, gameState, camX, camY, viewLeft, viewRight, viewTop, viewBottom, elapsed
) {
  const wW = rm.worldW || 2400;

  // 1. True 2D Silksong Secret Cave Masks (built with organic rock_wall_0deg + curved rock_ceil_overhang!)
  if (gameState.secretZones) {
    for (const sz of gameState.secretZones) {
      if (sz.x1 < viewLeft - 200 || sz.x0 > viewRight + 200) continue;
      if (sz.y1 < viewTop - 200 || sz.y0 > viewBottom + 200) continue;
      const a = sz.alpha ?? 0.98;
      if (a <= 0.03) continue;

      const h = sz.y1 - sz.y0;
      const openRight = !(sz.flip && sz.flip < 0);
      const edgeX = openRight ? sz.x1 : sz.x0;
      const maskX0 = openRight ? Math.min(-140, sz.x0 - 80) : (sz.x0 - 12);
      const maskX1 = openRight ? (sz.x1 + 12) : Math.max(wW + 140, sz.x1 + 80);
      const maskY0 = sz.y0 - 52;
      const maskY1 = sz.y1 + 110;

      ctx.save();
      ctx.globalAlpha = a;

      // Feathered pure-black cave mask melting into outer room wall, ceiling, and bedrock
      const featherW = 48;
      const maskG = openRight
        ? ctx.createLinearGradient(edgeX - featherW, 0, edgeX + 12, 0)
        : ctx.createLinearGradient(edgeX + featherW, 0, edgeX - 12, 0);
      maskG.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
      maskG.addColorStop(0.55, 'rgba(0, 0, 0, 0.94)');
      maskG.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = maskG;
      ctx.fillRect(maskX0, maskY0, maskX1 - maskX0, maskY1 - maskY0);

      // Organic 0-deg vertical rock wall sealing the secret cave mouth
      const rockClipL = openRight ? (edgeX - 96) : (edgeX - 24);
      const rockClipR = openRight ? (edgeX + 24) : (edgeX + 96);
      drawOrganicWallCol(ctx, edgeX + (openRight ? -8 : 8), sz.y0 - 24, sz.y1 + 26, openRight, rockClipL, rockClipR);

      // Organic curved cave ceiling overhang lip + hanging vines
      if (ss.rock_ceil_overhang.ready) {
        const ov = ss.rock_ceil_overhang;
        const oh = 135, ow = Math.round(oh * (ov.w / ov.h));
        ctx.save();
        if (openRight) {
          ctx.translate(edgeX + 22, sz.y0 - Math.round(oh * 0.56));
          ctx.scale(-1, 1);
          ctx.drawImage(ov.img, 0, 0, ow, oh);
        } else {
          ctx.drawImage(ov.img, edgeX - 22, sz.y0 - Math.round(oh * 0.56), ow, oh);
        }
        ctx.restore();
      }
      drawTC(ctx, 'sp_long_vine_1', edgeX + (openRight ? -4 : 4), sz.y0 - 16, Math.min(180, h * 0.76), openRight ? 1 : -1, 0.96);

      // Bottom moss cushions seating secret cave wall cleanly into walkable moss carpet
      drawBC(ctx, 'moss_mound_2', edgeX + (openRight ? -18 : 18), sz.y1 + 24, 72, openRight ? 1 : -1, 0.98);
      drawBC(ctx, 'moss_mound_3', edgeX + (openRight ? -62 : 62), sz.y1 + 28, 76, openRight ? -1 : 1, 0.96);
      ctx.restore();
    }
  }

  // 2. Ceiling-Bound L7 Top Silhouettes (ONLY renders where a real ceilingBlock exists overhead — NEVER in open sky!)
  const cbs = gameState.ceilingBlocks || rm.ceilingBlocks || [];
  const shift = (camX - wW * 0.35) * -0.14;
  for (const tp of (rm.fgTop || [])) {
    if (!ss[tp.key] || !ss[tp.key].ready) continue;
    const wx = tp.x + shift;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    // Enforce Rule 3: Must be anchored beneath an actual ceilingBlock at wx!
    const underCeil = cbs.some(cb => wx >= cb.x0 + 20 && wx <= cb.x1 - 20);
    if (!underCeil) continue;
    const sway = Math.sin(elapsed * 0.85 + tp.x * 0.01) * 3.0;
    const drawY = tp.screenTop ? (viewTop - 8) : tp.y;
    if (drawY > viewBottom + 40 || drawY + tp.h < viewTop - 60) continue;
    drawTC(ctx, tp.key, wx + sway, drawY, tp.h, tp.flip, 0.95, 1.5);
  }

  // 3. Screen-Bottom-Anchored L7 Silhouettes (Silksong camera-lens framing — NEVER floats over elevated floors or cliffs!)
  const pits = rm.hazardPits || [];
  const segs = gameState.groundSegments || rm.groundSegments || [];
  for (const bt of (rm.fgBottom || [])) {
    if (!ss[bt.key] || !ss[bt.key].ready) continue;
    const wx = bt.x + shift;
    if (wx < viewLeft - 360 || wx > viewRight + 360) continue;
    // Skip over open chasms/pits so bottom foreground silhouettes never dangle in empty drops!
    const overPit = pits.some(pt => wx >= pt.x0 - 40 && wx <= pt.x1 + 40);
    if (overPit) continue;
    // Only show when solid walkable ground exists near wx (not over open sinkhole shafts)
    const hasGround = segs.some(s => wx >= s.x0 + 40 && wx <= s.x1 - 40);
    if (!hasGround) continue;
    // Anchor flush to the viewport bottom edge (viewBottom + 12) so its flat base is ALWAYS below screen bottom!
    const anchorY = viewBottom + 14;
    drawBC(ctx, bt.key, wx, anchorY, bt.h, bt.flip, 0.95, 1.6);
  }
}

// =========================================================
// LAYER 8: SCREEN-SPACE SPORES, MIST RAIN & CINEMATIC VIGNETTE
// =========================================================
export function renderSilksongAtmosphere(ctx, vw, vh, elapsed) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 38, 42, 0.08)';
  ctx.fillRect(0, 0, vw, vh);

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

  const vig = ctx.createRadialGradient(vw * 0.52, vh * 0.48, Math.min(vw, vh) * 0.28, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.68, 'rgba(2, 6, 8, 0.26)');
  vig.addColorStop(1.0, 'rgba(0, 0, 0, 0.74)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);

  const hudCorner = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(vw, vh) * 0.34);
  hudCorner.addColorStop(0.0, 'rgba(0, 0, 0, 0.80)');
  hudCorner.addColorStop(0.55, 'rgba(0, 0, 0, 0.30)');
  hudCorner.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hudCorner;
  ctx.fillRect(0, 0, vw, vh);
}
