// =========================================================
// 7-LAYER MODULAR SILKSONG-GRADE ENVIRONMENT ENGINE
// (L0 Sky/Shafts -> L1 Far -> L2 Mid -> L3 Back-Wall -> L4 Terrain -> L5 Decals -> L6 Foreground)
// =========================================================
import { WORLD_H, GROUND_Y } from './config.js';

const MOD_FILES = [
  'surf_bg_l1', 'surf_bg_l2', 'under_bg_l1',
  's_cliff_l', 's_floor_1', 's_floor_2', 's_cliff_r', 's_stairs', 's_wall_l', 's_wall_r', 's_arch_over', 's_beam',
  's_plat_wood', 's_plat_ledge_l', 's_plat_ledge_r', 's_plat_roof',
  's_bw_wall', 's_bw_arch', 's_bw_fence', 's_bw_shoji', 's_bw_tree', 's_bw_retain',
  's_prop_torii', 's_prop_well', 's_prop_shrine', 's_prop_lantern', 's_prop_tree', 's_prop_house',
  'u_floor_l', 'u_floor_m1', 'u_floor_m2', 'u_floor_m3', 'u_floor_r',
  'u_plat_sm', 'u_plat_lg', 'u_pillar', 'u_stalactite', 'u_lantern', 'u_boss_arch',
  'u_wall_l', 'u_wall_r', 'u_ceil', 'u_corner_arch',
  'u_bw_temple', 'u_bw_waterfall', 'u_bw_alcove',
  'd_reeds', 'd_roots', 'd_rubble', 'd_rope',
  'fg_branch', 'fg_bamboo', 'fg_eave', 'fg_cavern'
];

export const mod = {};
for (const key of MOD_FILES) {
  const entry = { img: new Image(), ready: false, w: 128, h: 128 };
  entry.img.onload = () => {
    entry.w = entry.img.naturalWidth || 128;
    entry.h = entry.img.naturalHeight || 128;
    entry.ready = true;
  };
  entry.img.src = `./assets/modular/${key}.webp`;
  mod[key] = entry;
}

function drawPropBC(ctx, key, x, y, targetH, flip = 1, alpha = 1) {
  const a = mod[key];
  if (!a || !a.ready) return;
  const w = targetH * (a.w / a.h);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -w * 0.5, -targetH, w, targetH);
  ctx.restore();
}

function drawPropTC(ctx, key, x, y, targetH, flip = 1, alpha = 1) {
  const a = mod[key];
  if (!a || !a.ready) return;
  const w = targetH * (a.w / a.h);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (flip < 0) ctx.scale(-1, 1);
  ctx.drawImage(a.img, -w * 0.5, 0, w, targetH);
  ctx.restore();
}

// =========================================================
// DISCIPLINED NON-OVERLAPPING 7-LAYER LAYOUTS
// =========================================================
const OFF_ALLEY = 4024;
const OFF_WELL  = 7234;
const U_MID     = 1680;
const U_BOSS    = 3360;

