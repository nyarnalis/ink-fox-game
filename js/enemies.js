// =========================================================
// ENEMIES (INK HUSK), CRIMSON SEAL RELIC & TORII GATE PROGRESSION
// =========================================================
import { state, GROUND_Y } from './config.js';
import { playBreakSfx, playBumpSfx, playPogoSfx, playShardChime, playInkSlashSfx, playEnemyHitSfx } from './audio.js';
import { spawnVfx, addShake, spawnInkDroplets, spawnBurstDust } from './vfx.js';
import { currentRoom } from './rooms.js';

const SAVE_KEY = 'ink_fox_zone1_save_v1';

export function saveProgress() {
  try {
    const payload = {
      hasCrimsonSeal: state.hasCrimsonSeal,
      gateUnlocked: state.gateUnlocked,
      shards: state.hero.shards
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') {
      if (data.hasCrimsonSeal) state.hasCrimsonSeal = true;
      if (data.gateUnlocked) state.gateUnlocked = true;
      if (typeof data.shards === 'number' && data.shards > 0) state.hero.shards = data.shards;
    }
  } catch (_) {}
}

export function showBanner(title, sub, dur = 3.6) {
  state.bannerTitle = title;
  state.bannerSub = sub;
  state.bannerTimer = dur;
  state.bannerMax = dur;
}

export function createEnemy(id, x, y, minX, maxX, facing = -1) {
  return {
    id,
    type: 'inkHusk',
    x,
    y,
    vx: 0,
    minX,
    maxX,
    w: 62,
    h: 112,
    hp: 3,
    maxHp: 3,
    facing,
    ai: 'patrol', // 'patrol' | 'telegraph' | 'lunge' | 'recover' | 'hurt'
    aiTimer: 0,
    hitTimer: 0,
    walkPhase: Math.random() * Math.PI * 2,
    dead: false
  };
}

