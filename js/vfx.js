// =========================================================
// SUMI-E INK SLASH & PARTICLE VFX SYSTEM
// =========================================================
import { env, state, GROUND_Y, WORLD_H } from './config.js';

export function spawnVfx(type, x, y, opts = {}) {
  state.vfx.push({
    type,
    x,
    y,
    rot: opts.rot || 0,
    scale0: opts.scale0 ?? 0.6,
    scale1: opts.scale1 ?? 1.15,
    life: opts.dur ?? 0.22,
    maxLife: opts.dur ?? 0.22,
    flip: opts.flip ?? 1
  });
}

export function initEmbers() {
  state.embers.length = 0;
  const hBound = state.worldH || WORLD_H;
  for (let i = 0; i < 105; i++) {
    const depth = i < 38 ? 0 : (i < 76 ? 1 : 2);
    const isInk = (i % 7 === 0);
    state.embers.push({
      x: Math.random() * state.worldW,
      y: Math.random() * hBound,
      vx: (depth === 2 ? -14 : -7) + (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * (depth === 2 ? 16 : 10),
      r: (depth === 0 ? 1.1 : depth === 1 ? 1.8 : 2.6) + Math.random() * 1.2,
      a: (depth === 0 ? 0.22 : depth === 1 ? 0.42 : 0.58) + Math.random() * 0.22,
      ph: Math.random() * Math.PI * 2,
      depth,
      isInk
    });
  }
}

export function addShake(mag, dur) {
  state.shakeMag = Math.max(state.shakeMag, mag);
  state.shakeTime = Math.max(state.shakeTime, dur);
}

export function spawnFootDust(x, dir, count, speedMul, y = GROUND_Y - 1) {
  for (let i = 0; i < count; i++) {
    state.dust.push({
      x: x - dir * (4 + Math.random() * 10),
      y,
      vx: -dir * (30 + Math.random() * 60) * speedMul,
      vy: -14 - Math.random() * 34 * speedMul,
      r: 2.0 + Math.random() * 3.2,
      life: 0.24 + Math.random() * 0.18,
      maxLife: 0.42
    });
  }
}

export function spawnBurstDust(x, count, y = GROUND_Y - 1) {
  for (let i = 0; i < count; i++) {
    const s = i % 2 === 0 ? 1 : -1;
    state.dust.push({
      x: x + s * (4 + Math.random() * 10),
      y,
      vx: s * (45 + Math.random() * 75),
      vy: -12 - Math.random() * 26,
      r: 2.2 + Math.random() * 3.4,
      life: 0.26 + Math.random() * 0.16,
      maxLife: 0.42
    });
  }
}

export function spawnInkDroplets(x, y, baseAngle, spread, count, speedMin, speedMax) {
  for (let i = 0; i < count; i++) {
    const ang = baseAngle + (Math.random() - 0.5) * spread;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    const isCrimson = Math.random() < 0.34;
    state.inkDrops.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 18,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 1.8 + Math.random() * 4.4,
      stretch: 1.5 + Math.random() * 2.2,
      crimson: isCrimson,
      life: 0.22 + Math.random() * 0.26,
      maxLife: 0.48
    });
  }
}

export function spawnInkSlash(type) {
  const h = state.hero;
  const f = h.facing;
  const cx = h.x;
  const cy = h.y - 54;

  if (type === 'fwd1' || type === 'fwd2') {
    // Real 24fps hand-drawn arc is baked into atkFwd — add only crisp ink droplets!
    const emitAng = f === 1 ? (type === 'fwd1' ? 0.25 : -0.25) : (type === 'fwd1' ? Math.PI - 0.25 : Math.PI + 0.25);
    spawnInkDroplets(cx + f * 64, cy - 10, emitAng, 0.95, 12, 110, 270);
  } else if (type === 'up') {
    // Real 360° Sumi-e calligraphy arc is baked into atkUp — add only crisp ink droplets!
    spawnInkDroplets(cx, cy - 78, -Math.PI / 2, 1.15, 12, 110, 270);
  } else if (type === 'dive') {
    state.slashes.push({
      type: 'dive',
      x: cx + f * 24,
      y: cy + 20,
      facing: f,
      radius: 98,
      life: 0.42,
      maxLife: 0.42
    });
    const diveAng = f === 1 ? Math.PI * 0.25 : Math.PI * 0.75;
    spawnInkDroplets(cx + f * 26, cy + 26, diveAng + Math.PI, 0.55, 8, 80, 200);
  }
}

