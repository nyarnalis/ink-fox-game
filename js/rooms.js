// =========================================================
// ZONE 0: "หุบเขาป่าไผ่หมอกหมึก" (MISTY BAMBOO RAVINE)
// Clean-Slate Hand-Painted 5-Layer Panoramic Room Architecture
// =========================================================
import {
  state, VIEW_W, WORLD_H, GROUND_Y
} from './config.js';
import { createEnemy } from './enemies.js';

// ---- 2D COLLISION & SURFACE HELPERS ----
export function getGroundYAt(x, segsOrRefY = null) {
  const segs = Array.isArray(segsOrRefY) ? segsOrRefY : state.groundSegments;
  const refY = typeof segsOrRefY === 'number' ? segsOrRefY : null;
  if (segs && segs.length > 0) {
    let best = null;
    let bestDist = Infinity;
    for (const seg of segs) {
      if (x >= seg.x0 && x <= seg.x1) {
        if (refY === null) return seg.y;
        const d = Math.abs(seg.y - refY);
        if (d < bestDist) { bestDist = d; best = seg; }
      }
    }
    if (best) return best.y;
    best = segs[0];
    bestDist = Infinity;
    for (const seg of segs) {
      const cx = x < seg.x0 ? seg.x0 : (x > seg.x1 ? seg.x1 : x);
      const d = Math.abs(x - cx) + (refY !== null ? Math.abs(seg.y - refY) * 0.25 : 0);
      if (d < bestDist) { bestDist = d; best = seg; }
    }
    return best.y;
  }
  return GROUND_Y;
}

export function isOnSolidGround(x, y) {
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 12) return true;
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 12 && x <= sb.x1 + 12 && Math.abs(y - sb.y0) <= 12) return true;
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 12 && x <= br.x1 + 12 && Math.abs(y - br.y) <= 12) return true;
      }
    }
  }
  return false;
}

export function isInWaterPool(x, y) {
  if (!state.waterPools || state.waterPools.length === 0) return null;
  for (const wp of state.waterPools) {
    if (x >= wp.x0 && x <= wp.x1 && y >= wp.surfaceY - 4 && y <= wp.y + 32) return wp;
  }
  return null;
}

export function isInInkPuddle(x, y) {
  if (Math.abs(y - getGroundYAt(x, y)) > 14) return false;
  for (const ip of state.inkPuddles) {
    if (x >= ip.x0 && x <= ip.x1) return true;
  }
  return false;
}

export function getSurfaceMaterial(x, y) {
  if (isInWaterPool(x, y)) return 'water';
  if (isInInkPuddle(x, y)) return 'ink';
  if (state.props) {
    for (const pr of state.props) {
      if (!pr.broken && pr.climbable && Math.abs(y - (pr.y - pr.h + 4)) <= 12 && Math.abs(x - pr.x) <= pr.w * 0.55) {
        return 'wood';
      }
    }
  }
  for (const p of state.platforms) {
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && Math.abs(y - p.y) <= 12) return p.mat || 'stone';
  }
  return 'stone';
}

export function findSurfaceBelow(x, prevY, currY) {
  let best = null;
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && prevY <= seg.y + 12 && currY >= seg.y) {
      if (best === null || seg.y < best) best = seg.y;
    }
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && prevY <= sb.y0 + 12 && currY >= sb.y0) {
        if (best === null || sb.y0 < best) best = sb.y0;
      }
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && prevY <= br.y + 12 && currY >= br.y) {
          if (best === null || br.y < best) best = br.y;
        }
      }
    }
  }
  if (!state.hero || state.hero.dropThroughTimer <= 0) {
    for (const p of state.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && prevY <= p.y + 12 && currY >= p.y) {
        if (best === null || p.y < best) best = p.y;
      }
    }
    if (state.props) {
      for (const pr of state.props) {
        if (pr.broken || !pr.climbable) continue;
        const topY = pr.y - pr.h + 4;
        if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && prevY <= topY + 12 && currY >= topY) {
          if (best === null || topY < best) best = topY;
        }
      }
    }
  }
  return best;
}

export function hasSupportAt(x, y) {
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 12) return true;
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && Math.abs(y - sb.y0) <= 12) return true;
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && Math.abs(y - br.y) <= 12) return true;
      }
    }
  }
  if (!state.hero || state.hero.dropThroughTimer <= 0) {
    for (const p of state.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && Math.abs(y - p.y) <= 12) return true;
    }
    if (state.props) {
      for (const pr of state.props) {
        if (pr.broken || !pr.climbable) continue;
        const topY = pr.y - pr.h + 4;
        if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && Math.abs(y - topY) <= 12) return true;
      }
    }
  }
  return false;
}

