// =========================================================
// PLAYER ACTIONS, COMBAT & FIXED-TIMESTEP SIMULATION
// =========================================================
import {
  state, sheets,
  VIEW_W, WORLD_H, ARENA_LEFT, GROUND_Y, WATER_Y,
  MAX_RUN, GROUND_ACCEL, GROUND_DECEL, AIR_ACCEL, AIR_DECEL,
  GRAV_RISE, GRAV_APEX, GRAV_FALL, JUMP_VEL, moveToward
} from './config.js';
import {
  unlockAudio, playShardChime, playFootstep, playGrassCutSfx,
  playInkDripSfx, playPogoSfx, playSkidSfx, playJumpSfx,
  playLandSfx, playBumpSfx, playInkSlashSfx, playBreakSfx, playDashSfx,
  playFoxVoice, playWorldClankSfx, playShardBounceSfx
} from './audio.js';
import {
  spawnVfx, addShake, spawnFootDust, spawnBurstDust,
  spawnInkDroplets, spawnInkSlash, spawnPropDebris
} from './vfx.js';
import {
  currentRoom, switchRoom, startRoomTransition,
  isInInkPuddle, isInWaterPool, getSurfaceMaterial, findSurfaceBelow, hasSupportAt,
  getGroundYAt, isOnSolidGround
} from './rooms.js';
import { updateEnemiesAndProgression, saveProgress, showBanner } from './enemies.js';

export function triggerHeal() {
  const h = state.hero;
  if (h.healTimer > 0 || h.hurtTimer > 0 || h.deathTimer > 0 || h.dashTimer > 0 || h.ledgeMantleTimer > 0) return;
  if (h.ink < 30 || h.hp >= h.maxHp) return;
  h.healDuration = 1.37;
  h.healTimer = h.healDuration;
  h.healPending = true;
  h.vx = 0;
  h.vy = 0;
  h.diveActive = false;
  h.attackTimer = 0;
  h.flipTimer = 0; h.flipUsedThisFall = false;
  playFoxVoice('heal');
  spawnVfx('pogoRing', h.x, h.y - 52, { scale0: 1.15, scale1: 0.35, dur: 0.55 });
}

export function triggerHurt(knockDir = -1) {
  const h = state.hero;
  if (h.hurtTimer > 0 || h.deathTimer > 0) return;
  h.healTimer = 0;
  h.healPending = false;
  h.diveActive = false;
  h.dashTimer = 0;
  h.ledgeMantleTimer = 0;
  h.attackTimer = 0;
  h.flipTimer = 0; h.flipUsedThisFall = false;
  h.hp = Math.max(0, h.hp - 1);
  playBumpSfx();
  state.hitstopTimer = 0.055;
  addShake(6.5, 0.14);
  if (h.hp <= 0) {
    h.deathOnGround = h.onGround;
    h.deathDuration = h.onGround ? 1.06 : 1.04;
    h.deathTimer = h.deathDuration;
    h.vx = 0;
    h.vy = 0;
    playFoxVoice('death');
  } else {
    h.hurtDuration = 0.335;
    h.hurtTimer = h.hurtDuration;
    h.vx = knockDir * 290;
    h.vy = -210;
    h.onGround = false;
    playFoxVoice('hurt');
  }
}

export function triggerAttack() {
  const h = state.hero;
  const aim = getAimInput();

  // Update facing if player pushes left/right while attacking (and resolve in-progress turn cleanly)
  if (aim.dirX !== 0 && !h.diveActive) {
    h.facing = aim.dirX;
    h.targetFacing = aim.dirX;
  } else if (h.anim === 'turn' || h.anim === 'skid') {
    h.facing = h.targetFacing;
  }
  if (h.onGround && (h.anim === 'turn' || h.anim === 'skid' || h.anim === 'stop' || h.anim === 'bump')) {
    h.anim = Math.abs(h.vx) > 40 ? 'run' : 'idle';
    h.frame = 0;
    h.frameTimer = 0;
  }
  h.attackHitIds.clear();
  for (const g of state.grass) {
    const dist = Math.abs(g.x - (h.x + h.facing * 52));
    if (dist < 110 && Math.abs(h.y - g.y) < 95) {
      g.angVel += h.facing * (1 - dist / 110) * 14;
    }
  }

  // Hero V2 Weaponless Living Ink Cloak Slashes:
  // - Airborne + Aim Down => slash_down (head_top_center anchor, classic Silksong pogo crescent!)
  // - Aim Up              => slash_up
  // - Running on Ground   => slash_forward_run (keeps full fluid stride momentum!)
  // - Standing / Airborne => slash_forward (wide ink-cloak sweep)
  let type = 'fwd1';
  if (!h.onGround && aim.dirY > 0) {
    type = 'down';
  } else if (aim.dirY < 0) {
    type = 'up';
  } else if (h.onGround && Math.abs(h.vx) > 130) {
    type = 'fwdRun';
  } else {
    type = h.comboStep === 0 ? 'fwd1' : 'fwd2';
    h.comboStep = 1 - h.comboStep;
    h.comboResetTimer = 0.50;
  }

  h.attackType = type;
  h.attackBuffer = 0;
  h.flipTimer = 0;

  if (type === 'down') {
    h.attackDuration = 0.36;
    h.attackTimer = 0.36;
    h.attackCooldown = 0.25;
    addShake(3.0, 0.08);
    spawnInkDroplets(h.x, h.y - 12, Math.PI / 2, 1.4, 5, 60, 150);
  } else if (type === 'up') {
    h.attackDuration = 0.27;
    h.attackTimer = 0.27;
    h.attackCooldown = 0.24;
    addShake(2.6, 0.07);
    spawnInkDroplets(h.x + h.facing * 12, h.y - 98, -Math.PI / 2, 1.3, 4, 65, 160);
  } else if (type === 'fwdRun') {
    h.attackDuration = 0.36;
    h.attackTimer = 0.36;
    h.attackCooldown = 0.25;
    addShake(2.2, 0.06);
    spawnInkDroplets(h.x + h.facing * 38, h.y - 54, h.facing === 1 ? 0 : Math.PI, 0.7, 4, 70, 175);
  } else {
    h.attackDuration = 0.27;
    h.attackTimer = 0.27;
    h.attackCooldown = 0.24;
    // Crisp, controlled forward micro-step on standing ground slashes
    if (h.onGround) {
      const targetLunge = Math.min(MAX_RUN * 0.62, Math.max(Math.abs(h.vx) * 0.75, 125));
      h.vx = h.facing * targetLunge;
    }
    addShake(2.6, 0.07);
    spawnInkDroplets(h.x + h.facing * 44, h.y - 54, h.facing === 1 ? 0 : Math.PI, 0.8, 5, 80, 190);
  }

  playInkSlashSfx(type === 'down' ? 'dive' : (type === 'fwdRun' ? 'fwd1' : type));
  playFoxVoice(type === 'up' ? 'up' : (type === 'down' ? 'dive' : (type === 'fwd2' ? 'atk2' : 'atk1')));
}

export function startTurn(newDir) {
  const h = state.hero;
  h.anim = 'turn';
  h.targetFacing = newDir;
  h.frame = 0;
  h.frameTimer = 0;
}

export function startSkid(reverse, newDir) {
  const h = state.hero;
  h.anim = reverse ? 'skid' : 'stop';
  h.targetFacing = newDir;
  h.frame = 0;
  h.frameTimer = 0;
  spawnFootDust(h.x + h.facing * 12, -h.facing, reverse ? 7 : 4, reverse ? 1.25 : 0.8, h.y - 1);
  if (reverse) playSkidSfx();
}

export function startWallBump(wallDir) {
  const h = state.hero;
  h.anim = 'bump';
  h.facing = wallDir;
  h.targetFacing = wallDir;
  h.vx = -wallDir * 145;
  h.frame = 0;
  h.frameTimer = 0;
  h.recentRunTimer = 0;
  spawnFootDust(h.x + wallDir * 14, -wallDir, 9, 1.35, h.y - 1);
  addShake(3.0, 0.09);
  playBumpSfx();
}

export function triggerJump() {
  const h = state.hero;
  const aim = getAimInput();
  if (h.onGround && aim.dirY === 1 && !isOnSolidGround(h.x, h.y)) {
    h.dropThroughTimer = 0.16;
    h.onGround = false;
    h.y += 6;
    h.vy = 95;
    h.coyoteTimer = 0;
    h.jumpBuffer = 0;
    h.jumpTakeoffTimer = 0;
    h.anim = 'jump';
    h.jumpPhase = 'fall';
    h.frame = 4;
    h.frameTimer = 0;
    return;
  }
  h.vy = JUMP_VEL;
  h.onGround = false;
  h.airPeakY = h.y;
  h.flipTimer = 0;
  h.flipUsedThisFall = false;
  h.jumpTakeoffTimer = 0.048;
  h.squashX = 0.92;
  h.squashY = 1.09;
  h.diveActive = false;
  h.coyoteTimer = 0;
  h.jumpBuffer = 0;
  h.anim = 'jump';
  h.jumpPhase = 'rise';
  h.fallDir = 1;
  h.frame = 0;
  h.frameTimer = 0;
  spawnBurstDust(h.x, 6, h.y - 1);
  playJumpSfx();
  playFoxVoice('jump');
}

export function requestJumpPress() {
  unlockAudio();
  state.hero.jumpBuffer = 0.12;
  state.hero.jumpHeld = true;
}

export function requestJumpRelease() {
  state.hero.jumpHeld = false;
  if (!state.hero.onGround && !state.hero.diveActive && state.hero.vy < -220) {
    state.hero.vy *= 0.52;
  }
}

