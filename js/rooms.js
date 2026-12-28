// =========================================================
// ROOMS, PLATFORMS & SURFACE COLLISION HELPERS
// =========================================================
import {
  state, VIEW_W, WORLD_H, GROUND_Y,
  INITIAL_PLATFORMS, INITIAL_INK_PUDDLES
} from './config.js';
import { createEnemy, createDrownedWarden } from './enemies.js';

export function isInInkPuddle(x, y) {
  if (Math.abs(y - GROUND_Y) > 12) return false;
  for (const ip of state.inkPuddles) {
    if (x >= ip.x0 && x <= ip.x1) return true;
  }
  return false;
}
export function getSurfaceMaterial(x, y) {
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
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 10) return true;
  }
  if (!state.hero || state.hero.dropThroughTimer <= 0) {
    for (const p of state.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && Math.abs(y - p.y) <= 10) return true;
    }
    if (state.props) {
      for (const pr of state.props) {
        if (pr.broken || !pr.climbable) continue;
        const topY = pr.y - pr.h + 4;
        if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && Math.abs(y - topY) <= 10) return true;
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
  for (const p of state.platforms) {
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && p.y >= y - 4) {
      if (best === null || p.y < best) best = p.y;
    }
  }
  if (state.props) {
    for (const pr of state.props) {
      if (pr.broken || !pr.climbable) continue;
      const topY = pr.y - pr.h + 4;
      if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && topY >= y - 4) {
        if (best === null || topY < best) best = topY;
      }
    }
  }
  return best;
}

