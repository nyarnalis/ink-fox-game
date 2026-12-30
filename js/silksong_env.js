// =========================================================
// PANORAMIC 5-LAYER HAND-PAINTED SUMI-E SCENE ENGINE
// Warm Washi Ink-Wash World for Ink-Beast Metroidvania
// Zero mirror-tiling seams. True multi-layer parallax + recessed L2.8 gimmicks.
// =========================================================
import { WORLD_H } from './config.js';

const SCENE_VER = '?v=19';

const SCENE_FILES = {
  sp_fern_tuft:    'assets/silksong/sp_fern_tuft.webp',
  r1_far:          'assets/scenes/r1_far.webp',
  r1_mid:          'assets/scenes/r1_mid.webp',
  r1_terrain:      'assets/scenes/r1_terrain.webp',
  r1_secret_cover: 'assets/scenes/r1_secret_cover.webp',
  r1_secret_brow:  'assets/scenes/r1_secret_brow.webp',
  r1_fg:           'assets/scenes/r1_fg.webp',
  gimmick_rock_0:  'assets/scenes/gimmick_rock_0.webp',
  gimmick_rock_1:  'assets/scenes/gimmick_rock_1.webp',
  gimmick_rock_2:  'assets/scenes/gimmick_rock_2.webp'
};

export const ss = {};
for (const [k, src] of Object.entries(SCENE_FILES)) {
  const img = new Image();
  const entry = { img, ready: false, w: 0, h: 0 };
  img.onload = () => {
    entry.ready = true;
    entry.w = img.naturalWidth;
    entry.h = img.naturalHeight;
  };
  img.src = src + SCENE_VER;
  ss[k] = entry;
}

// ---- ZERO-COST OFFSCREEN BLURPLANE CACHE ----
const blurCache = new Map();
function getBlurred(key, blurPx = 0) {
  const sp = ss[key];
  if (!sp || !sp.ready) return null;
  if (!blurPx || blurPx <= 0.1 || typeof document === 'undefined') return sp;
  const ck = `${key}|${blurPx.toFixed(1)}`;
  if (blurCache.has(ck)) return blurCache.get(ck);
  const pad = Math.ceil(blurPx * 3);
  const cw = sp.w + pad * 2;
  const ch = sp.h + pad * 2;
  const cv = document.createElement('canvas');
  cv.width = cw;
  cv.height = ch;
  const c = cv.getContext('2d');
  if (c) {
    c.filter = `blur(${blurPx}px)`;
    c.drawImage(sp.img, pad, pad, sp.w, sp.h);
  }
  const res = { img: cv, ready: true, w: cw, h: ch, pad, origW: sp.w, origH: sp.h };
  blurCache.set(ck, res);
  return res;
}

function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Gently drifting crimson petals & sumi-e ink flecks (echoing photo-1.jpg!)
const CRIMSON_PETALS = Array.from({ length: 14 }, (_, i) => ({
  fx: hash1(i + 13.7),
  fy: hash1(i + 41.9),
  rx: 4.5 + hash1(i + 71.3) * 3.8,
  ry: 2.0 + hash1(i + 83.1) * 1.6,
  vx: -0.024 - hash1(i + 19.4) * 0.022,
  vy: 0.014 + hash1(i + 59.2) * 0.016,
  rotSpd: (hash1(i + 97.5) - 0.5) * 2.2,
  ph: hash1(i + 111.7) * Math.PI * 2
}));

const INK_FLECKS = Array.from({ length: 18 }, (_, i) => ({
  fx: hash1(i + 211.3),
  fy: hash1(i + 233.7),
  r: 1.0 + hash1(i + 257.1) * 1.7,
  vx: -0.010 - hash1(i + 271.4) * 0.014,
  vy: -0.006 - hash1(i + 293.8) * 0.010,
  ph: hash1(i + 307.2) * Math.PI * 2
}));