export function requestAttackPress() {
  unlockAudio();
  state.hero.attackBuffer = 0.12;
}

export function requestDashPress() {
  unlockAudio();
  state.hero.dashBuffer = 0.12;
}

export function triggerDash(dirX) {
  const h = state.hero;
  const d = dirX !== 0 ? dirX : h.facing;
  h.facing = d;
  h.targetFacing = d;
  h.dashDir = d;
  h.dashIsGround = h.onGround;
  h.dashDuration = 0.28;
  h.dashTimer = h.dashDuration;
  h.dashTrailTimer = 0;
  h.dashCooldown = 0.30;
  h.dashBuffer = 0;
  h.ledgeMantleTimer = 0;
  h.flipTimer = 0;
  h.diveActive = false;
  h.attackTimer = 0;
  h.attackType = null;
  h.vy = 0;
  h.vx = d * 800;
  if (!h.onGround) h.airDashUsed = true;
  else spawnFootDust(h.x - d * 10, d, 8, 1.45, h.y - 1);
  spawnInkDroplets(h.x - d * 18, h.y - 46, d === 1 ? Math.PI : 0, 0.5, 10, 120, 290);
  addShake(3.0, 0.07);
  playDashSfx();
  playFoxVoice('dash');
}

export function getAimInput() {
  let dx = 0;
  let dy = 0;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) dx -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) dx += 1;
  if (state.keys['KeyW'] || state.keys['ArrowUp']) dy -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) dy += 1;

  if (state.stick.active) {
    const sx = state.stick.dx;
    const sy = state.stick.dy;
    if (Math.abs(sx) > 0.20) dx = sx > 0 ? 1 : -1;
    // Require clear vertical intent so angled horizontal running never accidentally dive-slashes
    if (sy < -0.50 && Math.abs(sy) > Math.abs(sx) * 0.72) dy = -1;
    else if (sy > 0.50 && Math.abs(sy) > Math.abs(sx) * 0.72) dy = 1;
  }
  return { dirX: dx, dirY: dy };
}

export function checkPropHits() {
  const h = state.hero;
  const attacking = (h.attackTimer > 0 && h.attackDuration > 0) || h.diveActive || h.diveSlamTimer > 0;
  if (!attacking) return;
  if (!h.diveActive && h.diveSlamTimer <= 0) {
    const ap = 1 - (h.attackTimer / h.attackDuration);
    if (ap < 0.14 || ap > 0.72) return;
  }
  let hx0, hx1, hy0, hy1;
  if (h.attackType === 'up') {
    hx0 = h.x - 84; hx1 = h.x + 84;
    hy0 = h.y - 168; hy1 = h.y - 12;
  } else if (h.attackType === 'down' || h.diveActive || h.diveSlamTimer > 0) {
    hx0 = h.x - 76; hx1 = h.x + 76;
    hy0 = h.y - 44; hy1 = h.y + 42;
  } else {
    const reach = h.attackType === 'fwdRun' ? 106 : 126;
    hx0 = h.facing === 1 ? h.x - 14 : h.x - reach;
    hx1 = h.facing === 1 ? h.x + reach : h.x + 14;
    hy0 = h.y - 114; hy1 = h.y + 4;
  }
  for (const pr of state.props) {
    if (pr.broken || h.attackHitIds.has(pr.id)) continue;
    const px0 = pr.x - pr.w * 0.52, px1 = pr.x + pr.w * 0.52;
    const py0 = pr.y - pr.h, py1 = pr.y;
    if (hx1 >= px0 && hx0 <= px1 && hy1 >= py0 && hy0 <= py1) {
      h.attackHitIds.add(pr.id);
      pr.hp -= 1;
      pr.hitTimer = 0.12;
      pr.shake = h.facing * 7;
      state.hitstopTimer = 0.038;
      addShake(pr.hp <= 0 ? 5.2 : 3.0, 0.095);
      playBreakSfx(pr.type, pr.hp <= 0);
      spawnVfx('hitStar', pr.x + (Math.random() - 0.5) * 10, pr.y - pr.h * 0.52, {
        rot: (Math.random() - 0.5) * 0.7,
        scale0: 0.52,
        scale1: pr.hp <= 0 ? 1.05 : 0.82,
        dur: 0.20
      });
      if (h.onGround) h.vx -= h.facing * 85;
      // Silksong-style Pogo Bounce when hitting a prop mid-air with down-slash!
      if (!h.onGround && (h.diveActive || h.attackType === 'dive' || h.attackType === 'down')) {
        h.diveActive = false;
        h.diveSlamTimer = 0;
        h.vy = -610;
        h.airDashUsed = false;
        h.doubleJumpUsed = false;
        h.airPeakY = h.y;
        h.flipTimer = 0;
        h.flipUsedThisFall = false;
        h.anim = 'jump';
        h.jumpPhase = 'rise';
        h.frame = 0;
        h.frameTimer = 0;
        h.squashX = 0.88;
        h.squashY = 1.14;
        state.slashes = state.slashes.filter(sl => sl.type !== 'dive');
        playPogoSfx();
        spawnVfx('pogoRing', pr.x, pr.y - pr.h * 0.58, { scale0: 0.42, scale1: 1.12, dur: 0.28 });
      }
      const gain = pr.hp <= 0 ? (pr.type === 'jar' ? 22 : 16) : 6;
      h.ink = Math.min(100, h.ink + gain);
      h.inkPulse = 1.0;
      for (let k = 0; k < (pr.hp <= 0 ? 4 : 2); k++) {
        state.inkOrbs.push({
          x: pr.x + (Math.random() - 0.5) * 24,
          y: pr.y - pr.h * 0.55,
          vx: (Math.random() - 0.5) * 140,
          vy: -90 - Math.random() * 110,
          t: 0,
          dur: 0.55 + Math.random() * 0.25
        });
      }
      if (pr.hp <= 0) {
        pr.broken = true;
        spawnPropDebris(pr, h.facing);
      } else {
        spawnBurstDust(pr.x, 5, pr.y - 1);
      }
    }
  }
  // Slashable grass blades -> slice cleanly & scatter fluttering reed bits!
  for (const g of state.grass) {
    if (g.cut) continue;
    if (g.x >= hx0 && g.x <= hx1 && g.y >= hy0 && g.y - g.h <= hy1) {
      g.cut = true;
      h.ink = Math.min(100, h.ink + 3);
      h.inkPulse = 0.5;
      playGrassCutSfx();
      for (let k = 0; k < 6; k++) {
        state.leafBits.push({
          x: g.x + (Math.random() - 0.5) * 14,
          y: g.y - 6 - Math.random() * g.h * 0.7,
          vx: h.facing * (70 + Math.random() * 140) + (Math.random() - 0.5) * 60,
          vy: -90 - Math.random() * 130,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          len: 9 + Math.random() * 7,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1
        });
      }
    }
  }
  // Tactile non-destructible world architecture (pillars, beams, shrines, lantern posts)
  const rmW = currentRoom();
  if (rmW.worldTargets) {
    for (const wt of rmW.worldTargets) {
      if (h.attackHitIds.has(wt.id)) continue;
      const wx0 = wt.x - wt.w * 0.5, wx1 = wt.x + wt.w * 0.5;
      const wy0 = wt.y - wt.h, wy1 = wt.y;
      if (hx1 >= wx0 && hx0 <= wx1 && hy1 >= wy0 && hy0 <= wy1) {
        h.attackHitIds.add(wt.id);
        const hitX = Math.max(wx0, Math.min(wx1, h.x + h.facing * 42));
        const hitY = Math.max(wy0 + 20, Math.min(wy1 - 18, h.y - 54));
        playWorldClankSfx(wt.mat || 'wood');
        addShake(2.2, 0.06);
        spawnVfx('hitStar', hitX, hitY, {
          rot: (Math.random() - 0.5) * 0.9,
          scale0: 0.30,
          scale1: 0.68,
          dur: 0.15
        });
        spawnBurstDust(hitX, 4, hitY + 8);
        if (h.onGround) h.vx -= h.facing * 55;
        // Swing any nearby hanging lanterns/talismans!
        for (const tl of state.talismans) {
          if (Math.abs(tl.x - wt.x) < 120) tl.angVel += h.facing * 4.5;
        }
      }
    }
  }
}

