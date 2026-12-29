// =========================================================
// RENDERER (ARENA, HERO, SUMI-E VFX & SILKSONG-STYLE HUD)
// =========================================================
import {
  env, sheets, state,
  VIEW_W, WORLD_H, GROUND_Y, HERO_BASE_H
} from './config.js';
import { ROOMS, currentRoom, findShadowY } from './rooms.js';
import { drawSumiSlash } from './vfx.js';
import {
  renderModularParallax,
  renderModularWorld,
  renderModularForeground
} from './modular.js';
import {
  ss,
  renderSilksongBackground,
  renderSilksongWorld,
  renderSilksongFootOverlap,
  renderSilksongForeground,
  renderSilksongAtmosphere
} from './silksong_env.js';

export function render(ctx) {
  ctx.clearRect(0, 0, state.vw, state.vh);
  ctx.fillStyle = '#080707';
  ctx.fillRect(0, 0, state.vw, state.vh);

  const rmTop = currentRoom();
  const useSS = !!rmTop.useSilksongEnv;
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const scale = baseScale * (isPortrait ? 1.18 : 1.0);
  const camY = useSS ? (state.camY ?? (WORLD_H / 2)) : (isPortrait ? GROUND_Y - 72 : WORLD_H / 2);
  const viewWorldW = state.vw / scale;
  const viewWorldH = state.vh / scale;
  const viewLeft = state.camX - viewWorldW / 2;
  const viewRight = state.camX + viewWorldW / 2;
  const viewTop = camY - viewWorldH / 2;
  const viewBottom = camY + viewWorldH / 2;
  const focusY = camY;

  const sx = state.shakeTime > 0 ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;
  const sy = state.shakeTime > 0 ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;

  ctx.save();
  ctx.translate(state.vw / 2 + sx, state.vh / 2 + sy);
  ctx.scale(scale, scale);

  if (useSS) {
    ctx.fillStyle = '#060d10';
    ctx.fillRect(-viewWorldW / 2 - 40, -viewWorldH / 2 - 40, viewWorldW + 80, viewWorldH + 80);
    ctx.translate(-state.camX, -camY);
  } else if (rmTop.isUnderground) {
    ctx.fillStyle = '#090b0d';
    ctx.fillRect(-viewWorldW / 2 - 40, -viewWorldH / 2 - 40, viewWorldW + 80, viewWorldH + 80);
    ctx.translate(-state.camX, -camY);
  } else {
    // ---- LAYER 1: PALE OVERCAST GHOST VILLAGE SKY (0.0x) ----
    const skyGrad = ctx.createLinearGradient(0, -camY - 120, 0, WORLD_H - camY + 120);
    skyGrad.addColorStop(0.0, '#dcd8ce');
    skyGrad.addColorStop(0.42, '#ebe8df');
    skyGrad.addColorStop(0.76, '#d9d4c9');
    skyGrad.addColorStop(1.0, '#141210');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-viewWorldW / 2 - 40, -viewWorldH / 2 - 40, viewWorldW + 80, viewWorldH + 80);
    ctx.translate(-state.camX, -camY);
  }

  const rm = currentRoom();
  if (useSS) {
    renderSilksongBackground(
      ctx, rm, state.camX, camY, viewLeft, viewRight, viewTop, viewBottom,
      viewWorldW, viewWorldH, state.worldH, state.elapsed
    );
    renderSilksongWorld(
      ctx, rm, state, viewLeft, viewRight, viewTop, viewBottom,
      viewWorldW, state.worldW, state.worldH, state.elapsed
    );
  } else {
    // ---- LAYERS 1 & 2: SEAMLESS PARALLAX BACKGROUNDS (NO OUTLINES) ----
    renderModularParallax(ctx, rm, state.camX, viewLeft, viewRight, viewWorldW, state.elapsed);

    // ---- LAYERS 3, 4 & 5: BACK-WALL FRAMING, FLAT 0° TERRAIN, PLATFORMS & PROPS ----
    renderModularWorld(ctx, rm, state.platforms, viewLeft, viewRight, viewWorldW, state.worldW, state.elapsed);

    // Animated warm paper-lantern glow halo aligned to active room lantern
    if (rm.lantern && viewRight > rm.lantern.x - 200 && viewLeft < rm.lantern.x + 200) {
      const lx = rm.lantern.x, ly = rm.lantern.y;
      const flicker = 0.88 + Math.sin(state.elapsed * 5.2) * 0.06 + Math.sin(state.elapsed * 11.7) * 0.04;
      const lRad = 135 * flicker;
      const lGrad = ctx.createRadialGradient(lx, ly, 8, lx, ly, lRad);
      lGrad.addColorStop(0.0, 'rgba(255, 228, 168, 0.36)');
      lGrad.addColorStop(0.45, 'rgba(235, 195, 130, 0.14)');
      lGrad.addColorStop(1.0, 'rgba(220, 180, 110, 0.0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, lRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dramatic Silksong-style volumetric overcast sunbeams filtering through mist (0.30x parallax)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayShift = state.camX * 0.70;
    for (let r = 0; r < 6; r++) {
      const rx = 180 + r * 580 + rayShift * 0.30;
      if (rx < viewLeft - 460 || rx > viewRight + 460) continue;
      const rayPulse = 0.80 + Math.sin(state.elapsed * 0.52 + r * 1.4) * 0.20;
      const wTop = 70 + (r % 2) * 45;
      const wBot = 210 + (r % 2) * 80;
      const rg = ctx.createLinearGradient(rx, -20, rx + 210, GROUND_Y + 20);
      rg.addColorStop(0.0, `rgba(255, 252, 240, ${(0.17 * rayPulse).toFixed(3)})`);
      rg.addColorStop(0.55, `rgba(245, 242, 228, ${(0.085 * rayPulse).toFixed(3)})`);
      rg.addColorStop(1.0, 'rgba(235, 232, 218, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - wTop * 0.5, -20);
      ctx.lineTo(rx + wTop * 0.5, -20);
      ctx.lineTo(rx + 185 + wBot * 0.5, GROUND_Y + 24);
      ctx.lineTo(rx + 185 - wBot * 0.5, GROUND_Y + 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Fading pitch-black ink footprints left after stepping through ink puddles
  for (const fp of state.footprints) {
    const a = Math.max(0, (fp.life / fp.maxLife) * fp.alpha);
    ctx.fillStyle = `rgba(12, 10, 10, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(fp.x, fp.y, 8, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expanding ink ripples & Pogo impact rings
  for (const rp of state.ripples) {
    const a = Math.max(0, rp.life / rp.maxLife);
    ctx.save();
    ctx.strokeStyle = rp.crimson
      ? `rgba(220, 38, 38, ${(a * 0.85).toFixed(2)})`
      : (rp.water ? `rgba(176, 242, 224, ${(a * 0.72).toFixed(2)})` : `rgba(14, 12, 12, ${(a * 0.72).toFixed(2)})`);
    ctx.lineWidth = rp.crimson ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.crimson ? rp.r * 0.55 : rp.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Living glossy ink drips swelling & falling from corrupted eaves & branches
  for (const em of state.inkEmitters) {
    if (em.x < viewLeft - 40 || em.x > viewRight + 40) continue;
    const r = 1.6 + em.swell * 3.0;
    ctx.fillStyle = '#090808';
    ctx.beginPath();
    ctx.ellipse(em.x, em.y + r * 0.9, r * 0.75, r * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const dr of state.inkDrips) {
    ctx.fillStyle = '#080707';
    ctx.beginPath();
    ctx.ellipse(dr.x, dr.y, 2.3, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(225, 222, 215, 0.55)';
    ctx.beginPath();
    ctx.arc(dr.x - 0.7, dr.y + 1.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swaying tattered paper talismans hanging from gate, lantern pole & balcony
  for (const tl of state.talismans) {
    if (tl.x < viewLeft - 60 || tl.x > viewRight + 60) continue;
    if (tl.isLantern) {
      // Subtle swinging lantern highlight overlay
      ctx.save();
      ctx.translate(tl.x, tl.y);
      ctx.rotate(tl.angle * 0.55);
      ctx.fillStyle = 'rgba(255, 226, 160, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 16, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(tl.x, tl.y);
    ctx.rotate(tl.angle);
    ctx.fillStyle = '#cec5b2';
    ctx.strokeStyle = '#181513';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-tl.w * 0.45, 0);
    ctx.lineTo(tl.w * 0.45, 0);
    ctx.lineTo(tl.w * 0.52, tl.len);
    ctx.lineTo(tl.w * 0.08, tl.len - 5);
    ctx.lineTo(-tl.w * 0.48, tl.len - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tiny crimson calligraphy sigil marks
    ctx.strokeStyle = 'rgba(150, 38, 32, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 7); ctx.lineTo(0, tl.len - 11);
    ctx.moveTo(-3, 12); ctx.lineTo(3, 12);
    ctx.stroke();
    ctx.restore();
  }

  // ---- LAYER 3b: HAND-PAINTED REACTIVE GRASS TUFTS (sways & slashable!) ----
  const fernSp = useSS ? ss.sp_fern_tuft : null;
  for (const g of state.grass) {
    if (g.x < viewLeft - 60 || g.x > viewRight + 60) continue;
    ctx.save();
    ctx.translate(g.x, g.y + 4);
    if (fernSp && fernSp.ready) {
      const targetH = g.cut ? 12 : Math.round(24 + g.h * 0.55);
      const targetW = Math.round(targetH * (fernSp.w / fernSp.h));
      const flip = ((Math.round(g.x) % 2) === 0) ? 1 : -1;
      const sway = (g.cut ? g.angle * 0.15 : g.angle) * 0.55;
      ctx.transform(flip, 0, Math.sin(sway) * 0.42, 1, 0, 0);
      if (g.cut) {
        ctx.drawImage(fernSp.img, 0, fernSp.h * 0.58, fernSp.w, fernSp.h * 0.42, -targetW * 0.5, -targetH, targetW, targetH);
      } else {
        ctx.drawImage(fernSp.img, -targetW * 0.5, -targetH, targetW, targetH);
      }
      ctx.restore();
      continue;
    }
    for (let b = 0; b < g.blades; b++) {
      const frac = (b / Math.max(1, g.blades - 1)) - 0.5;
      const bx = frac * 15;
      const fullH = g.h * (0.72 + (b % 2) * 0.32);
      const bh = g.cut ? Math.min(8, fullH * 0.28) : fullH;
      const lean = (g.cut ? g.angle * 0.2 : g.angle) + frac * 0.34;
      const tipX = bx + Math.sin(lean) * bh;
      const tipY = -Math.cos(lean) * bh;
      const ctrlX = bx + Math.sin(lean * 0.5) * bh * 0.52;
      const ctrlY = -bh * 0.56;
      const baseW = g.cut ? 2.0 : 2.6;
      ctx.fillStyle = useSS
        ? (b % 2 === 0 ? '#315b52' : '#1e3c38')
        : (b % 2 === 0 ? '#746e60' : '#585348');
      ctx.strokeStyle = useSS ? '#060b0d' : '#13110f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx - baseW, 1);
      ctx.quadraticCurveTo(ctrlX - baseW * 0.45, ctrlY, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX + baseW * 0.45, ctrlY, bx + baseW, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fluttering sliced grass blades
  for (const lb of state.leafBits) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, lb.life / 0.35);
    ctx.translate(lb.x, lb.y);
    ctx.rotate(lb.rot);
    ctx.fillStyle = useSS ? '#2a5049' : '#6c6658';
    ctx.strokeStyle = useSS ? '#060b0d' : '#141210';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-lb.len * 0.5, 0);
    ctx.quadraticCurveTo(0, -2.5, lb.len * 0.5, 0);
    ctx.quadraticCurveTo(0, 2.0, -lb.len * 0.5, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- LAYER 3c: DESTRUCTIBLE INTERACTIVE PROPS (crates, ink jars, signs, barrels) ----
  for (const pr of state.props) {
    if (pr.broken) continue;
    if (pr.x < viewLeft - 90 || pr.x > viewRight + 90) continue;
    const asset = env[pr.type];
    if (!asset || !asset.ready) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y + 2, pr.w * 0.52, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(pr.x + pr.shake, pr.y + 2);
    if (pr.hitTimer > 0) {
      ctx.rotate(pr.shake * 0.018);
      ctx.filter = 'brightness(1.45)';
    }
    ctx.drawImage(asset.img, -pr.w / 2, -pr.h, pr.w, pr.h);
    ctx.restore();
  }

  // Flying wood & ceramic shatter debris (generated hand-drawn sprites!)
  for (const db of state.debris) {
    const sp = db.kind === 'ceramic' ? env.fxCeramic : env.fxWood;
    if (!sp.ready) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, db.life / 0.32);
    ctx.translate(db.x, db.y);
    ctx.rotate(db.rot);
    const sz = db.size || 18;
    ctx.drawImage(sp.img, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }

  // Interactive loose micro-props on ground (wood splinters, ceramic tiles, pebbles)
  if (state.microProps && state.microProps.length > 0) {
    for (const mp of state.microProps) {
      if (mp.x < viewLeft - 40 || mp.x > viewRight + 40) continue;
      ctx.save();
      ctx.translate(mp.x, mp.y);
      ctx.rotate(mp.rot);
      const sz = mp.size || 12;
      if (mp.kind === 'ceramic' && env.fxCeramic.ready) {
        ctx.drawImage(env.fxCeramic.img, -sz / 2, -sz / 2, sz, sz);
      } else if (mp.kind === 'wood' && env.fxWood.ready) {
        ctx.drawImage(env.fxWood.img, -sz / 2, -sz / 2, sz, sz);
      } else {
        // Dark ink-stone pebble with bold Sumi-e outline
        ctx.fillStyle = '#3a3734';
        ctx.strokeStyle = '#0d0b0a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 0.45, sz * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Dust puffs (generated hand-drawn ink-cloud sprite!)
  for (const d of state.dust) {
    if (!env.fxDustPuff.ready) continue;
    const p = 1 - (d.life / d.maxLife);
    const sz = Math.max(14, d.r * 5.2) * (0.75 + p * 0.75);
    ctx.save();
    ctx.globalAlpha = Math.max(0, (d.life / d.maxLife) * 0.72);
    ctx.translate(d.x, d.y - sz * 0.28);
    ctx.rotate(p * 0.45 * (d.vx >= 0 ? 1 : -1));
    ctx.drawImage(env.fxDustPuff.img, -sz / 2, -sz / 2, sz, sz * 0.95);
    ctx.restore();
  }

  // Collectible Spirit Shards (glowing pale jade shards!)
  for (const sh of state.shards) {
    if (!env.fxShard.ready) continue;
    const bob = Math.sin(state.elapsed * 8 + sh.rot * 5) * 3;
    ctx.save();
    ctx.translate(sh.x, sh.y + bob);
    ctx.rotate(sh.rot + Math.sin(state.elapsed * 5 + sh.x) * 0.14);
    ctx.shadowColor = 'rgba(180, 245, 220, 0.85)';
    ctx.shadowBlur = 12;
    ctx.drawImage(env.fxShard.img, -12, -19, 24, 38);
    ctx.restore();
  }

  // Dive afterimages (crimson ink silhouette echo)
  const h = state.hero;
  const sheetKey = (h.anim === 'stop' || h.anim === 'bump') ? 'skid' : h.anim === 'land' ? 'jump' : h.anim;
  const cfg = sheets[sheetKey];
  const fMul = (cfg.frameScale && cfg.frameScale[h.frame]) ? cfg.frameScale[h.frame] : 1;
  const drawH = HERO_BASE_H * fMul;
  const drawW = drawH * (cfg.cw / cfg.ch);

  for (const af of state.afterimages) {
    const dCfg = sheets.atkDive.ready ? sheets.atkDive : sheets.jump;
    if (!dCfg.ready) continue;
    const df = sheets.atkDive.ready ? 5 : 17;
    const jH = HERO_BASE_H * (dCfg.ch / 280);
    const jW = jH * (dCfg.cw / dCfg.ch);
    ctx.save();
    ctx.globalAlpha = (af.life / af.maxLife) * 0.38;
    ctx.translate(af.x, af.y);
    ctx.scale(af.facing, 1);
    ctx.drawImage(dCfg.img, (df % dCfg.cols) * dCfg.cw, Math.floor(df / dCfg.cols) * dCfg.ch, dCfg.cw, dCfg.ch, -jW * dCfg.anchorX, -jH + dCfg.footPad * (jH / dCfg.ch), jW, jH);
    ctx.restore();
  }

  // Dynamic Ground Shadow projected onto exact ledge/platform beneath hero
  const shY = findShadowY(h.x, h.y);
  if (shY !== null) {
    const airHeight = Math.max(0, shY - h.y);
    const shadowFactor = Math.max(0.25, 1 - airHeight / 240);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.52 * shadowFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(
      h.x, shY + 2,
      HERO_BASE_H * (h.anim === 'run' ? 0.21 : 0.17) * shadowFactor,
      5.2 * shadowFactor, 0, 0, Math.PI * 2
    );
    ctx.fill();
  }

  // Hero Sprite (switches seamlessly to real 24fps Attack & 45° Dive sprites!)
  let drawCfg = cfg;
  let drawFrame = h.frame;
  let drawScaleMul = fMul;
  if (h.deathTimer > 0 && sheets.death.ready) {
    drawCfg = sheets.death;
    const dp = Math.min(0.999, 1 - (h.deathTimer / h.deathDuration));
    drawFrame = Math.floor(dp * 16);
    drawScaleMul = 1.42;
  } else if (h.healTimer > 0 && sheets.heal.ready) {
    drawCfg = sheets.heal;
    const hp = Math.min(0.999, 1 - (h.healTimer / h.healDuration));
    drawFrame = Math.floor(hp * 16);
    drawScaleMul = 1.26;
  } else if (h.hurtTimer > 0 && sheets.hurt.ready) {
    drawCfg = sheets.hurt;
    const up = Math.min(0.999, 1 - (h.hurtTimer / h.hurtDuration));
    drawFrame = Math.floor(up * 12);
    drawScaleMul = 1.32;
  } else if (!h.onGround && h.wallSlideDir !== 0 && sheets.wallSlide.ready) {
    drawCfg = sheets.wallSlide;
    drawFrame = Math.floor(state.elapsed * 12) % 8;
    drawScaleMul = 1.12;
  } else if (!h.onGround && h.flipTimer > 0 && h.attackTimer <= 0 && h.dashTimer <= 0 && !h.diveActive && sheets.flip.ready) {
    drawCfg = sheets.flip;
    const fp = Math.min(0.999, 1 - (h.flipTimer / h.flipDuration));
    drawFrame = Math.floor(fp * 8);
    drawScaleMul = 1.00;
  } else if (h.dashTimer > 0 && h.dashIsGround && sheets.dashGround.ready) {
    drawCfg = sheets.dashGround;
    const dp = Math.min(0.999, 1 - (h.dashTimer / h.dashDuration));
    const gFrames = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    drawFrame = gFrames[Math.floor(dp * gFrames.length)];
    drawScaleMul = 0.798;
  } else if (h.dashTimer > 0 && sheets.dash.ready) {
    drawCfg = sheets.dash;
    const dp = Math.min(0.999, 1 - (h.dashTimer / h.dashDuration));
    drawFrame = Math.floor(dp * 12);
    drawScaleMul = 1.088;
  } else if (h.diveActive && sheets.atkDive.ready) {
    drawCfg = sheets.atkDive;
    const dp = Math.min(1, (h.attackDuration - h.attackTimer) / 0.22);
    drawFrame = Math.min(7, Math.floor(dp * 8));
    drawScaleMul = 1.056;
  } else if (h.diveSlamTimer > 0 && sheets.atkDive.ready) {
    drawCfg = sheets.atkDive;
    const sp = 1 - (h.diveSlamTimer / 0.26);
    drawFrame = Math.min(11, 8 + Math.floor(sp * 4));
    drawScaleMul = 1.056;
  } else if (h.attackTimer > 0 && h.attackDuration > 0) {
    const ap = Math.min(0.999, 1 - (h.attackTimer / h.attackDuration));
    if (h.attackType === 'up' && sheets.atkUp.ready) {
      drawCfg = sheets.atkUp;
      drawFrame = Math.floor(ap * 16);
      drawScaleMul = 1.076;
    } else if (h.attackType === 'fwd1' && sheets.atkFwd1.ready) {
      drawCfg = sheets.atkFwd1;
      drawFrame = Math.floor(ap * 16);
      drawScaleMul = 1.0;
    } else if (h.attackType === 'fwd2' && sheets.atkFwd2.ready) {
      drawCfg = sheets.atkFwd2;
      drawFrame = Math.floor(ap * 16);
      drawScaleMul = 1.0;
    }
  }

  // Soft pale atmospheric Hero Rim Glow (legacy rooms only; Silksong rooms paint pale-jade backlight behind terrain/hero!)
  if (!useSS) {
    const rimG = ctx.createRadialGradient(h.x, h.y - 68, 10, h.x, h.y - 68, 98);
    rimG.addColorStop(0.0, 'rgba(255, 252, 245, 0.24)');
    rimG.addColorStop(0.5, 'rgba(240, 236, 226, 0.09)');
    rimG.addColorStop(1.0, 'rgba(230, 226, 215, 0.0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(h.x, h.y - 68, 98, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- LAYER 3d: NPCs (Wandering Pilgrim & Shrine Keeper) ----
  const rmDraw = currentRoom();
  if (rmDraw.npcs && rmDraw.npcs.length > 0) {
    for (const npc of rmDraw.npcs) {
      const sp = env[npc.spriteKey];
      if (!sp || !sp.ready) continue;
      const breathe = 1 + Math.sin(state.elapsed * 2.2 + npc.x) * 0.018;
      const nH = npc.id === 'shrine_keeper' ? 124 : 132;
      const nW = nH * (sp.w / sp.h);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 2, nW * 0.36, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(npc.x, npc.y + 2);
      ctx.scale(npc.facing, breathe);
      ctx.drawImage(sp.img, -nW / 2, -nH, nW, nH);
      ctx.restore();

      // Subtle floating Thai prompt when hero stands near NPC
      if (state.nearInteract && state.nearInteract.kind === 'npc' && state.nearInteract.npc.id === npc.id) {
        const py = npc.y - nH - 14 + Math.sin(state.elapsed * 4) * 3;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = "600 12px 'Noto Serif Thai', sans-serif";
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(10, 8, 8, 0.9)';
        ctx.strokeText(state.nearInteract.label, npc.x, py);
        ctx.fillStyle = '#f8e6ce';
        ctx.fillText(state.nearInteract.label, npc.x, py);
        ctx.restore();
      }
    }
  }

  // ---- LAYER 3d-2: UNDERGROUND UNLOCK SHRINE BELL (Left Cavern) ----
  if (rmDraw.unlockBell && rmDraw.unlockBell.x > viewLeft - 140 && rmDraw.unlockBell.x < viewRight + 140) {
    const bx = rmDraw.unlockBell.x;
    const by = rmDraw.unlockBell.y;
    const sway = Math.sin(state.elapsed * (state.bossGateUnlocked ? 1.6 : 2.8)) * (state.bossGateUnlocked ? 0.04 : 0.11);
    ctx.save();
    // Dark lacquered wooden shrine frame holding the bell
    ctx.fillStyle = '#1a1514';
    ctx.strokeStyle = '#090707';
    ctx.lineWidth = 2.5;
    ctx.fillRect(bx - 38, by - 116, 10, 116);
    ctx.strokeRect(bx - 38, by - 116, 10, 116);
    ctx.fillRect(bx + 28, by - 116, 10, 116);
    ctx.strokeRect(bx + 28, by - 116, 10, 116);
    ctx.fillRect(bx - 48, by - 122, 96, 14);
    ctx.strokeRect(bx - 48, by - 122, 96, 14);

    // Aura glow (crimson beckoning when locked, calm jade once rung)
    const aura = ctx.createRadialGradient(bx, by - 66, 8, bx, by - 66, 62);
    if (state.bossGateUnlocked) {
      aura.addColorStop(0.0, 'rgba(134, 239, 172, 0.34)');
      aura.addColorStop(1.0, 'rgba(134, 239, 172, 0)');
    } else {
      aura.addColorStop(0.0, 'rgba(220, 38, 38, 0.45)');
      aura.addColorStop(1.0, 'rgba(220, 38, 38, 0)');
    }
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(bx, by - 66, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Hanging Ink Bell sprite
    if (env.itemInkBell && env.itemInkBell.ready) {
      ctx.translate(bx, by - 108);
      ctx.rotate(sway);
      ctx.drawImage(env.itemInkBell.img, -28, 8, 56, 56);
    }
    ctx.restore();
  }

  // ---- LAYER 3d-3: LOCKED UNDERGROUND BOSS GATE (CONFINED INSIDE STONE ARCHWAY!) ----
  if (rmDraw.lockedBossGate && !state.bossGateUnlocked) {
    const gx = rmDraw.lockedBossGate.x;
    if (gx > viewLeft - 140 && gx < viewRight + 140) {
      ctx.save();
      const pulse = 0.78 + Math.sin(state.elapsed * 3.4) * 0.22;
      const archTop = GROUND_Y - 220; // strictly inside u_boss_arch opening!

      // Soft dark ink-veil strictly inside the stone archway opening
      const veilG = ctx.createLinearGradient(gx - 46, 0, gx + 46, 0);
      veilG.addColorStop(0.0, 'rgba(6, 5, 6, 0)');
      veilG.addColorStop(0.32, 'rgba(10, 6, 8, 0.72)');
      veilG.addColorStop(0.50, 'rgba(28, 8, 10, 0.85)');
      veilG.addColorStop(0.68, 'rgba(10, 6, 8, 0.72)');
      veilG.addColorStop(1.0, 'rgba(6, 5, 6, 0)');
      ctx.fillStyle = veilG;
      ctx.beginPath();
      ctx.ellipse(gx, GROUND_Y - 110, 44, 114, 0, 0, Math.PI * 2);
      ctx.fill();

      // Organic flowing Sumi-e crimson & black ink tendrils inside the arch
      for (let t = -2; t <= 2; t++) {
        const baseX = gx + t * 13;
        const sway = Math.sin(state.elapsed * 2.2 + t * 1.3) * 5;
        ctx.strokeStyle = t === 0 ? `rgba(205, 32, 32, ${(0.82 * pulse).toFixed(2)})` : 'rgba(14, 10, 11, 0.90)';
        ctx.lineWidth = t === 0 ? 4.0 : (4.8 - Math.abs(t) * 0.8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, archTop + Math.abs(t) * 14);
        ctx.bezierCurveTo(
          baseX + sway * 1.3, archTop + 75,
          baseX - sway * 1.3, GROUND_Y - 75,
          baseX + sway * 0.4, GROUND_Y + 2
        );
        ctx.stroke();
      }

      // Crimson seal aura + hand-drawn Crimson Ink Seal emblem (z1_relic_seal.webp)
      const sealY = GROUND_Y - 122;
      const glow = ctx.createRadialGradient(gx, sealY, 8, gx, sealY, 64);
      glow.addColorStop(0.0, `rgba(220, 38, 38, ${(0.52 * pulse).toFixed(2)})`);
      glow.addColorStop(0.55, `rgba(185, 28, 28, ${(0.20 * pulse).toFixed(2)})`);
      glow.addColorStop(1.0, 'rgba(185, 28, 28, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, sealY, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      if (env.relicSeal && env.relicSeal.ready) {
        const sz = 60 + Math.sin(state.elapsed * 3.4) * 3;
        ctx.translate(gx, sealY);
        ctx.rotate(Math.sin(state.elapsed * 1.5) * 0.05);
        ctx.drawImage(env.relicSeal.img, -sz / 2, -sz / 2, sz, sz);
      }
      ctx.restore();
    }
  }
  if (state.boss && state.boss.active && !state.boss.dead && rmDraw.bossArenaMinX) {
    const bx = rmDraw.bossArenaMinX - 24;
    const bFy = state.boss.floorY || GROUND_Y;
    if (bx > viewLeft - 80 && bx < viewRight + 80) {
      ctx.save();
      const sealG = ctx.createLinearGradient(bx - 16, 0, bx + 16, 0);
      sealG.addColorStop(0, 'rgba(180, 24, 24, 0)');
      sealG.addColorStop(0.5, 'rgba(185, 28, 28, 0.55)');
      sealG.addColorStop(1, 'rgba(180, 24, 24, 0)');
      ctx.fillStyle = sealG;
      ctx.fillRect(bx - 16, 160, 32, bFy - 160);
      ctx.restore();
    }
  }

  // ---- LAYER 3e: CRIMSON INK SEAL RELIC (appears in Boss Arena after defeating Boss!) ----
  if (rmDraw.relic && !state.hasCrimsonSeal && ((rmDraw.id !== 1 && rmDraw.id !== 6) || state.bossDefeated) && env.relicSeal.ready) {
    const rx = rmDraw.relic.x;
    const ry = rmDraw.relic.y - 46 + Math.sin(state.elapsed * 3.2) * 7;
    ctx.save();
    const glow = ctx.createRadialGradient(rx, ry, 6, rx, ry, 64);
    glow.addColorStop(0.0, 'rgba(220, 38, 38, 0.42)');
    glow.addColorStop(0.55, 'rgba(248, 113, 113, 0.16)');
    glow.addColorStop(1.0, 'rgba(220, 38, 38, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(rx, ry, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(rx, ry);
    ctx.rotate(Math.sin(state.elapsed * 1.8) * 0.08);
    ctx.drawImage(env.relicSeal.img, -36, -36, 72, 72);
    ctx.restore();
  }

  // ---- LAYER 3e2: COLLECTIBLE RAVINE PICKUPS (Fox Mask, Jade Magnet Charm, etc.) ----
  if (state.pickups && state.pickups.length > 0) {
    const keyMap = {
      foxMask: env.itemFoxMask,
      magnetCharm: env.itemMagnetCharm,
      brushOil: env.itemBrushOil,
      inkBell: env.itemInkBell
    };
    for (const pk of state.pickups) {
      if (pk.collected) continue;
      if (pk.x < viewLeft - 120 || pk.x > viewRight + 120) continue;
      const sp = keyMap[pk.kind] || env.relicSeal;
      if (!sp || !sp.ready) continue;
      const bob = Math.sin(state.elapsed * 3.2 + pk.x * 0.02) * 7;
      const py = pk.y - 48 + bob;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pg = ctx.createRadialGradient(pk.x, py, 6, pk.x, py, 62);
      pg.addColorStop(0.0, 'rgba(176, 250, 224, 0.48)');
      pg.addColorStop(0.55, 'rgba(92, 206, 178, 0.20)');
      pg.addColorStop(1.0, 'rgba(30, 110, 96, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(pk.x, py, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(pk.x, py);
      ctx.rotate(Math.sin(state.elapsed * 1.7 + pk.x) * 0.06);
      ctx.drawImage(sp.img, -28, -28, 56, 56);
      ctx.restore();
    }
  }

  // ---- LAYER 3f: INK-CORRUPTED ENEMIES (Ink Husk, Lantern Wisp, Ink Crawler) ----
  if (state.enemies && state.enemies.length > 0) {
    for (const en of state.enemies) {
      if (en.dead) continue;
      if (en.x < viewLeft - 150 || en.x > viewRight + 150) continue;
      const eCfg = en.type === 'lanternWisp' ? sheets.lanternWisp : (en.type === 'inkCrawler' ? sheets.inkCrawler : sheets.inkHusk);
      if (!eCfg || !eCfg.ready) continue;

      if (en.type !== 'lanternWisp') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
        ctx.beginPath();
        ctx.ellipse(en.x, en.y + 2, en.type === 'inkCrawler' ? 32 : 26, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      let ef = 0, bobY = 0, shakeX = 0;
      if (en.ai === 'hurt' || en.hitTimer > 0) {
        ef = 3;
        shakeX = Math.sin(state.elapsed * 65) * 3.5;
      } else if (en.ai === 'lunge') {
        ef = 2;
      } else if (en.ai === 'telegraph') {
        ef = 0;
        shakeX = Math.sin(state.elapsed * 55) * 3.0;
      } else if (en.ai === 'patrol') {
        ef = Math.floor(en.walkPhase) % 2;
        if (en.type !== 'lanternWisp') bobY = Math.abs(Math.sin(en.walkPhase * Math.PI * 0.5)) * -3.5;
      }

      const dH = en.type === 'lanternWisp' ? 114 : (en.type === 'inkCrawler' ? 84 : 128);
      const dW = dH * (eCfg.cw / eCfg.ch);
      const col = ef % eCfg.cols;
      const row = Math.floor(ef / eCfg.cols);
      const padPx = eCfg.footPad * (dH / eCfg.ch);

      ctx.save();
      ctx.translate(en.x + shakeX, en.y + bobY);
      ctx.scale(en.facing, 1);
      if (en.hitTimer > 0) {
        ctx.filter = 'brightness(1.85)';
      } else if (en.ai === 'telegraph') {
        ctx.filter = 'drop-shadow(0 0 10px rgba(220, 38, 38, 0.92))';
      }
      const drawY = en.type === 'lanternWisp' ? (-dH * 0.5) : (-dH + padPx);
      ctx.drawImage(
        eCfg.img,
        col * eCfg.cw, row * eCfg.ch, eCfg.cw, eCfg.ch,
        -dW * eCfg.anchorX, drawY, dW, dH
      );
      ctx.restore();
    }
  }

  // ---- LAYER 3g: ZONE MINI-BOSS ----
  const boss = state.boss;
  if (boss && !boss.dead && sheets.drownedWarden.ready) {
    const bCfg = sheets.drownedWarden;
    const bFloor = boss.floorY || GROUND_Y;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
    ctx.beginPath();
    ctx.ellipse(boss.x, bFloor + 2, 54, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    let bf = 0, shakeX = 0, bobY = 0;
    if (boss.ai === 'stagger' || boss.hitTimer > 0) {
      bf = 3;
      shakeX = Math.sin(state.elapsed * 65) * 4.5;
    } else if (boss.ai === 'cleave' || boss.ai === 'thrust') {
      bf = 1;
    } else if (boss.ai === 'leap_air' || boss.ai === 'slam_recover') {
      bf = 2;
    } else if (boss.ai.startsWith('telegraph')) {
      bf = 0;
      shakeX = Math.sin(state.elapsed * 60) * 4.0;
    } else {
      bf = 0;
      bobY = Math.sin(boss.walkPhase) * -4;
    }

    const dH = 216;
    const dW = dH * (bCfg.cw / bCfg.ch);
    const col = bf % bCfg.cols;
    const row = Math.floor(bf / bCfg.cols);
    const padPx = bCfg.footPad * (dH / bCfg.ch);

    ctx.save();
    ctx.translate(boss.x + shakeX, boss.y + bobY);
    ctx.scale(boss.facing, 1);
    if (boss.hitTimer > 0) {
      ctx.filter = 'brightness(1.95)';
    } else if (boss.ai.startsWith('telegraph') || boss.phase === 2) {
      ctx.filter = boss.ai.startsWith('telegraph')
        ? 'drop-shadow(0 0 14px rgba(220, 38, 38, 0.95))'
        : 'drop-shadow(0 0 8px rgba(185, 28, 28, 0.6))';
    }
    ctx.drawImage(
      bCfg.img,
      col * bCfg.cw, row * bCfg.ch, bCfg.cw, bCfg.ch,
      -dW * bCfg.anchorX, -dH + padPx, dW, dH
    );
    ctx.restore();

    // Giant Separate Crimson-Black Boss Cleave VFX Arc
    if (boss.ai === 'cleave' && env.fxSlashArc && env.fxSlashArc.ready) {
      const sp = 1 - Math.max(0, Math.min(1, boss.aiTimer / 0.30));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - sp * 0.65);
      ctx.translate(boss.x + boss.facing * 72, boss.y - 88);
      ctx.scale(boss.facing * 1.65, 1.55);
      ctx.filter = 'drop-shadow(0 0 14px rgba(220, 38, 38, 0.95))';
      ctx.drawImage(env.fxSlashArc.img, -95, -62, 190, 124);
      ctx.restore();
    }
  }

  // ---- LAYER 3h: ENEMY INK PROJECTILES & BOSS SHOCKWAVES ----
  for (const pr of state.enemyProjectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (pr.kind === 'wave' && env.fxInkSplash.ready) {
      ctx.scale(pr.vx >= 0 ? 1 : -1, 1);
      ctx.drawImage(env.fxInkSplash.img, -36, -54, 72, 68);
    } else {
      ctx.fillStyle = '#090707';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = 'rgba(220, 38, 38, 0.85)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (drawCfg.ready) {
    const dH = HERO_BASE_H * (drawCfg.ch / 280) * drawScaleMul;
    const dW = dH * (drawCfg.cw / drawCfg.ch);
    const col = drawFrame % drawCfg.cols;
    const row = Math.floor(drawFrame / drawCfg.cols);
    const padPx = drawCfg.footPad * (dH / drawCfg.ch);
    const flipX = (drawCfg === sheets.turn) ? h.targetFacing : h.facing;

    ctx.save();
    if (h.invulnTimer > 0 && h.hurtTimer <= 0 && h.deathTimer <= 0) {
      ctx.globalAlpha = Math.floor(state.elapsed * 18) % 2 === 0 ? 0.52 : 0.96;
    }
    ctx.translate(h.x, h.y);
    ctx.scale(flipX * h.squashX, h.squashY);
    ctx.drawImage(
      drawCfg.img,
      col * drawCfg.cw, row * drawCfg.ch, drawCfg.cw, drawCfg.ch,
      -dW * drawCfg.anchorX, -dH + padPx, dW, dH
    );
    ctx.restore();
  }

  // Sumi-e Ink Slashes (rendered over hero for bold brush silhouette)
  for (const sl of state.slashes) {
    drawSumiSlash(ctx, sl);
  }

  // Generated Combat & Impact VFX Sprites (fxHitStar, fxPogoRing, fxInkSplash)
  for (const vf of state.vfx) {
    const p = 1 - (vf.life / vf.maxLife);
    const sc = vf.scale0 + (vf.scale1 - vf.scale0) * (1 - Math.pow(1 - p, 2));
    const alpha = p < 0.15 ? (p / 0.15) : Math.pow(1 - (p - 0.15) / 0.85, 1.15);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(vf.x, vf.y);
    if (vf.type === 'hitStar' && env.fxHitStar.ready) {
      ctx.rotate(vf.rot);
      const w = 148 * sc, hSp = 110 * sc;
      ctx.drawImage(env.fxHitStar.img, -w / 2, -hSp / 2, w, hSp);
    } else if (vf.type === 'pogoRing' && env.fxPogoRing.ready) {
      const w = 152 * sc, hSp = 62 * sc;
      ctx.drawImage(env.fxPogoRing.img, -w / 2, -hSp / 2, w, hSp);
    } else if (vf.type === 'inkSplash' && env.fxInkSplash.ready) {
      ctx.scale(vf.flip || 1, 1);
      const w = 128 * sc, hSp = 122 * sc;
      ctx.drawImage(env.fxInkSplash.img, -w / 2, -hSp * 0.88, w, hSp);
    }
    ctx.restore();
  }

  // Ink Droplets
  for (const p of state.inkDrops) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a * 0.92;
    ctx.translate(p.x, p.y);
    const ang = Math.atan2(p.vy, p.vx);
    ctx.rotate(ang);
    ctx.fillStyle = p.crimson ? '#dc2626' : '#0b0909';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * p.stretch, p.r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3-Depth Silksong Glowing Pale Spores & Dark Ink Flakes
  for (const em of state.embers) {
    const pFactor = em.depth === 0 ? 0.65 : (em.depth === 1 ? 0.22 : -0.18);
    const ex = em.x + state.camX * pFactor;
    const wrappedX = ((ex % state.worldW) + state.worldW) % state.worldW;
    if (wrappedX < viewLeft - 40 || wrappedX > viewRight + 40) continue;
    const twinkle = 0.72 + Math.sin(state.elapsed * 2.8 + em.ph) * 0.28;
    const alpha = em.a * twinkle;
    if (em.isInk) {
      ctx.fillStyle = `rgba(18, 16, 15, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wrappedX, em.y, em.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createRadialGradient(wrappedX, em.y, 0.2, wrappedX, em.y, em.r * 3.1);
      sg.addColorStop(0.0, `rgba(255, 254, 245, ${alpha.toFixed(3)})`);
      sg.addColorStop(0.45, `rgba(220, 245, 232, ${(alpha * 0.45).toFixed(3)})`);
      sg.addColorStop(1.0, 'rgba(200, 235, 220, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(wrappedX, em.y, em.r * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- LAYER 6b: SOFT DRIFTING LOW MIST RIBBON ----
  ctx.save();
  const mistShift = (state.elapsed * 18) % 640;
  if (!useSS) {
    const mGrad = ctx.createLinearGradient(0, GROUND_Y - 58, 0, GROUND_Y + 18);
    mGrad.addColorStop(0, 'rgba(220, 216, 206, 0)');
    mGrad.addColorStop(0.65, 'rgba(215, 210, 198, 0.14)');
    mGrad.addColorStop(1, 'rgba(180, 174, 162, 0)');
    ctx.fillStyle = mGrad;
    for (let mx = Math.floor((viewLeft - 640) / 640) * 640; mx < viewRight + 640; mx += 640) {
      ctx.beginPath();
      ctx.ellipse(mx + mistShift, GROUND_Y - 12 + Math.sin(state.elapsed * 0.8 + mx) * 6, 290, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // ---- LAYER 6: FOREGROUND CAMERA FRAMING SILHOUETTES (1.30x parallax) ----
    renderModularForeground(ctx, rm, state.camX, viewLeft, viewRight, state.elapsed);
  } else {
    ctx.restore();
    // ---- SILKSONG LAYERS 6 & 7: FOOT-OVERLAP MOSS + SECRET CURTAINS + PURE-BLACK FOREGROUND SILHOUETTES ----
    renderSilksongFootOverlap(ctx, rm, viewLeft, viewRight, viewTop, viewBottom, state.worldH, state.elapsed);
    renderSilksongForeground(ctx, rm, state, state.camX, camY, viewLeft, viewRight, viewTop, viewBottom, state.elapsed);
  }

  // Interactive subtle diegetic cues for Well Shaft (Down/Up) & Fox Shrine (Heal)
  if (rm.wellDown && h.x >= rm.wellDown.x0 - 20 && h.x <= rm.wellDown.x1 + 20 && Math.abs(h.y - rm.wellDown.y) < 42) {
    const pulse = 0.65 + Math.sin(state.elapsed * 4.2) * 0.3;
    const wCx = (rm.wellDown.x0 + rm.wellDown.x1) / 2;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 248, 225, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cy = rm.wellDown.y - 108 + Math.sin(state.elapsed * 4.2) * 4;
    ctx.beginPath();
    ctx.moveTo(wCx - 9, cy); ctx.lineTo(wCx, cy + 10); ctx.lineTo(wCx + 9, cy);
    ctx.stroke();
    ctx.restore();
  }
  if (rm.wellUp && h.x >= rm.wellUp.x0 - 25 && h.x <= rm.wellUp.x1 + 25 && Math.abs(h.y - rm.wellUp.y) < 55) {
    const pulse = 0.65 + Math.sin(state.elapsed * 4.2) * 0.3;
    const wCx = (rm.wellUp.x0 + rm.wellUp.x1) / 2;
    ctx.save();
    ctx.strokeStyle = `rgba(230, 255, 240, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cy = GROUND_Y - 125 - Math.sin(state.elapsed * 4.2) * 4;
    ctx.beginPath();
    ctx.moveTo(wCx - 9, cy + 10); ctx.lineTo(wCx, cy); ctx.lineTo(wCx + 9, cy + 10);
    ctx.stroke();
    ctx.restore();
  }
  if (rm.shrine && Math.abs(h.x - rm.shrine.x) < 70 && Math.abs(h.y - rm.shrine.y) < 35) {
    const pulse = 0.65 + Math.sin(state.elapsed * 3.6) * 0.3;
    ctx.save();
    ctx.fillStyle = `rgba(255, 232, 168, ${(pulse * 0.28).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rm.shrine.x, rm.shrine.y - 68, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle warm golden rim glow on Hero when passing beneath the active room's hanging paper lantern
  const distLantern = rm.lantern ? Math.abs(h.x - rm.lantern.x) : 9999;
  if (distLantern < 190) {
    const lw = (1 - distLantern / 190) * 0.24;
    const hg = ctx.createRadialGradient(h.x, h.y - 68, 8, h.x, h.y - 68, 92);
    hg.addColorStop(0, `rgba(255, 224, 152, ${lw.toFixed(3)})`);
    hg.addColorStop(1, 'rgba(255, 210, 130, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(h.x, h.y - 68, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legacy overcast room edge mist cues (Silksong rooms use soft teal portal beacons instead!)
  if (!useSS && rm.exitRight !== null && viewRight > state.worldW - 300) {
    const ex0 = state.worldW - 245;
    const exGrad = ctx.createLinearGradient(ex0, 0, state.worldW + 20, 0);
    exGrad.addColorStop(0, 'rgba(224, 220, 210, 0)');
    exGrad.addColorStop(0.65, 'rgba(218, 214, 204, 0.45)');
    exGrad.addColorStop(1, 'rgba(205, 200, 190, 0.88)');
    ctx.fillStyle = exGrad;
    ctx.fillRect(ex0, 0, 280, GROUND_Y + 30);
    const chevA = 0.42 + Math.sin(state.elapsed * 2.6) * 0.22;
    const chevX = state.worldW - 88 + Math.sin(state.elapsed * 2.6) * 5;
    ctx.save();
    ctx.strokeStyle = `rgba(24, 20, 18, ${chevA.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(chevX - 8, GROUND_Y - 76);
    ctx.lineTo(chevX + 6, GROUND_Y - 62);
    ctx.lineTo(chevX - 8, GROUND_Y - 48);
    ctx.stroke();
    ctx.restore();
  }
  if (!useSS && rm.exitLeft !== null && viewLeft < 280) {
    const lxGrad = ctx.createLinearGradient(240, 0, -20, 0);
    lxGrad.addColorStop(0, 'rgba(224, 220, 210, 0)');
    lxGrad.addColorStop(0.65, 'rgba(218, 214, 204, 0.45)');
    lxGrad.addColorStop(1, 'rgba(205, 200, 190, 0.88)');
    ctx.fillStyle = lxGrad;
    ctx.fillRect(-20, 0, 260, GROUND_Y + 30);
    const chevA = 0.42 + Math.sin(state.elapsed * 2.6) * 0.22;
    const chevX = 88 - Math.sin(state.elapsed * 2.6) * 5;
    ctx.save();
    ctx.strokeStyle = `rgba(24, 20, 18, ${chevA.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(chevX + 8, GROUND_Y - 76);
    ctx.lineTo(chevX - 6, GROUND_Y - 62);
    ctx.lineTo(chevX + 8, GROUND_Y - 48);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  if (useSS) {
    // ---- SILKSONG LAYER 8: SCREEN-SPACE SPORES, MIST RAIN, VIGNETTE & COLOR GRADE ----
    renderSilksongAtmosphere(ctx, state.vw, state.vh, state.elapsed);
  }

  // ---- SILKSONG-STYLE TOP-LEFT HUD: ANIMATED INK VESSEL + 5 WHITE FOX HEALTH MASKS ----
  // Positioned cleanly to the right of the top-left Canvas close button (X)
  {
    const isCompact = state.vw < 720;
    const hudX = isCompact ? 92 : 114;
    const hudY = isCompact ? 14 : 18;
    const vSize = isCompact ? 54 : 64;
    const vCx = hudX + vSize / 2;
    const vCy = hudY + vSize / 2;
    const innerR = vSize * 0.365;

    // 1. Dark glass backing + animated sloshing pitch-black & crimson liquid ink inside vessel
    ctx.save();
    ctx.beginPath();
    ctx.arc(vCx, vCy, innerR, 0, Math.PI * 2);
    ctx.clip();

    // Translucent parchment/dark interior
    ctx.fillStyle = 'rgba(24, 21, 19, 0.72)';
    ctx.fillRect(vCx - innerR, vCy - innerR, innerR * 2, innerR * 2);

    // Liquid fill height from hero.inkDisplay (0..100)
    const fillFrac = Math.max(0, Math.min(1, h.inkDisplay / 100));
    const surfY = vCy + innerR - fillFrac * (innerR * 2);
    const waveAmp = 2.4 + h.inkPulse * 3.5;

    // Deep black-crimson ink body
    const inkGrad = ctx.createLinearGradient(vCx, surfY - 4, vCx, vCy + innerR);
    inkGrad.addColorStop(0.0, fillFrac >= 0.99 ? '#dc2626' : '#2a1214');
    inkGrad.addColorStop(0.28, '#110d0d');
    inkGrad.addColorStop(1.0, '#050404');
    ctx.fillStyle = inkGrad;
    ctx.beginPath();
    ctx.moveTo(vCx - innerR - 2, vCy + innerR + 4);
    for (let wx = -innerR - 2; wx <= innerR + 2; wx += 4) {
      const wy = surfY + Math.sin(state.elapsed * 4.2 + wx * 0.14) * waveAmp;
      ctx.lineTo(vCx + wx, wy);
    }
    ctx.lineTo(vCx + innerR + 2, vCy + innerR + 4);
    ctx.closePath();
    ctx.fill();

    // Glowing crimson crest line on ink surface
    if (fillFrac > 0.03) {
      ctx.strokeStyle = fillFrac >= 0.99 ? 'rgba(254, 202, 202, 0.9)' : 'rgba(220, 38, 38, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let wx = -innerR; wx <= innerR; wx += 4) {
        const wy = surfY + Math.sin(state.elapsed * 4.2 + wx * 0.14) * waveAmp;
        if (wx === -innerR) ctx.moveTo(vCx + wx, wy);
        else ctx.lineTo(vCx + wx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 2. Ornate hand-drawn Ink Vessel frame on top
    if (env.hudVessel.ready) {
      ctx.save();
      if (h.inkPulse > 0.05 || h.inkDisplay >= 99) {
        ctx.shadowColor = 'rgba(220, 38, 38, 0.75)';
        ctx.shadowBlur = 10 + h.inkPulse * 10;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 8;
      }
      ctx.drawImage(env.hudVessel.img, hudX, hudY, vSize, vSize);
      ctx.restore();
    }

    // 3. Row of 5 White Fox Health Masks right next to the Ink Vessel
    const mSize = isCompact ? 30 : 36;
    const mGap = isCompact ? 3 : 5;
    const mStartX = hudX + vSize + 8;
    const mY = hudY + (vSize - mSize) * 0.42;
    for (let i = 0; i < h.maxHp; i++) {
      const isFull = i < h.hp;
      const mAsset = isFull ? env.hudFoxFull : env.hudFoxEmpty;
      if (!mAsset.ready) continue;
      const mx = mStartX + i * (mSize + mGap);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.drawImage(mAsset.img, mx, mY, mSize, mSize);
      ctx.restore();
    }

    // 3b. Collectible Spirit Shard Counter right below the 5 Fox Masks (Silksong-style!)
    if (env.fxShard.ready) {
      const shY = mY + mSize + 6;
      const shScale = 1 + h.shardPulse * 0.24;
      const shW = (isCompact ? 15 : 18) * shScale;
      const shH = (isCompact ? 24 : 28) * shScale;
      ctx.save();
      ctx.shadowColor = h.shardPulse > 0.05 ? 'rgba(170, 245, 220, 0.9)' : 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = h.shardPulse > 0.05 ? 10 : 5;
      ctx.drawImage(env.fxShard.img, mStartX + 2 - (shW - (isCompact ? 15 : 18)) * 0.5, shY - (shH - (isCompact ? 24 : 28)) * 0.5, shW, shH);
      ctx.font = `700 ${isCompact ? 15 : 17}px Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(12, 10, 10, 0.85)';
      const countText = String(h.shards);
      const tx = mStartX + (isCompact ? 23 : 27);
      const ty = shY + (isCompact ? 13 : 15);
      ctx.strokeText(countText, tx, ty);
      ctx.fillStyle = h.shardPulse > 0.05 ? '#e6fff5' : '#f3efe6';
      ctx.fillText(countText, tx, ty);
      if (state.hasCrimsonSeal && env.relicSeal.ready) {
        const badgeSz = isCompact ? 26 : 30;
        const bx = tx + ctx.measureText(countText).width + 12;
        const by = shY + (isCompact ? 13 : 15) - badgeSz * 0.5;
        ctx.shadowColor = 'rgba(220, 38, 38, 0.75)';
        ctx.shadowBlur = 8;
        ctx.drawImage(env.relicSeal.img, bx, by, badgeSz, badgeSz);
      }
      ctx.restore();
    }

    // 4. Flying Ink Orbs streaking from smashed props into the Ink Vessel!
    for (const ob of state.inkOrbs) {
      const p = ob.t / ob.dur;
      const ease = p * p * (3 - 2 * p);
      const worldScreenX = state.vw / 2 + (ob.x - state.camX) * scale;
      const worldScreenY = state.vh / 2 + (ob.y - focusY) * scale;
      const curX = worldScreenX + (vCx - worldScreenX) * ease;
      const curY = worldScreenY + (vCy - worldScreenY) * ease - Math.sin(p * Math.PI) * 34;
      ctx.save();
      ctx.fillStyle = '#090808';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(curX, curY, 4.5 * (1 - p * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- SILKSONG-STYLE ZONE TITLE CARD (SINGLE TITLE: "หุบเขาป่าไผ่หมอกหมึก") ----
  if (state.titleCardTimer > 0) {
    const t = state.titleCardTimer;
    const ta = t > 3.1 ? (3.8 - t) / 0.7 : (t < 0.85 ? t / 0.85 : 1.0);
    const mainTitle = state.titleName || 'หุบเขาป่าไผ่หมอกหมึก';
    const subTitle = state.titleSub || 'MISTY BAMBOO RAVINE';
    const isCompactTitle = state.vw < 720;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ta));
    ctx.textAlign = 'center';
    const cy = state.vh * (isCompactTitle ? 0.21 : 0.195);

    const hazeW = Math.min(state.vw * 0.82, 500);
    const haze = ctx.createRadialGradient(state.vw / 2, cy + 12, 12, state.vw / 2, cy + 12, hazeW * 0.55);
    haze.addColorStop(0, 'rgba(10, 8, 8, 0.56)');
    haze.addColorStop(0.65, 'rgba(10, 8, 8, 0.22)');
    haze.addColorStop(1, 'rgba(10, 8, 8, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(state.vw / 2 - hazeW * 0.6, cy - 42, hazeW * 1.2, 110);

    const titlePx = isCompactTitle ? 28 : 38;
    ctx.font = `400 ${titlePx}px 'Chonburi', 'Noto Serif Thai', Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(10, 8, 8, 0.88)';
    ctx.strokeText(mainTitle, state.vw / 2, cy + 4);
    ctx.fillStyle = '#f6efe2';
    ctx.fillText(mainTitle, state.vw / 2, cy + 4);

    if (env.titleOrnament.ready) {
      const ornW = Math.min(state.vw * 0.68, isCompactTitle ? 280 : 370);
      const ornH = ornW * (env.titleOrnament.h / env.titleOrnament.w);
      ctx.drawImage(env.titleOrnament.img, state.vw / 2 - ornW / 2, cy + 8, ornW, ornH);
    }

    const subPx = isCompactTitle ? 11 : 13;
    ctx.font = `600 ${subPx}px 'Cinzel', 'Noto Serif Thai', Georgia, serif`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 8, 8, 0.82)';
    ctx.strokeText(subTitle, state.vw / 2, cy + (isCompactTitle ? 54 : 62));
    ctx.fillStyle = 'rgba(244, 228, 210, 0.92)';
    ctx.fillText(subTitle, state.vw / 2, cy + (isCompactTitle ? 54 : 62));
    ctx.restore();
  }

  // ---- PROGRESSION / RELIC / UNLOCK BANNER ----
  if (state.bannerTimer > 0 && state.bannerTitle) {
    const t = state.bannerTimer;
    const maxT = state.bannerMax || 3.6;
    const ba = t > maxT - 0.35 ? (maxT - t) / 0.35 : (t < 0.55 ? t / 0.55 : 1.0);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ba));
    ctx.textAlign = 'center';
    const by = state.vh * 0.25;
    const bw = Math.min(state.vw * 0.86, 480);
    const bg = ctx.createLinearGradient(state.vw / 2 - bw / 2, 0, state.vw / 2 + bw / 2, 0);
    bg.addColorStop(0, 'rgba(10, 8, 8, 0)');
    bg.addColorStop(0.18, 'rgba(10, 8, 8, 0.80)');
    bg.addColorStop(0.82, 'rgba(10, 8, 8, 0.80)');
    bg.addColorStop(1, 'rgba(10, 8, 8, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(state.vw / 2 - bw / 2, by - 28, bw, 62);
    if (env.titleOrnament.ready) {
      const ornW = Math.min(bw * 0.7, 260);
      const ornH = ornW * (env.titleOrnament.h / env.titleOrnament.w);
      ctx.drawImage(env.titleOrnament.img, state.vw / 2 - ornW / 2, by + 20, ornW, ornH);
    }
    ctx.fillStyle = '#f6efe4';
    ctx.font = "400 22px 'Chonburi', 'Noto Serif Thai', Georgia, serif";
    ctx.fillText(state.bannerTitle, state.vw / 2, by - 2);
    if (state.bannerSub) {
      ctx.fillStyle = 'rgba(240, 224, 210, 0.90)';
      ctx.font = "500 12px 'Noto Serif Thai', sans-serif";
      ctx.fillText(state.bannerSub, state.vw / 2, by + 18);
    }
    ctx.restore();
  }

  // Subtle room depth tint (deeper moody overcast mist)
  const curRm = currentRoom();
  if (curRm.mistTint > 0) {
    ctx.fillStyle = `rgba(18, 22, 24, ${curRm.mistTint.toFixed(2)})`;
    ctx.fillRect(0, 0, state.vw, state.vh);
  }

  // Legacy vignette (Silksong rooms already apply deep twilight vignette inside renderSilksongAtmosphere)
  if (!useSS) {
    const vig = ctx.createRadialGradient(state.vw / 2, state.vh * 0.48, Math.min(state.vw, state.vh) * 0.32, state.vw / 2, state.vh * 0.5, Math.max(state.vw, state.vh) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10, 8, 7, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, state.vw, state.vh);
  }

  // (Silksong-style: No Boss Health Bar! Boss stagger & Phase 2 crimson aura telegraph remaining vitality.)

  // ---- SILKSONG-STYLE 2D INTERCONNECTED 8-ROOM MINI-MAP ("หุบเขาป่าไผ่หมอกหมึก") ----
  if (state.mapOpen) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 10, 0.78)';
    ctx.fillRect(0, 0, state.vw, state.vh);

    const mw = Math.min(state.vw * 0.90, 620);
    const mh = Math.min(state.vh * 0.88, 360);
    const mx = (state.vw - mw) / 2;
    const my = (state.vh - mh) / 2;
    if (env.uiDialogueFrame.ready) {
      ctx.drawImage(env.uiDialogueFrame.img, mx, my, mw, mh);
    }

    ctx.textAlign = 'center';
    ctx.font = `400 ${state.vw < 720 ? 16 : 19}px 'Chonburi', 'Noto Serif Thai', Georgia, serif`;
    ctx.fillStyle = '#f6e8d4';
    ctx.fillText('แผนที่: หุบเขาป่าไผ่หมอกหมึก', state.vw / 2, my + 66);

    // Map coordinate space (gx: 0..8.8, gy: 0..7.7) cleanly fitted inside frame borders
    const padX = mw * 0.12;
    const mapX0 = mx + padX;
    const mapY0 = my + 72;
    const mapW = mw - padX * 2;
    const mapH = mh - 136;
    const gxMax = 8.8;
    const gyMax = 7.7;
    const toX = gx => mapX0 + (gx / gxMax) * mapW;
    const toY = gy => mapY0 + (gy / gyMax) * mapH;

    const links = [
      { a: 0, b: 1, pts: [[2.3, 5.0], [2.5, 5.0]] },
      { a: 1, b: 2, pts: [[4.5, 5.0], [4.7, 5.0]] },
      { a: 1, b: 7, pts: [[3.5, 5.7], [3.5, 6.0]] },
      { a: 2, b: 7, pts: [[5.2, 5.7], [5.2, 6.0]] },
      { a: 2, b: 7, pts: [[6.2, 5.7], [6.2, 6.0]], dashed: !state.brokenIds.r3_dive_slab },
      { a: 2, b: 3, pts: [[5.35, 4.5], [5.35, 4.3]] },
      { a: 2, b: 5, pts: [[6.45, 4.5], [6.45, 3.4]], lock: 'r3_r6_shortcut' },
      { a: 3, b: 4, pts: [[4.6, 2.65], [4.8, 2.65]] },
      { a: 3, b: 5, pts: [[5.9, 2.75], [6.1, 2.75]] },
      { a: 3, b: 6, pts: [[5.9, 1.25], [6.1, 1.25]], lock: 'r7_sanctum_seal' }
    ];

    const visitedSet = new Set(state.visitedRooms || [0]);
    for (const lk of links) {
      const visA = visitedSet.has(lk.a);
      const visB = visitedSet.has(lk.b);
      if (!visA && !visB) continue;
      const isLocked = lk.lock && !state.unlockedGates[lk.lock];
      ctx.save();
      if (lk.dashed) ctx.setLineDash([4, 3]);
      ctx.strokeStyle = isLocked
        ? 'rgba(239, 68, 68, 0.92)'
        : ((visA && visB) ? 'rgba(182, 234, 218, 0.80)' : 'rgba(160, 185, 180, 0.36)');
      ctx.lineWidth = isLocked ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(toX(lk.pts[0][0]), toY(lk.pts[0][1]));
      ctx.lineTo(toX(lk.pts[1][0]), toY(lk.pts[1][1]));
      ctx.stroke();
      ctx.restore();
    }

    // Draw room rectangles
    for (const r of ROOMS) {
      const mr = r.mapRect;
      if (!mr) continue;
      const visited = visitedSet.has(r.id);
      const adjVisited = links.some(lk => (lk.a === r.id && visitedSet.has(lk.b)) || (lk.b === r.id && visitedSet.has(lk.a)));
      if (!visited && !adjVisited) continue;
      const isActive = state.roomId === r.id;
      const rx = toX(mr.x), ry = toY(mr.y);
      const rw = (mr.w / gxMax) * mapW;
      const rh = (mr.h / gyMax) * mapH;

      ctx.save();
      if (!visited) {
        ctx.setLineDash([3, 3]);
        ctx.fillStyle = 'rgba(10, 20, 22, 0.56)';
        ctx.strokeStyle = 'rgba(148, 182, 178, 0.36)';
        ctx.lineWidth = 1.2;
      } else if (isActive) {
        ctx.fillStyle = 'rgba(128, 36, 40, 0.62)';
        ctx.strokeStyle = '#ffd2c8';
        ctx.lineWidth = 2.4;
      } else {
        ctx.fillStyle = 'rgba(20, 48, 52, 0.86)';
        ctx.strokeStyle = 'rgba(182, 232, 218, 0.72)';
        ctx.lineWidth = 1.5;
      }
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      if (visited && r.id === 2 && env.hudFoxEmpty.ready) {
        ctx.drawImage(env.hudFoxEmpty.img, rx + rw - 16, ry + 3, 12, 12);
      }
      if (visited && r.id === 5 && env.itemInkBell.ready) {
        ctx.drawImage(env.itemInkBell.img, rx + 3, ry + 2, 14, 14);
      }
      if (visited && r.id === 6 && env.relicSeal.ready) {
        ctx.drawImage(env.relicSeal.img, rx + rw - 16, ry + 3, 13, 13);
      }

      ctx.font = `600 ${r.id === 3 ? 8.5 : 9.5}px 'Noto Serif Thai', sans-serif`;
      ctx.fillStyle = visited ? '#f4ede0' : 'rgba(176, 198, 192, 0.55)';
      ctx.textBaseline = 'middle';
      ctx.fillText(visited ? (r.id === 3 ? 'ปล่องไผ่' : mr.label) : '?', rx + rw * 0.5, ry + rh * (isActive ? 0.62 : 0.54));
      ctx.restore();
    }

    // Live Fox-Mask Hero Position Marker tucked along upper edge so room label stays 100% readable!
    const activeRm = currentRoom();
    if (activeRm.mapRect && env.hudFoxFull.ready) {
      const mr = activeRm.mapRect;
      const fxNorm = Math.max(0.12, Math.min(0.88, h.x / Math.max(1, activeRm.worldW)));
      const fx = toX(mr.x + mr.w * fxNorm);
      const fy = toY(mr.y) - 2;
      const pulse = 1 + Math.sin(state.elapsed * 6) * 0.12;
      const fSz = 18 * pulse;
      ctx.drawImage(env.hudFoxFull.img, fx - fSz / 2, fy - fSz * 0.55, fSz, fSz);
    }

    ctx.textBaseline = 'alphabetic';
    ctx.font = "500 11px 'Noto Serif Thai', sans-serif";
    ctx.fillStyle = 'rgba(220, 238, 230, 0.78)';
    ctx.fillText('เส้นสีแดง = ประตูล็อก • แตะที่ใดก็ได้เพื่อปิดแผนที่', state.vw / 2, my + mh - 58);
    ctx.restore();
  }

  // Crisp Silksong Hit / Kill Impact Flash
  if (state.impactFlash > 0) {
    const fa = Math.min(1, state.impactFlash / (state.impactFlashKill ? 0.14 : 0.07));
    ctx.fillStyle = state.impactFlashKill
      ? `rgba(245, 225, 220, ${(fa * 0.28).toFixed(3)})`
      : `rgba(255, 250, 242, ${(fa * 0.14).toFixed(3)})`;
    ctx.fillRect(0, 0, state.vw, state.vh);
  }

  // Smooth Silksong Ink-Black Room Transition Fade
  if (state.transition) {
    const tr = state.transition;
    const p = Math.max(0, Math.min(1, tr.timer / tr.dur));
    const fadeA = tr.phase === 'out' ? p : (1 - p);
    ctx.fillStyle = `rgba(8, 7, 7, ${fadeA.toFixed(3)})`;
    ctx.fillRect(0, 0, state.vw, state.vh);
  }
}