// =========================================================
// LAYER 1 & 2: WARM WASHI FAR VISTA + SUMI-E MIDGROUND BAMBOO
// =========================================================
export function renderSilksongBackground(
  ctx, rm, camX, camY, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, viewWorldH, worldH, elapsed
) {
  const wH = worldH || WORLD_H;
  const wW = rm.worldW || 3350;
  const farKey = rm.farKey || 'r1_far';
  const midKey = rm.midKey || 'r1_mid';

  // Warm washi rice-paper sky backdrop (luminous so black ink cloak + white fox mask pop 10/10!)
  const sky = ctx.createLinearGradient(0, viewTop - 40, 0, viewBottom + 40);
  sky.addColorStop(0.0, '#eee9dc');
  sky.addColorStop(0.55, '#e6e0d2');
  sky.addColorStop(0.88, '#d4cec0');
  sky.addColorStop(1.0, '#141311');
  ctx.fillStyle = sky;
  ctx.fillRect(viewLeft - 60, viewTop - 60, viewWorldW + 120, viewWorldH + 120);

  // L1: Single Wide Un-Mirrored Sumi-e Far Vista (0.10x parallax — ZERO mirror seams possible!)
  const far = getBlurred(farKey, 0.5);
  if (far) {
    const origW = far.origW || far.w;
    const origH = far.origH || far.h;
    const pad = far.pad || 0;
    // Scale gently so a single panoramic frame covers the entire room's 0.10x horizontal travel
    const maxCamTravel = Math.max(0, wW - viewWorldW);
    const neededW = viewWorldW + maxCamTravel * 0.12 + 120;
    const drawH = Math.max(wH + 40, viewWorldH + 60, Math.round(neededW * (origH / origW)));
    const sc = drawH / origH;
    const drawW = origW * sc;
    // Center around room center with gentle 0.10x parallax shift
    const roomCenterX = wW * 0.5;
    const cx = camX + (roomCenterX - camX) * 0.10;
    const dx = Math.round(cx - drawW * 0.5 - pad * sc);
    const dy = Math.round((wH - drawH) * 0.52 + (camY - wH * 0.5) * 0.88 - pad * sc);
    ctx.drawImage(far.img, dx, dy, far.w * sc, far.h * sc);
  }

  // L2: Midground Sumi-e Bamboo Groves & Carved Monolith Ruins (0.30x parallax, crisp 0.5px DoF)
  const mid = getBlurred(midKey, 0.5);
  if (mid) {
    const origW = mid.origW || mid.w;
    const origH = mid.origH || mid.h;
    const pad = mid.pad || 0;
    const drawH = Math.round(wH * 0.92);
    const sc = drawH / origH;
    const tileW = Math.round(origW * sc);
    const drawW = Math.round(mid.w * sc);
    const drawHFull = Math.round(mid.h * sc);
    const shiftX = camX * 0.70; // moves at 0.30x world speed
    const baseY = Math.round(wH - drawH - 28 - pad * sc);
    const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;

    ctx.save();
    ctx.globalAlpha = 0.86;
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const dx = Math.round(idx * tileW + shiftX - pad * sc);
      ctx.drawImage(mid.img, dx, baseY, drawW, drawHFull);
    }
    ctx.restore();
  }

  // Soft Warm Sunlit Atmospheric Shafts (feathered radial gradients — zero hard polygon edges!)
  const rays = rm.godRays || [];
  if (rays.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayTop = viewTop - 60;
    const rayH = (viewBottom - viewTop) + 220;
    for (const r of rays) {
      const rx = r.x + (camX - r.x) * 0.14;
      if (rx < viewLeft - 460 || rx > viewRight + 460) continue;
      const pulse = 0.86 + Math.sin(elapsed * 0.5 + r.x * 0.01) * 0.14;
      const a0 = (r.a || 0.16) * pulse;
      const beamW = (r.w || 180) * 1.15;
      const angle = Math.atan2(r.tilt || 70, Math.max(400, rayH));
      const rgb = r.rgb || '255, 250, 232';

      ctx.save();
      ctx.translate(rx, rayTop + rayH * 0.34);
      ctx.rotate(-angle);
      ctx.scale(beamW, rayH * 0.72);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0.0, `rgba(${rgb}, ${a0.toFixed(3)})`);
      rg.addColorStop(0.45, `rgba(${rgb}, ${(a0 * 0.48).toFixed(3)})`);
      rg.addColorStop(0.80, `rgba(${rgb}, ${(a0 * 0.12).toFixed(3)})`);
      rg.addColorStop(1.0, `rgba(${rgb}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

// Helper: draw 3-stage sumi-e cracked stone wall or 2-stage sumi-e slashable bamboo barricade
function drawBreakableSprite(ctx, br, elapsed) {
  const maxHp = br.maxHp || (br.kind === 'stoneWall' ? 3 : 2);
  const ratio = Math.max(0, br.hp / maxHp);
  let sp = null;
  if (br.kind === 'stoneWall') {
    sp = ratio > 0.67 ? ss.gimmick_rock_0 : (ratio > 0.34 ? ss.gimmick_rock_1 : ss.gimmick_rock_2);
  } else if (br.kind === 'vineBarrier') {
    sp = ratio > 0.5 ? ss.gimmick_bamboo_0 : ss.gimmick_bamboo_1;
  }
  if (!sp || !sp.ready) return;

  const drawH = br.h || 268;
  const drawW = br.drawW || Math.round(sp.w * (drawH / sp.h));
  const sx = br.shake > 0.1 ? Math.sin(elapsed * 78 + br.x) * br.shake : 0;
  const sway = (br.kind === 'vineBarrier') ? Math.sin(elapsed * 1.5 + br.x * 0.02) * 0.010 : 0;

  ctx.save();
  ctx.translate(br.x + sx, br.y);
  if (sway) ctx.rotate(sway);

  // Ground contact shadow embedding roots/stones into the carved stone slabs
  const gsh = ctx.createRadialGradient(0, -4, 8, 0, -4, drawW * 0.54);
  gsh.addColorStop(0.0, 'rgba(12, 11, 10, 0.52)');
  gsh.addColorStop(1.0, 'rgba(12, 11, 10, 0)');
  ctx.fillStyle = gsh;
  ctx.beginPath();
  ctx.ellipse(0, -4, drawW * 0.52, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.drawImage(sp.img, -drawW * 0.5, -drawH, drawW, drawH);

  // Impact flash when struck
  if (br.hitTimer > 0) {
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.58, br.hitTimer * 4.5);
    ctx.drawImage(sp.img, -drawW * 0.5, -drawH, drawW, drawH);
  }

  // Stage 2 cracked stone wall: subtle pulsing crimson-ink spirit glow through deep fissures
  if (br.kind === 'stoneWall' && ratio <= 0.34) {
    ctx.globalCompositeOperation = 'screen';
    const pulse = 0.72 + Math.sin(elapsed * 5.0) * 0.28;
    const cg = ctx.createRadialGradient(0, -drawH * 0.48, 4, 0, -drawH * 0.48, 54);
    cg.addColorStop(0.0, `rgba(232, 84, 88, ${(0.44 * pulse).toFixed(3)})`);
    cg.addColorStop(0.5, `rgba(190, 48, 52, ${(0.18 * pulse).toFixed(3)})`);
    cg.addColorStop(1.0, 'rgba(120, 20, 24, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.48, 54, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================
// LAYER 3: HAND-PAINTED 0° PLAYABLE TERRAIN & RECESSED GIMMICKS
// =========================================================
export function renderSilksongWorld(
  ctx, rm, gameState, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, worldW, worldH, elapsed
) {
  const wW = worldW || rm.worldW || 3350;
  const wH = worldH || rm.worldH || WORLD_H;

  // Solid sumi-e ink-black below world bottom & outside room boundaries
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(-300, wH - 2, wW + 600, 320);
  ctx.fillRect(-300, -200, 300, wH + 400);
  ctx.fillRect(wW, -200, 300, wH + 400);

  // L2.8: Archway Breakables tucked BEHIND L3 cave arch rims & hanging roots!
  const breakables = gameState.breakables || [];
  for (const br of breakables) {
    if (br.broken || br.behindTerrain === false) continue;
    if (br.x < viewLeft - 180 || br.x > viewRight + 180) continue;
    drawBreakableSprite(ctx, br, elapsed);
  }

  // L3: Hand-Painted Panoramic Sumi-e Terrain Master (1:1 World Space, Strict 0° Flat Side-View!)
  const terrainKey = rm.terrainKey || 'r1_terrain';
  const terr = ss[terrainKey];
  if (terr && terr.ready) {
    ctx.drawImage(terr.img, 0, 0, wW, wH);
  }

  // L3a: Silksong Painted Cliff Cover (seals secret caverns with matching hand-drawn mountain rock;
  // dissolves smoothly when the linked breakable cliff seam shatters!)
  const secrets = gameState.secretZones || [];
  for (const sz of secrets) {
    if (!sz.coverKey) continue;
    const unlocked = sz.linkedBreakableId && gameState.brokenIds && gameState.brokenIds[sz.linkedBreakableId];
    const ca = sz.coverAlpha !== undefined ? sz.coverAlpha : (unlocked ? 0 : 1);
    if (ca <= 0.01) continue;
    const cov = ss[sz.coverKey];
    if (cov && cov.ready) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ca));
      ctx.drawImage(cov.img, sz.coverX || 0, sz.coverY || 0, sz.coverW || cov.w, sz.coverH || cov.h);
      ctx.restore();
    }
  }

  // L3b: Embedded cliff-face breakables (e.g., 3-stage cracked boulder seam on painted cliff wall)
  for (const br of breakables) {
    if (br.broken || br.behindTerrain !== false) continue;
    if (br.x < viewLeft - 180 || br.x > viewRight + 180) continue;
    drawBreakableSprite(ctx, br, elapsed);
  }

  // L3c: Overhanging cliff brow & hanging roots draping IN FRONT of the embedded boulder crown!
  for (const sz of secrets) {
    if (!sz.browKey) continue;
    const unlocked = sz.linkedBreakableId && gameState.brokenIds && gameState.brokenIds[sz.linkedBreakableId];
    const ca = sz.coverAlpha !== undefined ? sz.coverAlpha : (unlocked ? 0 : 1);
    if (ca <= 0.01) continue;
    const brow = ss[sz.browKey];
    if (brow && brow.ready) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ca));
      ctx.drawImage(brow.img, sz.browX || 0, sz.browY || 0, sz.browW || brow.w, sz.browH || brow.h);
      ctx.restore();
    }
  }

  // Subtle spirit-shrine / crimson-banner aura lights
  for (const lt of (rm.lights || [])) {
    if (lt.x < viewLeft - 220 || lt.x > viewRight + 220) continue;
    // Don't glow through sealed secret cavern before breaking!
    let hidden = false;
    for (const sz of secrets) {
      if (sz.coverKey && lt.x >= sz.x0 && lt.x <= sz.x1) {
        const ca = sz.coverAlpha !== undefined ? sz.coverAlpha : 1;
        if (ca > 0.5) { hidden = true; break; }
      }
    }
    if (hidden) continue;
    const flk = 0.88 + Math.sin(elapsed * 4.2 + lt.x * 0.03) * 0.08 + Math.sin(elapsed * 9.1 + lt.x) * 0.04;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (lt.crimson) {
      const halo = ctx.createRadialGradient(lt.x, lt.y, 6, lt.x, lt.y, (lt.haloR || 115) * flk);
      halo.addColorStop(0.0, 'rgba(224, 96, 98, 0.28)');
      halo.addColorStop(0.5, 'rgba(184, 56, 60, 0.10)');
      halo.addColorStop(1.0, 'rgba(120, 24, 28, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, (lt.haloR || 115) * flk, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const halo = ctx.createRadialGradient(lt.x, lt.y, 6, lt.x, lt.y, (lt.haloR || 130) * flk);
      halo.addColorStop(0.0, 'rgba(255, 244, 214, 0.30)');
      halo.addColorStop(0.5, 'rgba(232, 206, 152, 0.12)');
      halo.addColorStop(1.0, 'rgba(180, 140, 80, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, (lt.haloR || 130) * flk, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// =========================================================
// LAYER 4b: WARM WASHI VALLEY MIST RIBBON ALONG FLOOR
// =========================================================
export function renderSilksongFootOverlap(
  ctx, rm, viewLeft, viewRight, viewTop, viewBottom, worldH, elapsed
) {
  const floorY = (rm.groundSegments && rm.groundSegments[0]) ? rm.groundSegments[0].y : 520;
  ctx.save();
  const shift = (elapsed * 14) % 720;
  for (let mx = Math.floor((viewLeft - 720) / 720) * 720; mx < viewRight + 720; mx += 720) {
    const cx = mx + shift;
    const cy = floorY + 2 + Math.sin(elapsed * 0.65 + mx * 0.01) * 5;
    const mg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 260);
    mg.addColorStop(0.0, 'rgba(238, 233, 220, 0.24)');
    mg.addColorStop(0.55, 'rgba(224, 218, 204, 0.10)');
    mg.addColorStop(1.0, 'rgba(216, 210, 196, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 260, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================
// LAYER 5: SECRET ALCOVE VEIL (FALLBACK ONLY) + SUMI-E INK BAMBOO FOREGROUND RIM
// =========================================================
export function renderSilksongForeground(
  ctx, rm, gameState, camX, camY, viewLeft, viewRight, viewTop, viewBottom, elapsed
) {
  // 5a. Only draw dark fallback veil for secret zones that do NOT have a painted cliff coverKey
  const secrets = gameState.secretZones || [];
  for (const sz of secrets) {
    if (sz.coverKey) continue;
    if (sz.x1 < viewLeft - 120 || sz.x0 > viewRight + 120) continue;
    const unlocked = sz.linkedBreakableId && gameState.brokenIds && gameState.brokenIds[sz.linkedBreakableId];
    const effA = unlocked ? Math.min(sz.alpha ?? 0, 0.06) : (sz.alpha ?? 0.96);
    if (effA <= 0.02) continue;
    ctx.save();
    const fadeW = 92;
    const xStart = sz.x0 - 40;
    const xEnd = sz.x1 + 36;
    const g = ctx.createLinearGradient(xEnd - fadeW, 0, xEnd, 0);
    g.addColorStop(0.0, `rgba(10, 10, 9, ${effA.toFixed(3)})`);
    g.addColorStop(0.65, `rgba(10, 10, 9, ${(effA * 0.88).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(10, 10, 9, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(xStart, sz.y0 - 40, xEnd - xStart, (sz.y1 - sz.y0) + 120);
    ctx.restore();
  }

  // 5b. Delicate calligraphic black-ink bamboo leaves framing the bottom lens edge (1.18x parallax)
  const fgKey = rm.fgKey || 'r1_fg';
  const fg = getBlurred(fgKey, 1.1);
  if (!fg) return;

  const origW = fg.origW || fg.w;
  const origH = fg.origH || fg.h;
  const pad = fg.pad || 0;
  const drawH = rm.fgDrawH || 148;
  const sc = drawH / origH;
  const tileW = Math.round(origW * sc);
  const drawWFull = Math.round(fg.w * sc);
  const drawHFull = Math.round(fg.h * sc);
  const shiftX = -camX * 0.18;
  const bottomY = Math.round(viewBottom + 14 + pad * sc);

  const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
  const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;

  ctx.save();
  ctx.globalAlpha = 0.86;
  for (let idx = startIdx; idx <= endIdx; idx++) {
    const dx = Math.round(idx * tileW + shiftX - pad * sc);
    ctx.drawImage(fg.img, dx, bottomY - drawHFull, drawWFull, drawHFull);
  }
  ctx.restore();
}

// =========================================================
// LAYER 6: DRIFTING CRIMSON PETALS, INK FLECKS & SOFT WASHI VIGNETTE
// =========================================================
export function renderSilksongAtmosphere(ctx, vw, vh, elapsed) {
  ctx.save();

  // Floating charcoal sumi-e ink flecks
  for (const fl of INK_FLECKS) {
    const x = (((fl.fx + elapsed * fl.vx) % 1) + 1) % 1 * vw;
    const y = (((fl.fy + elapsed * fl.vy) % 1) + 1) % 1 * vh;
    const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 1.8 + fl.ph));
    ctx.fillStyle = `rgba(22, 20, 18, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, fl.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting crimson petals (iconic visual accent matching hero diamond & photo-1.jpg!)
  for (const pt of CRIMSON_PETALS) {
    const x = (((pt.fx + elapsed * pt.vx) % 1) + 1) % 1 * vw;
    const y = (((pt.fy + elapsed * pt.vy + Math.sin(elapsed * 1.3 + pt.ph) * 0.012) % 1) + 1) % 1 * vh;
    const rot = elapsed * pt.rotSpd + pt.ph;
    const flutter = 0.55 + 0.45 * Math.abs(Math.sin(elapsed * 2.1 + pt.ph));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(196, 46, 52, 0.82)';
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.rx, pt.ry * flutter, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle warm sumi-e corner framing vignette (keeps warm washi sky bright & luminous!)
  const vig = ctx.createRadialGradient(
    vw * 0.50, vh * 0.46, Math.min(vw, vh) * 0.42,
    vw * 0.50, vh * 0.50, Math.max(vw, vh) * 0.82
  );
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.74, 'rgba(20, 18, 15, 0.08)');
  vig.addColorStop(1.0, 'rgba(16, 14, 12, 0.36)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);
  ctx.restore();
}
