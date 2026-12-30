// =========================================================
// PANORAMIC 5-LAYER HAND-PAINTED SCENE ENGINE (CLEAN SLATE)
// Zero procedural tile-boxes. True multi-layer parallax + BlurPlane DoF.
// =========================================================
import { WORLD_H } from './config.js';

const SCENE_VER = '?v=15';

const SCENE_FILES = {
  sp_fern_tuft:    'assets/silksong/sp_fern_tuft.webp',
  r1_far:          'assets/scenes/r1_far.webp',
  r1_mid:          'assets/scenes/r1_mid.webp',
  r1_terrain:      'assets/scenes/r1_terrain.webp',
  r1_fg:           'assets/scenes/r1_fg.webp',
  r2_far:          'assets/scenes/r2_far.webp',
  r2_mid:          'assets/scenes/r2_mid.webp',
  r2_terrain:      'assets/scenes/r2_terrain.webp',
  gimmick_rock_0:  'assets/scenes/gimmick_rock_0.webp',
  gimmick_rock_1:  'assets/scenes/gimmick_rock_1.webp',
  gimmick_rock_2:  'assets/scenes/gimmick_rock_2.webp',
  gimmick_bamboo_0:'assets/scenes/gimmick_bamboo_0.webp',
  gimmick_bamboo_1:'assets/scenes/gimmick_bamboo_1.webp',
  gimmick_spikes:  'assets/scenes/gimmick_spikes.webp'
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
    if (seamless) {
      // Mirror-pad left & right edges on a slightly larger scratch canvas so blur is 100% seamless across mirror seams!
      const m = Math.ceil(blurPx * 4) + 8;
      const tmp = document.createElement('canvas');
      tmp.width = sp.w + m * 2;
      tmp.height = sp.h + m * 2;
      const tc = tmp.getContext('2d');
      if (tc) {
        tc.drawImage(sp.img, m, m);
        // Mirror left strip
        tc.save();
        tc.translate(m, m);
        tc.scale(-1, 1);
        tc.drawImage(sp.img, 0, 0, m, sp.h, 0, 0, m, sp.h);
        tc.restore();
        // Mirror right strip
        tc.save();
        tc.translate(m + sp.w, m);
        tc.scale(-1, 1);
        tc.drawImage(sp.img, sp.w - m, 0, m, sp.h, -m, 0, m, sp.h);
        tc.restore();
        // Clamp top & bottom edges
        tc.drawImage(tmp, 0, m, tmp.width, 1, 0, 0, tmp.width, m);
        tc.drawImage(tmp, 0, m + sp.h - 1, tmp.width, 1, 0, m + sp.h, tmp.width, m);
        c.filter = `blur(${blurPx}px)`;
        c.drawImage(tmp, -m, -m);
      }
    } else {
      c.filter = `blur(${blurPx}px)`;
      c.drawImage(sp.img, pad, pad, sp.w, sp.h);
    }
  }
  const res = { img: cv, ready: true, w: cw, h: ch, pad, origW: sp.w, origH: sp.h };
  blurCache.set(ck, res);
  return res;
}

function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const SCREEN_SPORES = Array.from({ length: 28 }, (_, i) => ({
  fx: hash1(i + 11.7),
  fy: hash1(i + 47.3),
  r: 1.5 + hash1(i + 73.1) * 2.8,
  vx: (hash1(i + 19.4) - 0.35) * 0.014,
  vy: -0.008 - hash1(i + 83.2) * 0.014,
  ph: hash1(i + 97.5) * Math.PI * 2,
  warm: i % 5 === 0
}));

const RAIN_DROPS = Array.from({ length: 14 }, (_, i) => ({
  fx: hash1(i + 111.3),
  fy: hash1(i + 123.7),
  len: 12 + hash1(i + 139.1) * 18,
  spd: 0.42 + hash1(i + 151.4) * 0.36
}));