export function update(dt) {
  if (state.dialogue || state.shopOpen || state.mapOpen) {
    state.elapsed += dt;
    return;
  }
  if (state.transition) {
    const tr = state.transition;
    tr.timer += dt;
    state.elapsed += dt;
    const pDir = (tr.portalSpec && typeof tr.portalSpec === 'object') ? tr.portalSpec.dir : tr.portalSpec;
    const isVert = pDir === 'up' || pDir === 'down' || pDir === 'wellTop' || pDir === 'wellBottom';
    if (tr.phase === 'out') {
      if (isVert) {
        const dySign = (pDir === 'up' || pDir === 'wellBottom') ? -1 : 1;
        state.hero.y += dySign * 140 * dt;
      } else {
        state.hero.x += state.hero.facing * 140 * dt;
      }
      if (tr.timer >= tr.dur) {
        switchRoom(tr.targetRoom, tr.portalSpec);
        tr.phase = 'in';
        tr.timer = 0;
        tr.dur = 0.24;
      }
      return;
    } else {
      if (isVert) {
        const dySign = (pDir === 'up' || pDir === 'wellBottom') ? -1 : 1;
        state.hero.y += dySign * 95 * dt;
      } else {
        state.hero.x += state.hero.facing * 155 * dt;
      }
      if (tr.timer >= tr.dur) {
        state.transition = null;
      }
      return;
    }
  }
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.impactFlash > 0) state.impactFlash = Math.max(0, state.impactFlash - dt);
    return;
  }
  if (state.impactFlash > 0) {
    state.impactFlash = Math.max(0, state.impactFlash - dt);
  }
  if (state.portalCooldown > 0) {
    state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  }
  if (state.hero.dropThroughTimer > 0) {
    state.hero.dropThroughTimer = Math.max(0, state.hero.dropThroughTimer - dt);
  }
  state.elapsed += dt;
  const h = state.hero;

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.shakeTime === 0) state.shakeMag = 0;
  }

  // Ambient embers
  const wHBound = state.worldH || WORLD_H;
  for (const em of state.embers) {
    em.x += (em.vx + Math.sin(state.elapsed * 2 + em.ph) * 12) * dt;
    em.y += em.vy * dt;
    if (em.y < -10) { em.y = wHBound + 10; em.x = Math.random() * state.worldW; }
    if (em.x < -10) em.x = state.worldW + 10;
    if (em.x > state.worldW + 10) em.x = -10;
  }

  // Dust particles
  for (let i = state.dust.length - 1; i >= 0; i--) {
    const d = state.dust[i];
    d.life -= dt;
    if (d.life <= 0) { state.dust.splice(i, 1); continue; }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= Math.pow(0.004, dt);
  }

  // Ink droplets
  for (let i = state.inkDrops.length - 1; i >= 0; i--) {
    const p = state.inkDrops[i];
    p.life -= dt;
    if (p.life <= 0) { state.inkDrops.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.08, dt);
    p.vy = p.vy * Math.pow(0.18, dt) + 210 * dt;
  }

  // Active ink slash arcs
  for (let i = state.slashes.length - 1; i >= 0; i--) {
    const sl = state.slashes[i];
    sl.life -= dt;
    if (sl.type === 'dive') {
      sl.x = h.x + h.facing * 24;
      sl.y = h.y - 34;
    }
    if (sl.life <= 0) state.slashes.splice(i, 1);
  }

  // Dive afterimages
  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    const af = state.afterimages[i];
    af.life -= dt;
    if (af.life <= 0) state.afterimages.splice(i, 1);
  }

  // Smoothly relax squash & stretch back toward (1, 1) at 60/120Hz
  const sqK = 1 - Math.exp(-18 * dt);
  h.squashX += (1 - h.squashX) * sqK;
  h.squashY += (1 - h.squashY) * sqK;

  // Timers
  if (h.onGround) {
    h.coyoteTimer = 0.11;
    h.doubleJumpUsed = false;
  } else {
    h.coyoteTimer = Math.max(0, h.coyoteTimer - dt);
  }
  if (h.jumpBuffer > 0) h.jumpBuffer = Math.max(0, h.jumpBuffer - dt);
  if (h.jumpTakeoffTimer > 0) h.jumpTakeoffTimer = Math.max(0, h.jumpTakeoffTimer - dt);
  if (h.wallJumpPushTimer > 0) h.wallJumpPushTimer = Math.max(0, h.wallJumpPushTimer - dt);
  if (h.recentRunTimer > 0) h.recentRunTimer = Math.max(0, h.recentRunTimer - dt);
  if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
  if (h.diveSlamTimer > 0) h.diveSlamTimer = Math.max(0, h.diveSlamTimer - dt);
  if (h.attackCooldown > 0) h.attackCooldown = Math.max(0, h.attackCooldown - dt);
  if (h.attackBuffer > 0) h.attackBuffer = Math.max(0, h.attackBuffer - dt);
  if (h.dashCooldown > 0) h.dashCooldown = Math.max(0, h.dashCooldown - dt);
  if (h.dashBuffer > 0) h.dashBuffer = Math.max(0, h.dashBuffer - dt);
  if (h.wallJumpLockTimer > 0) h.wallJumpLockTimer = Math.max(0, h.wallJumpLockTimer - dt);
  if (h.comboResetTimer > 0) {
    h.comboResetTimer = Math.max(0, h.comboResetTimer - dt);
    if (h.comboResetTimer === 0) h.comboStep = 0;
  }

  if (h.deathTimer > 0) {
    h.deathTimer = Math.max(0, h.deathTimer - dt);
    h.jumpBuffer = 0;
    h.dashBuffer = 0;
    h.attackBuffer = 0;
    h.vx *= Math.pow(0.02, dt);
    h.vy = 0;
    if (h.deathTimer === 0) {
      h.hp = h.maxHp;
      h.ink = 45;
      if (state.benchRoomId !== undefined && state.benchRoomId !== state.roomId) {
        switchRoom(state.benchRoomId, { targetX: state.benchX, targetY: state.benchY, enterFacing: 1, dir: 'left' });
        h.vx = 0;
        h.onGround = true;
        h.anim = 'idle';
      } else {
        h.x = state.benchRoomId === state.roomId ? (state.benchX || h.safeX) : h.safeX;
        h.y = state.benchRoomId === state.roomId ? (state.benchY || h.safeY) : h.safeY;
        h.onGround = true;
        h.anim = 'idle';
        h.frame = 0;
      }
      state.respawnFlash = 0.55;
      showBanner('ฟื้นคืนสติที่แท่นพักจิ้งจอก', '', 1.9);
    }
    return;
  }
  if (h.healTimer > 0) {
    h.healTimer = Math.max(0, h.healTimer - dt);
    h.jumpBuffer = 0;
    h.dashBuffer = 0;
    h.attackBuffer = 0;
    h.vx = 0;
    h.vy = 0;
    if (h.healTimer > 0.34 && Math.random() < 0.35) {
      const ang = Math.random() * Math.PI * 2;
      spawnInkDroplets(h.x + Math.cos(ang) * 44, h.y - 54 + Math.sin(ang) * 32, ang + Math.PI, 0.35, 1, 50, 95);
    }
    // Trigger +1 HP & Bind Burst right on F4 bind_peak_flash (~340ms remaining) for crisp Silksong feedback!
    if (h.healPending && h.healTimer <= 0.34) {
      if (h.ink >= 30 && h.hp < h.maxHp) {
        h.ink = Math.max(0, h.ink - 30);
        h.inkPulse = 1.0;
        h.hp = Math.min(h.maxHp, h.hp + 1);
        playShardChime(5);
        spawnVfx('pogoRing', h.x, h.y - 54, { scale0: 0.35, scale1: 1.38, dur: 0.40 });
        addShake(3.2, 0.08);
      }
      h.healPending = false;
    }
    if (h.healTimer === 0) {
      h.anim = h.onGround ? 'idle' : 'jump';
      h.frame = 0;
      h.idleElapsed = 0;
    }
    return;
  }
  if (h.hurtTimer > 0) {
    h.hurtTimer = Math.max(0, h.hurtTimer - dt);
    h.jumpBuffer = 0;
    h.dashBuffer = 0;
    h.attackBuffer = 0;
    h.vx *= Math.pow(0.08, dt);
    if (!h.onGround) {
      const prevY = h.y;
      h.vy = Math.min(900, h.vy + 1400 * dt);
      h.y += h.vy * dt;
      const landY = h.vy >= 0 ? findSurfaceBelow(h.x, prevY, h.y) : null;
      if (landY !== null) {
        h.y = landY;
        h.vy = 0;
        h.onGround = true;
      }
    }
    const rmHurt = currentRoom();
    const maxHurtX = rmHurt.sealedGate ? Math.min(state.arenaRight, rmHurt.sealedGate.x - 42) : state.arenaRight;
    h.x = Math.max(ARENA_LEFT, Math.min(maxHurtX, h.x + h.vx * dt));
    return;
  }

  // Silksong Ledge Mantle state (anchored strictly to exact ledge_corner!)
  if (h.ledgeMantleTimer > 0) {
    h.ledgeMantleTimer = Math.max(0, h.ledgeMantleTimer - dt);
    h.vx = 0;
    h.vy = 0;
    h.wallSlideDir = 0;
    // Allow snappy jump-cancel out of ledge mantle at any moment
    if (h.jumpBuffer > 0) {
      h.ledgeMantleTimer = 0;
      h.x = h.ledgeCornerX + h.ledgeDir * 14;
      h.y = h.ledgeCornerY;
      triggerJump();
      return;
    }
    if (h.ledgeMantleTimer === 0) {
      h.x = h.ledgeCornerX + h.ledgeDir * 28;
      h.y = h.ledgeCornerY;
      h.onGround = true;
      h.doubleJumpUsed = false;
      h.airDashUsed = false;
      h.anim = 'idle';
      h.frame = 0;
      h.idleElapsed = 0;
      h.safeX = h.x;
      h.safeY = h.y;
      spawnFootDust(h.x, h.ledgeDir, 4, 0.8, h.y - 1);
    }
    return;
  }

  const aim = getAimInput();
  const dir = aim.dirX;
  const curRmEarly = currentRoom();
  const maxRightEarly = curRmEarly.sealedGate ? Math.min(state.arenaRight, curRmEarly.sealedGate.x - 42) : state.arenaRight;

  // Detect Wall-Slide BEFORE jump buffer & airborne gravity so there is zero 1-frame lag!
  const isNearLeftPortal = (state.portals || []).some(p => p.dir === 'left' && h.y > p.y0 && h.y - 80 < p.y1);
  const isNearRightPortal = (state.portals || []).some(p => p.dir === 'right' && h.y > p.y0 && h.y - 80 < p.y1);
  h.wallSlideDir = 0;
  if (!h.onGround && !h.diveActive && h.dashTimer <= 0 && h.wallJumpLockTimer <= 0 && h.attackTimer <= 0) {
    let slideDir = 0;
    if (!isNearLeftPortal && h.x <= ARENA_LEFT + 6 && aim.dirX === -1 && h.vy > -40) {
      slideDir = -1;
    } else if (!isNearRightPortal && h.x >= maxRightEarly - 6 && aim.dirX === 1 && h.vy > -40) {
      slideDir = 1;
    } else if (state.solidBlocks && state.solidBlocks.length > 0 && h.vy > -40) {
      const HW = 18;
      for (const sb of state.solidBlocks) {
        if (h.y > sb.y0 + 18 && h.y - 96 < sb.y1) {
          if (aim.dirX === 1 && Math.abs(h.x - (sb.x0 - HW)) <= 10) { slideDir = 1; break; }
          if (aim.dirX === -1 && Math.abs(h.x - (sb.x1 + HW)) <= 10) { slideDir = -1; break; }
        }
      }
    }
    if (slideDir !== 0) {
      h.wallSlideDir = slideDir;
      h.wallClingElapsed = (h.wallClingElapsed || 0) + dt;
      h.facing = slideDir;
      h.vy = Math.min(h.vy, 145);
      h.airDashUsed = false;
      h.doubleJumpUsed = false;
      h.airPeakY = h.y;
      h.flipTimer = 0;
      h.flipUsedThisFall = false;
      if (Math.random() < 0.25) spawnFootDust(h.x + slideDir * 14, slideDir, 1, 0.5, h.y - 42);
    } else {
      h.wallClingElapsed = 0;
    }
  } else {
    h.wallClingElapsed = 0;
  }

  // Execute buffered Jump (Ground / Coyote / Wall-Jump / Mid-Air Somersault Double Jump!)
  if (h.jumpBuffer > 0) {
    if (h.coyoteTimer > 0 || h.wallSlideDir !== 0) {
      const fromWall = h.wallSlideDir !== 0;
      if (fromWall) {
        h.vx = -h.wallSlideDir * 420;
        h.facing = -h.wallSlideDir;
        h.targetFacing = h.facing;
        h.wallSlideDir = 0;
        h.wallClingElapsed = 0;
        h.wallJumpLockTimer = 0.11;
        h.wallJumpPushTimer = 0.085;
        spawnBurstDust(h.x, 7, h.y - 36);
      }
      triggerJump();
      if (fromWall) {
        h.jumpTakeoffTimer = 0;
      }
    } else if (!h.onGround && !h.doubleJumpUsed && h.dashTimer <= 0) {
      // Mid-air Double Jump Somersault (body_center anchor!)
      h.doubleJumpUsed = true;
      h.vy = JUMP_VEL * 0.92;
      if (dir !== 0) {
        h.facing = dir;
        h.targetFacing = dir;
      }
      h.flipDuration = 0.365;
      h.flipTimer = h.flipDuration;
      h.flipUsedThisFall = true;
      h.attackTimer = 0;
      h.diveActive = false;
      h.jumpBuffer = 0;
      h.jumpTakeoffTimer = 0;
      h.airPeakY = h.y;
      h.anim = 'jump';
      h.jumpPhase = 'rise';
      spawnBurstDust(h.x, 7, h.y - 12);
      spawnInkDroplets(h.x, h.y - 42, Math.PI / 2, 1.8, 7, 50, 140);
      playJumpSfx();
      playFoxVoice('jump');
    }
  }

  // Execute buffered Dash (Ground anytime off cooldown; Air once per jump!)
  if (h.dashBuffer > 0 && h.dashCooldown <= 0 && h.dashTimer <= 0 && (h.onGround || !h.airDashUsed)) {
    triggerDash(aim.dirX);
  }

  // Execute buffered Attack
  if (h.attackBuffer > 0 && h.attackCooldown <= 0 && !h.diveActive && h.dashTimer <= 0) {
    triggerAttack();
  }

  if (h.dashTimer > 0) {
    h.dashTimer = Math.max(0, h.dashTimer - dt);
    const dp = 1 - (h.dashTimer / h.dashDuration);
    if (h.dashIsGround && !hasSupportAt(h.x, h.y)) {
      // Dashed off a platform edge -> transition cleanly to airborne dash
      h.onGround = false;
      h.dashIsGround = false;
    }
    if (h.dashIsGround) {
      // Instant burst speed from frame 1 (zero stumble!), smooth ease-out on tail
      const easeOut = dp < 0.72 ? 800 : 800 * (1 - ((dp - 0.72) / 0.28) * 0.52);
      h.vx = h.dashDir * easeOut;
    } else {
      h.vx = h.dashDir * (dp < 0.72 ? 780 : 400);
    }
    h.vy = 0; // Zero gravity during horizontal air dash!
    h.dashTrailTimer = (h.dashTrailTimer || 0) - dt;
    if (h.dashTrailTimer <= 0 && dp > 0.10 && dp < 0.78) {
      h.dashTrailTimer = 0.036;
      state.afterimages.push({
        x: h.x, y: h.y, facing: h.dashDir,
        animKey: 'dash', frame: dp < 0.45 ? 1 : 2,
        life: 0.13, maxLife: 0.13
      });
    }
    if (Math.random() < 0.45) {
      spawnInkDroplets(h.x - h.dashDir * 24, h.y - 44, h.dashDir === 1 ? Math.PI : 0, 0.35, 1, 70, 180);
    }
    if (h.dashTimer === 0) {
      const carry = (dir === h.dashDir) ? MAX_RUN : 180;
      h.vx = h.dashDir * carry;
      if (!h.onGround) { h.anim = 'jump'; h.jumpPhase = 'fall'; h.frame = 4; }
      else { h.anim = dir === h.facing ? 'run' : 'idle'; h.frame = 0; h.idleElapsed = 0; }
    }
  } else if (!h.onGround) {
    const prevY = h.y;
    if (h.diveActive) {
      h.vx = h.facing * 500;
      h.vy = 540;
      h.y += h.vy * dt;
      h.anim = 'jump';
      h.jumpPhase = 'fall';
      h.frame = 5;
    } else {
      // Standard Airborne physics (respect brief wall-jump outward arc lock)
      if (h.wallJumpLockTimer <= 0) {
        if (dir !== 0) {
          h.facing = dir;
          h.vx = moveToward(h.vx, dir * MAX_RUN, AIR_ACCEL * dt);
        } else {
          h.vx = moveToward(h.vx, 0, AIR_DECEL * dt);
        }
      }
      const grav = Math.abs(h.vy) < 110 ? GRAV_APEX : (h.vy < 0 ? GRAV_RISE : GRAV_FALL);
      h.vy = Math.min(920, h.vy + grav * dt);
      h.y += h.vy * dt;

      h.anim = 'jump';
      const wantPhase = h.vy < -180 ? 'rise' : (h.vy <= 170 ? 'apex' : 'fall');
      if (wantPhase !== h.jumpPhase) {
        h.jumpPhase = wantPhase;
        h.frameTimer = 0;
        if (wantPhase === 'rise') h.frame = 0;
        else if (wantPhase === 'apex') h.frame = 8;
        else { h.frame = 14; h.fallDir = 1; }
      }
      const jDur = wantPhase === 'rise' ? (1 / 28) : (wantPhase === 'apex' ? (1 / 26) : (1 / 24));
      h.frameTimer += dt;
      while (h.frameTimer >= jDur) {
        h.frameTimer -= jDur;
        if (h.jumpPhase === 'rise') {
          if (h.frame < 7) h.frame++;
        } else if (h.jumpPhase === 'apex') {
          if (h.frame < 13) h.frame++;
        } else {
          if (h.frame < 18) h.frame++;
          else {
            h.frame += h.fallDir;
            if (h.frame >= 23) { h.frame = 23; h.fallDir = -1; }
            else if (h.frame <= 18) { h.frame = 18; h.fallDir = 1; }
          }
        }
      }
    }

    // Solid overhanging ceiling & solidBlock underside collision
    if (h.vy < 0) {
      const headH = 108;
      if (state.ceilingBlocks && state.ceilingBlocks.length > 0) {
        for (const cb of state.ceilingBlocks) {
          if (h.x + 14 > cb.x0 && h.x - 14 < cb.x1 && h.y - headH < cb.y1 && prevY - headH >= cb.y1 - 16) {
            h.y = cb.y1 + headH;
            h.vy = 0;
            break;
          }
        }
      }
      if (state.solidBlocks && state.solidBlocks.length > 0) {
        for (const sb of state.solidBlocks) {
          if (h.x + 14 > sb.x0 && h.x - 14 < sb.x1 && h.y - headH < sb.y1 && prevY - headH >= sb.y1 - 18) {
            h.y = sb.y1 + headH;
            h.vy = 0;
            break;
          }
        }
      }
    }

    // Real multi-tier platform & ground landing check
    const hitY = h.vy >= 0 ? findSurfaceBelow(h.x, prevY, h.y) : null;
    if (hitY !== null) {
      const wasDive = h.diveActive;
      const wasFlipping = h.flipTimer > 0 || h.flipUsedThisFall;
      h.y = hitY;
      h.vy = 0;
      h.onGround = true;
      h.diveActive = false;
      h.flipTimer = 0;
      h.flipUsedThisFall = false;
      h.doubleJumpUsed = false;
      h.airPeakY = hitY;
      if (wasFlipping) {
        h.squashX = 1.14;
        h.squashY = 0.87;
        spawnBurstDust(h.x, 7, hitY - 1);
      }
      h.airDashUsed = false;
      h.safeX = h.x;
      h.safeY = hitY;
      if (wasDive) {
        h.anim = 'stop';
        h.frame = 0;
        h.frameTimer = 0;
        h.vx = h.facing * 110;
        h.attackTimer = 0;
        h.diveSlamTimer = 0.26;
        state.slashes = state.slashes.filter(sl => sl.type !== 'dive');
        spawnBurstDust(h.x, 12, hitY - 1);
        spawnInkDroplets(h.x + h.facing * 26, hitY - 6, -Math.PI / 2, 2.2, 24, 140, 360);
        addShake(6.0, 0.14);
        playBumpSfx();
      } else {
        h.anim = 'land';
        h.frame = 6;
        h.landElapsed = 0;
        h.frameTimer = 0;
        h.squashX = 1.10;
        h.squashY = 0.91;
        spawnBurstDust(h.x, 8, hitY - 1);
        const landMat = getSurfaceMaterial(h.x, h.y);
        playLandSfx(landMat === 'water' ? 'ink' : landMat);
        if (landMat === 'ink') {
          h.inkSteps = 4;
          spawnInkDroplets(h.x, h.y - 4, -Math.PI / 2, 1.8, 8, 65, 165);
          state.ripples.push({ x: h.x, y: h.y + 1, r: 4, maxR: 32, life: 0.36, maxLife: 0.36, crimson: false });
        } else if (landMat === 'water') {
          const wp = isInWaterPool(h.x, h.y);
          const wy = wp ? wp.surfaceY : h.y;
          state.ripples.push({ x: h.x, y: wy, r: 6, maxR: 46, life: 0.45, maxLife: 0.45, water: true });
          state.ripples.push({ x: h.x, y: wy, r: 3, maxR: 26, life: 0.30, maxLife: 0.30, water: true });
        }
      }
    } else if (
      h.dropThroughTimer <= 0 && h.attackTimer <= 0 && h.dashTimer <= 0 &&
      h.vy >= -140 && h.vy <= 420 && state.platforms && state.platforms.length > 0
    ) {
      // Silksong Ledge Mantle Grab when jumping near left/right corner of a stone ledge!
      for (const p of state.platforms) {
        if (p.w < 60) continue;
        if (h.y >= p.y + 34 && h.y <= p.y + 108) {
          if ((dir === 1 || (dir === 0 && h.facing === 1 && h.vx > 30)) && Math.abs(h.x - (p.x - 10)) <= 22) {
            h.ledgeMantleDuration = 0.375;
            h.ledgeMantleTimer = 0.375;
            h.ledgeDir = 1;
            h.ledgeCornerX = p.x;
            h.ledgeCornerY = p.y;
            h.facing = 1;
            h.targetFacing = 1;
            h.vx = 0;
            h.vy = 0;
            h.flipTimer = 0;
            h.doubleJumpUsed = false;
            h.airDashUsed = false;
            spawnFootDust(p.x, -1, 4, 0.7, p.y);
            playLandSfx('stone');
            break;
          }
          if ((dir === -1 || (dir === 0 && h.facing === -1 && h.vx < -30)) && Math.abs(h.x - (p.x + p.w + 10)) <= 22) {
            h.ledgeMantleDuration = 0.375;
            h.ledgeMantleTimer = 0.375;
            h.ledgeDir = -1;
            h.ledgeCornerX = p.x + p.w;
            h.ledgeCornerY = p.y;
            h.facing = -1;
            h.targetFacing = -1;
            h.vx = 0;
            h.vy = 0;
            h.flipTimer = 0;
            h.doubleJumpUsed = false;
            h.airDashUsed = false;
            spawnFootDust(p.x + p.w, 1, 4, 0.7, p.y);
            playLandSfx('stone');
            break;
          }
        }
      }
    }
    if (!h.onGround && h.ledgeMantleTimer <= 0 && state.hazardPits && state.hazardPits.some(pt => h.x >= pt.x0 && h.x <= pt.x1 && h.y >= pt.y)) {
      // Fell into windswept chasm pit -> 1 HP damage + safe ledge respawn!
      triggerHurt(-h.facing);
      if (h.hp > 0) {
        h.hurtTimer = 0.18;
        h.invulnTimer = 1.25;
        h.x = h.safeX;
        h.y = h.safeY;
        h.vx = 0;
        h.vy = 0;
        h.onGround = true;
        h.diveActive = false;
        h.airDashUsed = false;
        h.doubleJumpUsed = false;
        state.respawnFlash = 0.45;
      }
    } else if (!h.onGround && h.ledgeMantleTimer <= 0 && h.y > (state.worldH || WORLD_H) + 90 && !(state.portals || []).some(p => p.dir === 'down' && h.x >= p.x0 && h.x <= p.x1)) {
      // Fell past bottom boundary with no down-portal -> swift mist respawn onto last safe ledge
      h.x = h.safeX;
      h.y = h.safeY;
      h.vx = 0;
      h.vy = 0;
      h.onGround = true;
      h.diveActive = false;
      h.airDashUsed = false;
      h.doubleJumpUsed = false;
      state.respawnFlash = 0.45;
    }
  } else {
    // Walked off a cliff edge or floating platform? Drop smoothly into fall!
    if (!hasSupportAt(h.x, h.y)) {
      h.onGround = false;
      h.anim = 'jump';
      h.jumpPhase = 'fall';
      h.frame = 4;
      h.frameTimer = 0;
    } else {
      h.safeX = h.x;
      h.safeY = h.y;
    }
    // Grounded State Machine (tuned cleanly to Hero V2 manifest timings!)
    if (h.anim === 'land') {
      h.landElapsed = (h.landElapsed || 0) + dt;
      if (dir !== 0) {
        h.facing = dir;
        h.targetFacing = dir;
        h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * dt);
        // Snappy Silksong cancel straight into run after brief 45ms landing cushion
        if (h.landElapsed >= 0.045) {
          h.anim = 'run';
          h.frame = 0;
          h.frameTimer = 0;
        }
      } else {
        h.vx *= Math.pow(0.001, dt);
        if (h.landElapsed >= 0.16) {
          h.anim = 'idle';
          h.frame = 0;
          h.idleElapsed = 0;
        }
      }
    } else if (h.anim === 'idle') {
      h.idleElapsed = (h.idleElapsed || 0) + dt;
      h.vx = moveToward(h.vx, 0, GROUND_DECEL * dt);
      if (Math.abs(h.vx) < 8) h.vx = 0;
      if (dir !== 0) {
        if (dir !== h.facing) {
          startTurn(dir);
          h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * dt);
        } else {
          h.anim = 'run'; h.frame = 0; h.frameTimer = 0;
          h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * dt);
        }
      }
    } else if (h.anim === 'turn') {
      // Hero V2 4-frame turn: [55, 50, 55, 65]ms (direction_flow: right_to_left)
      const turnDurs = [0.055, 0.050, 0.055, 0.065];
      if (dir !== 0) {
        h.targetFacing = dir;
        h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * 1.15 * dt);
      } else {
        h.vx = moveToward(h.vx, 0, GROUND_DECEL * dt);
      }
      h.frameTimer += dt;
      while (h.frameTimer >= (turnDurs[h.frame] || 0.055)) {
        h.frameTimer -= (turnDurs[h.frame] || 0.055);
        h.frame++;
        if (h.frame >= 4 || (dir === h.targetFacing && h.frame >= 3)) {
          h.facing = h.targetFacing;
          h.anim = dir === h.facing ? 'run' : 'idle';
          h.frame = 0;
          h.frameTimer = 0;
          h.idleElapsed = 0;
          break;
        }
      }
    } else if (h.anim === 'run') {
      if (Math.abs(h.vx) > 160) {
        h.recentRunDir = h.facing;
        h.recentRunTimer = 0.12;
      }
      if (dir !== 0 && dir !== h.facing) {
        if (Math.abs(h.vx) > 220) {
          h.recentRunTimer = 0;
          startSkid(true, dir);
        } else {
          startTurn(dir);
          h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * 1.3 * dt);
        }
      } else if (dir === 0) {
        if (Math.abs(h.vx) > 170) startSkid(false, h.facing);
        else { h.anim = 'idle'; h.frame = 0; h.frameTimer = 0; h.idleElapsed = 0; }
      } else {
        h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * dt);
      }
    } else if (h.anim === 'skid' || h.anim === 'stop') {
      if (h.anim === 'skid') {
        // Active high-speed reverse turn using Hero V2 turn 4-frame sheet!
        const skidDurs = [0.055, 0.050, 0.055, 0.060];
        const wantDir = dir !== 0 ? dir : h.targetFacing;
        h.targetFacing = wantDir;
        h.vx = moveToward(h.vx, wantDir * MAX_RUN, GROUND_ACCEL * 1.65 * dt);
        h.frameTimer += dt;
        while (h.frameTimer >= (skidDurs[h.frame] || 0.055)) {
          h.frameTimer -= (skidDurs[h.frame] || 0.055);
          h.frame++;
          if (h.frame === 1) spawnFootDust(h.x + h.facing * 8, -h.facing, 3, 0.9, h.y - 1);
          if (h.frame >= 4 || (wantDir !== 0 && h.frame >= 2 && Math.sign(h.vx) === wantDir)) {
            h.facing = wantDir || h.facing;
            h.anim = dir !== 0 ? 'run' : 'idle';
            h.frame = 0;
            h.frameTimer = 0;
            h.idleElapsed = 0;
            break;
          }
        }
      } else {
        // Hero V2 run_stop 4-frame bridge [55, 55, 65, 85]ms — instant cancel on any input!
        if (dir !== 0) {
          if (dir !== h.facing) startTurn(dir);
          else { h.anim = 'run'; h.frame = 0; h.frameTimer = 0; }
          h.vx = moveToward(h.vx, dir * MAX_RUN, GROUND_ACCEL * dt);
        } else {
          const stopDurs = [0.055, 0.055, 0.065, 0.085];
          h.vx = moveToward(h.vx, 0, GROUND_DECEL * dt);
          h.frameTimer += dt;
          while (h.frameTimer >= (stopDurs[h.frame] || 0.065)) {
            h.frameTimer -= (stopDurs[h.frame] || 0.065);
            h.frame++;
            if (h.frame >= 4) {
              h.anim = 'idle'; h.frame = 0; h.frameTimer = 0; h.idleElapsed = 0; break;
            }
          }
        }
      }
    } else if (h.anim === 'bump') {
      h.vx *= Math.pow(0.005, dt);
      const bumpDurs = [0.065, 0.065, 0.075, 0.085];
      h.frameTimer += dt;
      while (h.frameTimer >= (bumpDurs[h.frame] || 0.07)) {
        h.frameTimer -= (bumpDurs[h.frame] || 0.07);
        h.frame++;
        if (dir !== 0 && dir !== h.facing && h.frame >= 2) {
          startTurn(dir); break;
        }
        if (h.frame >= 4) {
          h.anim = 'idle'; h.frame = 0; h.frameTimer = 0; h.idleElapsed = 0; break;
        }
      }
    }
  }

  // Vertical Well Shaft Portals & Fox Shrine Heal Interaction!
  const rm = currentRoom();
  if (rm.wellDown && h.x >= rm.wellDown.x0 && h.x <= rm.wellDown.x1 && Math.abs(h.y - rm.wellDown.y) < 18 && aim.dirY === 1 && !state.transition) {
    startRoomTransition(rm.wellDown.targetRoom, 'wellTop');
    return;
  }
  if (rm.wellUp && h.x >= rm.wellUp.x0 && h.x <= rm.wellUp.x1 && Math.abs(h.y - rm.wellUp.y) < 28 && aim.dirY === -1 && !state.transition) {
    startRoomTransition(rm.wellUp.targetRoom, 'wellBottom');
    return;
  }
  if (rm.shrine && Math.abs(h.x - rm.shrine.x) < 64 && Math.abs(h.y - rm.shrine.y) < 22 && aim.dirY === -1 && (state.shrineCooldown || 0) <= 0) {
    h.hp = h.maxHp;
    h.ink = 100;
    h.inkPulse = 1.0;
    state.benchRoomId = rm.id;
    state.benchX = rm.shrine.x;
    state.benchY = rm.shrine.y;
    state.shrineCooldown = 1.4;
    playShardChime(4);
    spawnVfx('pogoRing', rm.shrine.x, rm.shrine.y - 68, { scale0: 0.45, scale1: 1.25, dur: 0.36 });
    saveProgress();
    showBanner(rm.shrine.isBench ? 'พักที่แท่นจิ้งจอก' : 'พักที่ศาลเจ้าจิ้งจอก', 'ฟื้นพลังเต็มและบันทึกจุดเกิดแล้ว', 2.4);
  }
  if (state.shrineCooldown > 0) state.shrineCooldown = Math.max(0, state.shrineCooldown - dt);

  // 4-Directional Portal Triggers (left/right/up/down with cooldown & multi-exit support)
  if (state.portalCooldown <= 0 && !state.transition && state.portals && state.portals.length > 0) {
    for (const pt of state.portals) {
      if (pt.dir === 'down' && h.x >= pt.x0 && h.x <= pt.x1 && h.y >= pt.y0 && h.vy >= 0) {
        startRoomTransition(pt.targetRoom, pt);
        return;
      }
      if (pt.dir === 'up' && h.x >= pt.x0 && h.x <= pt.x1 && h.y - 72 <= pt.y1 && h.vy < 0) {
        startRoomTransition(pt.targetRoom, pt);
        return;
      }
      if (pt.dir === 'right' && h.y > pt.y0 && h.y - 72 < pt.y1 && h.x >= pt.x0 && (h.vx > 0 || aim.dirX === 1)) {
        startRoomTransition(pt.targetRoom, pt);
        return;
      }
      if (pt.dir === 'left' && h.y > pt.y0 && h.y - 72 < pt.y1 && h.x <= pt.x1 && (h.vx < 0 || aim.dirX === -1)) {
        startRoomTransition(pt.targetRoom, pt);
        return;
      }
    }
  }

  // Horizontal movement + Wall-Bump on closed edges, solidBlocks, locked gates & unbroken barriers
  const minLeft = (state.boss && state.boss.active && !state.boss.dead && rm.bossArenaMinX) ? rm.bossArenaMinX : ARENA_LEFT;
  let maxRight = state.arenaRight;
  if (rm.sealedGate) maxRight = Math.min(maxRight, rm.sealedGate.x - 42);
  if (rm.lockedBossGate && !state.bossGateUnlocked) maxRight = Math.min(maxRight, rm.lockedBossGate.x - 40);
  let nextX = h.x + h.vx * dt;
  const prevX = h.x;
  let hitCliffWall = false;
  const HW = 18;
  if (state.groundSegments && state.groundSegments.length > 1) {
    for (const seg of state.groundSegments) {
      if (h.y > seg.y + 18) {
        if (prevX <= seg.x0 - HW + 4 && nextX > seg.x0 - HW) {
          nextX = seg.x0 - HW;
          hitCliffWall = true;
          if (h.diveActive) { h.diveActive = false; h.vx = -h.facing * 120; addShake(3.5, 0.08); playBumpSfx(); }
          else h.vx = 0;
        } else if (prevX >= seg.x1 + HW - 4 && nextX < seg.x1 + HW) {
          nextX = seg.x1 + HW;
          hitCliffWall = true;
          if (h.diveActive) { h.diveActive = false; h.vx = -h.facing * 120; addShake(3.5, 0.08); playBumpSfx(); }
          else h.vx = 0;
        }
      } else if (h.onGround && h.y > seg.y && h.y - seg.y <= 18 && nextX >= seg.x0 - 8 && nextX <= seg.x1 + 8) {
        h.y = seg.y;
      }
    }
  }
  if (state.solidBlocks && state.solidBlocks.length > 0) {
    for (const sb of state.solidBlocks) {
      if (h.y > sb.y0 + 18 && h.y - 96 < sb.y1) {
        if (prevX <= sb.x0 - HW + 6 && nextX > sb.x0 - HW) {
          nextX = sb.x0 - HW; hitCliffWall = true; h.vx = 0;
        } else if (prevX >= sb.x1 + HW - 6 && nextX < sb.x1 + HW) {
          nextX = sb.x1 + HW; hitCliffWall = true; h.vx = 0;
        }
      }
    }
  }
  // Collide with locked stone grates (match visual archway width + prevent jumping inside bars)
  if (state.gates && state.gates.length > 0) {
    for (const gt of state.gates) {
      if (gt.open) continue;
      const gw = 56;
      if (h.y > gt.y - (gt.h || 210) - 10 && h.y - 96 < gt.y + 8) {
        if (prevX <= gt.x - gw + 6 && nextX > gt.x - gw) {
          nextX = gt.x - gw; hitCliffWall = true; h.vx = 0;
        } else if (prevX >= gt.x + gw - 6 && nextX < gt.x + gw) {
          nextX = gt.x + gw; hitCliffWall = true; h.vx = 0;
        } else if (nextX > gt.x - gw && nextX < gt.x + gw) {
          nextX = prevX <= gt.x ? (gt.x - gw) : (gt.x + gw);
          hitCliffWall = true; h.vx = 0;
        }
      }
    }
  }
  // Collide with unbroken vertical breakable barriers & cracked walls
  if (state.breakables && state.breakables.length > 0) {
    for (const br of state.breakables) {
      if (br.broken || (br.kind !== 'vineBarrier' && br.kind !== 'stoneWall')) continue;
      const bw = (br.w || 68) * 0.5 + 14;
      if (h.y > br.y - (br.h || 200) - 8 && h.y - 96 < br.y + 8) {
        if (prevX <= br.x - bw + 6 && nextX > br.x - bw) {
          nextX = br.x - bw; hitCliffWall = true; h.vx = 0;
        } else if (prevX >= br.x + bw - 6 && nextX < br.x + bw) {
          nextX = br.x + bw; hitCliffWall = true; h.vx = 0;
        } else if (nextX > br.x - bw && nextX < br.x + bw) {
          nextX = prevX <= br.x ? (br.x - bw) : (br.x + bw);
          hitCliffWall = true; h.vx = 0;
        }
      }
    }
  }
  const hasRightPortal = (state.portals || []).some(p => p.dir === 'right' && h.y > p.y0 && h.y - 72 < p.y1);
  const hasLeftPortal = (state.portals || []).some(p => p.dir === 'left' && h.y > p.y0 && h.y - 72 < p.y1);
  const effMinLeft = hasLeftPortal ? -20 : minLeft;
  const effMaxRight = hasRightPortal ? state.worldW + 20 : maxRight;
  if (h.onGround && h.anim === 'run' && Math.abs(h.vx) > 210) {
    if (!hasLeftPortal && nextX <= minLeft && h.facing === -1) {
      h.x = minLeft;
      startWallBump(-1);
    } else if (!hasRightPortal && nextX >= maxRight && h.facing === 1) {
      h.x = maxRight;
      startWallBump(1);
    } else {
      h.x = Math.max(effMinLeft, Math.min(effMaxRight, nextX));
    }
  } else {
    if (h.diveActive && ((!hasLeftPortal && nextX <= minLeft) || (!hasRightPortal && nextX >= maxRight))) {
      h.diveActive = false;
      h.vx = -h.facing * 120;
      addShake(4.0, 0.08);
      playBumpSfx();
    }
    if (hitCliffWall && h.dashTimer > 0) {
      h.dashTimer = 0;
      h.anim = h.onGround ? 'idle' : 'jump';
    }
    h.x = Math.max(effMinLeft, Math.min(effMaxRight, nextX));
  }

  // Step Hero V2 6-frame run cycle (manifest 85ms base ~11.8fps, velocity-synced so feet never skate!)
  if (h.anim === 'run') {
    const speedRatio = Math.max(0.55, Math.min(1.22, Math.abs(h.vx) / MAX_RUN));
    const frameDur = 0.085 / speedRatio;
    h.frameTimer += dt;
    while (h.frameTimer >= frameDur) {
      h.frameTimer -= frameDur;
      h.frame = (h.frame + 1) % 6;
      if (h.frame === 0 || h.frame === 3) {
        spawnFootDust(h.x, h.facing, 3, 0.95, h.y - 1);
        const stepMat = getSurfaceMaterial(h.x, h.y);
        playFootstep(stepMat === 'water' ? 'ink' : stepMat);
        if (stepMat === 'ink') {
          h.inkSteps = 4;
          spawnInkDroplets(h.x, h.y - 2, -Math.PI / 2 - h.facing * 0.4, 0.9, 4, 45, 120);
          state.ripples.push({ x: h.x, y: h.y + 1, r: 2, maxR: 20, life: 0.30, maxLife: 0.30, crimson: false });
        } else if (stepMat === 'water') {
          const wp = isInWaterPool(h.x, h.y);
          const wy = wp ? wp.surfaceY : h.y;
          state.ripples.push({ x: h.x, y: wy, r: 3, maxR: 28, life: 0.38, maxLife: 0.38, water: true });
        } else if (h.inkSteps > 0) {
          h.inkSteps -= 1;
          state.footprints.push({ x: h.x, y: h.y + 1, life: 3.2, maxLife: 3.2, alpha: 0.22 + h.inkSteps * 0.14 });
        }
      }
    }
  }

  // Trigger Silksong-style Zone Title Card once when entering Zone 3 open cavern!
  // Title card shown on Room 1 spawn
  if (state.titleCardTimer > 0) state.titleCardTimer = Math.max(0, state.titleCardTimer - dt);
  if (state.respawnFlash > 0) state.respawnFlash = Math.max(0, state.respawnFlash - dt);
  h.inkDisplay += (h.ink - h.inkDisplay) * Math.min(1, dt * 7.5);
  if (h.inkPulse > 0) h.inkPulse = Math.max(0, h.inkPulse - dt * 2.8);
  for (let i = state.inkOrbs.length - 1; i >= 0; i--) {
    const ob = state.inkOrbs[i];
    ob.t += dt;
    if (ob.t >= ob.dur) { state.inkOrbs.splice(i, 1); continue; }
    ob.x += ob.vx * dt;
    ob.y += ob.vy * dt;
    ob.vx *= Math.pow(0.08, dt);
    ob.vy *= Math.pow(0.08, dt);
  }

  checkPropHits();
  updateEnemiesAndProgression(dt, triggerHurt);
  for (const pr of state.props) {
    if (pr.hitTimer > 0) pr.hitTimer = Math.max(0, pr.hitTimer - dt);
    if (Math.abs(pr.shake) > 0.05) pr.shake *= Math.pow(0.0005, dt);
    else pr.shake = 0;
  }
  for (let i = state.debris.length - 1; i >= 0; i--) {
    const db = state.debris[i];
    db.life -= dt;
    if (db.life <= 0) { state.debris.splice(i, 1); continue; }
    db.vy += 1280 * dt;
    db.x += db.vx * dt;
    db.y += db.vy * dt;
    db.rot += db.vrot * dt;
    const dbFloor = (db.floorY || getGroundYAt(db.x)) - 2;
    if (db.y >= dbFloor) {
      db.y = dbFloor;
      db.vy = -db.vy * 0.36;
      db.vx *= 0.65;
      db.vrot *= 0.6;
    }
  }
  for (const g of state.grass) {
    const windTarget = Math.sin(state.elapsed * 1.9 + g.phase) * 0.10;
    const dx = Math.abs(h.x - g.x);
    const dy = Math.abs(h.y - g.y);
    if (!g.cut && dx < 36 && dy < 42 && Math.abs(h.vx) > 25) {
      const push = Math.sign(h.vx) * Math.min(1.5, Math.abs(h.vx) / 250) * (1 - dx / 36);
      g.angVel += push * 28 * dt;
    }
    const accel = (windTarget - g.angle) * 72 - g.angVel * 6.4;
    g.angVel += accel * dt;
    g.angle = Math.max(-1.05, Math.min(1.05, g.angle + g.angVel * dt));
  }
  // Swaying paper talismans & hanging lantern wake
  for (const tl of state.talismans) {
    const windT = Math.sin(state.elapsed * 1.65 + tl.phase) * 0.13 + Math.sin(state.elapsed * 3.4 + tl.phase) * 0.04;
    const dx = Math.abs(h.x - tl.x);
    const dy = Math.abs((h.y - 60) - tl.y);
    if (dx < 85 && dy < 130 && Math.abs(h.vx) > 40) {
      tl.angVel += Math.sign(h.vx) * Math.min(1.8, Math.abs(h.vx) / 280) * (1 - dx / 85) * 16 * dt;
    }
    tl.angVel += ((windT - tl.angle) * 28 - tl.angVel * 2.4) * dt;
    tl.angle = Math.max(-0.75, Math.min(0.75, tl.angle + tl.angVel * dt));
  }
  // Living ink drips swelling & falling from corrupted roofs/branches
  for (const em of state.inkEmitters) {
    em.timer -= dt;
    em.swell = Math.max(0, Math.min(1, 1 - em.timer / em.period));
    if (em.timer <= 0) {
      em.timer = em.period * (0.75 + Math.random() * 0.5);
      em.swell = 0;
      state.inkDrips.push({ x: em.x, y: em.y + 4, vy: 28, targetY: em.groundY });
    }
  }
  for (let i = state.inkDrips.length - 1; i >= 0; i--) {
    const dr = state.inkDrips[i];
    dr.vy += 980 * dt;
    dr.y += dr.vy * dt;
    if (dr.y >= dr.targetY) {
      state.ripples.push({ x: dr.x, y: dr.targetY + 1, r: 2, maxR: 22, life: 0.42, maxLife: 0.42, crimson: false });
      spawnVfx('inkSplash', dr.x, dr.targetY + 2, { scale0: 0.16, scale1: 0.34, dur: 0.24 });
      spawnInkDroplets(dr.x, dr.targetY - 2, -Math.PI / 2, 1.3, 4, 35, 95);
      if (Math.abs(dr.x - state.camX) < 520) playInkDripSfx();
      state.inkDrips.splice(i, 1);
    }
  }
  // Sprite VFX animations (hitStar, pogoRing, inkSplash)
  for (let i = state.vfx.length - 1; i >= 0; i--) {
    state.vfx[i].life -= dt;
    if (state.vfx[i].life <= 0) state.vfx.splice(i, 1);
  }
  // Collectible Spirit Shards (realistic gravity + bounce + momentum roll! Magnet pull ONLY with Jade Magnet Charm!)
  if (h.shardPulse > 0) h.shardPulse = Math.max(0, h.shardPulse - dt * 3.8);
  for (let i = state.shards.length - 1; i >= 0; i--) {
    const sh = state.shards[i];
    sh.age = (sh.age || 0) + dt;
    const prevY = sh.y;

    if (state.upgrades.magnetCharm && sh.age > 0.35) {
      const tx = h.x, ty = h.y - 52;
      const dx = tx - sh.x, dy = ty - sh.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 240) {
        const pull = Math.min(780, 340 + (240 - dist) * 2.2);
        sh.vx += ((dx / dist) * pull - sh.vx) * Math.min(1, dt * 8);
        sh.vy += ((dy / dist) * pull - sh.vy) * Math.min(1, dt * 8);
        sh.grounded = false;
      }
    }

    if (!sh.grounded) {
      sh.vy = Math.min(980, sh.vy + 1240 * dt);
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vx * dt * 0.032;
      const surfY = sh.vy >= 0 ? findSurfaceBelow(sh.x, prevY, sh.y + 10) : null;
      const floorLimit = surfY !== null ? (surfY - 10) : ((sh.floorY || getGroundYAt(sh.x, sh.y)) - 10);
      if (sh.y >= floorLimit) {
        sh.y = floorLimit;
        if (Math.abs(sh.vy) > 95) {
          sh.vy = -Math.abs(sh.vy) * 0.44;
          sh.vx *= 0.78;
          sh.bounces = (sh.bounces || 0) + 1;
          if (sh.bounces <= 2) playShardBounceSfx();
        } else {
          sh.vy = 0;
          sh.grounded = true;
        }
      }
    } else {
      // Roll along the stone/wood surface with realistic friction!
      sh.x += sh.vx * dt;
      sh.rot += sh.vx * dt * 0.045;
      sh.vx *= Math.pow(0.18, dt);
      if (Math.abs(sh.vx) < 6) sh.vx = 0;
      if (!hasSupportAt(sh.x, sh.y + 10)) {
        sh.grounded = false;
      }
    }
    sh.x = Math.max(ARENA_LEFT - 20, Math.min(state.arenaRight + 20, sh.x));

    // Walk/jump over shard to collect!
    const distToHero = Math.hypot(h.x - sh.x, (h.y - 42) - sh.y);
    if (sh.age > 0.14 && distToHero < 42) {
      h.shards += 1;
      h.shardPulse = 1.0;
      playShardChime(h.shards);
      state.shards.splice(i, 1);
      continue;
    }
  }

  // Smooth Secret Alcove Curtain Fade (Silksong-style foreground reveal!)
  if (state.secretZones && state.secretZones.length > 0) {
    const fadeK = 1 - Math.exp(-8.0 * dt);
    for (const sz of state.secretZones) {
      const inside = h.x >= sz.x0 - 24 && h.x <= sz.x1 + 24 && h.y >= sz.y0 + 10 && h.y - 90 <= sz.y1 + 24;
      const targetA = inside ? 0.12 : 0.97;
      if (sz.alpha === undefined) sz.alpha = 0.97;
      sz.alpha += (targetA - sz.alpha) * fadeK;
    }
  }

  // Contextual Interact Target Detection (NPC -> Shrine -> Interactables/Vista -> Well Down -> Well Up)
  state.nearInteract = null;
  if (rm.npcs) {
    for (const npc of rm.npcs) {
      if (Math.abs(h.x - npc.x) < 86 && Math.abs(h.y - npc.y) < 42) {
        state.nearInteract = { kind: 'npc', npc, label: npc.hasShop ? 'คุย / ร้านค้า' : 'คุย' };
        break;
      }
    }
  }
  if (!state.nearInteract && rm.shrine && Math.abs(h.x - rm.shrine.x) < 68 && Math.abs(h.y - rm.shrine.y) < 30) {
    state.nearInteract = { kind: 'shrine', label: 'พัก / เซฟ' };
  }
  if (!state.nearInteract && rm.interactables) {
    for (const it of rm.interactables) {
      if (Math.abs(h.x - it.x) < 82 && Math.abs(h.y - it.y) < 44) {
        state.nearInteract = { kind: it.kind, item: it, label: it.label || 'สำรวจ' };
        if (it.kind === 'vista' && aim.dirY === -1 && (state.shrineCooldown || 0) <= 0) {
          state.shrineCooldown = 2.0;
          playShardChime(5);
          showBanner(it.title || 'สิ้นสุดโซนทางเข้า', it.sub || '', 4.8);
        }
        break;
      }
    }
  }
  if (!state.nearInteract && rm.wellDown && h.x >= rm.wellDown.x0 && h.x <= rm.wellDown.x1 && Math.abs(h.y - rm.wellDown.y) < 22) {
    state.nearInteract = { kind: 'wellDown', label: 'ลงบ่อน้ำ' };
  }
  if (!state.nearInteract && rm.wellUp && h.x >= rm.wellUp.x0 && h.x <= rm.wellUp.x1 && Math.abs(h.y - rm.wellUp.y) < 32) {
    state.nearInteract = { kind: 'wellUp', label: 'ขึ้นบ่อน้ำ' };
  }
  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const rp = state.ripples[i];
    rp.life -= dt;
    if (rp.life <= 0) { state.ripples.splice(i, 1); continue; }
    rp.r = rp.maxR * (1 - rp.life / rp.maxLife);
  }
  for (let i = state.footprints.length - 1; i >= 0; i--) {
    state.footprints[i].life -= dt;
    if (state.footprints[i].life <= 0) state.footprints.splice(i, 1);
  }
  for (let i = state.leafBits.length - 1; i >= 0; i--) {
    const lb = state.leafBits[i];
    lb.life -= dt;
    if (lb.life <= 0) { state.leafBits.splice(i, 1); continue; }
    lb.vy += 420 * dt;
    lb.vx *= Math.pow(0.18, dt);
    lb.x += (lb.vx + Math.sin(state.elapsed * 7 + lb.rot) * 28) * dt;
    lb.y += lb.vy * dt;
    lb.rot += lb.vrot * dt;
    const lbFloor = getGroundYAt(lb.x, lb.y);
    if (lb.y >= lbFloor) { lb.y = lbFloor; lb.vy = 0; lb.vx *= 0.4; lb.vrot *= 0.4; }
  }

  // Interactive loose micro-props (wood splinters, ceramic tiles, pebbles) that kick & clatter on steps/dashes/slashes!
  if (state.microProps && state.microProps.length > 0) {
    const heroSpeed = Math.abs(h.vx);
    const heroSlashing = (h.attackTimer > 0 && h.attackDuration > 0) || h.diveActive || h.diveSlamTimer > 0;
    const slashX = h.x + h.facing * 62;
    for (const mp of state.microProps) {
      // Kick from hero running / dashing past
      if (h.onGround && heroSpeed > 90 && Math.abs(mp.x - h.x) < 30 && Math.abs(mp.y - h.y) < 32 && Math.abs(mp.vx) < 40) {
        const dir = h.vx >= 0 ? 1 : -1;
        const boost = h.dashTimer > 0 ? 1.85 : 1.0;
        mp.vx = dir * (85 + Math.random() * 115) * boost + (Math.random() - 0.5) * 40;
        mp.vy = -(75 + Math.random() * 95) * boost;
        mp.vrot = dir * (6 + Math.random() * 10);
        mp.grounded = false;
      }
      // Hard kick from hero slash / dive slam
      if (heroSlashing && Math.abs(mp.x - slashX) < 76 && Math.abs(mp.y - (h.y - 38)) < 80 && Math.abs(mp.vx) < 90) {
        const dir = h.facing;
        mp.vx = dir * (190 + Math.random() * 180);
        mp.vy = -(160 + Math.random() * 140);
        mp.vrot = dir * (11 + Math.random() * 14);
        mp.grounded = false;
        if (Math.random() < 0.35) playShardBounceSfx();
      }

      const mpFloor = getGroundYAt(mp.x, mp.y) - 2;
      if (!mp.grounded) {
        mp.vy = Math.min(920, mp.vy + 1280 * dt);
        mp.x += mp.vx * dt;
        mp.y += mp.vy * dt;
        mp.rot += mp.vrot * dt;
        const curFloor = getGroundYAt(mp.x, mp.y) - 2;
        if (mp.y >= curFloor) {
          mp.y = curFloor;
          if (Math.abs(mp.vy) > 95) {
            mp.vy = -Math.abs(mp.vy) * 0.38;
            mp.vx *= 0.72;
            mp.vrot *= 0.75;
          } else {
            mp.vy = 0;
            mp.grounded = true;
          }
        }
      } else if (Math.abs(mp.vx) > 2) {
        mp.x += mp.vx * dt;
        mp.rot += mp.vx * dt * 0.06;
        mp.vx *= Math.pow(0.06, dt);
        const curFloor = getGroundYAt(mp.x, mp.y) - 2;
        if (mp.y < curFloor - 3) mp.grounded = false;
        else mp.y = curFloor;
        if (Math.abs(mp.vx) < 4) { mp.vx = 0; mp.vrot = 0; }
      } else if (Math.abs(mp.y - mpFloor) > 2) {
        mp.y = mpFloor;
      }
      mp.x = Math.max(ARENA_LEFT - 10, Math.min(state.arenaRight + 10, mp.x));
    }
  }

  // Tick Double Jump Somersault (body_center anchor!) + subtle mid-air ink echoes
  if (!h.onGround && !h.diveActive && h.dashTimer <= 0) {
    if (h.y < h.airPeakY) h.airPeakY = h.y;
    if (h.flipTimer > 0) {
      const prevF = h.flipTimer;
      h.flipTimer = Math.max(0, h.flipTimer - dt);
      const elapsed = h.flipDuration - h.flipTimer;
      if (Math.floor(elapsed / 0.065) !== Math.floor((h.flipDuration - prevF) / 0.065) && elapsed < 0.24) {
        const afIdx = Math.min(3, Math.floor(elapsed / 0.055));
        state.afterimages.push({
          x: h.x, y: h.y, facing: h.facing,
          animKey: 'double_jump', frame: afIdx,
          life: 0.13, maxLife: 0.13
        });
      }
      if (h.flipTimer === 0 && !h.onGround) {
        h.anim = 'jump';
        h.jumpPhase = 'fall';
        h.frame = 4;
      }
    }
  } else {
    h.airPeakY = h.y;
    h.flipTimer = 0;
    h.flipUsedThisFall = false;
  }

  // Smooth 2D wide-map camera follow (X + vertical Y unlocked for multi-screen shafts/grottos!)
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
  const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
  if (Math.abs(h.vx) > 140 && Math.sign(h.vx) === h.facing) {
    if (state.camRunDir === h.facing) state.camRunTimer = Math.min(1, state.camRunTimer + dt);
    else { state.camRunDir = h.facing; state.camRunTimer = 0; }
  } else {
    state.camRunTimer = Math.max(0, state.camRunTimer - dt * 2.5);
  }
  const targetLookAhead = h.facing * (state.camRunTimer > 0.18 ? 78 : 24);
  state.camLookAhead += (targetLookAhead - state.camLookAhead) * (1 - Math.exp(-5.0 * dt));
  const desiredCam = h.x + state.camLookAhead;
  const targetCam = Math.max(halfViewW, Math.min(state.worldW - halfViewW, desiredCam));
  state.camX += (targetCam - state.camX) * (1 - Math.exp(-7.5 * dt));

  const wH = state.worldH || WORLD_H;
  const halfViewH = Math.min(wH / 2, (state.vh / camScale) / 2);
  if (wH <= WORLD_H + 16 && !isPortrait) {
    state.camY = wH / 2;
    state.camLookY = 0;
  } else {
    const targetLookY = h.vy > 360 ? 36 : aim.dirY * 44;
    state.camLookY += (targetLookY - state.camLookY) * (1 - Math.exp(-4.5 * dt));
    const desiredCamY = (h.y - 76) + state.camLookY;
    const targetCamY = Math.max(halfViewH, Math.min(wH - halfViewH, desiredCamY));
    state.camY += (targetCamY - state.camY) * (1 - Math.exp(-7.0 * dt));
  }
}
