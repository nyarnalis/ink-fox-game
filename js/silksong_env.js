// =========================================================
// SILKSONG-GRADE 8-LAYER TWILIGHT ENVIRONMENT ENGINE (v2: 8-ROOM 2D RAVINE)
// 45 sprites | Sub-biomes | Vertical shafts | Solid blocks | Water | Setpieces
// =========================================================
import { WORLD_H } from './config.js';

const SS_FILES = [
  'bg_far',
  'bg_mid_bamboo', 'bg_mid_pillar', 'bg_mid_torii', 'bg_mid_arch', 'bg_mid_roots',
  'crust_floor_1', 'crust_floor_2', 'crust_ceil',
  'crust_corner_l', 'crust_corner_r', 'crust_wall',
  'plat_lg', 'plat_sm', 'plat_root',
  'foot_moss_1', 'foot_moss_2', 'foot_fern', 'ceil_vine',
  'lm_torii', 'lm_shrine', 'lm_lantern',
  'fg_vine_cross', 'fg_bamboo_tall', 'fg_canopy_top', 'fg_mush_1', 'fg_mush_2',
  'fg_hanging_vine', 'fg_secret_curtain', 'fg_arch_branch', 'fg_reeds_low',
  'sp_broken_cage', 'sp_vine_barrier', 'sp_cracked_wall', 'sp_stone_grate',
  'sp_bell_lever', 'sp_cracked_slab', 'sp_arch_bridge', 'sp_fox_bench',
  'sp_waystone', 'sp_pogo_bloom', 'sp_shard_cluster', 'sp_sanctum_pillar',
  'sp_glow_fungus', 'sp_ancient_bell'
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

function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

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

function drawSoftRay(ctx, cx, topY, botY, halfWTop, halfWBot, tiltX, rgbStr, alpha) {
  ctx.save();
  ctx.translate(cx, topY);
  const h = Math.max(80, botY - topY);
  const ang = Math.atan2(tiltX, h);
  ctx.rotate(-ang);
  const maxW = Math.max(halfWTop, halfWBot);
  for (let i = 0; i < 3; i++) {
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

// Group sorted groundSegments into contiguous horizontal spans (separating open gaps/chasm/sinkhole/chimneys!)
function groupContiguousSpans(segs) {
  if (!segs || segs.length === 0) return [];
  const sorted = [...segs].sort((a, b) => a.x0 - b.x0);
  const spans = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const lastSpan = spans[spans.length - 1];
    const prev = lastSpan[lastSpan.length - 1];
    if (cur.x0 <= prev.x1 + 4) {
      lastSpan.push(cur);
    } else {
      spans.push([cur]);
    }
  }
  return spans;
}

// Subtract open portal intervals [y0-16 .. y1+10] from a vertical outer cliff range [yMin .. yMax]
function subtractIntervals(yMin, yMax, holes) {
  let ranges = [[yMin, yMax]];
  for (const [h0, h1] of holes) {
    const next = [];
    for (const [r0, r1] of ranges) {
      if (h1 <= r0 || h0 >= r1) {
        next.push([r0, r1]);
      } else {
        if (h0 > r0) next.push([r0, h0]);
        if (h1 < r1) next.push([h1, r1]);
      }
    }
    ranges = next;
  }
  return ranges;
}

function getBiomePalette(subBiome) {
  if (subBiome === 'grotto' || subBiome === 'cavern') {
    return {
      s0: '#04090c', s1: '#0b1c20', s2: '#143235', s3: '#04080a',
      farAlpha: 0.30,
      mistRgb: '80, 152, 138',
      hazeLow: 'rgba(10, 26, 28, 0.56)',
      hazeMid: 'rgba(42, 92, 86, 0.22)'
    };
  }
  if (subBiome === 'canopy' || subBiome === 'sanctum') {
    return {
      s0: '#081318', s1: '#18363c', s2: '#2d5a5a', s3: '#0b171b',
      farAlpha: 0.92,
      mistRgb: '188, 232, 224',
      hazeLow: 'rgba(26, 56, 58, 0.42)',
      hazeMid: 'rgba(108, 166, 158, 0.24)'
    };
  }
  return {
    s0: '#070e12', s1: '#13282e', s2: '#234648', s3: '#091215',
    farAlpha: 0.88,
    mistRgb: '166, 220, 206',
    hazeLow: 'rgba(22, 48, 50, 0.46)',
    hazeMid: 'rgba(84, 134, 128, 0.22)'
  };
}

const FAR_SPORES = Array.from({ length: 34 }, (_, i) => ({
  fx: hash1(i + 1.3),
  fy: hash1(i + 5.7),
  r: 1.2 + hash1(i + 9.1) * 2.1,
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

// =========================================================
// LAYERS 0, 1, 2, 3: SKY, FAR VISTA, SOFT SILHOUETTES & GOD-RAYS
// =========================================================
export function renderSilksongBackground(
  ctx, rm, camX, camY, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, viewWorldH, worldH, elapsed
) {
  const pal = getBiomePalette(rm.subBiome);
  const wW = rm.worldW || 2400;
  const wH = worldH || WORLD_H;

  // L0: Sub-biome Twilight Sky Gradient spanning full vertical view
  const sky = ctx.createLinearGradient(0, viewTop - 60, 0, viewBottom + 60);
  sky.addColorStop(0.0, pal.s0);
  sky.addColorStop(0.32, pal.s1);
  sky.addColorStop(0.68, pal.s2);
  sky.addColorStop(1.0, pal.s3);
  ctx.fillStyle = sky;
  ctx.fillRect(viewLeft - 80, viewTop - 80, viewWorldW + 160, viewWorldH + 160);

  // L1: Out-of-focus seamlessly mirror-tiled far vista (0.12x horiz + gentle vertical parallax covering tall shafts!)
  const far = ss.bg_far;
  if (far && far.ready) {
    const targetH = Math.max(760, Math.min(980, viewWorldH + 80));
    const tileW = Math.round(targetH * (far.w / far.h));
    const shiftX = camX * 0.88;
    const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;
    // Vertical mirror-tiling with slow 0.14x parallax so tall 2160px shafts have continuous vista!
    const shiftY = camY * 0.86 - 380;
    const startY = Math.floor((viewTop - shiftY) / targetH) - 1;
    const endY = Math.ceil((viewBottom - shiftY) / targetH) + 1;

    ctx.save();
    ctx.globalAlpha = pal.farAlpha;
    for (let idy = startY; idy <= endY; idy++) {
      const dy = idy * targetH + shiftY;
      const flipY = (idy & 1) !== 0;
      for (let idx = startIdx; idx <= endIdx; idx++) {
        const dx = idx * tileW + shiftX;
        const flipX = (idx & 1) !== 0;
        ctx.save();
        ctx.translate(dx + (flipX ? tileW + 2 : 0), dy + (flipY ? targetH + 2 : 0));
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.drawImage(far.img, 0, 0, tileW + 2, targetH + 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Luminous pale-jade mist glow pockets behind room clearings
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

  // L2: Distant soft silhouettes (0.26x horizontal parallax)
  const shiftL2 = (camX - wW * 0.5) * 0.22;
  const l2Items = rm.bgMidL2 || [];
  for (const it of l2Items) {
    const wx = it.x + shiftL2;
    if (wx < viewLeft - 520 || wx > viewRight + 520) continue;
    if (it.y - it.h > viewBottom + 120 || it.y < viewTop - 120) continue;
    drawBC(ctx, it.key, wx, it.y, it.h, it.flip, it.alpha);
  }

  // Atmospheric mist haze dissolving L2 lower depth
  const hazeTop = Math.max(viewTop, 220);
  const hazeBot = Math.min(wH, viewBottom + 40);
  if (hazeBot > hazeTop) {
    const haze2 = ctx.createLinearGradient(0, viewTop + viewWorldH * 0.35, 0, viewBottom);
    haze2.addColorStop(0.0, 'rgba(130, 186, 172, 0)');
    haze2.addColorStop(0.55, pal.hazeMid);
    haze2.addColorStop(1.0, pal.hazeLow);
    ctx.fillStyle = haze2;
    ctx.fillRect(viewLeft - 60, viewTop + viewWorldH * 0.35, viewWorldW + 120, viewWorldH * 0.68);
  }

  // L3: Closer soft silhouettes (0.42x feel)
  const shiftL3 = (camX - wW * 0.5) * 0.12;
  const l3Items = rm.bgMidL3 || [];
  for (const it of l3Items) {
    const wx = it.x + shiftL3;
    if (wx < viewLeft - 520 || wx > viewRight + 520) continue;
    if (it.y - it.h > viewBottom + 120 || it.y < viewTop - 120) continue;
    drawBC(ctx, it.key, wx, it.y, it.h, it.flip, it.alpha);
  }

  // Soft feathered volumetric god-rays
  const rays = rm.godRays || [];
  if (rays.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayBot = Math.min(wH, Math.max(700, wH - 120));
    for (const ry of rays) {
      const wx = ry.x + (camX - ry.x) * 0.10;
      if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
      const pulse = 0.85 + Math.sin(elapsed * 0.6 + ry.x * 0.008) * 0.15;
      drawSoftRay(ctx, wx, -60, rayBot, ry.w * 0.72, ry.w * 1.15, ry.tilt, ry.rgb, ry.a * pulse);
    }
    ctx.restore();
  }

  // Far tiny softly glowing spores drifting in L3 depth
  ctx.save();
  for (const sp of FAR_SPORES) {
    const wx = (sp.fx * wW + Math.sin(elapsed * 0.35 * sp.spd + sp.ph) * 28 + wW) % wW;
    if (wx < viewLeft - 24 || wx > viewRight + 24) continue;
    const wy = sp.fy * wH + Math.cos(elapsed * 0.45 * sp.spd + sp.ph) * 18;
    if (wy < viewTop - 24 || wy > viewBottom + 24) continue;
    const a = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 1.4 + sp.ph));
    ctx.fillStyle = (rm.subBiome === 'grotto' || rm.subBiome === 'cavern')
      ? `rgba(148, 250, 218, ${a.toFixed(3)})`
      : `rgba(176, 240, 208, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(wx, wy, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Helper: tile mossy floor crust horizontally along a segment/block top
function drawFloorCrustRow(ctx, x0, x1, topY, drawH = 128, seed = 0) {
  const cf1 = ss.crust_floor_1;
  const cf2 = ss.crust_floor_2;
  if (!cf1.ready || !cf2.ready) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 - 8, topY - 40, (x1 - x0) + 16, drawH + 100);
  ctx.clip();
  let tx = x0 - 6;
  let ti = seed;
  while (tx < x1 + 10) {
    const sp = (ti % 2 === 0) ? cf1 : cf2;
    const topFrac = (ti % 2 === 0) ? 0.075 : 0.108;
    const drawW = Math.round(drawH * (sp.w / sp.h));
    const drawY = Math.round(topY - topFrac * drawH);
    ctx.drawImage(sp.img, 2, 0, sp.w - 4, sp.h, tx, drawY, drawW + 2, drawH);
    tx += drawW - 2;
    ti++;
  }
  ctx.restore();
}

// Helper: tile vertical rock wall crust along [y0..y1] facing right (flip=1) or left (flip=-1)
function drawWallCrustCol(ctx, edgeX, y0, y1, faceRight = true) {
  const wl = ss.crust_wall;
  if (!wl.ready || y1 <= y0) return;
  const wH = 220;
  const wW = Math.round(wH * (wl.w / wl.h));
  ctx.save();
  ctx.beginPath();
  ctx.rect(edgeX - wW, y0 - 8, wW * 2, (y1 - y0) + 16);
  ctx.clip();
  for (let y = y0 - 12; y < y1 + 12; y += wH - 6) {
    if (faceRight) {
      ctx.drawImage(wl.img, 0, 2, wl.w, wl.h - 4, edgeX - Math.round(wW * 0.72), y, wW, wH);
    } else {
      ctx.save();
      ctx.translate(edgeX + Math.round(wW * 0.72), y);
      ctx.scale(-1, 1);
      ctx.drawImage(wl.img, 0, 2, wl.w, wl.h - 4, 0, 0, wW, wH);
      ctx.restore();
    }
  }
  ctx.restore();
}

// =========================================================
// LAYERS 4 & 5: PURE-BLACK MASS, CRUST, SHAFTS, SOLID BLOCKS,
//               WATER, LANDMARKS, PLATFORMS & SETPIECES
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

  // L5b: Hero Backlight Mist Glow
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

  // Soft vertical beacons at side/vertical portals so doorways read effortlessly!
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const pt of portals) {
    const pulse = 0.80 + Math.sin(elapsed * 2.2 + (pt.x0 || 0) * 0.01) * 0.20;
    if (pt.dir === 'down') {
      const cx = (pt.x0 + pt.x1) * 0.5;
      if (cx < viewLeft - 240 || cx > viewRight + 240) continue;
      drawSoftRay(ctx, cx, wH - 420, wH + 20, 56, 98, 0, '148, 240, 210', 0.28 * pulse);
    } else if (pt.dir === 'up') {
      const cx = (pt.x0 + pt.x1) * 0.5;
      if (cx < viewLeft - 240 || cx > viewRight + 240) continue;
      drawSoftRay(ctx, cx, -40, 320, 66, 108, 0, '178, 244, 222', 0.26 * pulse);
    } else if (pt.dir === 'left' && viewLeft < 260) {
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

  // ---- L5b: HERO LANDMARKS (strictly behind floor lip so bases weld cleanly!) ----
  const landmarks = rm.landmarks || [];
  for (const lm of landmarks) {
    if (lm.x < viewLeft - 360 || lm.x > viewRight + 360) continue;
    if (lm.y - lm.h > viewBottom + 120 || lm.y < viewTop - 120) continue;

    if (lm.glow) {
      // Warm amber flame core behind hollow lantern window (0.643h above base)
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
    if (lm.benchGlow) {
      const a = ss.sp_fox_bench;
      const bw = a && a.ready ? lm.h * (a.w / a.h) : lm.h * 2.24;
      const lx = lm.x + bw * 0.22;
      const ly = lm.y - lm.h * 0.65;
      const flicker = 0.90 + Math.sin(elapsed * 5.2 + lm.x) * 0.07;
      const cg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20 * flicker);
      cg.addColorStop(0.0, 'rgba(255, 240, 190, 0.94)');
      cg.addColorStop(0.55, 'rgba(245, 162, 58, 0.70)');
      cg.addColorStop(1.0, 'rgba(210, 110, 26, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(lx, ly, 20 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    drawBC(ctx, lm.key, lm.x, lm.y, lm.h, lm.flip);
    if (lm.glow || lm.benchGlow) {
      const a = lm.benchGlow ? ss.sp_fox_bench : null;
      const bw = a && a.ready ? lm.h * (a.w / a.h) : lm.h * 2.24;
      const lx = lm.benchGlow ? (lm.x + bw * 0.22) : lm.x;
      const ly = lm.benchGlow ? (lm.y - lm.h * 0.65) : (lm.y - lm.h * 0.643);
      const flicker = 0.90 + Math.sin(elapsed * 5.8 + lm.x) * 0.06 + Math.sin(elapsed * 11.4 + lm.x) * 0.04;
      const rad = (lm.benchGlow ? 115 : 138) * flicker;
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
      const ly = lm.y - lm.h * 0.56;
      const pulse = 0.86 + Math.sin(elapsed * 2.2 + lm.x * 0.02) * 0.14;
      const jRad = lm.key === 'sp_glow_fungus' ? 148 * pulse : 108 * pulse;
      const jg = ctx.createRadialGradient(lm.x, ly, 6, lm.x, ly, jRad);
      jg.addColorStop(0.0, 'rgba(138, 246, 212, 0.36)');
      jg.addColorStop(0.45, 'rgba(68, 198, 168, 0.15)');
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

  // ---- L4: SOLID PURE-BLACK ROOM MASS (leaving gaps & side portals open!) ----
  ctx.fillStyle = '#000000';
  const leftHoles = portals.filter(p => p.dir === 'left').map(p => [p.y0 - 16, p.y1 + 10]);
  const rightHoles = portals.filter(p => p.dir === 'right').map(p => [p.y0 - 16, p.y1 + 10]);
  const leftWallRanges = subtractIntervals(-140, wH + 220, leftHoles);
  const rightWallRanges = subtractIntervals(-140, wH + 220, rightHoles);

  if (viewLeft < 160) {
    for (const [ry0, ry1] of leftWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      ctx.fillRect(-200, ry0, 260, ry1 - ry0);
    }
  }
  if (viewRight > worldW - 160) {
    for (const [ry0, ry1] of rightWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      ctx.fillRect(worldW - 60, ry0, 260, ry1 - ry0);
    }
  }

  // Continuous earth mass strictly under each groundSegment (gaps remain wide open!)
  for (const seg of segs) {
    if (seg.x1 < viewLeft - 60 || seg.x0 > viewRight + 60) continue;
    ctx.fillRect(seg.x0 - 2, seg.y + 8, (seg.x1 - seg.x0) + 4, wH + 260 - seg.y);
  }

  // Solid overhanging ceiling mass tucked cleanly inside stone caps
  for (const cb of cbs) {
    if (cb.x1 < viewLeft - 140 || cb.x0 > viewRight + 140) continue;
    if (cb.y1 < viewTop - 160 || cb.y0 > viewBottom + 160) continue;
    const openL = cb.x0 > 10;
    const openR = cb.x1 < worldW - 10;
    const insetL = openL ? 76 : 0;
    const insetR = openR ? 76 : 0;
    ctx.fillRect(cb.x0 + insetL, cb.y0 - 60, (cb.x1 - cb.x0) - insetL - insetR, (cb.y1 - cb.y0) + 12);
  }

  // Solid interior rock blocks/columns (e.g. R4 climbable shaft column — tight inner fill so crust wraps fully!)
  for (const sb of sbs) {
    if (sb.x1 < viewLeft - 120 || sb.x0 > viewRight + 120) continue;
    if (sb.y1 < viewTop - 120 || sb.y0 > viewBottom + 120) continue;
    ctx.fillRect(sb.x0 + 46, sb.y0 + 46, Math.max(0, sb.x1 - sb.x0 - 92), Math.max(0, sb.y1 - sb.y0 - 92));
  }

  // ---- L5a: TERRAIN CRUST (floors, step corners, gap walls, outer portal walls, solidBlocks, ceilings) ----
  const spans = groupContiguousSpans(segs);
  const cL = ss.crust_corner_l;
  const cR = ss.crust_corner_r;

  for (let spIdx = 0; spIdx < spans.length; spIdx++) {
    const span = spans[spIdx];
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 >= viewLeft - 80 && seg.x0 <= viewRight + 80) {
        drawFloorCrustRow(ctx, seg.x0, seg.x1, seg.y, 128, (spIdx * 11 + i * 7));
      }
      // Step cliff corners within contiguous span
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      if (cL.ready && prevSeg && seg.y < prevSeg.y - 12 && seg.x0 > viewLeft - 240 && seg.x0 < viewRight + 240) {
        const ch = 178, cwL = Math.round(ch * (cL.w / cL.h));
        ctx.drawImage(cL.img, seg.x0 - Math.round(cwL * 0.18), Math.round(seg.y - ch * 0.068), cwL, ch);
      }
      if (cR.ready && nextSeg && seg.y < nextSeg.y - 12 && seg.x1 > viewLeft - 240 && seg.x1 < viewRight + 240) {
        const ch = 178, cwR = Math.round(ch * (cR.w / cR.h));
        ctx.drawImage(cR.img, seg.x1 - Math.round(cwR * 0.82), Math.round(seg.y - ch * 0.068), cwR, ch);
      }
    }
    // Inner vertical drop walls & mossy corner caps flanking open gaps (chasms/sinkholes/chimneys!)
    const first = span[0];
    const last = span[span.length - 1];
    if (first.x0 > 20 && first.x0 > viewLeft - 260 && first.x0 < viewRight + 260) {
      drawWallCrustCol(ctx, first.x0, first.y + 40, wH + 140, false);
      if (cL.ready) {
        const ch = 178, cwL = Math.round(ch * (cL.w / cL.h));
        ctx.drawImage(cL.img, first.x0 - Math.round(cwL * 0.14), Math.round(first.y - ch * 0.068), cwL, ch);
      }
    }
    if (last.x1 < worldW - 20 && last.x1 > viewLeft - 260 && last.x1 < viewRight + 260) {
      drawWallCrustCol(ctx, last.x1, last.y + 40, wH + 140, true);
      if (cR.ready) {
        const ch = 178, cwR = Math.round(ch * (cR.w / cR.h));
        ctx.drawImage(cR.img, last.x1 - Math.round(cwR * 0.86), Math.round(last.y - ch * 0.068), cwR, ch);
      }
    }
  }

  // Outer left & right vertical rock crusts (respecting open side portals + capping both top & bottom lips!)
  if (viewLeft < 240) {
    for (const [ry0, ry1] of leftWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      drawWallCrustCol(ctx, 60, Math.max(ry0, viewTop - 120), Math.min(ry1, viewBottom + 120), true);
      if (ry1 < wH + 100 && cR.ready) {
        const capH = 190, capW = Math.round(capH * (cR.w / cR.h));
        ctx.save();
        ctx.translate(60 - capW + 30, ry1 + 10);
        ctx.scale(1, -1);
        ctx.drawImage(cR.img, 0, 0, capW, capH);
        ctx.restore();
      }
      if (ry0 > -100 && cR.ready) {
        const capH = 172, capW = Math.round(capH * (cR.w / cR.h));
        ctx.drawImage(cR.img, 60 - capW + 34, ry0 - 12, capW, capH);
      }
    }
  }
  if (viewRight > worldW - 240) {
    for (const [ry0, ry1] of rightWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      drawWallCrustCol(ctx, worldW - 60, Math.max(ry0, viewTop - 120), Math.min(ry1, viewBottom + 120), false);
      if (ry1 < wH + 100 && cL.ready) {
        const capH = 190, capW = Math.round(capH * (cL.w / cL.h));
        ctx.save();
        ctx.translate(worldW - 60 - 30, ry1 + 10);
        ctx.scale(1, -1);
        ctx.drawImage(cL.img, 0, 0, capW, capH);
        ctx.restore();
      }
      if (ry0 > -100 && cL.ready) {
        const capH = 172, capW = Math.round(capH * (cL.w / cL.h));
        ctx.drawImage(cL.img, worldW - 60 - 34, ry0 - 12, capW, capH);
      }
    }
  }

  // Solid interior rock blocks (lush hand-painted stone column without exposed black interior box!)
  const ce = ss.crust_ceil;
  for (const sb of sbs) {
    if (sb.x1 < viewLeft - 140 || sb.x0 > viewRight + 140) continue;
    if (sb.y1 < viewTop - 140 || sb.y0 > viewBottom + 140) continue;
    drawWallCrustCol(ctx, sb.x0 + 44, sb.y0 + 28, sb.y1 - 28, false);
    drawWallCrustCol(ctx, sb.x1 - 44, sb.y0 + 28, sb.y1 - 28, true);
    drawFloorCrustRow(ctx, sb.x0 + 8, sb.x1 - 8, sb.y0, 112, 3);
    if (ce.ready) {
      const cH = 126, cW = Math.round(cH * (ce.w / ce.h));
      ctx.save();
      ctx.beginPath();
      ctx.rect(sb.x0 + 8, sb.y1 - cH, (sb.x1 - sb.x0) - 16, cH + 34);
      ctx.clip();
      for (let tx = sb.x0 + 4; tx < sb.x1 - 4; tx += cW - 6) {
        ctx.drawImage(ce.img, 6, 0, ce.w - 12, ce.h, tx, sb.y1 - Math.round(cH * 0.78), cW + 2, cH);
      }
      ctx.restore();
    }
    if (cL.ready && cR.ready) {
      const ch = 136;
      const cwL = Math.round(ch * (cL.w / cL.h));
      const cwR = Math.round(ch * (cR.w / cR.h));
      ctx.drawImage(cL.img, sb.x0 - 8, sb.y0 - Math.round(ch * 0.068), cwL, ch);
      ctx.drawImage(cR.img, sb.x1 + 8 - cwR, sb.y0 - Math.round(ch * 0.068), cwR, ch);
      ctx.save();
      ctx.translate(sb.x0 - 8, sb.y1 + 8);
      ctx.scale(1, -1);
      ctx.drawImage(cL.img, 0, 0, cwL, ch);
      ctx.restore();
      ctx.save();
      ctx.translate(sb.x1 + 8 - cwR, sb.y1 + 8);
      ctx.scale(1, -1);
      ctx.drawImage(cR.img, 0, 0, cwR, ch);
      ctx.restore();
    }
  }

  // Solid Overhanging Ceiling Crusts
  if (ce.ready) {
    const cH = 148;
    const cW = Math.round(cH * (ce.w / ce.h));
    const capH = 235;
    const capWL = cL.ready ? Math.round(capH * (cL.w / cL.h)) : 200;
    const capWR = cR.ready ? Math.round(capH * (cR.w / cR.h)) : 200;
    for (const cb of cbs) {
      if (cb.x1 < viewLeft - 160 || cb.x0 > viewRight + 160) continue;
      if (cb.y1 < viewTop - 220 || cb.y0 > viewBottom + 160) continue;
      const openL = cb.x0 > 10;
      const openR = cb.x1 < worldW - 10;
      const spanL = openL ? cb.x0 + 72 : cb.x0;
      const spanR = openR ? cb.x1 - 72 : cb.x1;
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
  const ceilVines = rm.ceilVines || [];
  for (const cv of ceilVines) {
    if (cv.x < viewLeft - 140 || cv.x > viewRight + 140) continue;
    if (cv.y > viewBottom + 40 || cv.y + cv.h < viewTop - 40) continue;
    drawTC(ctx, 'ceil_vine', cv.x, cv.y, cv.h, cv.flip, 0.94);
  }

  // ---- L5c: FLOATING PLATFORMS, ROOT ISLANDS & ARCHED STONE BRIDGE ----
  for (const p of platforms) {
    if (p.x + p.w < viewLeft - 120 || p.x > viewRight + 120) continue;
    if (p.y < viewTop - 320 || p.y > viewBottom + 160) continue;
    if (p.bridge && ss.sp_arch_bridge.ready) {
      const sp = ss.sp_arch_bridge;
      const drawW = p.w + 26;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = p.x - 13;
      const drawY = p.y - Math.round(drawH * 0.043);
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      continue;
    }
    const isRoot = !!p.root;
    const useLg = !isRoot && (p.size === 'lg' || p.w >= 190);
    const sp = isRoot ? ss.plat_root : (useLg ? ss.plat_lg : ss.plat_sm);
    if (!sp || !sp.ready) continue;
    const drawW = p.w + (isRoot ? 34 : (useLg ? 24 : 20));
    const drawH = Math.round(drawW * (sp.h / sp.w));
    const topFrac = isRoot ? 0.137 : (useLg ? 0.058 : 0.044);
    const drawX = p.x - (drawW - p.w) * 0.5;
    const drawY = p.y - Math.round(drawH * topFrac);
    const underG = ctx.createRadialGradient(p.x + p.w * 0.5, p.y + 42, 12, p.x + p.w * 0.5, p.y + 42, p.w * 0.72);
    underG.addColorStop(0.0, 'rgba(6, 12, 14, 0.45)');
    underG.addColorStop(1.0, 'rgba(6, 12, 14, 0)');
    ctx.fillStyle = underG;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w * 0.5, p.y + 52, p.w * 0.72, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
  }

  // ---- L5d: SHALLOW STREAM & BIOLUMINESCENT WATER POOLS (feathered left/right edges!) ----
  for (const wp of (gameState.waterPools || [])) {
    if (wp.x1 < viewLeft - 60 || wp.x0 > viewRight + 60) continue;
    const pw = Math.max(40, wp.x1 - wp.x0);
    const waterH = Math.max(18, (wp.y + 22) - wp.surfaceY);
    const wg = ctx.createLinearGradient(0, wp.surfaceY, 0, wp.y + 22);
    if (wp.glow) {
      wg.addColorStop(0.0, 'rgba(116, 236, 206, 0.42)');
      wg.addColorStop(0.35, 'rgba(42, 134, 124, 0.52)');
      wg.addColorStop(1.0, 'rgba(6, 28, 30, 0.85)');
    } else {
      wg.addColorStop(0.0, 'rgba(118, 190, 184, 0.34)');
      wg.addColorStop(0.4, 'rgba(34, 86, 92, 0.46)');
      wg.addColorStop(1.0, 'rgba(6, 20, 24, 0.78)');
    }
    ctx.save();
    // Draw horizontal tapered water body (zero vertical box cutoff!)
    ctx.fillStyle = wg;
    ctx.beginPath();
    const fadeW = Math.min(44, pw * 0.22);
    ctx.moveTo(wp.x0, wp.y + 22);
    ctx.quadraticCurveTo(wp.x0 + fadeW * 0.35, wp.surfaceY + 2, wp.x0 + fadeW, wp.surfaceY);
    ctx.lineTo(wp.x1 - fadeW, wp.surfaceY);
    ctx.quadraticCurveTo(wp.x1 - fadeW * 0.35, wp.surfaceY + 2, wp.x1, wp.y + 22);
    ctx.closePath();
    ctx.fill();

    // Shimmering water crest line with horizontal alpha fade at both banks
    const lg = ctx.createLinearGradient(wp.x0, 0, wp.x1, 0);
    const cStr = wp.glow ? '188, 255, 232' : '196, 234, 228';
    const cAlpha = wp.glow ? 0.76 : 0.54;
    const fFrac = Math.min(0.24, 42 / pw);
    lg.addColorStop(0.0, `rgba(${cStr}, 0)`);
    lg.addColorStop(fFrac, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0 - fFrac, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0, `rgba(${cStr}, 0)`);
    ctx.strokeStyle = lg;
    ctx.lineWidth = wp.glow ? 2.6 : 2.0;
    ctx.beginPath();
    for (let wx = wp.x0; wx <= wp.x1; wx += 18) {
      const wave = Math.sin(elapsed * 2.8 + wx * 0.045) * 2.2 + Math.cos(elapsed * 1.9 - wx * 0.03) * 1.2;
      if (wx === wp.x0) ctx.moveTo(wx, wp.surfaceY + wave);
      else ctx.lineTo(wx, wp.surfaceY + wave);
    }
    ctx.stroke();
    if (wp.glow) {
      ctx.globalCompositeOperation = 'screen';
      const gg = ctx.createRadialGradient((wp.x0 + wp.x1) * 0.5, wp.surfaceY + 6, 30, (wp.x0 + wp.x1) * 0.5, wp.surfaceY + 6, pw * 0.56);
      gg.addColorStop(0.0, 'rgba(112, 242, 206, 0.24)');
      gg.addColorStop(1.0, 'rgba(20, 88, 82, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.ellipse((wp.x0 + wp.x1) * 0.5, wp.surfaceY + 4, pw * 0.56, 96, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
    // Sink smoothly downward into stone floor when unlocked!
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
      // Pulsing pale-jade crack glow telegraphing Dive-Slash breakability!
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
// LAYER 6: FOOT-OVERLAP MOSS & PER-SPAN ORGANIC BLACK BOTTOM
// =========================================================
export function renderSilksongFootOverlap(
  ctx, rm, viewLeft, viewRight, viewTop, viewBottom, worldH, elapsed
) {
  const footDressing = rm.footDressing || [];
  for (const d of footDressing) {
    if (d.x < viewLeft - 180 || d.x > viewRight + 180) continue;
    if (d.y - d.h > viewBottom + 60 || d.y < viewTop - 60) continue;
    drawBC(ctx, d.key, d.x, d.y, d.h, d.flip, 1);
  }

  const segs = rm.groundSegments || [];
  if (segs.length === 0) return;
  const sortedSegs = [...segs].sort((a, b) => a.x0 - b.x0);
  const spans = [[sortedSegs[0]]];
  for (let i = 1; i < sortedSegs.length; i++) {
    const cur = sortedSegs[i];
    const lastSpan = spans[spans.length - 1];
    const prev = lastSpan[lastSpan.length - 1];
    if (cur.x0 <= prev.x1 + 4 && Math.abs(cur.y - prev.y) <= 90) {
      lastSpan.push(cur);
    } else {
      spans.push([cur]);
    }
  }
  const bottomY = Math.max(worldH || WORLD_H, viewBottom) + 180;
  ctx.fillStyle = '#000000';

  for (const span of spans) {
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 80 || first.x0 > viewRight + 80) continue;
    const xStart = Math.max(first.x0 - 2, Math.floor((viewLeft - 60) / 36) * 36);
    const xEnd = Math.min(last.x1 + 2, Math.ceil((viewRight + 60) / 36) * 36);
    if (xEnd <= xStart) continue;

    const smoothY = (x) => {
      for (let i = 0; i < span.length; i++) {
        const s = span[i];
        if (x >= s.x0 && x <= s.x1) {
          let y = s.y + 42;
          if (i > 0 && x - s.x0 < 56) {
            const t = (x - s.x0) / 56;
            const sm = t * t * (3 - 2 * t);
            const mid = (span[i - 1].y + s.y) * 0.5 + 42;
            y = mid + (y - mid) * sm;
          }
          if (i < span.length - 1 && s.x1 - x < 56) {
            const t = (s.x1 - x) / 56;
            const sm = t * t * (3 - 2 * t);
            const mid = (span[i + 1].y + s.y) * 0.5 + 42;
            y = mid + (y - mid) * sm;
          }
          return y;
        }
      }
      return (x < first.x0 ? first.y : last.y) + 42;
    };

    ctx.beginPath();
    ctx.moveTo(xStart, bottomY);
    for (let x = xStart; x <= xEnd; x += 28) {
      const bump = Math.sin(x * 0.025) * 9 + Math.cos(x * 0.062) * 5;
      ctx.lineTo(x, smoothY(x) + bump);
    }
    ctx.lineTo(xEnd, smoothY(xEnd));
    ctx.lineTo(xEnd, bottomY);
    ctx.closePath();
    ctx.fill();
  }
}

// =========================================================
// LAYER 7: SECRET CURTAINS & PURE-BLACK FOREGROUND SILHOUETTES
// =========================================================
export function renderSilksongForeground(
  ctx, rm, gameState, camX, camY, viewLeft, viewRight, viewTop, viewBottom, elapsed
) {
  // World-space Secret Alcove Curtains (fade smoothly when hero enters!)
  const scSp = ss.fg_secret_curtain;
  if (scSp && scSp.ready && gameState.secretZones) {
    for (const sz of gameState.secretZones) {
      if (sz.x1 < viewLeft - 140 || sz.x0 > viewRight + 140) continue;
      if (sz.y1 < viewTop - 140 || sz.y0 > viewBottom + 140) continue;
      const a = sz.alpha ?? 0.97;
      if (a <= 0.03) continue;
      ctx.save();
      ctx.globalAlpha = a;
      const w = (sz.x1 - sz.x0) + 60;
      const h = (sz.y1 - sz.y0) + 54;
      ctx.drawImage(scSp.img, sz.x0 - 30, sz.y0 - 20, w, h);
      ctx.restore();
    }
  }

  // Subtle 1.12x parallax framing silhouettes
  const shift = (camX - (rm.worldW || 2400) * 0.35) * -0.10;
  for (const tp of (rm.fgTop || [])) {
    const wx = tp.x + shift;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    if (tp.y > viewBottom + 60 || tp.y + tp.h < viewTop - 80) continue;
    const sway = Math.sin(elapsed * 0.85 + tp.x * 0.01) * 4;
    drawTC(ctx, tp.key, wx + sway, tp.y, tp.h, tp.flip, 0.98);
  }
  for (const bt of (rm.fgBottom || [])) {
    const wx = bt.x + shift;
    if (wx < viewLeft - 420 || wx > viewRight + 420) continue;
    if (bt.y - bt.h > viewBottom + 80 || bt.y < viewTop - 80) continue;
    const sway = bt.key === 'fg_bamboo_tall' ? Math.sin(elapsed * 1.15 + bt.x * 0.01) * 3 : 0;
    drawBC(ctx, bt.key, wx + sway, bt.y, bt.h, bt.flip, 0.98);
  }
}

// =========================================================
// LAYER 8: SCREEN-SPACE SPORES, MIST RAIN, VIGNETTE & COLOR GRADE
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