export function findShadowY(x, y) {
  let best = null;
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && seg.y >= y - 4) {
      if (best === null || seg.y < best) best = seg.y;
    }
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && sb.y0 >= y - 4) {
        if (best === null || sb.y0 < best) best = sb.y0;
      }
    }
  }
  for (const p of state.platforms) {
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && p.y >= y - 4) {
      if (best === null || p.y < best) best = p.y;
    }
  }
  return best;
}

function makeGrass(xs, segs, seed = 0) {
  return xs.map((gx, i) => ({
    x: gx,
    y: getGroundYAt(gx, segs) + 2,
    h: 14 + (((i + seed) * 17) % 14),
    blades: 3 + ((i + seed) % 3),
    angle: 0,
    angVel: 0,
    phase: (i + seed) * 1.37,
    cut: false
  }));
}

// =========================================================
// ROOM 1: ชายป่าไผ่หมอกหมึก (MISTY INK-BAMBOO EDGE — CLEAN SLATE SUMI-E)
// Hand-Painted 5-Layer Warm Washi Sumi-e Scene (3350 x 720)
// Left: 3-Stage Cracked Stone Wall hiding Ancient Beast-Spirit Alcove
// Top: Open Washi Sky (ready for R5 One-Way Plunge Drop!)
// Right: 2-Stage Sumi-e Bamboo Barricade guarding Overhang Tunnel -> R2
// =========================================================
const R1_SEGS = [
  { x0: 0, x1: 3350, y: 520 }
];

export const ROOMS = [
  {
    id: 0,
    name: 'หุบเขาป่าไผ่หมอกหมึก',
    sub: 'MISTY INK-BAMBOO EDGE',
    roomLabel: 'R1 ปากทางป่าไผ่',
    worldW: 3350,
    worldH: 720,
    useSilksongEnv: true,
    farKey:     'r1_far',
    midKey:     'r1_mid',
    terrainKey: 'r1_terrain',
    fgKey:      'r1_fg',
    fgDrawH:    142,
    spawnX: 1260,
    spawnY: 520,
    mapRect: { x: 0.8, y: 3.6, w: 2.6, h: 1.1, label: 'R1 ปากทาง' },

    // Exact pixel-measured collisions aligned to assets/scenes/r1_terrain.webp (3350x720)
    groundSegments: R1_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 780,  y0: -120, y1: 235 },
      { x0: 2740, x1: 3420, y0: -120, y1: 280 }
    ],
    solidBlocks: [
      // Outer left wall behind ancient Beast-Spirit Monolith (generous floor clearance!)
      { x0: -80,  x1: 120,  y0: -120, y1: 760 },
      // Right tunnel edge boundary (connects seamlessly to new Sumi-e R2 next!)
      { x0: 3260, x1: 3420, y0: -120, y1: 760 }
    ],
    platforms: [
      // 3 STRICT 0-degree flat stone-and-root platforms measured from r1_terrain.webp!
      { x: 1384, y: 266, w: 270, mat: 'stone' },
      { x: 1835, y: 340, w: 326, mat: 'stone' },
      { x: 2474, y: 212, w: 270, mat: 'stone' }
    ],

    // Subtle atmospheric spirit glow around Beast Monolith & crimson-banner Waygate
    lights: [
      { x: 300,  y: 385, haloR: 125, crimson: true },
      { x: 2335, y: 380, haloR: 110, crimson: true }
    ],
    godRays: [
      { x: 1450, w: 190, tilt: 72, a: 0.16, rgb: '255, 250, 232' },
      { x: 2150, w: 210, tilt: 78, a: 0.15, rgb: '255, 248, 226' }
    ],

    inkPuddles: [{ x0: 1580, x1: 1740 }],
    props: [],
    grass: makeGrass([280, 520, 960, 1140, 1480, 1680, 1920, 2120, 2460, 2660, 2860, 3020], R1_SEGS, 3),
    inkEmitters: [],
    talismans: [],
    microProps: [],
    npcs: [],
    portals: [],
    breakables: [
      // Left: 3-stage hand-drawn Sumi-e cracked boulder wall embedded into the painted cliff cover!
      { id: 'r1_secret_rock', kind: 'stoneWall', behindTerrain: false, x: 724, y: 526, w: 132, drawW: 192, h: 278, hp: 3, maxHp: 3 }
    ],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    secretZones: [
      {
        x0: 0, x1: 720, y0: 0, y1: 540,
        linkedBreakableId: 'r1_secret_rock',
        coverKey: 'r1_secret_cover', coverX: 0, coverY: 0, coverW: 1040, coverH: 720,
        browKey: 'r1_secret_brow', browX: 540, browY: 0, browW: 500, browH: 330,
        camLockLeft: 520
      }
    ],
    pickups: [
      // Placed at x=475 (right beside the Beast Monolith, well clear of the bottom-left joystick!)
      { id: 'r1_beast_charm', kind: 'magnetCharm', x: 475, y: 520, name: 'เครื่องรางศิลาวิญญาณ', sub: 'ดูดเศษหยกหมึกเข้าหาตัวโดยอัตโนมัติ' }
    ],
    hazardPits: [],
    worldTargets: [
      { id: 'r1_wt_cage',    x: 1270, y: 520, w: 76, h: 170, mat: 'metal' },
      { id: 'r1_wt_waygate', x: 2335, y: 520, w: 140, h: 210, mat: 'stone' }
    ],
    enemies: [
      createEnemy('r1_e1', 1840, 520, 1520, 2120, -1, 'inkHusk'),
      createEnemy('r1_e2', 2680, 520, 2450, 2940, -1, 'inkCrawler'),
      createEnemy('r1_e3', 1820, 250, 1500, 2120, -1, 'lanternWisp')
    ]
  }
];

