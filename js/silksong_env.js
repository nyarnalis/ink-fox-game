// =========================================================
// SILKSONG-GRADE 8-LAYER TWILIGHT ENVIRONMENT ENGINE (v2: 8-ROOM 2D RAVINE)
// 45 sprites | Sub-biomes | Vertical shafts | Solid blocks | Water | Setpieces
// =========================================================
import { WORLD_H } from './config.js';

const SS_FILES = [
  'bg_far',
  'bg_mid_bamboo', 'bg_mid_pillar', 'bg_mid_torii', 'bg_mid_arch', 'bg_mid_roots',
  'bg_subsurface_earth',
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
  'sp_glow_fungus', 'sp_ancient_bell',
  'sp_gate_arch', 'sp_climb_pillar', 'sp_cave_overhang', 'sp_cliff_steps',
  'sp_secret_rock_veil', 'sp_bamboo_hatch', 'sp_base_moss_1', 'sp_base_moss_2',
  'sp_long_vine_1', 'sp_long_vine_2', 'sp_fern_tuft', 'sp_waterfall_stream'
];

export const ss = {};
for (const key of SS_FILES) {
  const entry = { img: new Image(), ready: false, w: 128, h: 128 };
  entry.img.onload = () => {
    entry.w = entry.img.naturalWidth || 128;
    entry.h = entry.img.naturalHeight || 128;
    entry.ready = true;
  };
  entry.img.src = `./assets/silksong/${key}.webp?v=3`;
  ss[key] = entry;
}

function drawCorner(ctx, sp, x, y, w, h) {
  ctx.drawImage(sp.img, 4, 0, sp.w - 8, sp.h - 6, x, y, w, h);
}