// Surface L3 Back-Wall Framing (clean spacing, low walls behind tall landmarks, zero pileups!)
const SURFACE_L3_ITEMS = [
  // --- Outskirts (0..4024) ---
  { key: 's_bw_fence',  x: 420,  y: GROUND_Y + 6, h: 165, flip: 1 },
  { key: 's_bw_tree',   x: 820,  y: GROUND_Y + 12, h: 590, flip: 1 },
  { key: 's_bw_wall',   x: 1220, y: GROUND_Y + 6, h: 185, flip: 1 },
  { key: 's_bw_shoji',  x: 1620, y: GROUND_Y + 6, h: 295, flip: 1 },
  { key: 's_bw_fence',  x: 2040, y: GROUND_Y + 6, h: 165, flip: -1 },
  { key: 's_bw_retain', x: 2420, y: GROUND_Y + 6, h: 178, flip: 1 },
  { key: 's_bw_tree',   x: 2820, y: GROUND_Y + 12, h: 590, flip: -1 },
  { key: 's_bw_shoji',  x: 3260, y: GROUND_Y + 6, h: 295, flip: -1 },
  { key: 's_bw_wall',   x: 3680, y: GROUND_Y + 6, h: 185, flip: -1 },

  // --- Ruined Alley (4024..7234) ---
  { key: 's_bw_fence',  x: 4280, y: GROUND_Y + 6, h: 168, flip: 1 },
  { key: 's_bw_shoji',  x: 4680, y: GROUND_Y + 6, h: 300, flip: 1 },
  { key: 's_bw_retain', x: 5120, y: GROUND_Y + 6, h: 182, flip: 1 },
  { key: 's_bw_arch',   x: 5560, y: GROUND_Y + 6, h: 315, flip: 1 },
  { key: 's_bw_wall',   x: 5980, y: GROUND_Y + 6, h: 185, flip: 1 },
  { key: 's_bw_shoji',  x: 6420, y: GROUND_Y + 6, h: 300, flip: -1 },
  { key: 's_bw_fence',  x: 6860, y: GROUND_Y + 6, h: 168, flip: -1 },

  // --- Well Courtyard Hub (7234..8914) ---
  { key: 's_bw_wall',   x: 7520, y: GROUND_Y + 6, h: 185, flip: 1 },
  { key: 's_bw_retain', x: 7880, y: GROUND_Y + 6, h: 178, flip: 1 },
  { key: 's_bw_tree',   x: 8260, y: GROUND_Y + 12, h: 590, flip: -1 },
  { key: 's_bw_wall',   x: 8580, y: GROUND_Y + 6, h: 185, flip: -1 }
];

// Surface L5 Hero Props & Landmarks (well-spaced, NEVER overlapping platforms or NPCs!)
const SURFACE_L5_PROPS = [
  // Outskirts
  { key: 's_prop_torii',   x: 200,  y: GROUND_Y + 4, h: 280, flip: 1 },
  { key: 's_prop_lantern', x: 520,  y: GROUND_Y + 4, h: 210, flip: 1, glow: true },
  { key: 's_prop_house',   x: 1140, y: GROUND_Y + 4, h: 255, flip: 1 },
  { key: 's_prop_lantern', x: 1880, y: GROUND_Y + 4, h: 215, flip: -1, glow: true },
  { key: 's_prop_tree',    x: 2220, y: GROUND_Y + 4, h: 290, flip: 1 },
  { key: 's_prop_house',   x: 3020, y: GROUND_Y + 4, h: 250, flip: -1 },
  { key: 's_prop_lantern', x: 3440, y: GROUND_Y + 4, h: 210, flip: 1, glow: true },
  { key: 's_prop_torii',   x: 4024, y: GROUND_Y + 4, h: 275, flip: -1 },

  // Ruined Alley
  { key: 's_prop_lantern', x: 4460, y: GROUND_Y + 4, h: 210, flip: 1, glow: true },
  { key: 's_prop_house',   x: 4920, y: GROUND_Y + 4, h: 255, flip: 1 },
  { key: 's_prop_lantern', x: 5340, y: GROUND_Y + 4, h: 215, flip: -1, glow: true },
  { key: 's_prop_tree',    x: 6160, y: GROUND_Y + 4, h: 295, flip: -1 },
  { key: 's_prop_house',   x: 6660, y: GROUND_Y + 4, h: 252, flip: 1 },
  { key: 's_prop_lantern', x: 7060, y: GROUND_Y + 4, h: 210, flip: 1, glow: true },

  // Well Courtyard Hub (exact gameplay coordinates — clean open spacing!)
  { key: 's_prop_shrine',  x: 618 + OFF_WELL,  y: GROUND_Y + 4, h: 205, flip: 1 },
  { key: 's_prop_well',    x: 840 + OFF_WELL,  y: GROUND_Y + 4, h: 262, flip: 1 },
  { key: 's_prop_lantern', x: 1120 + OFF_WELL, y: GROUND_Y + 4, h: 210, flip: -1, glow: true },
  { key: 's_prop_torii',   x: 1485 + OFF_WELL, y: GROUND_Y + 4, h: 305, flip: 1 }
];

