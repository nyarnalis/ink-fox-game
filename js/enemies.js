// =========================================================
// ENEMIES (INK HUSK, LANTERN WISP, INK CRAWLER),
// ZONE 1 MINI-BOSS (THE DROWNED WARDEN) & PROGRESSION
// =========================================================
import { state, GROUND_Y, ARENA_LEFT } from './config.js';
import {
  playBreakSfx, playBumpSfx, playPogoSfx, playShardChime,
  playInkSlashSfx, playEnemyHitSfx, playBossRoarSfx,
  playParrySfx, playTempleBellSfx, playWorldClankSfx
} from './audio.js';
import { spawnVfx, addShake, spawnInkDroplets, spawnBurstDust, spawnFootDust } from './vfx.js';
import { currentRoom, getGroundYAt } from './rooms.js';

const LEGACY_SAVE_KEY = 'ink_fox_bamboo_ravine_v1';
const SAVE_KEY = 'ink_fox_sumi_washi_v2';

export function resetProgress() {
  try {
    localStorage.removeItem(LEGACY_SAVE_KEY);
    localStorage.removeItem(SAVE_KEY);
  } catch (_) {}
  state.hasCrimsonSeal = false;
  state.gateUnlocked = false;
  state.bossGateUnlocked = false;
  state.bossDefeated = false;
  state.unlockedGates = {};
  state.brokenIds = {};
  state.collectedIds = {};
  state.benchRoomId = 0;
  state.benchX = 1260;
  state.benchY = 520;
  state.visitedRooms = [0];
  state.zoneTitleShown = false;
  state.upgrades = {
    brushOil: false,
    foxMask: false,
    magnetCharm: false,
    inkBell: false
  };
  state.hero.shards = 0;
  state.hero.maxHp = 5;
  state.hero.hp = 5;
  state.hero.ink = 36;
  state.hero.inkDisplay = 36;
}