export function updateEnemiesAndProgression(dt, triggerHurt) {
  const h = state.hero;
  const rm = currentRoom();

  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  }
  if (h.invulnTimer > 0) {
    h.invulnTimer = Math.max(0, h.invulnTimer - dt);
  }

  // 1. Crimson Ink Seal Relic collectible in Room 3 (Sunken Ink Cistern)
  if (rm.relic && !state.hasCrimsonSeal) {
    const rx = rm.relic.x;
    const ry = rm.relic.y - 44;
    if (Math.hypot(h.x - rx, (h.y - 54) - ry) < 58) {
      state.hasCrimsonSeal = true;
      h.ink = 100;
      h.inkPulse = 1.0;
      addShake(5.5, 0.16);
      playShardChime(6);
      spawnVfx('pogoRing', rx, ry, { scale0: 0.45, scale1: 1.55, dur: 0.46 });
      spawnInkDroplets(rx, ry, -Math.PI / 2, Math.PI * 2, 18, 90, 260);
      showBanner('ได้รับ ตราประทับหมึกชาด', 'กลับไปฟันประตูโทริอิที่ลานบ่อน้ำกลางหมู่บ้าน', 4.2);
      saveProgress();
    }
  }

  // Compute active hero attack hitbox (shared for enemies + Sealed Torii Gate)
  const attacking = (h.attackTimer > 0 && h.attackDuration > 0) || h.diveActive || h.diveSlamTimer > 0;
  let atkActive = false;
  let hx0 = 0, hx1 = 0, hy0 = 0, hy1 = 0;
  if (attacking) {
    const inWindow = h.diveActive || h.diveSlamTimer > 0 || (() => {
      const ap = 1 - (h.attackTimer / h.attackDuration);
      return ap >= 0.14 && ap <= 0.72;
    })();
    if (inWindow) {
      atkActive = true;
      if (h.attackType === 'up') {
        hx0 = h.x - 76; hx1 = h.x + 76;
        hy0 = h.y - 176; hy1 = h.y - 8;
      } else if (h.diveActive || h.diveSlamTimer > 0) {
        hx0 = h.x - 70; hx1 = h.x + 70;
        hy0 = h.y - 96; hy1 = h.y + 14;
      } else {
        hx0 = h.facing === 1 ? h.x - 12 : h.x - 124;
        hx1 = h.facing === 1 ? h.x + 124 : h.x + 12;
        hy0 = h.y - 118; hy1 = h.y + 4;
      }
    }
  }

  // 2. Sealed Torii Gate interaction in Room 2 (Village Well Courtyard)
  if (rm.sealedGate && !state.gateUnlocked && atkActive && !h.attackHitIds.has('torii_gate')) {
    const gx = rm.sealedGate.x;
    const gy = rm.sealedGate.y;
    if (hx1 >= gx - 52 && hx0 <= gx + 52 && hy1 >= gy - 140 && hy0 <= GROUND_Y) {
      h.attackHitIds.add('torii_gate');
      if (state.hasCrimsonSeal) {
        state.gateUnlocked = true;
        rm.sealedGate = null;
        state.hitstopTimer = 0.08;
        addShake(9.5, 0.28);
        playBreakSfx('jar', true);
        playShardChime(7);
        spawnVfx('hitStar', gx, gy, { scale0: 0.8, scale1: 1.8, dur: 0.34 });
        spawnVfx('pogoRing', gx, gy, { scale0: 0.5, scale1: 2.0, dur: 0.48 });
        spawnVfx('inkSplash', gx, GROUND_Y, { scale0: 0.6, scale1: 1.4, dur: 0.42 });
        spawnInkDroplets(gx, gy, Math.PI, 2.2, 32, 120, 360);
        showBanner('ปลดผนึกประตูโทริอิสำเร็จ', 'จบโซน 1: หมู่บ้านร้างกลางหมอก — เส้นทางสู่โซน 2 เปิดออกแล้ว', 5.0);
        saveProgress();
      } else {
        addShake(4.0, 0.10);
        playBumpSfx();
        spawnVfx('hitStar', gx - 18, gy + 20, { scale0: 0.4, scale1: 0.78, dur: 0.18 });
        showBanner('ประตูโทริอิถูกผนึกด้วยหมึกดำ', 'ต้องตามหา ตราประทับหมึกชาด ในโถงบ่อน้ำใต้ดิน', 3.0);
      }
    }
  }

  // 3. Update & Collide Room Enemies
  const enemies = state.enemies || [];
  for (const en of enemies) {
    if (en.dead) continue;

    if (en.hitTimer > 0) en.hitTimer = Math.max(0, en.hitTimer - dt);

    // Hero Slash vs Enemy
    if (atkActive && !h.attackHitIds.has(en.id)) {
      const ex0 = en.x - en.w * 0.52;
      const ex1 = en.x + en.w * 0.52;
      const ey0 = en.y - en.h;
      const ey1 = en.y;
      if (hx1 >= ex0 && hx0 <= ex1 && hy1 >= ey0 && hy0 <= ey1) {
        h.attackHitIds.add(en.id);
        en.hp -= 1;
        const isKill = en.hp <= 0;
        en.hitTimer = isKill ? 0.20 : 0.16;
        state.hitstopTimer = isKill ? 0.115 : 0.058;
        state.impactFlash = isKill ? 0.14 : 0.07;
        state.impactFlashKill = isKill;
        addShake(isKill ? 11.0 : 5.6, isKill ? 0.24 : 0.13);
        playEnemyHitSfx(isKill);

        const impactX = en.x + (Math.random() - 0.5) * 10;
        const impactY = en.y - en.h * 0.54;
        spawnVfx('hitStar', impactX, impactY, {
          rot: (Math.random() - 0.5) * 0.8,
          scale0: isKill ? 0.85 : 0.64,
          scale1: isKill ? 2.15 : 1.38,
          dur: isKill ? 0.30 : 0.22
        });
        spawnVfx('pogoRing', impactX, impactY, {
          scale0: isKill ? 0.52 : 0.38,
          scale1: isKill ? 1.95 : 1.12,
          dur: isKill ? 0.36 : 0.22
        });
        // High-velocity directional ink spray away from blade (Silksong impact feel!)
        const sprayAng = h.facing === 1 ? -0.22 : Math.PI + 0.22;
        spawnInkDroplets(impactX, impactY, sprayAng, 1.15, isKill ? 24 : 16, 180, 440);

        // Hero recoil or Silksong Pogo Bounce!
        if (!h.onGround && (h.diveActive || h.attackType === 'dive')) {
          h.diveActive = false;
          h.diveSlamTimer = 0;
          h.attackTimer = 0;
          h.attackType = null;
          h.vy = -630;
          h.airDashUsed = false;
          h.airPeakY = h.y;
          h.flipTimer = 0;
          h.flipUsedThisFall = false;
          h.anim = 'jump';
          h.jumpPhase = 'rise';
          h.frame = 0;
          h.frameTimer = 0;
          h.squashX = 0.85;
          h.squashY = 1.18;
          state.slashes = state.slashes.filter(sl => sl.type !== 'dive');
          playPogoSfx();
          spawnVfx('pogoRing', en.x, en.y - en.h * 0.72, { scale0: 0.45, scale1: 1.28, dur: 0.28 });
        } else if (h.onGround) {
          h.vx -= h.facing * 115;
        }

        // Ink Vessel refill
        const inkGain = isKill ? 24 : 12;
        h.ink = Math.min(100, h.ink + inkGain);
        h.inkPulse = 1.0;
        for (let k = 0; k < (isKill ? 5 : 2); k++) {
          state.inkOrbs.push({
            x: en.x + (Math.random() - 0.5) * 26,
            y: en.y - en.h * 0.55,
            vx: (Math.random() - 0.5) * 160,
            vy: -100 - Math.random() * 120,
            t: 0,
            dur: 0.55 + Math.random() * 0.25
          });
        }

        if (isKill) {
          en.dead = true;
          // Heavy Silksong-style multi-layer death ink explosion!
          spawnVfx('inkSplash', en.x - 10, en.y, { scale0: 0.72, scale1: 1.65, dur: 0.42, flip: 1 });
          spawnVfx('inkSplash', en.x + 10, en.y, { scale0: 0.65, scale1: 1.50, dur: 0.38, flip: -1 });
          spawnInkDroplets(en.x, en.y - en.h * 0.5, -Math.PI / 2, Math.PI * 1.9, 28, 160, 460);
          spawnBurstDust(en.x, 12, en.y - 1);
          for (let k = 0; k < 4; k++) {
            const sAng = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
            const sSpd = 130 + Math.random() * 150;
            state.shards.push({
              x: en.x + (Math.random() - 0.5) * 22,
              y: en.y - en.h * 0.55,
              vx: Math.cos(sAng) * sSpd,
              vy: Math.sin(sAng) * sSpd - 100,
              rot: (Math.random() - 0.5) * 0.6,
              floorY: en.y,
              age: 0,
              delay: 0.28 + k * 0.07
            });
          }
          continue;
        } else {
          en.ai = 'hurt';
          en.aiTimer = 0.24;
          en.vx = h.facing * 265;
          en.facing = -h.facing;
        }
      }
    }

    // Enemy AI State Machine
    const dxToHero = h.x - en.x;
    const dyToHero = Math.abs(h.y - en.y);
    const absDx = Math.abs(dxToHero);

    if (en.ai === 'hurt') {
      en.aiTimer -= dt;
      en.vx *= Math.pow(0.015, dt);
      en.x = Math.max(en.minX, Math.min(en.maxX, en.x + en.vx * dt));
      if (en.aiTimer <= 0) {
        en.ai = 'patrol';
        en.vx = 0;
      }
    } else if (en.ai === 'patrol') {
      en.walkPhase += dt * 7.5;
      en.vx = en.facing * 72;
      en.x += en.vx * dt;
      if (en.x <= en.minX) { en.x = en.minX; en.facing = 1; }
      else if (en.x >= en.maxX) { en.x = en.maxX; en.facing = -1; }
      // Spot hero within lunge range on same elevation
      if (absDx < 200 && dyToHero < 75 && h.deathTimer <= 0) {
        en.facing = dxToHero >= 0 ? 1 : -1;
        en.ai = 'telegraph';
        en.aiTimer = 0.44;
        en.vx = 0;
      }
    } else if (en.ai === 'telegraph') {
      en.aiTimer -= dt;
      en.vx = 0;
      if (en.aiTimer <= 0) {
        en.ai = 'lunge';
        en.aiTimer = 0.28;
        en.vx = en.facing * 310;
        playInkSlashSfx('fwd1');
        spawnInkDroplets(en.x + en.facing * 24, en.y - 54, en.facing === 1 ? 0 : Math.PI, 0.7, 6, 90, 190);
      }
    } else if (en.ai === 'lunge') {
      en.aiTimer -= dt;
      en.x = Math.max(en.minX - 24, Math.min(en.maxX + 24, en.x + en.vx * dt));
      en.vx *= Math.pow(0.12, dt);
      if (en.aiTimer <= 0) {
        en.ai = 'recover';
        en.aiTimer = 0.48;
        en.vx = 0;
      }
    } else if (en.ai === 'recover') {
      en.aiTimer -= dt;
      if (en.aiTimer <= 0) {
        en.ai = 'patrol';
      }
    }

    // Enemy Contact / Lunge Damage vs Hero (respects i-frames, dash invuln? keep dash vulnerable or slight grace, and hurt/death state)
    if (h.hurtTimer <= 0 && h.deathTimer <= 0 && h.invulnTimer <= 0 && en.ai !== 'hurt') {
      const reachX = en.ai === 'lunge' ? 54 : 34;
      const hitX = Math.abs(h.x - (en.x + (en.ai === 'lunge' ? en.facing * 18 : 0))) < reachX;
      const hitY = h.y > en.y - en.h + 14 && h.y - 90 < en.y;
      if (hitX && hitY) {
        const knockDir = h.x >= en.x ? 1 : -1;
        h.invulnTimer = 1.15;
        triggerHurt(knockDir);
      }
    }
  }
}