// Surface L5 Ground-Blending Decals (reeds & rubble on GROUND_Y only — ZERO floating mid-air ropes!)
const SURFACE_L5_DECALS = [
  { key: 'd_reeds',  x: 110,  y: GROUND_Y + 5, h: 72, flip: 1 },
  { key: 'd_rubble', x: 350,  y: GROUND_Y + 5, h: 50, flip: 1 },
  { key: 'd_reeds',  x: 720,  y: GROUND_Y + 5, h: 78, flip: -1 },
  { key: 'd_rubble', x: 1360, y: GROUND_Y + 5, h: 52, flip: -1 },
  { key: 'd_reeds',  x: 1960, y: GROUND_Y + 5, h: 76, flip: 1 },
  { key: 'd_rubble', x: 2560, y: GROUND_Y + 5, h: 52, flip: 1 },
  { key: 'd_reeds',  x: 3200, y: GROUND_Y + 5, h: 78, flip: -1 },
  { key: 'd_rubble', x: 3840, y: GROUND_Y + 5, h: 54, flip: 1 },
  { key: 'd_reeds',  x: 4220, y: GROUND_Y + 5, h: 74, flip: 1 },
  { key: 'd_rubble', x: 4780, y: GROUND_Y + 5, h: 50, flip: -1 },
  { key: 'd_reeds',  x: 5680, y: GROUND_Y + 5, h: 80, flip: 1 },
  { key: 'd_rubble', x: 6320, y: GROUND_Y + 5, h: 54, flip: 1 },
  { key: 'd_reeds',  x: 6960, y: GROUND_Y + 5, h: 76, flip: -1 },
  { key: 'd_rubble', x: 7420, y: GROUND_Y + 5, h: 52, flip: 1 },
  { key: 'd_reeds',  x: 7980, y: GROUND_Y + 5, h: 72, flip: 1 },
  { key: 'd_rubble', x: 8460, y: GROUND_Y + 5, h: 54, flip: -1 }
];

// Underground L3 Back-Walls (placed strictly in open non-platform bays!)
const UNDER_L3_ITEMS = [
  // Left Cavern (0..1680) — open bays away from the Bell climb platforms
  { key: 'u_bw_alcove',    x: 760,  y: GROUND_Y + 6, h: 245, flip: 1 },
  { key: 'u_bw_waterfall', x: 1320, y: GROUND_Y + 6, h: 265, flip: -1 },

  // Well Cistern (1680..3360) — flanks the daylight Well Shaft at x=2520 cleanly!
  { key: 'u_bw_temple',    x: 2060, y: GROUND_Y + 6, h: 300, flip: 1 },
  { key: 'u_bw_waterfall', x: 2960, y: GROUND_Y + 6, h: 265, flip: 1 },

  // Boss Arena (3360..5040) — symmetrical grand sunken temple hall!
  { key: 'u_bw_waterfall', x: 3740, y: GROUND_Y + 6, h: 270, flip: 1 },
  { key: 'u_bw_temple',    x: 840 + U_BOSS, y: GROUND_Y + 6, h: 335, flip: 1 },
  { key: 'u_bw_waterfall', x: 4660, y: GROUND_Y + 6, h: 270, flip: -1 }
];