// World-space locked mirror-tiled subsurface rock & buried roots fill (eliminates flat black boxes!)
function fillSubsurfaceEarth(ctx, rx, ry, rw, rh, alpha = 0.82, fadeTopY = null, fadeDepth = 250) {
  if (rw <= 0 || rh <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();
  ctx.fillStyle = '#030607';
  ctx.fillRect(rx, ry, rw, rh);
  const sub = ss.bg_subsurface_earth;
  if (sub && sub.ready) {
    const tile = 320;
    const x0 = Math.floor(rx / tile);
    const x1 = Math.ceil((rx + rw) / tile);
    const y0 = Math.floor(ry / tile);
    const y1 = Math.ceil((ry + rh) / tile);
    ctx.globalAlpha = alpha;
    for (let ty = y0; ty < y1; ty++) {
      const fy = (ty & 1) !== 0;
      const dy = ty * tile;
      for (let tx = x0; tx < x1; tx++) {
        const fx = (tx & 1) !== 0;
        const dx = tx * tile;
        ctx.save();
        ctx.translate(dx + (fx ? tile + 1 : 0), dy + (fy ? tile + 1 : 0));
        ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
        ctx.drawImage(sub.img, 0, 0, tile + 1, tile + 1);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (fadeTopY !== null) {
    const fg = ctx.createLinearGradient(0, fadeTopY, 0, fadeTopY + fadeDepth);
    fg.addColorStop(0.0, 'rgba(2, 5, 6, 0.20)');
    fg.addColorStop(0.55, 'rgba(1, 3, 4, 0.72)');
    fg.addColorStop(1.0, 'rgba(0, 0, 0, 0.96)');
    ctx.fillStyle = fg;
    ctx.fillRect(rx, ry, rw, rh);
  }
  ctx.restore();
}

// Overlay dark hand-painted rock strata onto pure-black (#000000) interior regions of crust sprites via 'lighten'
// Leaves bright mossy/stone outer crust pixels completely untouched while erasing flat black square cutouts!
function overlaySubsurfaceOnBlack(ctx, rx, ry, rw, rh, alpha = 0.78) {
  const sub = ss.bg_subsurface_earth;
  if (rw <= 2 || rh <= 2 || !sub || !sub.ready) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighten';
  ctx.globalAlpha = alpha;
  const tile = 260;
  const x0 = Math.floor(rx / tile);
  const x1 = Math.ceil((rx + rw) / tile);
  const y0 = Math.floor(ry / tile);
  const y1 = Math.ceil((ry + rh) / tile);
  for (let ty = y0; ty < y1; ty++) {
    const fy = (ty & 1) !== 0;
    const dy = ty * tile;
    for (let tx = x0; tx < x1; tx++) {
      const fx = (tx & 1) !== 0;
      const dx = tx * tile;
      ctx.save();
      ctx.translate(dx + (fx ? tile + 1 : 0), dy + (fy ? tile + 1 : 0));
      ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
      ctx.drawImage(sub.img, 0, 0, tile + 1, tile + 1);
      ctx.restore();
    }
  }
  ctx.restore();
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

// Helper: tile vertical rock wall crust along [y0..y1] facing right (true) or left (false)
// World-space locked Y tiling prevents texture sliding when camera Y moves!
function drawWallCrustCol(ctx, edgeX, y0, y1, faceRight = true, clipX0 = null, clipX1 = null) {
  const wl = ss.crust_wall;
  if (!wl.ready || y1 <= y0) return;
  const wH = 220;
  const wW = Math.round(wH * (wl.w / wl.h));
  const step = wH - 8;
  const yStart = Math.floor((y0 - 8) / step) * step;
  const cx0 = clipX0 !== null ? clipX0 : (edgeX - wW);
  const cx1 = clipX1 !== null ? clipX1 : (edgeX + wW);
  if (cx1 <= cx0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx0, y0 - 4, cx1 - cx0, (y1 - y0) + 8);
  ctx.clip();
  for (let y = yStart; y < y1 + 8; y += step) {
    if (faceRight) {
      ctx.drawImage(wl.img, 0, 4, wl.w, wl.h - 8, edgeX - Math.round(wW * 0.72), y, wW, wH);
    } else {
      ctx.save();
      ctx.translate(edgeX + Math.round(wW * 0.72), y);
      ctx.scale(-1, 1);
      ctx.drawImage(wl.img, 0, 4, wl.w, wl.h - 8, 0, 0, wW, wH);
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

  // ---- L5b: HERO LANDMARKS (planted into moss floor lip with soft ambient contact shadow!) ----
  const landmarks = rm.landmarks || [];
  for (const lm of landmarks) {
    if (lm.x < viewLeft - 360 || lm.x > viewRight + 360) continue;
    if (lm.y - lm.h > viewBottom + 120 || lm.y < viewTop - 120) continue;
    const baseY = lm.y + (lm.noSink ? 0 : 7);

    // Subtle ground contact shadow beneath prop base so nothing ever feels floating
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
      // Warm amber flame core behind hollow lantern window (0.643h above base)
      const ly = baseY - lm.h * 0.643;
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
      const ly = baseY - lm.h * 0.65;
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
    drawBC(ctx, lm.key, lm.x, baseY, lm.h, lm.flip);
    if (lm.glow || lm.benchGlow) {
      const a = lm.benchGlow ? ss.sp_fox_bench : null;
      const bw = a && a.ready ? lm.h * (a.w / a.h) : lm.h * 2.24;
      const lx = lm.benchGlow ? (lm.x + bw * 0.22) : lm.x;
      const ly = lm.benchGlow ? (baseY - lm.h * 0.65) : (baseY - lm.h * 0.643);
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
      const ly = baseY - lm.h * 0.56;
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

  // ---- L4: SUBSURFACE ROCK & BURIED ROOTS MASS (eliminates flat #000000 void & square black cavities!) ----
  const leftHoles = portals.filter(p => p.dir === 'left').map(p => [p.y0 - 16, p.y1 + 10]);
  const rightHoles = portals.filter(p => p.dir === 'right').map(p => [p.y0 - 16, p.y1 + 10]);
  const leftWallRanges = subtractIntervals(-140, wH + 220, leftHoles);
  const rightWallRanges = subtractIntervals(-140, wH + 220, rightHoles);

  if (viewLeft < 160) {
    for (const [ry0, ry1] of leftWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      const topY = ry0 > -100 ? ry0 + 30 : ry0;
      const botY = ry1 < wH + 100 ? ry1 - 36 : ry1;
      if (botY > topY) fillSubsurfaceEarth(ctx, -200, topY, 244, botY - topY, 0.58);
    }
  }
  if (viewRight > worldW - 160) {
    for (const [ry0, ry1] of rightWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      const topY = ry0 > -100 ? ry0 + 30 : ry0;
      const botY = ry1 < wH + 100 ? ry1 - 36 : ry1;
      if (botY > topY) fillSubsurfaceEarth(ctx, worldW - 44, topY, 244, botY - topY, 0.58);
    }
  }

  const spans = groupContiguousSpans(segs);
  // Continuous subsurface earth strictly tucked inside each ground span's rock crust
  for (const span of spans) {
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 80 || first.x0 > viewRight + 80) continue;
    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 < viewLeft - 60 || seg.x0 > viewRight + 60) continue;
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      const openLeft = (i === 0 && seg.x0 > 20);
      const openRight = (i === span.length - 1 && seg.x1 < worldW - 20);
      const stepLeft = prevSeg && seg.y < prevSeg.y - 24;
      const stepRight = nextSeg && seg.y < nextSeg.y - 24;
      const inL = (openLeft || stepLeft) ? Math.min(26, (seg.x1 - seg.x0) * 0.25) : -2;
      const inR = (openRight || stepRight) ? Math.min(26, (seg.x1 - seg.x0) * 0.25) : -2;
      const fx0 = seg.x0 + inL;
      const fx1 = seg.x1 - inR;
      if (fx1 > fx0) {
        fillSubsurfaceEarth(ctx, fx0, seg.y + 40, fx1 - fx0, wH + 260 - seg.y, 0.72, seg.y + 40, 260);
      }
      if (stepLeft) {
        fillSubsurfaceEarth(ctx, seg.x0 - 2, prevSeg.y + 40, inL + 4, wH + 260 - prevSeg.y, 0.72, prevSeg.y + 40, 260);
      }
      if (stepRight) {
        fillSubsurfaceEarth(ctx, seg.x1 - inR - 2, nextSeg.y + 40, inR + 4, wH + 260 - nextSeg.y, 0.72, nextSeg.y + 40, 260);
      }
    }
  }

  // Solid overhanging ceiling mass with hand-painted dark rock strata inside
  for (const cb of cbs) {
    if (cb.x1 < viewLeft - 140 || cb.x0 > viewRight + 140) continue;
    if (cb.y1 < viewTop - 160 || cb.y0 > viewBottom + 160) continue;
    const cw = cb.x1 - cb.x0;
    const openL = cb.x0 > 10;
    const openR = cb.x1 < worldW - 10;
    const insetL = openL ? Math.min(48, cw * 0.26) : 0;
    const insetR = openR ? Math.min(48, cw * 0.26) : 0;
    const botY = cb.y1 - 38;
    if (cw - insetL - insetR > 0 && botY > cb.y0 - 60) {
      fillSubsurfaceEarth(ctx, cb.x0 + insetL, cb.y0 - 60, cw - insetL - insetR, botY - (cb.y0 - 60), 0.85);
    }
  }

  // ---- L5a: TERRAIN CRUST (floors, step cliffs, clipped gap walls, outer portal walls, solidBlocks, ceilings) ----
  const cL = ss.crust_corner_l;
  const cR = ss.crust_corner_r;

  for (let spIdx = 0; spIdx < spans.length; spIdx++) {
    const span = spans[spIdx];
    const first = span[0];
    const last = span[span.length - 1];
    const spanW = last.x1 - first.x0;
    const spanMidX = (first.x0 + last.x1) * 0.5;
    const openLeftSpan = first.x0 > 20;
    const openRightSpan = last.x1 < worldW - 20;

    for (let i = 0; i < span.length; i++) {
      const seg = span[i];
      if (seg.x1 >= viewLeft - 80 && seg.x0 <= viewRight + 80) {
        const fx0 = (i === 0 && openLeftSpan) ? seg.x0 + 8 : seg.x0;
        const fx1 = (i === span.length - 1 && openRightSpan) ? seg.x1 - 8 : seg.x1;
        if (fx1 > fx0) {
          drawFloorCrustRow(ctx, fx0, fx1, seg.y, 128, (spIdx * 11 + i * 7));
        }
      }
      // Step cliff vertical walls + corners within contiguous span (e.g. R2 right cliff & R1 terraces)
      const prevSeg = i > 0 ? span[i - 1] : null;
      const nextSeg = i < span.length - 1 ? span[i + 1] : null;
      if (prevSeg && seg.y < prevSeg.y - 12 && seg.x0 > viewLeft - 240 && seg.x0 < viewRight + 240) {
        const stepDrop = prevSeg.y - seg.y;
        const segMidX = (seg.x0 + seg.x1) * 0.5;
        if (stepDrop > 28) {
          drawWallCrustCol(ctx, seg.x0 + 10, seg.y + 42, prevSeg.y + 28, false, seg.x0 - 48, segMidX + 2);
        }
        if (cL.ready) {
          const ch = Math.min(178, Math.max(120, (seg.x1 - seg.x0) * 0.9));
          const cwL = Math.round(ch * (cL.w / cL.h));
          ctx.save();
          ctx.beginPath();
          ctx.rect(seg.x0 - 48, seg.y - 40, (segMidX + 2) - (seg.x0 - 48), stepDrop + 96);
          ctx.clip();
          drawCorner(ctx, cL, seg.x0 - Math.round(cwL * 0.16), Math.round(seg.y - ch * 0.068), cwL, ch);
          ctx.restore();
        }
      }
      if (nextSeg && seg.y < nextSeg.y - 12 && seg.x1 > viewLeft - 240 && seg.x1 < viewRight + 240) {
        const stepDrop = nextSeg.y - seg.y;
        const segMidX = (seg.x0 + seg.x1) * 0.5;
        if (stepDrop > 28) {
          drawWallCrustCol(ctx, seg.x1 - 10, seg.y + 42, nextSeg.y + 28, true, segMidX - 2, seg.x1 + 48);
        }
        if (cR.ready) {
          const ch = Math.min(178, Math.max(120, (seg.x1 - seg.x0) * 0.9));
          const cwR = Math.round(ch * (cR.w / cR.h));
          ctx.save();
          ctx.beginPath();
          ctx.rect(segMidX - 2, seg.y - 40, (seg.x1 + 48) - (segMidX - 2), stepDrop + 96);
          ctx.clip();
          drawCorner(ctx, cR, seg.x1 - Math.round(cwR * 0.84), Math.round(seg.y - ch * 0.068), cwR, ch);
          ctx.restore();
        }
      }
    }

    // Inner vertical drop walls & mossy corner caps flanking open gaps (half-clipped so narrow pillars never bleed!)
    const cornerCh = Math.min(178, Math.max(116, Math.round(spanW * 0.92)));
    if (openLeftSpan && first.x0 > viewLeft - 260 && first.x0 < viewRight + 260) {
      const clipR = openRightSpan ? (spanMidX + 2) : (last.x1 + 60);
      drawWallCrustCol(ctx, first.x0 + 10, first.y + 36, wH + 140, false, first.x0 - 52, clipR);
      if (cL.ready) {
        const cwL = Math.round(cornerCh * (cL.w / cL.h));
        ctx.save();
        ctx.beginPath();
        ctx.rect(first.x0 - 52, first.y - 40, clipR - (first.x0 - 52), cornerCh + 60);
        ctx.clip();
        drawCorner(ctx, cL, first.x0 - Math.round(cwL * 0.14), Math.round(first.y - cornerCh * 0.068), cwL, cornerCh);
        ctx.restore();
      }
    }
    if (openRightSpan && last.x1 > viewLeft - 260 && last.x1 < viewRight + 260) {
      const clipL = openLeftSpan ? (spanMidX - 2) : (first.x0 - 60);
      drawWallCrustCol(ctx, last.x1 - 10, last.y + 36, wH + 140, true, clipL, last.x1 + 52);
      if (cR.ready) {
        const cwR = Math.round(cornerCh * (cR.w / cR.h));
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipL, last.y - 40, (last.x1 + 52) - clipL, cornerCh + 60);
        ctx.clip();
        drawCorner(ctx, cR, last.x1 - Math.round(cwR * 0.86), Math.round(last.y - cornerCh * 0.068), cwR, cornerCh);
        ctx.restore();
      }
    }
  }

  // Outer left & right vertical rock crusts (world-locked Y + aligned portal corner lips!)
  if (viewLeft < 240) {
    for (const [ry0, ry1] of leftWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      const wallTop = ry0 > -100 ? ry0 + 44 : ry0;
      const wallBot = ry1 < wH + 100 ? ry1 - 44 : ry1;
      if (wallBot > wallTop) {
        drawWallCrustCol(ctx, 60, Math.max(wallTop, viewTop - 160), Math.min(wallBot, viewBottom + 160), true);
      }
      if (ry1 < wH + 100 && cR.ready) {
        const capH = 186, capW = Math.round(capH * (cR.w / cR.h));
        ctx.save();
        ctx.translate(60 + 42 - capW, ry1 + 10);
        ctx.scale(1, -1);
        drawCorner(ctx, cR, 0, 0, capW, capH);
        ctx.restore();
      }
      if (ry0 > -100 && cR.ready) {
        const capH = 176, capW = Math.round(capH * (cR.w / cR.h));
        drawCorner(ctx, cR, 60 + 42 - capW, ry0 - 12, capW, capH);
      }
    }
  }
  if (viewRight > worldW - 240) {
    for (const [ry0, ry1] of rightWallRanges) {
      if (ry1 < viewTop - 60 || ry0 > viewBottom + 60) continue;
      const wallTop = ry0 > -100 ? ry0 + 44 : ry0;
      const wallBot = ry1 < wH + 100 ? ry1 - 44 : ry1;
      if (wallBot > wallTop) {
        drawWallCrustCol(ctx, worldW - 60, Math.max(wallTop, viewTop - 160), Math.min(wallBot, viewBottom + 160), false);
      }
      if (ry1 < wH + 100 && cL.ready) {
        const capH = 186, capW = Math.round(capH * (cL.w / cL.h));
        ctx.save();
        ctx.translate(worldW - 60 - 42, ry1 + 10);
        ctx.scale(1, -1);
        drawCorner(ctx, cL, 0, 0, capW, capH);
        ctx.restore();
      }
      if (ry0 > -100 && cL.ready) {
        const capH = 176, capW = Math.round(capH * (cL.w / cL.h));
        drawCorner(ctx, cL, worldW - 60 - 42, ry0 - 12, capW, capH);
      }
    }
  }

  // Solid interior rock blocks (climbable columns, gate lintels & cave overhangs — fused seamlessly over outer walls!)
  const ce = ss.crust_ceil;
  for (const sb of sbs) {
    if (sb.x1 < viewLeft - 140 || sb.x0 > viewRight + 140) continue;
    if (sb.y1 < viewTop - 140 || sb.y0 > viewBottom + 140) continue;
    const bw = sb.x1 - sb.x0;
    const bh = sb.y1 - sb.y0;
    const midX = (sb.x0 + sb.x1) * 0.5;
    const midY = (sb.y0 + sb.y1) * 0.5;
    const openL = sb.x0 > 10;
    const openR = sb.x1 < worldW - 10;
    const openT = sb.y0 > 0;
    const openB = sb.y1 < wH;

    // Optional solid freestanding pillar sprite (e.g. R4 central climbing column — zero black void!)
    if (sb.pillarSprite && ss.sp_climb_pillar.ready) {
      const sp = ss.sp_climb_pillar;
      const drawW = bw + 44;
      const drawH = bh + 44;
      ctx.drawImage(sp.img, sb.x0 - 22, sb.y0 - 16, drawW, drawH);
      continue;
    }

    // 1. Subsurface rock & buried roots core rendered AFTER outer walls (eliminates hollow black boxes!)
    const inL = openL ? Math.min(34, bw * 0.24) : -80;
    const inR = openR ? Math.min(34, bw * 0.24) : -80;
    const inT = openT ? Math.min(32, bh * 0.24) : -60;
    const inB = openB ? Math.min(36, bh * 0.24) : -60;
    const rx0 = sb.x0 + inL;
    const ry0 = sb.y0 + inT;
    const rw = (sb.x1 - inR) - rx0;
    const rh = (sb.y1 - inB) - ry0;
    if (rw > 0 && rh > 0) {
      fillSubsurfaceEarth(ctx, rx0, ry0, rw, rh, 0.90);
    }

    // 2. Top mossy crust (inset from open sides so black backing never notches side rock walls)
    if (openT) {
      const fH = Math.min(112, Math.max(76, bh * 0.58));
      const tx0 = openL ? sb.x0 + Math.min(40, bw * 0.24) : sb.x0 - 20;
      const tx1 = openR ? sb.x1 - Math.min(40, bw * 0.24) : sb.x1 + 20;
      if (tx1 > tx0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(tx0, sb.y0 - 36, tx1 - tx0, (openB ? midY + 8 : sb.y1 + 40) - (sb.y0 - 36));
        ctx.clip();
        drawFloorCrustRow(ctx, tx0 - 8, tx1 + 8, sb.y0, fH, 3);
        ctx.restore();
      }
    }

    // 3. Bottom mossy ceiling crust (inset from open sides so black upper strip never notches side walls)
    if (openB && ce.ready) {
      const cH = Math.min(132, Math.max(92, bh * 0.62));
      const cW = Math.round(cH * (ce.w / ce.h));
      const bx0 = openL ? sb.x0 + Math.min(40, bw * 0.24) : sb.x0 - 20;
      const bx1 = openR ? sb.x1 - Math.min(40, bw * 0.24) : sb.x1 + 20;
      if (bx1 > bx0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx0, openT ? midY - 12 : sb.y0 - 40, bx1 - bx0, (sb.y1 + 46) - (openT ? midY - 12 : sb.y0 - 40));
        ctx.clip();
        for (let tx = bx0 - 8; tx < bx1 + 12; tx += cW - 6) {
          ctx.drawImage(ce.img, 6, 0, ce.w - 12, ce.h, tx, sb.y1 - Math.round(cH * 0.76), cW + 2, cH);
        }
        ctx.restore();
      }
    }

    // 4. Side rock walls clipped strictly to left/right half
    const wallY0 = openT ? sb.y0 + 34 : sb.y0 - 40;
    const wallY1 = openB ? sb.y1 - 34 : sb.y1 + 40;
    if (wallY1 > wallY0) {
      if (openL) drawWallCrustCol(ctx, sb.x0 + 35, wallY0, wallY1, false, sb.x0 - 36, openR ? midX + 2 : sb.x1 + 36);
      if (openR) drawWallCrustCol(ctx, sb.x1 - 35, wallY0, wallY1, true, openL ? midX - 2 : sb.x0 - 36, sb.x1 + 36);
    }

    // 5. Corner caps strictly quadrant-clipped & border-cropped
    if (cL.ready && cR.ready) {
      const ch = Math.min(144, Math.max(94, Math.round(Math.min(bh * (openT && openB ? 0.56 : 0.78), bw * (openL && openR ? 0.58 : 0.85)))));
      const cwL = Math.round(ch * (cL.w / cL.h));
      const cwR = Math.round(ch * (cR.w / cR.h));
      const leftClipR = openR ? (midX + 2) : (sb.x1 + 40);
      const rightClipL = openL ? (midX - 2) : (sb.x0 - 40);
      const topClipB = openB ? (midY + 2) : (sb.y1 + 40);
      const botClipT = openT ? (midY - 2) : (sb.y0 - 40);

      if (openT && openL) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sb.x0 - 36, sb.y0 - 36, leftClipR - (sb.x0 - 36), topClipB - (sb.y0 - 36));
        ctx.clip();
        drawCorner(ctx, cL, sb.x0 - 14, sb.y0 - Math.round(ch * 0.068), cwL, ch);
        ctx.restore();
      }
      if (openT && openR) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightClipL, sb.y0 - 36, (sb.x1 + 36) - rightClipL, topClipB - (sb.y0 - 36));
        ctx.clip();
        drawCorner(ctx, cR, sb.x1 + 14 - cwR, sb.y0 - Math.round(ch * 0.068), cwR, ch);
        ctx.restore();
      }
      if (openB && openL) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sb.x0 - 36, botClipT, leftClipR - (sb.x0 - 36), (sb.y1 + 36) - botClipT);
        ctx.clip();
        ctx.translate(sb.x0 - 14, sb.y1 + 10);
        ctx.scale(1, -1);
        drawCorner(ctx, cL, 0, 0, cwL, ch);
        ctx.restore();
      }
      if (openB && openR) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightClipL, botClipT, (sb.x1 + 36) - rightClipL, (sb.y1 + 36) - botClipT);
        ctx.clip();
        ctx.translate(sb.x1 + 14 - cwR, sb.y1 + 10);
        ctx.scale(1, -1);
        drawCorner(ctx, cR, 0, 0, cwR, ch);
        ctx.restore();
      }
    }

    // 6. Erase any pure-black (#000000) square cutouts baked inside crust_corner/wall/ceil sprites via lighten rock strata!
    const ovX0 = openL ? (sb.x0 + 20) : (sb.x0 - 80);
    const ovX1 = openR ? (sb.x1 - 20) : (sb.x1 + 80);
    const ovY0 = openT ? (sb.y0 + 20) : (sb.y0 - 60);
    const ovY1 = openB ? (sb.y1 - 20) : (sb.y1 + 60);
    if (ovX1 > ovX0 && ovY1 > ovY0) {
      overlaySubsurfaceOnBlack(ctx, ovX0, ovY0, ovX1 - ovX0, ovY1 - ovY0, 0.84);
    }
  }

  // Solid Overhanging Ceiling Crusts (dynamic corner sizing & midpoint clipping eliminate vertical seams!)
  if (ce.ready) {
    const cH = 148;
    const cW = Math.round(cH * (ce.w / ce.h));
    for (const cb of cbs) {
      if (cb.x1 < viewLeft - 160 || cb.x0 > viewRight + 160) continue;
      if (cb.y1 < viewTop - 220 || cb.y0 > viewBottom + 160) continue;
      const cw = cb.x1 - cb.x0;
      const midX = (cb.x0 + cb.x1) * 0.5;
      const openL = cb.x0 > 10;
      const openR = cb.x1 < worldW - 10;
      const capH = Math.min(210, Math.max(126, Math.round(cw * (openL && openR ? 0.58 : 0.85))));
      const capWL = cL.ready ? Math.round(capH * (cL.w / cL.h)) : 180;
      const capWR = cR.ready ? Math.round(capH * (cR.w / cR.h)) : 180;

      const spanL = openL ? cb.x0 + Math.min(40, cw * 0.22) : cb.x0 - 12;
      const spanR = openR ? cb.x1 - Math.min(40, cw * 0.22) : cb.x1 + 12;
      if (spanR > spanL) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(spanL, cb.y0 - 60, spanR - spanL, (cb.y1 - cb.y0) + 150);
        ctx.clip();
        for (let tx = spanL - 8; tx < spanR + 12; tx += cW - 6) {
          ctx.drawImage(ce.img, 6, 0, ce.w - 12, ce.h, tx, cb.y1 - Math.round(cH * 0.76), cW + 2, cH);
        }
        ctx.restore();
      }

      // Vertical rock side faces above ceiling corners if block is tall
      if (openL && (cb.y1 - cb.y0) > capH * 0.72) {
        drawWallCrustCol(ctx, cb.x0 + 28, cb.y0 - 40, cb.y1 - capH * 0.45, false, cb.x0 - 36, openR ? midX + 2 : cb.x1 + 20);
      }
      if (openR && (cb.y1 - cb.y0) > capH * 0.72) {
        drawWallCrustCol(ctx, cb.x1 - 28, cb.y0 - 40, cb.y1 - capH * 0.45, true, openL ? midX - 2 : cb.x0 - 20, cb.x1 + 36);
      }

      if (openL && cL.ready) {
        const clipR = openR ? (midX + 2) : (cb.x1 + 20);
        ctx.save();
        ctx.beginPath();
        ctx.rect(cb.x0 - 44, cb.y0 - 60, clipR - (cb.x0 - 44), (cb.y1 - cb.y0) + 150);
        ctx.clip();
        ctx.translate(cb.x0 - 18, cb.y1 + 12);
        ctx.scale(1, -1);
        drawCorner(ctx, cL, 0, 0, capWL, capH);
        ctx.restore();
      }
      if (openR && cR.ready) {
        const clipL = openL ? (midX - 2) : (cb.x0 - 20);
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipL, cb.y0 - 60, (cb.x1 + 44) - clipL, (cb.y1 - cb.y0) + 150);
        ctx.clip();
        ctx.translate(cb.x1 + 18 - capWR, cb.y1 + 12);
        ctx.scale(1, -1);
        drawCorner(ctx, cR, 0, 0, capWR, capH);
        ctx.restore();
      }

      // Erase flat black corner interiors inside overhanging ceilings via lighten rock strata!
      const ovX0 = openL ? (cb.x0 + 24) : (cb.x0 - 60);
      const ovX1 = openR ? (cb.x1 - 24) : (cb.x1 + 60);
      const ovY0 = cb.y0 - 60;
      const ovY1 = cb.y1 - 22;
      if (ovX1 > ovX0 && ovY1 > ovY0) {
        overlaySubsurfaceOnBlack(ctx, ovX0, ovY0, ovX1 - ovX0, ovY1 - ovY0, 0.80);
      }
    }
  }

  // Slender hand-painted hanging moss vines & drooping cave roots (replaces chunky triangle clumps!)
  const ceilVines = rm.ceilVines || [];
  for (let vi = 0; vi < ceilVines.length; vi++) {
    const cv = ceilVines[vi];
    if (cv.x < viewLeft - 140 || cv.x > viewRight + 140) continue;
    if (cv.y > viewBottom + 40 || cv.y + cv.h < viewTop - 40) continue;
    const vKey = cv.key || ((vi % 2 === 0) ? 'sp_long_vine_1' : 'sp_long_vine_2');
    const sway = Math.sin(elapsed * 1.15 + cv.x * 0.015) * 3.0;
    const vh = Math.round(cv.h * (vKey === 'sp_long_vine_1' ? 1.28 : 1.08));
    drawTC(ctx, vKey, cv.x + sway, cv.y - 8, vh, cv.flip, 0.96);
  }

  // ---- L5c-water: WATERFALLS & SHALLOW POOLS (rendered BEFORE bridges/steps so stone piers sit solidly in front!) ----
  const wfSp = ss.sp_waterfall_stream;
  for (const wf of (rm.waterfalls || [])) {
    if (wf.x < viewLeft - 220 || wf.x > viewRight + 220) continue;
    if (!wfSp || !wfSp.ready) continue;
    const drawH = wf.h || 280;
    const drawW = wf.w || Math.round(drawH * (wfSp.w / wfSp.h));
    const shimmer = 0.86 + Math.sin(elapsed * 4.5 + wf.x * 0.02) * 0.08;
    const flowY = Math.sin(elapsed * 6.5 + wf.x) * 2.5;
    ctx.save();
    ctx.translate(wf.x, wf.y + flowY);
    if (wf.flip < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = 0.88 * shimmer;
    ctx.drawImage(wfSp.img, -drawW * 0.5, 0, drawW, drawH);
    // Soft luminous mist spray at the pouring crest
    ctx.globalCompositeOperation = 'screen';
    const mg = ctx.createRadialGradient(0, 14, 4, 0, 14, drawW * 0.48);
    mg.addColorStop(0.0, 'rgba(182, 240, 232, 0.34)');
    mg.addColorStop(1.0, 'rgba(60, 140, 138, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(0, 14, drawW * 0.48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const wp of (gameState.waterPools || [])) {
    if (wp.x1 < viewLeft - 60 || wp.x0 > viewRight + 60) continue;
    const pw = Math.max(40, wp.x1 - wp.x0);
    const wg = ctx.createLinearGradient(0, wp.surfaceY, 0, wp.y + 22);
    if (wp.glow) {
      wg.addColorStop(0.0, 'rgba(116, 236, 206, 0.42)');
      wg.addColorStop(0.35, 'rgba(42, 134, 124, 0.52)');
      wg.addColorStop(1.0, 'rgba(6, 28, 30, 0.85)');
    } else {
      wg.addColorStop(0.0, 'rgba(118, 190, 184, 0.36)');
      wg.addColorStop(0.42, 'rgba(34, 86, 92, 0.50)');
      wg.addColorStop(1.0, 'rgba(6, 20, 24, 0.82)');
    }
    ctx.save();
    // Pouring edges stay flush into the waterfall crest; closed bank edges feather smoothly!
    const pourL = !!wp.pourLeft;
    const pourR = !!wp.pourRight;
    const fadeL = pourL ? 4 : Math.min(44, pw * 0.22);
    const fadeR = pourR ? 4 : Math.min(44, pw * 0.22);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(wp.x0, wp.y + 22);
    if (pourL) {
      ctx.lineTo(wp.x0, wp.surfaceY + 2);
    } else {
      ctx.quadraticCurveTo(wp.x0 + fadeL * 0.35, wp.surfaceY + 2, wp.x0 + fadeL, wp.surfaceY);
    }
    ctx.lineTo(wp.x1 - fadeR, wp.surfaceY);
    if (pourR) {
      ctx.lineTo(wp.x1, wp.surfaceY + 2);
      ctx.lineTo(wp.x1, wp.y + 22);
    } else {
      ctx.quadraticCurveTo(wp.x1 - fadeR * 0.35, wp.surfaceY + 2, wp.x1, wp.y + 22);
    }
    ctx.closePath();
    ctx.fill();

    const lg = ctx.createLinearGradient(wp.x0, 0, wp.x1, 0);
    const cStr = wp.glow ? '188, 255, 232' : '196, 234, 228';
    const cAlpha = wp.glow ? 0.76 : 0.58;
    const fL = pourL ? 0.02 : Math.min(0.24, 42 / pw);
    const fR = pourR ? 0.02 : Math.min(0.24, 42 / pw);
    lg.addColorStop(0.0, `rgba(${cStr}, ${pourL ? cAlpha * 0.85 : 0})`);
    lg.addColorStop(fL, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0 - fR, `rgba(${cStr}, ${cAlpha})`);
    lg.addColorStop(1.0, `rgba(${cStr}, ${pourR ? cAlpha * 0.85 : 0})`);
    ctx.strokeStyle = lg;
    ctx.lineWidth = wp.glow ? 2.6 : 2.0;
    ctx.beginPath();
    for (let wx = wp.x0; wx <= wp.x1; wx += 16) {
      const wave = Math.sin(elapsed * 2.8 + wx * 0.045) * 2.0 + Math.cos(elapsed * 1.9 - wx * 0.03) * 1.1;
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

  // ---- L5c: FLOATING PLATFORMS, BAMBOO HATCHES, RUINED STEPS & ARCHED STONE BRIDGE ----
  for (const p of platforms) {
    if (p.x + p.w < viewLeft - 140 || p.x > viewRight + 140) continue;
    if (p.y < viewTop - 320 || p.y > viewBottom + 180) continue;
    if (p.bridge && ss.sp_arch_bridge.ready) {
      const sp = ss.sp_arch_bridge;
      const drawW = p.w + 26;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = p.x - 13;
      const drawY = p.y - Math.round(drawH * 0.043);
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      continue;
    }
    if (p.hatch && ss.sp_bamboo_hatch.ready) {
      const sp = ss.sp_bamboo_hatch;
      const drawW = p.w + 26;
      const drawH = Math.round(drawW * (sp.h / sp.w));
      const drawX = p.x - 13;
      const drawY = p.y - Math.round(drawH * 0.22);
      ctx.drawImage(sp.img, drawX, drawY, drawW, drawH);
      continue;
    }
    if (p.steps && ss.sp_cliff_steps.ready) {
      const sp = ss.sp_cliff_steps;
      const drawW = p.drawW || (p.w + 54);
      const drawH = p.drawH || Math.round(drawW * (sp.h / sp.w));
      const drawX = p.drawX !== undefined ? p.drawX : (p.x - 24);
      const drawY = p.drawY !== undefined ? p.drawY : (p.y - Math.round(drawH * 0.34));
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
// LAYER 6: PROP-BASE GROUNDING MOSS, FOOT DRESSING & SUBSURFACE EARTH
// =========================================================
const GROUNDED_LANDMARKS = new Set([
  'sp_sanctum_pillar', 'lm_lantern', 'lm_shrine', 'sp_fox_bench',
  'sp_waystone', 'lm_torii', 'sp_broken_cage'
]);

export function renderSilksongFootOverlap(
  ctx, rm, viewLeft, viewRight, viewTop, viewBottom, worldH, elapsed
) {
  // Grounding moss & pebble tufts hugging the front base of every architectural landmark!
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

  const footDressing = rm.footDressing || [];
  for (const d of footDressing) {
    if (d.x < viewLeft - 180 || d.x > viewRight + 180) continue;
    if (d.y - d.h > viewBottom + 60 || d.y < viewTop - 60) continue;
    drawBC(ctx, d.key, d.x, d.y, d.h, d.flip, 1);
  }

  const segs = rm.groundSegments || [];
  if (segs.length === 0) return;
  const worldW = rm.worldW || 2400;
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

  for (const span of spans) {
    const first = span[0];
    const last = span[span.length - 1];
    if (last.x1 < viewLeft - 80 || first.x0 > viewRight + 80) continue;

    // Inset away from open chasms, pits & downward step cliffs so Layer 6 NEVER paints over cliff rock faces!
    const hasDropLeft = first.x0 > 20 && !sortedSegs.some(s => Math.abs(s.x1 - first.x0) <= 6 && s.y <= first.y + 12);
    const hasDropRight = last.x1 < worldW - 20 && !sortedSegs.some(s => Math.abs(s.x0 - last.x1) <= 6 && s.y <= last.y + 12);
    const spanLeft = hasDropLeft ? (first.x0 + 54) : (first.x0 - 2);
    const spanRight = hasDropRight ? (last.x1 - 54) : (last.x1 + 2);
    if (spanRight - spanLeft < 18) continue;

    const xStart = Math.max(spanLeft, Math.floor((viewLeft - 60) / 28) * 28);
    const xEnd = Math.min(spanRight, Math.ceil((viewRight + 60) / 28) * 28);
    if (xEnd <= xStart) continue;

    const smoothY = (x) => {
      let y = (x < first.x0 ? first.y : last.y) + 46;
      for (let i = 0; i < span.length; i++) {
        const s = span[i];
        if (x >= s.x0 && x <= s.x1) {
          y = s.y + 46;
          if (i > 0 && x - s.x0 < 56) {
            const t = (x - s.x0) / 56;
            const sm = t * t * (3 - 2 * t);
            const mid = (span[i - 1].y + s.y) * 0.5 + 46;
            y = mid + (y - mid) * sm;
          }
          if (i < span.length - 1 && s.x1 - x < 56) {
            const t = (s.x1 - x) / 56;
            const sm = t * t * (3 - 2 * t);
            const mid = (span[i + 1].y + s.y) * 0.5 + 46;
            y = mid + (y - mid) * sm;
          }
          break;
        }
      }
      if (hasDropLeft && x - spanLeft < 34) {
        const t = Math.max(0, (x - spanLeft) / 34);
        const sm = t * t * (3 - 2 * t);
        y += (1 - sm) * 68;
      }
      if (hasDropRight && spanRight - x < 34) {
        const t = Math.max(0, (spanRight - x) / 34);
        const sm = t * t * (3 - 2 * t);
        y += (1 - sm) * 68;
      }
      return y;
    };

    const sampleY = (x) => smoothY(x) + Math.sin(x * 0.025) * 9 + Math.cos(x * 0.062) * 5;
    const gridStart = Math.ceil(xStart / 28) * 28;
    let minTopY = bottomY;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xStart, bottomY);
    const y0s = sampleY(xStart);
    if (y0s < minTopY) minTopY = y0s;
    ctx.lineTo(xStart, y0s);
    for (let x = gridStart; x < xEnd; x += 28) {
      const ys = sampleY(x);
      if (ys < minTopY) minTopY = ys;
      ctx.lineTo(x, ys);
    }
    const yes = sampleY(xEnd);
    if (yes < minTopY) minTopY = yes;
    ctx.lineTo(xEnd, yes);
    ctx.lineTo(xEnd, bottomY);
    ctx.closePath();
    ctx.clip();

    // Rich subterranean rock & root strata fading smoothly into deep underground shadow
    fillSubsurfaceEarth(ctx, xStart - 4, minTopY - 8, (xEnd - xStart) + 8, bottomY - minTopY + 16, 0.72, minTopY, 240);
    ctx.restore();
  }
}

// =========================================================
// LAYER 7: SECRET ROCK VEILS & PURE-BLACK FOREGROUND SILHOUETTES
// =========================================================
export function renderSilksongForeground(
  ctx, rm, gameState, camX, camY, viewLeft, viewRight, viewTop, viewBottom, elapsed
) {
  // World-space Secret Cave Rock Facades (fade smoothly when hero walks into the hidden cave!)
  if (gameState.secretZones) {
    for (const sz of gameState.secretZones) {
      if (sz.x1 < viewLeft - 140 || sz.x0 > viewRight + 140) continue;
      if (sz.y1 < viewTop - 140 || sz.y0 > viewBottom + 140) continue;
      const sp = ss[sz.sprite || 'sp_secret_rock_veil'];
      if (!sp || !sp.ready) continue;
      const a = sz.alpha ?? 0.97;
      if (a <= 0.03) continue;
      ctx.save();
      ctx.globalAlpha = a;
      const w = (sz.x1 - sz.x0) + 46;
      const h = (sz.y1 - sz.y0) + 34;
      const cx = (sz.x0 + sz.x1) * 0.5;
      const cy = (sz.y0 + sz.y1) * 0.5;
      ctx.translate(cx, cy);
      if (sz.flip && sz.flip < 0) ctx.scale(-1, 1);
      ctx.drawImage(sp.img, -w * 0.5, -h * 0.5, w, h);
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