export function spawnPropDebris(pr, dir) {
  const isJar = pr.type === 'jar';
  const count = isJar ? 9 : 8;
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9 + dir * 0.35;
    const spd = 130 + Math.random() * 240;
    state.debris.push({
      x: pr.x + (Math.random() - 0.5) * pr.w * 0.7,
      y: pr.y - pr.h * (0.25 + Math.random() * 0.6),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 60,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 14,
      size: isJar ? (14 + Math.random() * 12) : (16 + Math.random() * 14),
      kind: isJar ? 'ceramic' : 'wood',
      floorY: pr.y,
      life: 0.75 + Math.random() * 0.55,
      maxLife: 1.3
    });
  }
  if (isJar) {
    spawnVfx('inkSplash', pr.x, pr.y, { scale0: 0.42, scale1: 0.96, dur: 0.34, flip: dir || 1 });
    spawnInkDroplets(pr.x, pr.y - pr.h * 0.5, -Math.PI / 2, 2.2, 14, 90, 260);
  } else {
    spawnBurstDust(pr.x, 8, pr.y - 1);
  }
  // Drop collectible Spirit Shards (2-4 shards that bounce and swoop into the fox!)
  const shardCount = (pr.type === 'crate' || pr.type === 'barrel') ? 3 : 2;
  for (let k = 0; k < shardCount; k++) {
    const sAng = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.3;
    const sSpd = 120 + Math.random() * 140;
    state.shards.push({
      x: pr.x + (Math.random() - 0.5) * 18,
      y: pr.y - pr.h * 0.55,
      vx: Math.cos(sAng) * sSpd,
      vy: Math.sin(sAng) * sSpd - 90,
      rot: (Math.random() - 0.5) * 0.6,
      floorY: pr.y,
      age: 0,
      delay: 0.28 + k * 0.07
    });
  }
}

export function drawSumiSlash(ctx, sl) {
  const p = 1 - (sl.life / sl.maxLife); // 0 -> 1
  const alpha = p < 0.14 ? (p / 0.14) : Math.pow(1 - (p - 0.14) / 0.86, 1.1);

  ctx.save();
  ctx.translate(sl.x, sl.y);

  if (sl.type === 'dive') {
    if (env.fxDiveLance.ready) {
      // fx_dive_lance.webp is baked at ~28.6°; rotate +0.29 rad -> ~45-47° matching hero dive trajectory!
      ctx.scale(sl.facing, 1);
      ctx.rotate(0.29);
      ctx.globalAlpha = Math.max(0, alpha * 0.92);
      const sc = 0.82 + 0.18 * Math.min(1, p * 3.0);
      const dw = 186 * sc, dh = 102 * sc;
      ctx.drawImage(env.fxDiveLance.img, -dw * 0.34, -dh * 0.44, dw, dh);
    }
    ctx.restore();
    return;
  }

  // Generated Sumi-e Dry-Brush Ink Slash Sprite (replaces code-drawn crescent!)
  if (env.fxSlashArc.ready) {
    const sc = 0.78 + 0.34 * Math.min(1, p * 2.2);
    const dw = 196 * sc, dh = 118 * sc;
    ctx.globalAlpha = Math.max(0, alpha * 0.96);
    if (sl.type === 'up') {
      ctx.scale(sl.facing, 1);
      ctx.rotate(-Math.PI * 0.62 + p * 0.32);
      ctx.drawImage(env.fxSlashArc.img, -dw * 0.45, -dh * 0.52, dw, dh);
    } else {
      ctx.scale(sl.facing, sl.type === 'fwd2' ? -1 : 1);
      ctx.rotate(-0.22 + p * 0.34);
      ctx.drawImage(env.fxSlashArc.img, -dw * 0.22, -dh * 0.52, dw, dh);
    }
  }

  ctx.restore();
}