// Underground L5 Pillars, Glowing Jade Lanterns & Permanent Boss Archway
const UNDER_L5_PROPS = [
  // Left Cavern
  { key: 'u_lantern',   x: 160,  y: GROUND_Y + 4, h: 120, flip: 1, jadeGlow: true },
  { key: 'u_pillar',    x: 560,  y: GROUND_Y + 4, h: 220, flip: 1 },
  { key: 'u_lantern',   x: 960,  y: GROUND_Y + 4, h: 118, flip: -1, jadeGlow: true },
  { key: 'u_pillar',    x: 1560, y: GROUND_Y + 4, h: 230, flip: -1 },

  // Well Cistern
  { key: 'u_lantern',   x: 2340, y: GROUND_Y + 4, h: 122, flip: 1, jadeGlow: true },
  { key: 'u_lantern',   x: 2700, y: GROUND_Y + 4, h: 122, flip: -1, jadeGlow: true },
  { key: 'u_pillar',    x: 3160, y: GROUND_Y + 4, h: 230, flip: -1 },

  // Permanent Ornate Dark-Stone Boss Archway right at U_BOSS (3360)!
  { key: 'u_boss_arch', x: U_BOSS, y: GROUND_Y + 6, h: 330, flip: 1 },

  // Boss Arena
  { key: 'u_lantern',   x: 3560, y: GROUND_Y + 4, h: 126, flip: 1, jadeGlow: true },
  { key: 'u_pillar',    x: 3940, y: GROUND_Y + 4, h: 240, flip: 1 },
  { key: 'u_pillar',    x: 4460, y: GROUND_Y + 4, h: 240, flip: -1 },
  { key: 'u_lantern',   x: 4840, y: GROUND_Y + 4, h: 126, flip: -1, jadeGlow: true }
];