export function currentRoom() {
  return ROOMS[state.roomId] || ROOMS[0];
}

function hydrateRoom(rm) {
  state.roomId = rm.id;
  state.worldW = rm.worldW;
  state.worldH = rm.worldH || WORLD_H;
  state.arenaRight = state.worldW - 76;
  state.groundSegments = rm.groundSegments ? rm.groundSegments.map(s => ({ ...s })) : [{ x0: 0, x1: rm.worldW, y: GROUND_Y }];
  state.ceilingBlocks = rm.ceilingBlocks ? rm.ceilingBlocks.map(c => ({ ...c })) : [];
  state.solidBlocks = rm.solidBlocks ? rm.solidBlocks.map(b => ({ ...b })) : [];
  state.portals = rm.portals ? rm.portals.map(p => ({ ...p })) : [];
  state.platforms = rm.platforms ? rm.platforms.map(p => ({ ...p })) : [];
  state.inkPuddles = rm.inkPuddles ? rm.inkPuddles.map(ip => ({ ...ip })) : [];
  state.props = rm.props ? rm.props.map(pr => ({ ...pr })) : [];
  state.grass = rm.grass ? rm.grass.map(g => ({ ...g })) : [];
  state.inkEmitters = rm.inkEmitters ? rm.inkEmitters.map(e => ({ ...e })) : [];
  state.talismans = rm.talismans ? rm.talismans.map(t => ({ ...t })) : [];
  state.microProps = rm.microProps ? rm.microProps.map(m => ({ ...m })) : [];
  state.breakables = (rm.breakables || []).map(br => ({
    ...br,
    broken: !!state.brokenIds[br.id],
    hitTimer: 0,
    shake: 0
  }));
  state.gates = (rm.gates || []).map(gt => {
    const isOpen = !!state.unlockedGates[gt.id];
    return { ...gt, open: isOpen, openFrac: isOpen ? 1 : 0 };
  });
  state.levers = (rm.levers || []).map(lv => ({
    ...lv,
    activated: !!state.unlockedGates[lv.unlocks],
    hitTimer: 0,
    swing: 0
  }));
  state.pogoNodes = (rm.pogoNodes || []).map(pn => ({ ...pn, pulse: 0 }));
  state.waterPools = (rm.waterPools || []).map(wp => ({ ...wp }));
  state.secretZones = (rm.secretZones || []).map(sz => {
    const unlocked = !!(sz.linkedBreakableId && state.brokenIds && state.brokenIds[sz.linkedBreakableId]);
    return { ...sz, alpha: unlocked ? 0 : 0.96, coverAlpha: unlocked ? 0 : 1 };
  });
  let initCamMinLeft = 0;
  for (const sz of state.secretZones) {
    if (sz.camLockLeft && !(sz.linkedBreakableId && state.brokenIds && state.brokenIds[sz.linkedBreakableId])) {
      initCamMinLeft = Math.max(initCamMinLeft, sz.camLockLeft);
    }
  }
  state.camMinLeft = initCamMinLeft;
  state.pickups = (rm.pickups || []).map(pk => ({
    ...pk,
    collected: !!state.collectedIds[pk.id]
  }));
  state.hazardPits = (rm.hazardPits || []).map(hp => ({ ...hp }));
  state.enemies = rm.enemies || [];
  state.enemyProjectiles = [];
  state.boss = (rm.boss && !state.bossDefeated) ? rm.boss : null;
  state.titleName = rm.name;
  state.titleSub = rm.sub;
  if (!state.visitedRooms.includes(rm.id)) state.visitedRooms.push(rm.id);
}