export function saveProgress() {
  try {
    const payload = {
      hasCrimsonSeal: state.hasCrimsonSeal,
      gateUnlocked: state.gateUnlocked,
      bossGateUnlocked: state.bossGateUnlocked,
      bossDefeated: state.bossDefeated,
      unlockedGates: state.unlockedGates,
      brokenIds: state.brokenIds,
      collectedIds: state.collectedIds,
      benchRoomId: state.benchRoomId,
      benchX: state.benchX,
      benchY: state.benchY,
      visitedRooms: state.visitedRooms,
      upgrades: state.upgrades,
      shards: state.hero.shards
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

export function loadProgress() {
  try {
    // Clean up legacy mossy-cave save so players start fresh in the rebuilt Sumi-e world
    localStorage.removeItem(LEGACY_SAVE_KEY);
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') {
      if (data.hasCrimsonSeal) state.hasCrimsonSeal = true;
      if (data.gateUnlocked) state.gateUnlocked = true;
      if (data.bossGateUnlocked) state.bossGateUnlocked = true;
      if (data.bossDefeated) state.bossDefeated = true;
      if (data.unlockedGates && typeof data.unlockedGates === 'object') Object.assign(state.unlockedGates, data.unlockedGates);
      if (data.brokenIds && typeof data.brokenIds === 'object') Object.assign(state.brokenIds, data.brokenIds);
      if (data.collectedIds && typeof data.collectedIds === 'object') Object.assign(state.collectedIds, data.collectedIds);
      if (typeof data.benchRoomId === 'number') state.benchRoomId = data.benchRoomId;
      if (typeof data.benchX === 'number') state.benchX = data.benchX;
      if (typeof data.benchY === 'number') state.benchY = data.benchY;
      if (Array.isArray(data.visitedRooms)) state.visitedRooms = data.visitedRooms;
      if (data.upgrades && typeof data.upgrades === 'object') {
        Object.assign(state.upgrades, data.upgrades);
        if (state.upgrades.foxMask) {
          state.hero.maxHp = 6;
          state.hero.hp = Math.min(6, Math.max(state.hero.hp, 6));
        }
      }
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

export function spawnRollingShards(x, y, floorY, count) {
  for (let k = 0; k < count; k++) {
    const sAng = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.45;
    const sSpd = 120 + Math.random() * 175;
    state.shards.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 14 - Math.random() * 24,
      vx: Math.cos(sAng) * sSpd,
      vy: Math.sin(sAng) * sSpd - 80,
      rot: (Math.random() - 0.5) * 1.4,
      floorY,
      age: 0,
      bounces: 0,
      grounded: false
    });
  }
}

export function createEnemy(id, x, y, minX, maxX, facing = -1, type = 'inkHusk') {
  if (type === 'lanternWisp') {
    return {
      id, type,
      x, y, baseY: y,
      vx: 0, vy: 0,
      minX, maxX,
      w: 58, h: 92,
      hp: 2, maxHp: 2,
      facing,
      ai: 'patrol',
      aiTimer: 1.1 + Math.random() * 0.8,
      hitTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      dead: false
    };
  }
  if (type === 'inkCrawler') {
    return {
      id, type,
      x, y,
      vx: 0,
      minX, maxX,
      w: 76, h: 64,
      hp: 3, maxHp: 3,
      facing,
      ai: 'patrol',
      aiTimer: 0,
      hitTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      dead: false
    };
  }
  return {
    id, type: 'inkHusk',
    x, y,
    vx: 0,
    minX, maxX,
    w: 62, h: 112,
    hp: 3, maxHp: 3,
    facing,
    ai: 'patrol',
    aiTimer: 0,
    hitTimer: 0,
    walkPhase: Math.random() * Math.PI * 2,
    dead: false
  };
}

export function createDrownedWarden() {
  return {
    id: 'boss_drowned_warden',
    name: 'ผู้พิทักษ์จมหมึก',
    sub: 'THE DROWNED WARDEN',
    x: 1160,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    w: 92,
    h: 178,
    hp: 18,
    maxHp: 18,
    facing: -1,
    phase: 1,
    active: false,
    ai: 'idle', // 'idle' | 'stalk' | 'telegraph_cleave' | 'cleave' | 'telegraph_leap' | 'leap_air' | 'slam_recover' | 'telegraph_thrust' | 'thrust' | 'stagger'
    aiTimer: 0.9,
    hitTimer: 0,
    walkPhase: 0,
    dead: false
  };
}

function getHeroAttackBox() {
  const h = state.hero;
  const attacking = (h.attackTimer > 0 && h.attackDuration > 0) || h.diveActive || h.diveSlamTimer > 0;
  if (!attacking) return null;
  const inWindow = h.diveActive || h.diveSlamTimer > 0 || (() => {
    const ap = 1 - (h.attackTimer / h.attackDuration);
    return ap >= 0.12 && ap <= 0.68;
  })();
  if (!inWindow) return null;
  if (h.attackType === 'up') {
    return { x0: h.x - 84, x1: h.x + 84, y0: h.y - 168, y1: h.y - 12 };
  }
  if (h.attackType === 'down' || h.diveActive || h.diveSlamTimer > 0) {
    return { x0: h.x - 76, x1: h.x + 76, y0: h.y - 44, y1: h.y + 42 };
  }
  const reach = h.attackType === 'fwdRun' ? 106 : 128;
  return {
    x0: h.facing === 1 ? h.x - 16 : h.x - reach,
    x1: h.facing === 1 ? h.x + reach : h.x + 16,
    y0: h.y - 114,
    y1: h.y + 4
  };
}

function applyPogoOrRecoil(targetX, targetTopY) {
  const h = state.hero;
  if (!h.onGround && (h.diveActive || h.attackType === 'dive' || h.attackType === 'down')) {
    h.diveActive = false;
    h.diveSlamTimer = 0;
    h.vy = -630;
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
    spawnVfx('pogoRing', targetX, targetTopY, { scale0: 0.45, scale1: 1.28, dur: 0.28 });
  } else if (h.onGround) {
    h.vx -= h.facing * 95;
  }
}

export function updateEnemiesAndProgression(dt, triggerHurt) {
  const h = state.hero;
  const rm = currentRoom();

  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);

  const heroDmg = state.upgrades.brushOil ? 2 : 1;
  const inkMul = state.upgrades.inkBell ? 1.5 : 1.0;

  // 1. Crimson Ink Seal Relic pickup (drops in Boss Arena after defeating Boss!)
  if (rm.relic && !state.hasCrimsonSeal && ((rm.id !== 1 && rm.id !== 6) || state.bossDefeated)) {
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
      showBanner('ได้รับ ตราประทับหมึกชาด', 'มุ่งหน้าสู่ประตูโทริอิริมผาฝั่งตะวันออก', 4.4);
      saveProgress();
    }
  }

  // 1a. Collectible upgrades & relics placed around the ravine (Mask Fragment, Magnet Charm, etc.)
  if (state.pickups && state.pickups.length > 0) {
    for (const pk of state.pickups) {
      if (pk.collected) continue;
      const py = pk.y - 44;
      if (Math.hypot(h.x - pk.x, (h.y - 50) - py) < 54) {
        pk.collected = true;
        state.collectedIds[pk.id] = true;
        if (pk.kind === 'foxMask') {
          state.upgrades.foxMask = true;
          h.maxHp = 6;
          h.hp = 6;
        } else if (pk.kind === 'magnetCharm') {
          state.upgrades.magnetCharm = true;
        } else if (pk.kind === 'brushOil') {
          state.upgrades.brushOil = true;
        } else if (pk.kind === 'inkBell') {
          state.upgrades.inkBell = true;
        }
        h.ink = 100;
        h.inkPulse = 1.0;
        addShake(5.0, 0.15);
        playShardChime(7);
        spawnVfx('pogoRing', pk.x, py, { scale0: 0.45, scale1: 1.75, dur: 0.48 });
        spawnInkDroplets(pk.x, py, -Math.PI / 2, Math.PI * 2, 16, 80, 230);
        showBanner(pk.name || 'ได้รับของวิเศษ!', pk.sub || '', 4.0);
        saveProgress();
      }
    }
  }

  // Decay visual timers on interactive setpieces
  if (state.pogoNodes) {
    for (const pn of state.pogoNodes) {
      if (pn.pulse > 0) pn.pulse = Math.max(0, pn.pulse - dt * 3.8);
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.hitTimer > 0) br.hitTimer = Math.max(0, br.hitTimer - dt);
      if (br.shake > 0.05) br.shake *= Math.pow(0.001, dt);
      else br.shake = 0;
    }
  }
  if (state.gates) {
    for (const gt of state.gates) {
      const target = gt.open ? 1 : 0;
      if (gt.openFrac === undefined) gt.openFrac = target;
      gt.openFrac += (target - gt.openFrac) * Math.min(1, dt * 6.5);
    }
  }
  if (state.levers) {
    for (const lv of state.levers) {
      if (lv.hitTimer > 0) lv.hitTimer = Math.max(0, lv.hitTimer - dt);
      if (lv.swing > 0.01) lv.swing *= Math.pow(0.08, dt);
      else lv.swing = 0;
    }
  }

  const atkBox = getHeroAttackBox();

  // 1a2. Pogo Bounce Blooms (sp_pogo_bloom) — downward/any slash bounces fox cleanly upward!
  if (atkBox && state.pogoNodes && state.pogoNodes.length > 0) {
    for (const pn of state.pogoNodes) {
      if (h.attackHitIds.has(pn.id)) continue;
      if (atkBox.x1 >= pn.x - 58 && atkBox.x0 <= pn.x + 58 && atkBox.y1 >= pn.y - 44 && atkBox.y0 <= pn.y + 38) {
        h.attackHitIds.add(pn.id);
        pn.pulse = 1.0;
        h.diveActive = false;
        h.diveSlamTimer = 0;
        h.attackTimer = 0;
        h.attackType = null;
        h.vy = -665;
        h.airDashUsed = false;
        h.airPeakY = h.y;
        h.flipTimer = 0;
        h.flipUsedThisFall = false;
        h.anim = 'jump';
        h.jumpPhase = 'rise';
        h.frame = 0;
        h.frameTimer = 0;
        h.squashX = 0.84;
        h.squashY = 1.20;
        h.ink = Math.min(100, h.ink + 6);
        state.slashes = state.slashes.filter(sl => sl.type !== 'dive');
        state.hitstopTimer = 0.032;
        addShake(2.8, 0.07);
        playPogoSfx();
        spawnVfx('pogoRing', pn.x, pn.y - 8, { scale0: 0.45, scale1: 1.45, dur: 0.30 });
        spawnVfx('hitStar', pn.x, pn.y - 6, { scale0: 0.4, scale1: 0.9, dur: 0.16 });
      }
    }
  }

  // 1a3. Breakable barriers, cracked walls, Dive-Slash cracked floors & crystal shard clusters!
  if (atkBox && state.breakables && state.breakables.length > 0) {
    for (const br of state.breakables) {
      if (br.broken || h.attackHitIds.has(br.id)) continue;
      let bx0, bx1, by0, by1;
      if (br.kind === 'crackedFloor') {
        bx0 = br.x0 - 8; bx1 = br.x1 + 8; by0 = br.y - 34; by1 = br.y + 52;
      } else {
        const bw = br.w || 66;
        const bh = br.h || 200;
        bx0 = br.x - bw * 0.58; bx1 = br.x + bw * 0.58; by0 = br.y - bh; by1 = br.y + 6;
      }
      if (atkBox.x1 >= bx0 && atkBox.x0 <= bx1 && atkBox.y1 >= by0 && atkBox.y0 <= by1) {
        h.attackHitIds.add(br.id);
        if (br.kind === 'crackedFloor') {
          if (!h.diveActive && h.diveSlamTimer <= 0) {
            // Gentle hint when regular slashing a cracked floor
            br.hitTimer = 0.14;
            br.shake = 4;
            playWorldClankSfx('stone');
            spawnVfx('hitStar', (br.x0 + br.x1) * 0.5, br.y, { scale0: 0.35, scale1: 0.72, dur: 0.16 });
            showBanner('พื้นศิลามีรอยร้าว', 'กระโดดแล้วกด ลง + โจมตี (Dive-Slash) เพื่อทุบทะลุ', 2.8);
            continue;
          }
          br.hp = 0;
        } else {
          br.hp -= (br.kind === 'shardCluster' ? 1 : heroDmg);
        }
        br.hitTimer = 0.14;
        br.shake = 8;
        const ix = br.kind === 'crackedFloor' ? (br.x0 + br.x1) * 0.5 : br.x;
        const iy = br.kind === 'crackedFloor' ? br.y : (br.y - (br.h || 140) * 0.48);
        const isBroken = br.hp <= 0;
        state.hitstopTimer = isBroken ? 0.08 : 0.042;
        addShake(isBroken ? 8.5 : 4.0, isBroken ? 0.24 : 0.10);
        playBreakSfx(br.kind === 'vineBarrier' ? 'crate' : 'jar', isBroken);
        spawnVfx('hitStar', ix, iy, { scale0: 0.55, scale1: isBroken ? 1.75 : 1.0, dur: 0.22 });
        spawnBurstDust(ix, isBroken ? 16 : 6, iy);
        spawnInkDroplets(ix, iy, h.facing === 1 ? 0 : Math.PI, 1.8, isBroken ? 22 : 8, 90, 290);
        if (isBroken) {
          br.broken = true;
          state.brokenIds[br.id] = true;
          if (br.kind === 'shardCluster') {
            spawnRollingShards(ix, iy, br.y, br.shards || 6);
            playShardChime(5);
          } else if (br.kind === 'crackedFloor') {
            h.onGround = false;
            h.vy = 260;
            h.diveActive = false;
            h.diveSlamTimer = 0;
            spawnVfx('pogoRing', ix, br.y + 8, { scale0: 0.5, scale1: 1.9, dur: 0.36 });
          } else {
            spawnRollingShards(ix, iy, br.y, 2);
          }
          saveProgress();
        } else if (br.kind !== 'crackedFloor' && h.onGround) {
          h.vx -= h.facing * 95;
        }
      }
    }
  }

  // 1a4. Ancient Bells & Mechanical Gate Levers (unlock target stone grate!)
  if (atkBox && state.levers && state.levers.length > 0) {
    for (const lv of state.levers) {
      if (h.attackHitIds.has(lv.id)) continue;
      const bw = lv.kind === 'bell' ? 88 : 68;
      const bh = lv.kind === 'bell' ? 165 : 112;
      if (atkBox.x1 >= lv.x - bw * 0.5 && atkBox.x0 <= lv.x + bw * 0.5 && atkBox.y1 >= lv.y - bh && atkBox.y0 <= lv.y + 6) {
        h.attackHitIds.add(lv.id);
        lv.hitTimer = 0.22;
        lv.swing = 1.0;
        const already = !!state.unlockedGates[lv.unlocks];
        state.hitstopTimer = already ? 0.04 : 0.085;
        addShake(already ? 3.5 : 8.5, already ? 0.12 : 0.32);
        if (lv.kind === 'bell') playTempleBellSfx();
        else playWorldClankSfx('metal');
        spawnVfx('pogoRing', lv.x, lv.y - bh * 0.55, { scale0: 0.45, scale1: 2.1, dur: 0.52 });
        spawnVfx('hitStar', lv.x, lv.y - bh * 0.55, { scale0: 0.55, scale1: 1.4, dur: 0.24 });
        if (!already) {
          lv.activated = true;
          state.unlockedGates[lv.unlocks] = true;
          if (state.gates) {
            for (const gt of state.gates) {
              if (gt.id === lv.unlocks) gt.open = true;
            }
          }
          showBanner(lv.bannerTitle || 'กลไกเปิดออกแล้ว!', lv.bannerSub || '', 4.0);
          saveProgress();
        }
      }
    }
  }

  // 1a5. Clank feedback when slashing a locked stone grate
  if (atkBox && state.gates && state.gates.length > 0) {
    for (const gt of state.gates) {
      if (gt.open || h.attackHitIds.has(gt.id)) continue;
      if (atkBox.x1 >= gt.x - 58 && atkBox.x0 <= gt.x + 58 && atkBox.y1 >= gt.y - (gt.h || 210) && atkBox.y0 <= gt.y) {
        h.attackHitIds.add(gt.id);
        addShake(4.0, 0.11);
        playWorldClankSfx('metal');
        spawnVfx('hitStar', gt.x - h.facing * 42, h.y - 54, { scale0: 0.4, scale1: 0.88, dur: 0.18 });
        if (h.onGround) h.vx -= h.facing * 95;
        showBanner('ประตูศิลาล็อกแน่น', gt.hint || 'ลองออกสำรวจหาคันโยกหรือระฆังปลดล็อก', 3.0);
      }
    }
  }

  // 1b. Underground Unlock Shrine Bell (legacy Room 1 compatibility)
  if (rm.unlockBell && !state.bossGateUnlocked && atkBox && !h.attackHitIds.has('unlock_bell')) {
    const bx = rm.unlockBell.x;
    const by = rm.unlockBell.y;
    if (atkBox.x1 >= bx - 46 && atkBox.x0 <= bx + 46 && atkBox.y1 >= by - 120 && atkBox.y0 <= by) {
      h.attackHitIds.add('unlock_bell');
      state.bossGateUnlocked = true;
      rm.lockedBossGate = null;
      state.hitstopTimer = 0.085;
      addShake(8.5, 0.32);
      playTempleBellSfx();
      spawnVfx('pogoRing', bx, by - 58, { scale0: 0.45, scale1: 2.2, dur: 0.55 });
      spawnVfx('hitStar', bx, by - 58, { scale0: 0.6, scale1: 1.5, dur: 0.28 });
      showBanner('เสียงระฆังก้องทั่วถ้ำใต้ดิน', 'ประตูโถงผู้พิทักษ์ฝั่งขวาเปิดออกแล้ว', 4.2);
      saveProgress();
    }
  }

  // 1c. Locked Underground Boss Gate (legacy Room 1 compatibility)
  if (rm.lockedBossGate && !state.bossGateUnlocked && atkBox && !h.attackHitIds.has('locked_boss_gate')) {
    const gx = rm.lockedBossGate.x;
    if (atkBox.x1 >= gx - 36 && atkBox.x0 <= gx + 36 && atkBox.y1 >= GROUND_Y - 220 && atkBox.y0 <= GROUND_Y) {
      h.attackHitIds.add('locked_boss_gate');
      addShake(4.2, 0.11);
      playWorldClankSfx('metal');
      spawnVfx('hitStar', gx - 12, h.y - 54, { scale0: 0.42, scale1: 0.92, dur: 0.18 });
      if (h.onGround) h.vx -= h.facing * 95;
      showBanner('ประตูเหล็กล็อกแน่น', 'ลองออกสำรวจถ้ำฝั่งซ้ายเพื่อหาระฆังปลดล็อก', 3.2);
    }
  }

  // 2. Sealed Torii Gate interaction (legacy Surface Courtyard)
  if (rm.sealedGate && !state.gateUnlocked && atkBox && !h.attackHitIds.has('torii_gate')) {
    const gx = rm.sealedGate.x;
    const gy = rm.sealedGate.y;
    if (atkBox.x1 >= gx - 52 && atkBox.x0 <= gx + 52 && atkBox.y1 >= gy - 140 && atkBox.y0 <= GROUND_Y) {
      h.attackHitIds.add('torii_gate');
      if (state.hasCrimsonSeal) {
        state.gateUnlocked = true;
        rm.sealedGate = null;
        state.hitstopTimer = 0.095;
        state.impactFlash = 0.16;
        state.impactFlashKill = true;
        addShake(11.0, 0.30);
        playEnemyHitSfx(true);
        playShardChime(7);
        spawnVfx('hitStar', gx, gy, { scale0: 0.85, scale1: 2.0, dur: 0.36 });
        spawnVfx('pogoRing', gx, gy, { scale0: 0.5, scale1: 2.2, dur: 0.50 });
        spawnVfx('inkSplash', gx, GROUND_Y, { scale0: 0.7, scale1: 1.6, dur: 0.46 });
        spawnInkDroplets(gx, gy, Math.PI, 2.2, 36, 140, 380);
        showBanner('ปลดผนึกประตูโทริอิสำเร็จ', 'จบโซน 1: หมู่บ้านจมหมึก — เส้นทางสู่โซน 2 เปิดออกแล้ว', 5.4);
        saveProgress();
      } else {
        addShake(4.2, 0.10);
        playBumpSfx();
        spawnVfx('hitStar', gx - 18, gy + 20, { scale0: 0.4, scale1: 0.82, dur: 0.18 });
        showBanner('ประตูโทริอิถูกผนึกด้วยหมึกดำ', 'โค่นผู้พิทักษ์ใต้โถงบ่อน้ำเพื่อชิง ตราประทับหมึกชาด', 3.4);
      }
    }
  }

  // 3. Update & Collide Enemy Projectiles (Lantern Wisp orbs & Boss ink waves)
  for (let i = state.enemyProjectiles.length - 1; i >= 0; i--) {
    const pr = state.enemyProjectiles[i];
    pr.life -= dt;
    if (pr.life <= 0) { state.enemyProjectiles.splice(i, 1); continue; }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    const prFloor = getGroundYAt(pr.x);
    if (pr.x < 20 || pr.x > state.worldW - 20 || pr.y > prFloor + 20) {
      spawnInkDroplets(pr.x, Math.min(pr.y, prFloor - 4), -Math.PI / 2, 1.8, 5, 45, 130);
      state.enemyProjectiles.splice(i, 1);
      continue;
    }
    if (atkBox && !pr.unparryable && pr.x + pr.r >= atkBox.x0 && pr.x - pr.r <= atkBox.x1 && pr.y + pr.r >= atkBox.y0 && pr.y - pr.r <= atkBox.y1) {
      spawnVfx('hitStar', pr.x, pr.y, { scale0: 0.35, scale1: 0.8, dur: 0.16 });
      spawnInkDroplets(pr.x, pr.y, h.facing === 1 ? 0 : Math.PI, 1.2, 8, 90, 220);
      playParrySfx();
      state.enemyProjectiles.splice(i, 1);
      continue;
    }
    if (h.hurtTimer <= 0 && h.deathTimer <= 0 && h.invulnTimer <= 0) {
      if (Math.hypot(h.x - pr.x, (h.y - 52) - pr.y) < pr.r + 24) {
        const kDir = pr.vx >= 0 ? 1 : -1;
        h.invulnTimer = 1.15;
        triggerHurt(kDir);
        state.enemyProjectiles.splice(i, 1);
      }
    }
  }

  // 4. Update & Collide Standard Room Enemies
  const enemies = state.enemies || [];
  for (const en of enemies) {
    if (en.dead) continue;
    if (en.hitTimer > 0) en.hitTimer = Math.max(0, en.hitTimer - dt);

    // Hero Attack vs Enemy (includes Silksong Parry Clash if enemy is lunging!)
    if (atkBox && !h.attackHitIds.has(en.id)) {
      const ex0 = en.x - en.w * 0.55;
      const ex1 = en.x + en.w * 0.55;
      const ey0 = en.type === 'lanternWisp' ? en.y - en.h * 0.6 : en.y - en.h;
      const ey1 = en.type === 'lanternWisp' ? en.y + en.h * 0.45 : en.y;
      if (atkBox.x1 >= ex0 && atkBox.x0 <= ex1 && atkBox.y1 >= ey0 && atkBox.y0 <= ey1) {
        h.attackHitIds.add(en.id);
        const isParry = en.ai === 'lunge';
        en.hp -= heroDmg;
        const isKill = en.hp <= 0;
        en.hitTimer = isKill ? 0.22 : 0.16;
        state.hitstopTimer = isKill ? 0.115 : (isParry ? 0.08 : 0.058);
        state.impactFlash = isKill ? 0.14 : (isParry ? 0.10 : 0.07);
        state.impactFlashKill = isKill;
        addShake(isKill ? 11.0 : (isParry ? 7.2 : 5.6), isKill ? 0.24 : 0.14);
        if (isParry) {
          playParrySfx();
          h.invulnTimer = Math.max(h.invulnTimer, 0.38);
        }
        playEnemyHitSfx(isKill);

        const impactX = en.x + (Math.random() - 0.5) * 10;
        const impactY = en.type === 'lanternWisp' ? en.y : en.y - en.h * 0.54;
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
        const sprayAng = h.facing === 1 ? -0.22 : Math.PI + 0.22;
        spawnInkDroplets(impactX, impactY, sprayAng, 1.15, isKill ? 24 : 16, 180, 440);

        applyPogoOrRecoil(en.x, ey0 + 18);

        const inkGain = Math.round((isKill ? 24 : 12) * inkMul);
        h.ink = Math.min(100, h.ink + inkGain);
        h.inkPulse = 1.0;
        for (let k = 0; k < (isKill ? 5 : 2); k++) {
          state.inkOrbs.push({
            x: impactX + (Math.random() - 0.5) * 26,
            y: impactY,
            vx: (Math.random() - 0.5) * 160,
            vy: -100 - Math.random() * 120,
            t: 0,
            dur: 0.55 + Math.random() * 0.25
          });
        }

        if (isKill) {
          en.dead = true;
          const floorY = en.type === 'lanternWisp' ? getGroundYAt(en.x) : en.y;
          spawnVfx('inkSplash', en.x - 10, floorY, { scale0: 0.72, scale1: 1.65, dur: 0.42, flip: 1 });
          spawnVfx('inkSplash', en.x + 10, floorY, { scale0: 0.65, scale1: 1.50, dur: 0.38, flip: -1 });
          spawnInkDroplets(impactX, impactY, -Math.PI / 2, Math.PI * 1.9, 28, 160, 460);
          spawnBurstDust(en.x, 12, floorY - 1);
          spawnRollingShards(impactX, impactY, floorY, 4);
          continue;
        } else {
          en.ai = 'hurt';
          en.aiTimer = 0.22;
          en.vx = h.facing * 270;
          en.facing = -h.facing;
        }
      }
    }

    // Per-archetype AI (sharp & dangerous if player is careless!)
    const dxToHero = h.x - en.x;
    const absDx = Math.abs(dxToHero);
    const dyToHero = Math.abs((h.y - 50) - (en.type === 'lanternWisp' ? en.y : en.y - 48));

    if (en.type === 'lanternWisp') {
      en.walkPhase += dt * 4.5;
      en.y = en.baseY + Math.sin(en.walkPhase) * 16;
      if (en.ai === 'hurt') {
        en.aiTimer -= dt;
        en.vx *= Math.pow(0.02, dt);
        en.x = Math.max(en.minX, Math.min(en.maxX, en.x + en.vx * dt));
        if (en.aiTimer <= 0) { en.ai = 'patrol'; en.aiTimer = 0.9; }
      } else if (en.ai === 'patrol') {
        en.x += en.facing * 68 * dt;
        if (en.x <= en.minX) { en.x = en.minX; en.facing = 1; }
        else if (en.x >= en.maxX) { en.x = en.maxX; en.facing = -1; }
        en.aiTimer -= dt;
        if (en.aiTimer <= 0 && absDx < 420 && h.deathTimer <= 0) {
          en.facing = dxToHero >= 0 ? 1 : -1;
          en.ai = 'telegraph';
          en.aiTimer = 0.48;
        }
      } else if (en.ai === 'telegraph') {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) {
          en.ai = 'lunge';
          en.aiTimer = 0.30;
          const ang = Math.atan2((h.y - 54) - en.y, h.x - en.x);
          const spd = 290;
          state.enemyProjectiles.push({
            x: en.x + en.facing * 26,
            y: en.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 11,
            life: 2.4,
            kind: 'orb'
          });
          playInkSlashSfx('fwd1');
          spawnInkDroplets(en.x + en.facing * 26, en.y, ang, 0.5, 6, 70, 160);
        }
      } else {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) { en.ai = 'patrol'; en.aiTimer = 1.6; }
      }
    } else if (en.type === 'inkCrawler') {
      if (en.ai === 'hurt') {
        en.aiTimer -= dt;
        en.vx *= Math.pow(0.015, dt);
        en.x = Math.max(en.minX, Math.min(en.maxX, en.x + en.vx * dt));
        if (en.aiTimer <= 0) en.ai = 'patrol';
      } else if (en.ai === 'patrol') {
        en.walkPhase += dt * 11;
        en.vx = en.facing * 118;
        en.x += en.vx * dt;
        if (en.x <= en.minX) { en.x = en.minX; en.facing = 1; }
        else if (en.x >= en.maxX) { en.x = en.maxX; en.facing = -1; }
        if (absDx < 240 && dyToHero < 64 && h.deathTimer <= 0) {
          en.facing = dxToHero >= 0 ? 1 : -1;
          en.ai = 'telegraph';
          en.aiTimer = 0.34;
          en.vx = 0;
        }
      } else if (en.ai === 'telegraph') {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) {
          en.ai = 'lunge';
          en.aiTimer = 0.38;
          en.vx = en.facing * 390;
          spawnFootDust(en.x, en.facing, 5, 1.2, en.y - 1);
        }
      } else if (en.ai === 'lunge') {
        en.aiTimer -= dt;
        en.x = Math.max(en.minX, Math.min(en.maxX, en.x + en.vx * dt));
        en.vx *= Math.pow(0.24, dt);
        if (en.aiTimer <= 0) { en.ai = 'recover'; en.aiTimer = 0.42; en.vx = 0; }
      } else {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) en.ai = 'patrol';
      }
    } else {
      // Ink Husk: crisp patrol -> aggro telegraph -> fast claw lunge -> recover
      if (en.ai === 'hurt') {
        en.aiTimer -= dt;
        en.vx *= Math.pow(0.015, dt);
        en.x = Math.max(en.minX, Math.min(en.maxX, en.x + en.vx * dt));
        if (en.aiTimer <= 0) { en.ai = 'patrol'; en.vx = 0; }
      } else if (en.ai === 'patrol') {
        en.walkPhase += dt * 8.5;
        en.vx = en.facing * 86;
        en.x += en.vx * dt;
        if (en.x <= en.minX) { en.x = en.minX; en.facing = 1; }
        else if (en.x >= en.maxX) { en.x = en.maxX; en.facing = -1; }
        if (absDx < 230 && dyToHero < 75 && h.deathTimer <= 0) {
          en.facing = dxToHero >= 0 ? 1 : -1;
          en.ai = 'telegraph';
          en.aiTimer = 0.38;
          en.vx = 0;
        }
      } else if (en.ai === 'telegraph') {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) {
          en.ai = 'lunge';
          en.aiTimer = 0.28;
          en.vx = en.facing * 365;
          playInkSlashSfx('fwd1');
          spawnInkDroplets(en.x + en.facing * 26, en.y - 54, en.facing === 1 ? 0 : Math.PI, 0.7, 7, 100, 220);
        }
      } else if (en.ai === 'lunge') {
        en.aiTimer -= dt;
        en.x = Math.max(en.minX - 24, Math.min(en.maxX + 24, en.x + en.vx * dt));
        en.vx *= Math.pow(0.12, dt);
        if (en.aiTimer <= 0) { en.ai = 'recover'; en.aiTimer = 0.42; en.vx = 0; }
      } else {
        en.aiTimer -= dt;
        if (en.aiTimer <= 0) en.ai = 'patrol';
      }
    }

    // Contact / Lunge Damage vs Hero
    if (h.hurtTimer <= 0 && h.deathTimer <= 0 && h.invulnTimer <= 0 && en.ai !== 'hurt') {
      const reachX = en.ai === 'lunge' ? (en.w * 0.75 + 16) : (en.w * 0.48 + 8);
      const hitX = Math.abs(h.x - (en.x + (en.ai === 'lunge' ? en.facing * 16 : 0))) < reachX;
      const topY = en.type === 'lanternWisp' ? en.y - en.h * 0.45 : en.y - en.h + 14;
      const botY = en.type === 'lanternWisp' ? en.y + en.h * 0.4 : en.y;
      if (hitX && h.y > topY && h.y - 88 < botY) {
        h.invulnTimer = 1.15;
        triggerHurt(h.x >= en.x ? 1 : -1);
      }
    }
  }

  // 5. ZONE 1 MINI-BOSS: THE DROWNED WARDEN (Underground Boss Arena: x = 3360..5040)
  const boss = state.boss;
  if (boss && !boss.dead) {
    if (boss.hitTimer > 0) boss.hitTimer = Math.max(0, boss.hitTimer - dt);

    const bossMinX = boss.minX || 3460;
    const bossMaxX = boss.maxX || (state.arenaRight - 40);
    if (!boss.active && h.x > (rm.bossArenaMinX || 3360) + 220) {
      boss.active = true;
      boss.ai = 'stalk';
      boss.aiTimer = 0.85;
      playBossRoarSfx();
      addShake(7.5, 0.28);
      showBanner(boss.name || 'ผู้เฝ้าวิหารยอดผา', boss.sub || 'CLIFFSIDE SANCTUM WARDEN', 3.4);
    }

    // Hero Attack vs Boss (includes Silksong Parry / Clash during Boss cleave & thrust!)
    if (atkBox && !h.attackHitIds.has(boss.id)) {
      const bx0 = boss.x - boss.w * 0.55;
      const bx1 = boss.x + boss.w * 0.55;
      const by0 = boss.y - boss.h;
      const by1 = boss.y;
      if (atkBox.x1 >= bx0 && atkBox.x0 <= bx1 && atkBox.y1 >= by0 && atkBox.y0 <= by1) {
        h.attackHitIds.add(boss.id);
        const isParry = (boss.ai === 'cleave' || boss.ai === 'thrust');
        boss.hp -= heroDmg;
        const isKill = boss.hp <= 0;
        boss.hitTimer = isKill ? 0.30 : (isParry ? 0.22 : 0.14);
        state.hitstopTimer = isKill ? 0.16 : (isParry ? 0.085 : 0.055);
        state.impactFlash = isKill ? 0.22 : (isParry ? 0.13 : 0.07);
        state.impactFlashKill = isKill;
        addShake(isKill ? 14.0 : (isParry ? 8.0 : 5.5), isKill ? 0.45 : (isParry ? 0.18 : 0.13));

        if (isParry && !isKill) {
          playParrySfx();
          h.invulnTimer = Math.max(h.invulnTimer, 0.44);
          boss.vx = -boss.facing * 220;
          boss.ai = 'stagger';
          boss.aiTimer = 0.42;
        } else {
          playEnemyHitSfx(isKill);
        }

        const ix = boss.x + (Math.random() - 0.5) * 16;
        const iy = boss.y - boss.h * 0.54;
        spawnVfx('hitStar', ix, iy, {
          rot: (Math.random() - 0.5) * 0.8,
          scale0: isKill ? 1.1 : (isParry ? 0.92 : 0.65),
          scale1: isKill ? 2.6 : (isParry ? 2.1 : 1.45),
          dur: isKill ? 0.38 : (isParry ? 0.30 : 0.22)
        });
        spawnVfx('pogoRing', ix, iy, {
          scale0: isKill ? 0.6 : (isParry ? 0.5 : 0.4),
          scale1: isKill ? 2.4 : (isParry ? 1.8 : 1.2),
          dur: isKill ? 0.45 : (isParry ? 0.32 : 0.22)
        });
        spawnInkDroplets(ix, iy, h.facing === 1 ? -0.2 : Math.PI + 0.2, 1.2, isKill ? 42 : (isParry ? 26 : 16), 170, 460);
        applyPogoOrRecoil(boss.x, by0 + 24);

        const inkGain = Math.round((isKill ? 40 : (isParry ? 20 : 12)) * inkMul);
        h.ink = Math.min(100, h.ink + inkGain);
        h.inkPulse = 1.0;

        // Phase 2 trigger at 50% HP! (no HP bar — visual crimson aura + stagger roar!)
        if (!isKill && boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) {
          boss.phase = 2;
          boss.ai = 'stagger';
          boss.aiTimer = 0.65;
          boss.vx = -boss.facing * 120;
          playBossRoarSfx();
          addShake(9.0, 0.28);
          spawnVfx('pogoRing', boss.x, boss.y - 80, { scale0: 0.5, scale1: 2.2, dur: 0.42 });
        }

        if (isKill) {
          const bf = boss.floorY || GROUND_Y;
          boss.dead = true;
          state.bossDefeated = true;
          state.enemyProjectiles = [];
          spawnVfx('inkSplash', boss.x - 24, bf, { scale0: 0.9, scale1: 2.2, dur: 0.52, flip: 1 });
          spawnVfx('inkSplash', boss.x + 24, bf, { scale0: 0.9, scale1: 2.2, dur: 0.52, flip: -1 });
          spawnRollingShards(boss.x, boss.y - 70, bf, 12);
          showBanner(`โค่น${boss.name || 'ผู้เฝ้าวิหารยอดผา'}สำเร็จ!`, 'เก็บ ตราประทับหมึกชาด ที่ปรากฏกลางลานวิหาร', 4.4);
          saveProgress();
        }
      }
    }

    // Boss AI Loop (2 Phases, 3 distinct punishing patterns!)
    const bFloor = boss.floorY || GROUND_Y;
    if (!boss.dead && boss.active) {
      const dx = h.x - boss.x;
      const absDx = Math.abs(dx);
      const p2 = boss.phase === 2;

      if (boss.ai === 'stagger') {
        boss.aiTimer -= dt;
        boss.vx *= Math.pow(0.02, dt);
        boss.x = Math.max(bossMinX, Math.min(bossMaxX, boss.x + boss.vx * dt));
        if (boss.aiTimer <= 0) { boss.ai = 'stalk'; boss.aiTimer = 0.45; }
      } else if (boss.ai === 'stalk') {
        boss.walkPhase += dt * (p2 ? 8.5 : 6.0);
        boss.facing = dx >= 0 ? 1 : -1;
        boss.vx = boss.facing * (p2 ? 155 : 112);
        boss.x = Math.max(bossMinX, Math.min(bossMaxX, boss.x + boss.vx * dt));
        boss.aiTimer -= dt;
        if (boss.aiTimer <= 0) {
          const r = Math.random();
          if (absDx < 245 && r < 0.58) {
            boss.ai = 'telegraph_cleave';
            boss.aiTimer = p2 ? 0.38 : 0.48;
            boss.vx = 0;
          } else if (r < 0.80) {
            boss.ai = 'telegraph_leap';
            boss.aiTimer = p2 ? 0.34 : 0.44;
            boss.vx = 0;
          } else {
            boss.ai = 'telegraph_thrust';
            boss.aiTimer = p2 ? 0.36 : 0.46;
            boss.vx = 0;
          }
        }
      } else if (boss.ai === 'telegraph_cleave') {
        boss.aiTimer -= dt;
        if (boss.aiTimer <= 0) {
          boss.ai = 'cleave';
          boss.aiTimer = 0.30;
          boss.vx = boss.facing * (p2 ? 430 : 350);
          playInkSlashSfx('fwd1');
          spawnInkDroplets(boss.x + boss.facing * 60, boss.y - 78, boss.facing === 1 ? 0 : Math.PI, 0.9, 14, 140, 320);
        }
      } else if (boss.ai === 'cleave') {
        boss.aiTimer -= dt;
        boss.x = Math.max(bossMinX, Math.min(bossMaxX, boss.x + boss.vx * dt));
        boss.vx *= Math.pow(0.08, dt);
        if (boss.aiTimer <= 0) { boss.ai = 'stalk'; boss.aiTimer = p2 ? 0.55 : 0.80; }
      } else if (boss.ai === 'telegraph_leap') {
        boss.aiTimer -= dt;
        if (boss.aiTimer <= 0) {
          boss.ai = 'leap_air';
          boss.vy = -780;
          boss.vx = Math.max(-440, Math.min(440, dx * 1.18));
          spawnBurstDust(boss.x, 10, bFloor - 1);
        }
      } else if (boss.ai === 'leap_air') {
        boss.vy = Math.min(1080, boss.vy + 2100 * dt);
        boss.x = Math.max(bossMinX, Math.min(bossMaxX, boss.x + boss.vx * dt));
        boss.y += boss.vy * dt;
        if (boss.y >= bFloor) {
          boss.y = bFloor;
          boss.vy = 0;
          boss.vx = 0;
          boss.ai = 'slam_recover';
          boss.aiTimer = p2 ? 0.48 : 0.66;
          addShake(9.5, 0.22);
          playEnemyHitSfx(false);
          spawnVfx('inkSplash', boss.x, bFloor, { scale0: 0.7, scale1: 1.5, dur: 0.36 });
          spawnBurstDust(boss.x, 14, bFloor - 1);
          // Twin rolling ground ink shockwaves left & right!
          const wSpd = p2 ? 390 : 320;
          state.enemyProjectiles.push({ x: boss.x - 28, y: bFloor - 18, vx: -wSpd, vy: 0, r: 16, life: 2.2, kind: 'wave', unparryable: true });
          state.enemyProjectiles.push({ x: boss.x + 28, y: bFloor - 18, vx:  wSpd, vy: 0, r: 16, life: 2.2, kind: 'wave', unparryable: true });
        }
      } else if (boss.ai === 'slam_recover') {
        boss.aiTimer -= dt;
        if (boss.aiTimer <= 0) { boss.ai = 'stalk'; boss.aiTimer = p2 ? 0.45 : 0.70; }
      } else if (boss.ai === 'telegraph_thrust') {
        boss.aiTimer -= dt;
        if (boss.aiTimer <= 0) {
          boss.ai = 'thrust';
          boss.aiTimer = 0.34;
          boss.vx = boss.facing * (p2 ? 640 : 540);
          playInkSlashSfx('dive');
          spawnFootDust(boss.x, boss.facing, 8, 1.5, bFloor - 1);
        }
      } else if (boss.ai === 'thrust') {
        boss.aiTimer -= dt;
        boss.x = Math.max(bossMinX, Math.min(bossMaxX, boss.x + boss.vx * dt));
        boss.vx *= Math.pow(0.18, dt);
        if (boss.aiTimer <= 0) { boss.ai = 'stalk'; boss.aiTimer = p2 ? 0.55 : 0.85; }
      }

      // Boss Contact / Weapon Hitbox vs Hero
      if (h.hurtTimer <= 0 && h.deathTimer <= 0 && h.invulnTimer <= 0 && boss.ai !== 'stagger') {
        const isSwing = boss.ai === 'cleave' || boss.ai === 'thrust';
        const reachX = isSwing ? 96 : 52;
        const cx = boss.x + (isSwing ? boss.facing * 36 : 0);
        if (Math.abs(h.x - cx) < reachX && h.y > boss.y - boss.h + 18 && h.y - 88 < boss.y) {
          h.invulnTimer = 1.25;
          triggerHurt(h.x >= boss.x ? 1 : -1);
        }
      }
    }
  }
}