// =========================================================
// LAYER 1 & 2: FAR MISTY VISTA + MIDGROUND RUINS + GOD-RAYS
// =========================================================
export function renderSilksongBackground(
  ctx, rm, camX, camY, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, viewWorldH, worldH, elapsed
) {
  const wH = worldH || WORLD_H;
  const farKey = rm.farKey || 'r1_far';
  const midKey = rm.midKey || 'r1_mid';

  // Deep atmospheric sky backdrop
  const sky = ctx.createLinearGradient(0, viewTop - 40, 0, viewBottom + 40);
  sky.addColorStop(0.0, '#102226');
  sky.addColorStop(0.45, '#2b4f51');
  sky.addColorStop(0.85, '#1e393c');
  sky.addColorStop(1.0, '#050b0d');
  ctx.fillStyle = sky;
  ctx.fillRect(viewLeft - 60, viewTop - 60, viewWorldW + 120, viewWorldH + 120);

  // L1: Far Misty Valley Panorama (0.14x horizontal parallax, soft 2.2px mirror-seamless blur)
  const far = getBlurred(farKey, 2.2, true);
  if (far) {
    const drawH = Math.max(wH, viewWorldH + 40);
    const tileW = Math.round(drawH * (far.w / far.h));
    const shiftX = camX * 0.86; // moves at 0.14x speed in world space!
    const drawY = Math.round((wH - drawH) * 0.5 + (camY - wH * 0.5) * 0.86);
    const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const dx = Math.round(idx * tileW + shiftX);
      const flipX = (idx & 1) !== 0;
      ctx.save();
      ctx.translate(dx + (flipX ? tileW : 0), drawY);
      ctx.scale(flipX ? -1 : 1, 1);
      ctx.drawImage(far.img, 0, 0, far.w, far.h, 0, 0, tileW, drawH);
      ctx.restore();
    }
  }

  // L2: Midground Bamboo Grove & Ancient Ruined Arches (0.36x parallax, subtle 0.9px blur)
  const mid = getBlurred(midKey, 0.9, false);
  if (mid) {
    const origW = mid.origW || mid.w;
    const origH = mid.origH || mid.h;
    const pad = mid.pad || 0;
    const drawH = Math.round(wH * 0.96);
    const sc = drawH / origH;
    const tileW = Math.round(origW * sc);
    const drawW = Math.round(mid.w * sc);
    const drawHFull = Math.round(mid.h * sc);
    const shiftX = camX * 0.64; // moves at 0.36x speed!
    const baseY = Math.round(wH - drawH - 22 - pad * sc);
    const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
    const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;

    ctx.save();
    ctx.globalAlpha = 0.82;
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const dx = Math.round(idx * tileW + shiftX - pad * sc);
      ctx.drawImage(mid.img, dx, baseY, drawW, drawHFull);
    }
    ctx.restore();
  }

  // Soft Volumetric Twilight God-Rays (feathered radial-stretched beams — ZERO hard edges!)
  const rays = rm.godRays || [];
  if (rays.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayTop = viewTop - 60;
    const rayH = (viewBottom - viewTop) + 220;
    for (const r of rays) {
      const rx = r.x + (camX - r.x) * 0.14;
      if (rx < viewLeft - 460 || rx > viewRight + 460) continue;
      const pulse = 0.84 + Math.sin(elapsed * 0.55 + r.x * 0.01) * 0.16;
      const a0 = (r.a || 0.18) * pulse * 0.85;
      const beamW = (r.w || 180) * 1.15;
      const angle = Math.atan2(r.tilt || 76, Math.max(400, rayH));
      const rgb = r.rgb || '180, 232, 218';

      ctx.save();
      ctx.translate(rx, rayTop + rayH * 0.34);
      ctx.rotate(-angle);
      ctx.scale(beamW, rayH * 0.72);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0.0, `rgba(${rgb}, ${a0.toFixed(3)})`);
      rg.addColorStop(0.45, `rgba(${rgb}, ${(a0 * 0.48).toFixed(3)})`);
      rg.addColorStop(0.78, `rgba(${rgb}, ${(a0 * 0.14).toFixed(3)})`);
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

// Helper: draw a single breakable sprite (3-stage cracked rock wall or 2-stage moody bamboo thicket)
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

  const drawH = br.h || 244;
  const drawW = br.drawW || Math.round(sp.w * (drawH / sp.h));
  const sx = br.shake > 0.1 ? Math.sin(elapsed * 78 + br.x) * br.shake : 0;
  const sway = (br.kind === 'vineBarrier') ? Math.sin(elapsed * 1.6 + br.x * 0.02) * 0.011 : 0;

  ctx.save();
  ctx.translate(br.x + sx, br.y);
  if (sway) ctx.rotate(sway);

  // Subtle floor contact shadow grounding roots/stones into the moss
  const gsh = ctx.createRadialGradient(0, -4, 8, 0, -4, drawW * 0.56);
  gsh.addColorStop(0.0, 'rgba(2, 6, 8, 0.56)');
  gsh.addColorStop(1.0, 'rgba(2, 6, 8, 0)');
  ctx.fillStyle = gsh;
  ctx.beginPath();
  ctx.ellipse(0, -4, drawW * 0.54, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.drawImage(sp.img, -drawW * 0.5, -drawH, drawW, drawH);

  // Crisp hit-impact flash when struck
  if (br.hitTimer > 0) {
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.62, br.hitTimer * 4.5);
    ctx.drawImage(sp.img, -drawW * 0.5, -drawH, drawW, drawH);
  }

  // Stage 2 stone wall: soft pulsing pale-jade light seeping through deep fissures
  if (br.kind === 'stoneWall' && ratio <= 0.34) {
    ctx.globalCompositeOperation = 'screen';
    const pulse = 0.72 + Math.sin(elapsed * 5.2) * 0.28;
    const jg = ctx.createRadialGradient(0, -drawH * 0.48, 4, 0, -drawH * 0.48, 56);
    jg.addColorStop(0.0, `rgba(176, 255, 224, ${(0.52 * pulse).toFixed(3)})`);
    jg.addColorStop(0.5, `rgba(92, 220, 184, ${(0.20 * pulse).toFixed(3)})`);
    jg.addColorStop(1.0, 'rgba(30, 120, 96, 0)');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.48, 56, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Helper: draw shallow reflective emerald-ink water basin (tucks cleanly behind terrain cliffs!)
function drawWaterPool(ctx, wp, elapsed) {
  const pw = wp.x1 - wp.x0;
  const ph = Math.max(24, (wp.y || wp.surfaceY + 56) - wp.surfaceY);
  ctx.save();
  const wg = ctx.createLinearGradient(0, wp.surfaceY, 0, wp.surfaceY + ph);
  wg.addColorStop(0.0, 'rgba(54, 134, 126, 0.38)');
  wg.addColorStop(0.38, 'rgba(20, 62, 66, 0.60)');
  wg.addColorStop(1.0, 'rgba(6, 18, 22, 0.88)');
  ctx.fillStyle = wg;
  ctx.fillRect(wp.x0, wp.surfaceY, pw, ph);

  // Soft moonlit surface ripple line
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = 'rgba(166, 232, 220, 0.46)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let x = wp.x0; x <= wp.x1; x += 12) {
    const wy = wp.surfaceY + Math.sin(elapsed * 2.2 + x * 0.042) * 1.6;
    if (x === wp.x0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // Gentle caustic glints
  ctx.strokeStyle = 'rgba(130, 212, 204, 0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const frac = ((i * 0.19 + elapsed * 0.032) % 0.86) + 0.07;
    const gx = wp.x0 + frac * pw;
    const gy = wp.surfaceY + 9 + (i % 3) * 8;
    const gw = 16 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(gx - gw * 0.5, gy);
    ctx.lineTo(gx + gw * 0.5, gy);
    ctx.stroke();
  }
  ctx.restore();
}

// Helper: draw sharpened bamboo spikes nestled cleanly into chasm rocks & water
function drawBambooSpikes(ctx, hp, gameState, elapsed) {
  const spk = ss.gimmick_spikes;
  if (!spk || !spk.ready) return;
  const spanW = hp.x1 - hp.x0;
  const drawH = hp.drawH || 110;
  const tileW = Math.round(spk.w * (drawH / spk.h));
  const baseY = hp.drawBaseY || (hp.y + 58);

  let pulseBoost = 0;
  for (const pn of (gameState.pogoNodes || [])) {
    if (pn.x >= hp.x0 && pn.x <= hp.x1 && pn.pulse > pulseBoost) pulseBoost = pn.pulse;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(hp.x0 - 10, baseY - drawH - 24, spanW + 20, drawH + 40);
  ctx.clip();
  const step = tileW * 0.84;
  const count = Math.max(1, Math.ceil(spanW / step));
  for (let i = 0; i < count; i++) {
    const dx = hp.x0 + i * step - 6;
    const flip = (i & 1) !== 0;
    const sqY = 1 - pulseBoost * 0.07;
    ctx.save();
    ctx.translate(dx + (flip ? tileW : 0), baseY);
    ctx.scale(flip ? -1 : 1, sqY);
    ctx.drawImage(spk.img, 0, -drawH, tileW, drawH);
    ctx.restore();
  }
  ctx.restore();
}

// =========================================================
// LAYER 3: HAND-PAINTED PLAYABLE TERRAIN PLATE, WATER, SPIKES & GIMMICKS
// True Silksong Sandwich: recessed water, chasm spikes, and archway barriers
// render BEHIND the hand-painted L3 terrain arch rims & mossy cliffs!
// =========================================================
export function renderSilksongWorld(
  ctx, rm, gameState, viewLeft, viewRight, viewTop, viewBottom, viewWorldW, worldW, worldH, elapsed
) {
  const wW = worldW || rm.worldW || 2480;
  const wH = worldH || rm.worldH || WORLD_H;

  // Solid black below world bottom & outside room boundaries (camera shake safety)
  ctx.fillStyle = '#000000';
  ctx.fillRect(-300, wH - 4, wW + 600, 320);
  ctx.fillRect(-300, -200, 304, wH + 400);
  ctx.fillRect(wW - 4, -200, 304, wH + 400);

  // Subtle Hero Backlight Glow (separates crimson cloak & white mask cleanly from terrain)
  const hero = gameState.hero;
  if (hero) {
    const hb = ctx.createRadialGradient(hero.x, hero.y - 54, 14, hero.x, hero.y - 54, 150);
    hb.addColorStop(0.0, 'rgba(182, 232, 218, 0.22)');
    hb.addColorStop(0.5, 'rgba(110, 178, 166, 0.08)');
    hb.addColorStop(1.0, 'rgba(20, 60, 58, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = hb;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y - 54, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const pools = gameState.waterPools || [];
  const pits = gameState.hazardPits || [];
  const breakables = gameState.breakables || [];

  // L2.8a: Recessed Water Pools tucked BEHIND mossy cliffs & stone bridge piers (zero hard edges!)
  for (const wp of pools) {
    if (wp.x1 < viewLeft - 60 || wp.x0 > viewRight + 60) continue;
    if (wp.behindTerrain !== false) drawWaterPool(ctx, wp, elapsed);
  }

  // L2.8b: Sharpened Bamboo Spikes erupting from behind mossy chasm rocks & sloping cliffs!
  for (const hp of pits) {
    if (hp.style !== 'bambooSpikes') continue;
    if (hp.x1 < viewLeft - 120 || hp.x0 > viewRight + 120) continue;
    if (hp.behindTerrain !== false) drawBambooSpikes(ctx, hp, gameState, elapsed);
  }

  // L2.8c: Archway Breakables (3-Stage Cracked Rock & Moody Bamboo) tucked BEHIND cave arch ceiling & vines!
  for (const br of breakables) {
    if (br.broken || br.behindTerrain === false) continue;
    if (br.x < viewLeft - 180 || br.x > viewRight + 180) continue;
    drawBreakableSprite(ctx, br, elapsed);
  }

  // L3: Hand-Painted Panoramic Terrain Master (1:1 World Space, Transparent Sky & Archways!)
  const terrainKey = rm.terrainKey || 'r1_terrain';
  const terr = ss[terrainKey];
  if (terr && terr.ready) {
    ctx.drawImage(terr.img, 0, 0, wW, wH);
  }

  // L3b: Foreground water surface soft shimmer over submerged spike bases (feathered ends — zero box edges!)
  for (const wp of pools) {
    if (wp.decorative || wp.x1 < viewLeft - 60 || wp.x0 > viewRight + 60) continue;
    const pw = wp.x1 - wp.x0;
    const pad = Math.min(70, pw * 0.16);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sg = ctx.createLinearGradient(wp.x0, 0, wp.x1, 0);
    sg.addColorStop(0.0, 'rgba(130, 214, 202, 0)');
    sg.addColorStop(pad / pw, 'rgba(130, 214, 202, 0.24)');
    sg.addColorStop(1 - pad / pw, 'rgba(130, 214, 202, 0.24)');
    sg.addColorStop(1.0, 'rgba(130, 214, 202, 0)');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let x = wp.x0 + 16; x <= wp.x1 - 16; x += 14) {
      const wy = wp.surfaceY + Math.sin(elapsed * 2.4 + x * 0.045) * 1.5;
      if (x === wp.x0 + 16) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // L3c: Foreground breakables (only those inside opaque dark cave walls, e.g. R2 far east tunnel)
  for (const br of breakables) {
    if (br.broken || br.behindTerrain !== false) continue;
    if (br.x < viewLeft - 180 || br.x > viewRight + 180) continue;
    drawBreakableSprite(ctx, br, elapsed);
  }

  // Live Flickering Warm Lantern Flames & Jade Shrine Halos
  for (const lt of (rm.lights || [])) {
    if (lt.x < viewLeft - 220 || lt.x > viewRight + 220) continue;
    const flk = 0.88 + Math.sin(elapsed * 6.1 + lt.x * 0.03) * 0.07 + Math.sin(elapsed * 13.3 + lt.x) * 0.05;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (lt.jade) {
      const halo = ctx.createRadialGradient(lt.x, lt.y, 8, lt.x, lt.y, (lt.haloR || 125) * flk);
      halo.addColorStop(0.0, 'rgba(170, 252, 226, 0.40)');
      halo.addColorStop(0.48, 'rgba(78, 198, 174, 0.16)');
      halo.addColorStop(1.0, 'rgba(20, 90, 82, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, (lt.haloR || 125) * flk, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const core = ctx.createRadialGradient(lt.x, lt.y, 2, lt.x, lt.y, (lt.coreR || 20) * flk);
      core.addColorStop(0.0, 'rgba(255, 246, 204, 0.96)');
      core.addColorStop(0.5, 'rgba(248, 176, 72, 0.72)');
      core.addColorStop(1.0, 'rgba(220, 120, 32, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, (lt.coreR || 20) * flk, 0, Math.PI * 2);
      ctx.fill();

      const halo = ctx.createRadialGradient(lt.x, lt.y, 6, lt.x, lt.y, (lt.haloR || 135) * flk);
      halo.addColorStop(0.0, 'rgba(255, 224, 148, 0.36)');
      halo.addColorStop(0.45, 'rgba(236, 172, 80, 0.14)');
      halo.addColorStop(1.0, 'rgba(180, 100, 30, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, (lt.haloR || 135) * flk, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// =========================================================
// LAYER 4b: HERO CONTACT MIST (NO PROCEDURAL BLOCKS)
// =========================================================
export function renderSilksongFootOverlap(
  ctx, rm, viewLeft, viewRight, viewTop, viewBottom, worldH, elapsed
) {
  // Subtle drifting ground mist ribbon hugging the moss floor
  const floorY = (rm.groundSegments && rm.groundSegments[0]) ? rm.groundSegments[0].y : 544;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const shift = (elapsed * 16) % 680;
  for (let mx = Math.floor((viewLeft - 680) / 680) * 680; mx < viewRight + 680; mx += 680) {
    const cx = mx + shift;
    const cy = floorY - 4 + Math.sin(elapsed * 0.7 + mx * 0.01) * 5;
    const mg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
    mg.addColorStop(0.0, 'rgba(154, 218, 206, 0.11)');
    mg.addColorStop(0.55, 'rgba(102, 168, 160, 0.05)');
    mg.addColorStop(1.0, 'rgba(40, 96, 94, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 240, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================
// LAYER 5: SECRET ALCOVE VEIL + SCREEN-BOTTOM BLURRED FOREGROUND SILHOUETTES
// =========================================================
export function renderSilksongForeground(
  ctx, rm, gameState, camX, camY, viewLeft, viewRight, viewTop, viewBottom, elapsed
) {
  // 5a. Soft feathered cave darkness veil hiding secret alcoves until discovered / broken!
  const secrets = gameState.secretZones || [];
  for (const sz of secrets) {
    if (sz.x1 < viewLeft - 120 || sz.x0 > viewRight + 120) continue;
    const unlocked = sz.linkedBreakableId && gameState.brokenIds && gameState.brokenIds[sz.linkedBreakableId];
    const effA = unlocked ? Math.min(sz.alpha ?? 0, 0.08) : (sz.alpha ?? 0.96);
    if (effA <= 0.02) continue;
    ctx.save();
    const fadeW = 92;
    const xStart = sz.x0 - 40;
    const xEnd = sz.x1 + 36;
    const g = ctx.createLinearGradient(xEnd - fadeW, 0, xEnd, 0);
    g.addColorStop(0.0, `rgba(2, 6, 8, ${effA.toFixed(3)})`);
    g.addColorStop(0.65, `rgba(2, 6, 8, ${(effA * 0.88).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(2, 6, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(xStart, sz.y0 - 40, xEnd - xStart, (sz.y1 - sz.y0) + 120);
    ctx.restore();
  }

  const fgKey = rm.fgKey || 'r1_fg';
  const fg = getBlurred(fgKey, 1.8, false);
  if (!fg) return;

  const origW = fg.origW || fg.w;
  const origH = fg.origH || fg.h;
  const pad = fg.pad || 0;
  // Compact delicate camera-lens bottom rim (never covers hero, water, or spikes!)
  const drawH = rm.fgDrawH || 152;
  const sc = drawH / origH;
  const tileW = Math.round(origW * sc);
  const drawWFull = Math.round(fg.w * sc);
  const drawHFull = Math.round(fg.h * sc);
  const shiftX = -camX * 0.18; // 1.18x camera-close foreground parallax!
  const bottomY = Math.round(viewBottom + 18 + pad * sc);

  const startIdx = Math.floor((viewLeft - shiftX) / tileW) - 1;
  const endIdx = Math.ceil((viewRight - shiftX) / tileW) + 1;

  ctx.save();
  ctx.globalAlpha = 0.92;
  for (let idx = startIdx; idx <= endIdx; idx++) {
    const dx = Math.round(idx * tileW + shiftX - pad * sc);
    ctx.drawImage(fg.img, dx, bottomY - drawHFull, drawWFull, drawHFull);
  }
  ctx.restore();
}

// =========================================================
// LAYER 6: SCREEN-SPACE SPORES, RAIN & CINEMATIC VIGNETTE
// =========================================================
export function renderSilksongAtmosphere(ctx, vw, vh, elapsed) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 34, 38, 0.06)';
  ctx.fillRect(0, 0, vw, vh);

  ctx.strokeStyle = 'rgba(182, 230, 218, 0.15)';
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
      g.addColorStop(0.0, `rgba(255, 234, 174, ${(0.70 * twinkle).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(240, 186, 98, ${(0.24 * twinkle).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(240, 186, 98, 0)');
    } else {
      g.addColorStop(0.0, `rgba(204, 250, 216, ${(0.66 * twinkle).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(116, 214, 168, ${(0.22 * twinkle).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(90, 180, 140, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const vig = ctx.createRadialGradient(vw * 0.50, vh * 0.48, Math.min(vw, vh) * 0.30, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.74);
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.68, 'rgba(2, 6, 8, 0.24)');
  vig.addColorStop(1.0, 'rgba(0, 0, 0, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);
}