// =========================================================
// RENDER LAYER 1 & 2: SEAMLESS PARALLAX BACKGROUNDS (NO OUTLINES)
// =========================================================
export function renderModularParallax(ctx, rm, camX, viewLeft, viewRight, viewWorldW, elapsed) {
  if (rm.isUnderground) {
    const bg = mod.under_bg_l1;
    if (bg && bg.ready) {
      const targetH = WORLD_H;
      const tileW = Math.round(targetH * (bg.w / bg.h));
      const shift = camX * 0.82;
      const startX = Math.floor((viewLeft - shift) / tileW) * tileW;
      ctx.save();
      ctx.globalAlpha = 0.85;
      for (let x = startX - tileW; x < viewRight - shift + tileW; x += tileW) {
        ctx.drawImage(bg.img, x + shift, 0, tileW + 2, targetH);
      }
      ctx.restore();
    }
    const cavVeil = ctx.createLinearGradient(0, 0, 0, GROUND_Y + 40);
    cavVeil.addColorStop(0.0, 'rgba(6, 8, 10, 0.45)');
    cavVeil.addColorStop(0.55, 'rgba(8, 12, 14, 0.22)');
    cavVeil.addColorStop(1.0, 'rgba(10, 18, 18, 0.36)');
    ctx.fillStyle = cavVeil;
    ctx.fillRect(viewLeft - 60, -40, viewWorldW + 120, GROUND_Y + 80);
    return;
  }

  // ---- SURFACE L1: FAR MISTY MOUNTAIN PAGODA VISTA (0.12x) ----
  const l1 = mod.surf_bg_l1;
  if (l1 && l1.ready) {
    const targetH = 660;
    const tileW = Math.round(targetH * (l1.w / l1.h));
    const shift = camX * 0.88;
    const startX = Math.floor((viewLeft - shift) / tileW) * tileW;
    ctx.save();
    ctx.globalAlpha = 0.92;
    for (let x = startX - tileW; x < viewRight - shift + tileW; x += tileW) {
      ctx.drawImage(l1.img, x + shift, -28, tileW + 2, targetH);
    }
    ctx.restore();
  }

  const mist12 = ctx.createLinearGradient(0, 80, 0, GROUND_Y);
  mist12.addColorStop(0.0, 'rgba(232, 228, 218, 0.05)');
  mist12.addColorStop(0.65, 'rgba(228, 224, 214, 0.28)');
  mist12.addColorStop(1.0, 'rgba(220, 216, 206, 0.44)');
  ctx.fillStyle = mist12;
  ctx.fillRect(viewLeft - 60, 80, viewWorldW + 120, GROUND_Y - 60);

  // ---- SURFACE L2: MID-DISTANCE RUINED VILLAGE IN MIST (0.36x) ----
  const l2 = mod.surf_bg_l2;
  if (l2 && l2.ready) {
    const targetH = 600;
    const tileW = Math.round(targetH * (l2.w / l2.h));
    const shift = camX * 0.64;
    const startX = Math.floor((viewLeft - shift) / tileW) * tileW;
    ctx.save();
    ctx.globalAlpha = 0.88;
    for (let x = startX - tileW; x < viewRight - shift + tileW; x += tileW) {
      ctx.drawImage(l2.img, x + shift, 38, tileW + 2, targetH);
    }
    ctx.restore();
  }

  ctx.save();
  const bmShift = (elapsed * 15) % 760;
  const bmGrad = ctx.createLinearGradient(0, GROUND_Y - 170, 0, GROUND_Y + 10);
  bmGrad.addColorStop(0.0, 'rgba(234, 230, 222, 0)');
  bmGrad.addColorStop(0.62, 'rgba(230, 226, 218, 0.34)');
  bmGrad.addColorStop(1.0, 'rgba(215, 210, 200, 0)');
  ctx.fillStyle = bmGrad;
  for (let mx = Math.floor((viewLeft - 760) / 760) * 760; mx < viewRight + 760; mx += 760) {
    ctx.beginPath();
    ctx.ellipse(mx + bmShift, GROUND_Y - 52 + Math.sin(elapsed * 0.48 + mx * 0.01) * 7, 390, 54, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================
// RENDER LAYER 3, 4 & 5: BACK-WALLS, TERRAIN, PLATFORMS & PROPS
// =========================================================
export function renderModularWorld(ctx, rm, platforms, viewLeft, viewRight, viewWorldW, worldW, elapsed) {
  // ---- LAYER 3: NEAR BACK-WALL ARCHITECTURAL FRAMING (1.0x) ----
  const l3List = rm.isUnderground ? UNDER_L3_ITEMS : SURFACE_L3_ITEMS;
  for (const item of l3List) {
    if (item.x < viewLeft - 420 || item.x > viewRight + 420) continue;
    drawPropBC(ctx, item.key, item.x, item.y, item.h, item.flip || 1, rm.isUnderground ? 0.92 : 0.88);
  }

  // Underground Well Shaft Daylight Beam & Hanging Rope at wellUp (x = 2520)
  if (rm.isUnderground && rm.wellUp) {
    const wx = (rm.wellUp.x0 + rm.wellUp.x1) * 0.5;
    if (wx > viewLeft - 240 && wx < viewRight + 240) {
      ctx.save();
      // Pale overcast daylight pouring down from the Village Well above
      const beam = ctx.createLinearGradient(wx, 0, wx, GROUND_Y);
      beam.addColorStop(0.0, 'rgba(232, 240, 234, 0.34)');
      beam.addColorStop(0.55, 'rgba(210, 225, 218, 0.14)');
      beam.addColorStop(1.0, 'rgba(180, 210, 200, 0.03)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(wx - 46, 0);
      ctx.lineTo(wx + 46, 0);
      ctx.lineTo(wx + 95, GROUND_Y);
      ctx.lineTo(wx - 95, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      // Swaying braided hemp rope hanging down from the well opening
      const sway = Math.sin(elapsed * 1.4) * 5;
      ctx.strokeStyle = '#14110f';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, 0);
      ctx.quadraticCurveTo(wx + sway, GROUND_Y * 0.5, wx + sway * 1.3, GROUND_Y - 38);
      ctx.stroke();
      ctx.strokeStyle = '#8b7b63';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(wx, 0);
      ctx.quadraticCurveTo(wx + sway, GROUND_Y * 0.5, wx + sway * 1.3, GROUND_Y - 38);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Subtle depth-separation atmospheric mist veil in front of L3
  const l3Veil = ctx.createLinearGradient(0, 140, 0, GROUND_Y + 10);
  if (rm.isUnderground) {
    l3Veil.addColorStop(0.0, 'rgba(8, 10, 12, 0.14)');
    l3Veil.addColorStop(1.0, 'rgba(10, 14, 16, 0.24)');
  } else {
    l3Veil.addColorStop(0.0, 'rgba(232, 228, 218, 0.08)');
    l3Veil.addColorStop(0.7, 'rgba(226, 222, 212, 0.18)');
    l3Veil.addColorStop(1.0, 'rgba(218, 214, 204, 0.26)');
  }
  ctx.fillStyle = l3Veil;
  ctx.fillRect(viewLeft - 60, 140, viewWorldW + 120, GROUND_Y - 120);

  // ---- LAYER 5a: HERO PROPS & LANDMARKS BEHIND HERO ----
  const l5Props = rm.isUnderground ? UNDER_L5_PROPS : SURFACE_L5_PROPS;
  for (const pr of l5Props) {
    if (pr.x < viewLeft - 380 || pr.x > viewRight + 380) continue;
    drawPropBC(ctx, pr.key, pr.x, pr.y, pr.h, pr.flip || 1, 1.0);

    if (pr.glow) {
      const lx = pr.x + (pr.flip > 0 ? 22 : -22);
      const ly = pr.y - pr.h * 0.62;
      const flicker = 0.88 + Math.sin(elapsed * 5.2 + pr.x * 0.02) * 0.07;
      const lRad = 128 * flicker;
      const lGrad = ctx.createRadialGradient(lx, ly, 6, lx, ly, lRad);
      lGrad.addColorStop(0.0, 'rgba(255, 228, 168, 0.36)');
      lGrad.addColorStop(0.48, 'rgba(235, 195, 130, 0.14)');
      lGrad.addColorStop(1.0, 'rgba(220, 180, 110, 0.0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, lRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (pr.jadeGlow) {
      const lx = pr.x;
      const ly = pr.y - pr.h * 0.56;
      const pulse = 0.86 + Math.sin(elapsed * 3.8 + pr.x * 0.02) * 0.12;
      const jRad = 115 * pulse;
      const jGrad = ctx.createRadialGradient(lx, ly, 6, lx, ly, jRad);
      jGrad.addColorStop(0.0, 'rgba(134, 239, 172, 0.38)');
      jGrad.addColorStop(0.5, 'rgba(74, 222, 128, 0.13)');
      jGrad.addColorStop(1.0, 'rgba(52, 211, 153, 0.0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = jGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, jRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- LAYER 4: PLAYABLE TERRAIN (FLAT 0° SEAMLESS FLOOR, CEILING & PLATFORMS!) ----
  if (rm.isUnderground) {
    // 4a. Continuous Underground Cavern Ceiling (clean inset draw, zero white slivers!)
    const cAsset = mod.u_ceil;
    if (cAsset && cAsset.ready) {
      const cH = 148;
      const cW = Math.round(cH * ((cAsset.w - 8) / cAsset.h)) - 2;
      ctx.fillStyle = '#050607';
      ctx.fillRect(viewLeft - 80, -160, viewWorldW + 160, 185);
      const startCx = Math.floor((viewLeft - cW) / cW) * cW;
      for (let x = startCx; x < viewRight + cW; x += cW) {
        ctx.drawImage(cAsset.img, 4, 0, cAsset.w - 8, cAsset.h, x, 0, cW + 4, cH);
      }
    }

    // 4b. Continuous Underground Cavern Stone Floor
    const fKeys = ['u_floor_m1', 'u_floor_m2', 'u_floor_m3'];
    const fH = 148;
    const f0 = mod.u_floor_m1;
    if (f0 && f0.ready) {
      const fW = Math.round(fH * ((f0.w - 10) / f0.h)) - 2;
      const startFx = Math.floor(Math.max(0, viewLeft - fW) / fW) * fW;
      ctx.fillStyle = '#040506';
      ctx.fillRect(-160, GROUND_Y + 62, worldW + 320, 620);
      for (let x = startFx; x < Math.min(worldW + fW, viewRight + fW); x += fW) {
        const idx = Math.abs(Math.round(x / fW)) % fKeys.length;
        const fa = mod[fKeys[idx]];
        if (fa && fa.ready) {
          ctx.drawImage(fa.img, 5, 0, fa.w - 10, fa.h, x, GROUND_Y - 12, fW + 3, fH);
        }
      }
    }

    // 4c. Far Left & Right Fox-Carved Cavern Boundary Walls (pushed neatly outside playable edge!)
    if (viewLeft < 180 && mod.u_wall_l.ready) {
      for (let wy = 40; wy < GROUND_Y + 60; wy += 210) {
        ctx.drawImage(mod.u_wall_l.img, -70, wy, 108, 224);
      }
    }
    if (viewRight > worldW - 180 && mod.u_wall_r.ready) {
      for (let wy = 40; wy < GROUND_Y + 60; wy += 210) {
        ctx.drawImage(mod.u_wall_r.img, worldW - 38, wy, 108, 224);
      }
    }
  } else {
    // 4a. Continuous Surface Flat Stone Road
    const fKeys = ['s_floor_1', 's_floor_2'];
    const fH = 114;
    const f0 = mod.s_floor_1;
    if (f0 && f0.ready) {
      const fW = Math.round(fH * ((f0.w - 10) / f0.h)) - 2;
      const startFx = Math.floor(Math.max(0, viewLeft - fW) / fW) * fW;
      ctx.fillStyle = '#050404';
      ctx.fillRect(-160, GROUND_Y + 58, worldW + 320, 620);
      for (let x = startFx; x < Math.min(worldW + fW, viewRight + fW); x += fW) {
        const idx = Math.abs(Math.round(x / fW)) % fKeys.length;
        const fa = mod[fKeys[idx]];
        if (fa && fa.ready) {
          ctx.drawImage(fa.img, 5, 0, fa.w - 10, fa.h, x, GROUND_Y - 8, fW + 3, fH);
        }
      }
    }
  }

  // 4d. Playable Platforms (clean modular sprites + subtle hanging roots on high ledges)
  for (const p of platforms) {
    if (p.x + p.w < viewLeft - 120 || p.x > viewRight + 120) continue;
    if (p.y < GROUND_Y - 140 && p.w >= 160 && mod.d_roots.ready) {
      drawPropTC(ctx, 'd_roots', p.x + p.w * 0.5, p.y + 18, Math.min(96, p.w * 0.36), (Math.round(p.x) % 2 === 0) ? 1 : -1, 0.80);
    }

    if (rm.isUnderground) {
      const pAsset = p.w > 190 ? mod.u_plat_lg : mod.u_plat_sm;
      if (pAsset && pAsset.ready) {
        const segW = Math.min(p.w, p.w > 220 ? 190 : p.w);
        const count = Math.max(1, Math.round(p.w / segW));
        const eachW = p.w / count;
        const drawH = eachW * (pAsset.h / pAsset.w);
        for (let i = 0; i < count; i++) {
          ctx.drawImage(pAsset.img, p.x + i * eachW - 4, p.y - 6, eachW + 8, Math.min(90, drawH));
        }
      }
    } else {
      if (p.mat === 'tile' && mod.s_plat_roof.ready) {
        const count = Math.max(1, Math.round(p.w / 240));
        const eachW = p.w / count;
        const drawH = Math.min(102, eachW * (mod.s_plat_roof.h / mod.s_plat_roof.w));
        for (let i = 0; i < count; i++) {
          ctx.drawImage(mod.s_plat_roof.img, p.x + i * eachW - 6, p.y - 10, eachW + 12, drawH);
        }
      } else if (p.mat === 'wood' && mod.s_plat_wood.ready) {
        const count = Math.max(1, Math.round(p.w / 220));
        const eachW = p.w / count;
        const drawH = Math.min(92, eachW * (mod.s_plat_wood.h / mod.s_plat_wood.w));
        for (let i = 0; i < count; i++) {
          ctx.drawImage(mod.s_plat_wood.img, p.x + i * eachW - 4, p.y - 6, eachW + 8, drawH);
        }
      } else if (mod.s_plat_ledge_l.ready && mod.s_plat_ledge_r.ready) {
        const count = Math.max(1, Math.round(p.w / 140));
        const eachW = p.w / count;
        for (let i = 0; i < count; i++) {
          const sp = (i % 2 === 0) ? mod.s_plat_ledge_l : mod.s_plat_ledge_r;
          const drawH = Math.min(82, eachW * (sp.h / sp.w));
          ctx.drawImage(sp.img, p.x + i * eachW - 4, p.y - 5, eachW + 8, drawH);
        }
      }
    }
  }

  // ---- LAYER 5b: GROUND-BLENDING DECALS ----
  if (!rm.isUnderground) {
    for (const dec of SURFACE_L5_DECALS) {
      if (dec.x < viewLeft - 240 || dec.x > viewRight + 240) continue;
      drawPropBC(ctx, dec.key, dec.x, dec.y, dec.h, dec.flip || 1, 0.95);
    }
  }
}

// =========================================================
// RENDER LAYER 6: FOREGROUND CAMERA FRAMING SILHOUETTES (1.30x)
// =========================================================
export function renderModularForeground(ctx, rm, camX, viewLeft, viewRight, elapsed) {
  const fgShift = -camX * 0.28;
  const swayX = Math.sin(elapsed * 1.15) * 4.5;

  if (rm.isUnderground) {
    const cav = mod.fg_cavern;
    if (cav && cav.ready) {
      const span = 820;
      const startX = Math.floor((viewLeft - fgShift) / span) * span;
      ctx.save();
      ctx.globalAlpha = 0.90;
      for (let x = startX - span; x < viewRight - fgShift + span; x += span) {
        const flip = (Math.abs(Math.round(x / span)) % 2 === 0) ? 1 : -1;
        drawPropTC(ctx, 'fg_cavern', x + fgShift + swayX, -22, 195, flip);
      }
      ctx.restore();
    }
    return;
  }

  // Surface Layer 6: Clean overhanging weeping branches (top) + dark bamboo stalks (bottom)
  const topSpan = 960;
  const startTop = Math.floor((viewLeft - fgShift) / topSpan) * topSpan;
  ctx.save();
  ctx.globalAlpha = 0.88;
  for (let x = startTop - topSpan; x < viewRight - fgShift + topSpan; x += topSpan) {
    const idx = Math.abs(Math.round(x / topSpan));
    const flip = (idx % 2 === 0) ? 1 : -1;
    drawPropTC(ctx, 'fg_branch', x + fgShift + swayX, -26, 215, flip);
  }
  ctx.restore();

  const botSpan = 740;
  const startBot = Math.floor((viewLeft - fgShift) / botSpan) * botSpan;
  ctx.save();
  ctx.globalAlpha = 0.86;
  for (let x = startBot - botSpan; x < viewRight - fgShift + botSpan; x += botSpan) {
    const flip = (Math.abs(Math.round(x / botSpan)) % 2 === 0) ? 1 : -1;
    drawPropBC(ctx, 'fg_bamboo', x + fgShift + swayX * 0.7, WORLD_H + 24, 185, flip);
  }
  ctx.restore();
}