function snapCamera(hx, hy, lookX = 0) {
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
  const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
  const halfViewH = Math.min(state.worldH / 2, (state.vh / camScale) / 2);
  const minCamX = (state.camMinLeft || 0) + halfViewW;
  state.camX = Math.max(minCamX, Math.min(state.worldW - halfViewW, hx + lookX));
  const rawCamY = state.worldH <= WORLD_H + 16 && !isPortrait ? state.worldH / 2 : (hy - 78);
  state.camY = Math.max(halfViewH, Math.min(state.worldH - halfViewH, rawCamY));
}

export function initWorldZero(startRoomId = 0, customX = null, customY = null) {
  const rm = ROOMS[startRoomId] || ROOMS[0];
  hydrateRoom(rm);
  const sx = customX !== null ? customX : (rm.spawnX ?? 600);
  const sy = customY !== null ? customY : (rm.spawnY ?? getGroundYAt(sx, rm.spawnY));
  state.hero.x = sx;
  state.hero.y = sy;
  state.hero.safeX = sx;
  state.hero.safeY = sy;
  state.hero.vx = 0;
  state.hero.vy = 0;
  state.hero.onGround = true;
  state.hero.anim = 'idle';
  state.hero.frame = 0;
  state.portalCooldown = 0.25;
  snapCamera(sx, sy, 65);
  state.titleCardTimer = state.zoneTitleShown ? 0 : 3.6;
  state.zoneTitleShown = true;
}

export function switchRoom(targetId, portalSpec) {
  const rm = ROOMS[targetId] || ROOMS[0];
  hydrateRoom(rm);
  state.titleCardTimer = 0;

  state.debris = [];
  state.dust = [];
  state.vfx = [];
  state.slashes = [];
  state.inkDrops = [];
  state.inkDrips = [];
  state.ripples = [];
  state.footprints = [];
  state.leafBits = [];
  state.afterimages = [];
  state.inkOrbs = [];
  state.shards = [];

  const h = state.hero;
  if (portalSpec && typeof portalSpec === 'object') {
    h.x = portalSpec.targetX ?? (rm.spawnX ?? 600);
    h.y = portalSpec.targetY ?? getGroundYAt(h.x);
    h.facing = portalSpec.enterFacing ?? h.facing;
    h.targetFacing = h.facing;
    h.vx = h.facing * 200;
    h.vy = 0;
    h.onGround = Math.abs(h.y - getGroundYAt(h.x, h.y)) <= 18;
    if (h.onGround) { h.y = getGroundYAt(h.x, h.y); h.anim = 'run'; }
    else { h.anim = 'jump'; h.jumpPhase = 'fall'; }
    h.frame = 0;
    h.safeX = h.x;
    h.safeY = h.onGround ? h.y : getGroundYAt(h.x, h.y);
  } else {
    h.x = portalSpec === 'left' ? 280 : (state.worldW - 280);
    h.y = getGroundYAt(h.x);
    h.safeX = h.x;
    h.safeY = h.y;
    h.facing = portalSpec === 'left' ? 1 : -1;
    h.targetFacing = h.facing;
    h.vx = h.facing * 200;
    h.vy = 0;
    h.onGround = true;
    h.anim = 'run';
    h.frame = 0;
  }

  h.frameTimer = 0;
  h.diveActive = false;
  h.diveSlamTimer = 0;
  h.dashTimer = 0;
  h.attackTimer = 0;
  h.attackType = null;
  h.wallSlideDir = 0;
  h.dropThroughTimer = 0;
  h.flipTimer = 0;
  h.flipUsedThisFall = false;
  h.airPeakY = h.y;
  state.portalCooldown = 0.34;
  snapCamera(h.x, h.y, h.facing * 56);
}

export function startRoomTransition(targetRoom, portalSpec) {
  if (state.transition) return;
  state.transition = {
    phase: 'out',
    timer: 0,
    dur: 0.20,
    targetRoom,
    portalSpec
  };
}