export const ROOMS = [
  {
    id: 0,
    name: 'ชานเมืองร้าง',
    sub: 'ABANDONED OUTSKIRTS',
    worldW: 4024,
    streetKey: 'street',
    lantern: { x: 1678, y: 380 },
    mistTint: 0.0,
    exitLeft: null,
    exitRight: 1,
    platforms: INITIAL_PLATFORMS,
    inkPuddles: INITIAL_INK_PUDDLES,
    props: state.props,
    grass: state.grass,
    inkEmitters: state.inkEmitters,
    talismans: state.talismans,
    npcs: [
      {
        id: 'pilgrim',
        name: 'นักเดินทางหน้ากากแตก',
        spriteKey: 'npcPilgrim',
        x: 590,
        y: GROUND_Y,
        facing: 1,
        hasShop: false,
        lines: [
          'เจ้าจิ้งจอก... หมู่บ้านนี้ถูกหมึกดำกลืนกินไปนานแล้ว ระวังเหล่าวิญญาณชาวบ้านข้างหน้าให้ดี',
          'หากเจอศัตรูหรือโคมไฟผีลอยอยู่ ลองกระโดดแล้วกด ลง + โจมตี เพื่อฟันเฉียงดีดตัวขึ้นฟ้าได้นะ',
          'ผู้เฝ้าศาลเจ้ายังรออยู่ที่ลานบ่อน้ำกลางหมู่บ้าน... แวะไปแลกเปลี่ยนของวิเศษกับท่านได้'
        ]
      }
    ],
    worldTargets: [
      { id: 'r0_w1', x: 355,  y: GROUND_Y, w: 34, h: 210, mat: 'wood' },
      { id: 'r0_w2', x: 525,  y: GROUND_Y, w: 34, h: 210, mat: 'wood' },
      { id: 'r0_w3', x: 1678, y: GROUND_Y, w: 28, h: 195, mat: 'lantern' },
      { id: 'r0_w4', x: 2050, y: GROUND_Y, w: 42, h: 190, mat: 'wood' },
      { id: 'r0_w5', x: 3005, y: GROUND_Y, w: 44, h: 200, mat: 'wood' }
    ],
    enemies: [
      createEnemy('r0_e1', 1020, GROUND_Y, 820,  1360, -1, 'inkHusk'),
      createEnemy('r0_e2', 2380, GROUND_Y, 2120, 2600, -1, 'inkHusk'),
      createEnemy('r0_e3', 3480, GROUND_Y, 3260, 3760, -1, 'inkHusk')
    ]
  },
  {
    id: 1,
    name: 'ตรอกบ้านร้าง',
    sub: 'ABANDONED ALLEY',
    worldW: 3210,
    streetKey: 'street2',
    lantern: { x: 1148, y: 396 },
    mistTint: 0.14,
    exitLeft: 0,
    exitRight: 2,
    platforms: [
      { x: 304,  y: 514, w: 42,   mat: 'stone' },
      { x: 328,  y: 476, w: 46,   mat: 'stone' },
      { x: 352,  y: 434, w: 44,   mat: 'stone' },
      { x: 378,  y: 396, w: 34,   mat: 'stone' },
      { x: 392,  y: 368, w: 546,  mat: 'tile'  },
      { x: 448,  y: 326, w: 1952, mat: 'wood'  },
      { x: 446,  y: 206, w: 430,  mat: 'tile'  },
      { x: 1918, y: 482, w: 64,   mat: 'wood'  },
      { x: 1936, y: 444, w: 48,   mat: 'wood'  },
      { x: 1898, y: 368, w: 556,  mat: 'tile'  },
      { x: 1972, y: 204, w: 444,  mat: 'tile'  }
    ],
    inkPuddles: [
      { x0: 145,  x1: 260  },
      { x0: 415,  x1: 560  },
      { x0: 760,  x1: 940  },
      { x0: 1110, x1: 1320 },
      { x0: 2560, x1: 2740 }
    ],
    props: [
      { id: 101, type: 'crate',  x: 262,  y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 102, type: 'jar',    x: 1228, y: 326,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 103, type: 'barrel', x: 960,  y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 104, type: 'crate',  x: 1388, y: 326,      w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 105, type: 'jar',    x: 1290, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 106, type: 'jar',    x: 1658, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 107, type: 'barrel', x: 2546, y: GROUND_Y, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 108, type: 'sign',   x: 2945, y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [
      120, 265, 960, 992, 1345, 1380, 1465, 1590, 1740, 1810,
      2480, 2518, 2765, 2810, 2885, 3020, 3065, 3110
    ].map((gx, i) => ({
      x: gx, y: GROUND_Y + 1, h: 15 + ((i * 17) % 19), blades: 3 + (i % 4),
      angle: 0, angVel: 0, phase: i * 1.43, cut: false
    })),
    inkEmitters: [
      { x: 525,  y: 378, groundY: GROUND_Y, timer: 0.8, period: 2.4, swell: 0 },
      { x: 970,  y: 344, groundY: GROUND_Y, timer: 1.5, period: 2.7, swell: 0 },
      { x: 1365, y: 344, groundY: GROUND_Y, timer: 0.4, period: 2.2, swell: 0 },
      { x: 2050, y: 378, groundY: GROUND_Y, timer: 1.1, period: 2.6, swell: 0 },
      { x: 2630, y: 332, groundY: GROUND_Y, timer: 0.6, period: 2.3, swell: 0 },
      { x: 2745, y: 356, groundY: GROUND_Y, timer: 1.8, period: 2.9, swell: 0 }
    ],
    talismans: [
      { x: 1148, y: 362, len: 42, w: 14, angle: 0, angVel: 0, phase: 1.2, isLantern: true },
      { x: 2150, y: 334, len: 34, w: 12, angle: 0, angVel: 0, phase: 2.4 }
    ],
    npcs: [],
    worldTargets: [
      { id: 'r1_w1', x: 520,  y: GROUND_Y, w: 38, h: 200, mat: 'wood' },
      { id: 'r1_w2', x: 1148, y: GROUND_Y, w: 28, h: 190, mat: 'lantern' },
      { id: 'r1_w3', x: 2020, y: GROUND_Y, w: 40, h: 200, mat: 'wood' }
    ],
    enemies: [
      createEnemy('r1_e1', 780,  GROUND_Y, 540,  1120, -1, 'inkHusk'),
      createEnemy('r1_e2', 1480, 235,      1080, 1820, -1, 'lanternWisp'),
      createEnemy('r1_e3', 1620, 326,      1180, 1880,  1, 'inkCrawler'),
      createEnemy('r1_e4', 2380, GROUND_Y, 2080, 2820, -1, 'inkHusk')
    ]
  },
  {
    id: 2,
    name: 'ลานบ่อน้ำกลางหมู่บ้าน',
    sub: 'VILLAGE WELL COURTYARD',
    worldW: 1680,
    streetKey: 'street3',
    lantern: { x: 618, y: 454 },
    shrine: { x: 618, y: 546 },
    wellDown: { x0: 742, x1: 938, y: 462, targetRoom: 3 },
    sealedGate: { x: 1485, y: 440 },
    mistTint: 0.08,
    exitLeft: 1,
    exitRight: null,
    platforms: [
      { x: 105,  y: 452, w: 325, mat: 'stone' },
      { x: 740,  y: 462, w: 202, mat: 'stone' },
      { x: 690,  y: 316, w: 304, mat: 'wood'  },
      { x: 605,  y: 264, w: 472, mat: 'tile'  },
      { x: 1218, y: 506, w: 120, mat: 'stone' },
      { x: 1320, y: 474, w: 245, mat: 'stone' }
    ],
    inkPuddles: [
      { x0: 440, x1: 560 },
      { x0: 790, x1: 900 },
      { x0: 1060, x1: 1175 }
    ],
    props: [
      { id: 201, type: 'crate',  x: 495,  y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 202, type: 'jar',    x: 1080, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 203, type: 'barrel', x: 1152, y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 204, type: 'sign',   x: 106,  y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [
      160, 220, 390, 565, 678, 975, 1020, 1210, 1595
    ].map((gx, i) => ({
      x: gx, y: GROUND_Y + 1, h: 15 + ((i * 15) % 18), blades: 3 + (i % 4),
      angle: 0, angVel: 0, phase: i * 1.29, cut: false
    })),
    inkEmitters: [
      { x: 960,  y: 298, groundY: GROUND_Y, timer: 0.9, period: 2.3, swell: 0 },
      { x: 1470, y: 318, groundY: 474,      timer: 1.5, period: 2.8, swell: 0 }
    ],
    talismans: [],
    npcs: [
      {
        id: 'shrine_keeper',
        name: 'ผู้เฝ้าศาลเจ้าจิ้งจอก',
        spriteKey: 'npcShrineKeeper',
        x: 345,
        y: GROUND_Y,
        facing: 1,
        hasShop: true,
        lines: [
          'ยินดีต้อนรับสู่ลานบ่อน้ำกลางหมู่บ้านจมหมึก เจ้าหนู... ประตูโทริอิฝั่งขวาถูกผนึกด้วยคำสาปหมึกดำ',
          'จงลงบ่อน้ำกลางลานสู่โถงใต้ดิน โค่น "ผู้พิทักษ์จมหมึก" และชิงตราประทับหมึกชาดกลับมา',
          'หากเก็บเศษหยกวิญญาณ (Spirit Shards) มาได้ ลองดูของวิเศษในร้านของข้าก่อนออกเดินทางเถิด'
        ]
      }
    ],
    worldTargets: [
      { id: 'r2_w1', x: 618,  y: GROUND_Y, w: 56, h: 120, mat: 'stone' },
      { id: 'r2_w2', x: 745,  y: GROUND_Y, w: 30, h: 210, mat: 'wood' },
      { id: 'r2_w3', x: 935,  y: GROUND_Y, w: 30, h: 210, mat: 'wood' }
    ],
    enemies: [
      createEnemy('r2_e1', 1180, GROUND_Y, 980, 1360, -1, 'inkHusk')
    ]
  },
  {
    id: 3,
    name: 'โถงบ่อน้ำใต้ดิน',
    sub: 'SUNKEN INK CISTERN',
    worldW: 1680,
    streetKey: 'street4',
    isUnderground: true,
    lantern: { x: 840, y: 260 },
    wellUp: { x0: 765, x1: 915, y: GROUND_Y, targetRoom: 2 },
    mistTint: 0.0,
    exitLeft: null,
    exitRight: 4,
    platforms: [
      { x: 148,  y: 348, w: 288, mat: 'tile'  },
      { x: 565,  y: 468, w: 145, mat: 'stone' },
      { x: 425,  y: 382, w: 175, mat: 'stone' },
      { x: 300,  y: 308, w: 155, mat: 'stone' },
      { x: 965,  y: 468, w: 155, mat: 'stone' },
      { x: 1055, y: 382, w: 185, mat: 'stone' },
      { x: 1210, y: 312, w: 175, mat: 'stone' }
    ],
    inkPuddles: [
      { x0: 410, x1: 540 },
      { x0: 730, x1: 940 },
      { x0: 1230, x1: 1365 }
    ],
    props: [
      { id: 301, type: 'jar',    x: 520,  y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 302, type: 'crate',  x: 626,  y: 468,      w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 303, type: 'jar',    x: 1044, y: 468,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 304, type: 'barrel', x: 1162, y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 305, type: 'jar',    x: 1412, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [],
    inkEmitters: [
      { x: 640,  y: 400, groundY: GROUND_Y, timer: 0.7, period: 2.5, swell: 0 },
      { x: 1085, y: 400, groundY: GROUND_Y, timer: 1.4, period: 2.9, swell: 0 },
      { x: 1345, y: 318, groundY: GROUND_Y, timer: 0.5, period: 2.2, swell: 0 }
    ],
    talismans: [],
    npcs: [],
    worldTargets: [
      { id: 'r3_w1', x: 260,  y: GROUND_Y, w: 46, h: 210, mat: 'stone' },
      { id: 'r3_w2', x: 1450, y: GROUND_Y, w: 46, h: 210, mat: 'stone' }
    ],
    enemies: [
      createEnemy('r3_e1', 420,  GROUND_Y, 180,  680,   1, 'inkCrawler'),
      createEnemy('r3_e2', 1240, GROUND_Y, 1020, 1490, -1, 'inkHusk'),
      createEnemy('r3_e3', 1120, 260,      920,  1400, -1, 'lanternWisp')
    ]
  },
  {
    id: 4,
    name: 'โถงศาลใต้ดิน',
    sub: 'SUNKEN SHRINE ARENA',
    worldW: 1680,
    streetKey: 'street5',
    isUnderground: true,
    lantern: { x: 840, y: 240 },
    relic: { x: 840, y: GROUND_Y },
    mistTint: 0.0,
    exitLeft: 3,
    exitRight: null,
    platforms: [
      { x: 240,  y: 420, w: 190, mat: 'stone' },
      { x: 1250, y: 420, w: 190, mat: 'stone' }
    ],
    inkPuddles: [
      { x0: 710, x1: 970 }
    ],
    props: [
      { id: 401, type: 'jar', x: 210,  y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 402, type: 'jar', x: 1470, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [],
    inkEmitters: [
      { x: 420,  y: 260, groundY: GROUND_Y, timer: 0.8, period: 2.6, swell: 0 },
      { x: 1260, y: 260, groundY: GROUND_Y, timer: 1.5, period: 2.8, swell: 0 }
    ],
    talismans: [],
    npcs: [],
    worldTargets: [
      { id: 'r4_w1', x: 165,  y: GROUND_Y, w: 48, h: 220, mat: 'stone' },
      { id: 'r4_w2', x: 1515, y: GROUND_Y, w: 48, h: 220, mat: 'stone' }
    ],
    enemies: [],
    boss: createDrownedWarden()
  }
];

export function currentRoom() { return ROOMS[state.roomId]; }

export function switchRoom(targetId, enterSide) {
  const rm = ROOMS[targetId];
  if (!rm) return;
  if (state.gateUnlocked && rm.id === 2) rm.sealedGate = null;
  if (!state.visitedRooms.includes(targetId)) state.visitedRooms.push(targetId);
  state.roomId = targetId;
  state.worldW = rm.worldW;
  state.arenaRight = state.worldW - 76;
  state.groundSegments[0].x1 = state.worldW;
  state.platforms = rm.platforms;
  state.inkPuddles = rm.inkPuddles;
  state.props = rm.props;
  state.grass = rm.grass;
  state.inkEmitters = rm.inkEmitters;
  state.talismans = rm.talismans;
  state.enemies = rm.enemies || [];
  state.enemyProjectiles = [];
  state.boss = (rm.boss && !state.bossDefeated) ? rm.boss : null;
  state.titleName = rm.name;
  state.titleSub = rm.sub;
  state.titleCardTimer = 3.2;

  // Clear transient particles cleanly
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
  if (enterSide === 'wellTop') {
    h.x = 840;
    h.y = 148;
    h.safeX = 840;
    h.safeY = GROUND_Y;
    h.vx = 0;
    h.vy = 160;
    h.onGround = false;
    h.anim = 'jump';
    h.jumpPhase = 'fall';
    h.frame = 16;
  } else if (enterSide === 'wellBottom') {
    h.x = 840;
    h.y = 462;
    h.safeX = 840;
    h.safeY = 462;
    h.vx = 0;
    h.vy = -420;
    h.onGround = false;
    h.anim = 'jump';
    h.jumpPhase = 'rise';
    h.frame = 2;
  } else {
    h.x = enterSide === 'left' ? 124 : (state.worldW - 124);
    h.y = GROUND_Y;
    h.safeX = h.x;
    h.safeY = GROUND_Y;
    h.facing = enterSide === 'left' ? 1 : -1;
    h.targetFacing = h.facing;
    h.vx = h.facing * 240;
    h.vy = 0;
    h.onGround = true;
    h.anim = 'run';
    h.frame = 0;
    h.frameTimer = 0;
  }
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

  // Snap camera cleanly to new room entrance
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
  const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
  state.camX = Math.max(halfViewW, Math.min(state.worldW - halfViewW, h.x + h.facing * 64));
}

export function startRoomTransition(targetRoom, enterSide) {
  if (state.transition) return;
  state.transition = { phase: 'out', timer: 0, dur: 0.22, targetRoom, enterSide };
}
