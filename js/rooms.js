// =========================================================
// SEAMLESS ZONE 1 WORLDS ("หมู่บ้านจมหมึก": SURFACE 8914px + UNDERGROUND 5040px)
// =========================================================
import {
  state, VIEW_W, WORLD_H, GROUND_Y,
  INITIAL_PLATFORMS, INITIAL_INK_PUDDLES
} from './config.js';
import { createEnemy, createDrownedWarden } from './enemies.js';

const OFF_ALLEY = 4024;
const OFF_WELL  = 4024 + 3210; // 7234
const U_MID     = 1680;
const U_BOSS    = 3360;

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

function makeMicroProps(worldW, count, seedOffset = 0) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const jitter = Math.sin((i + seedOffset) * 12.9898) * 75;
    const x = Math.max(120, Math.min(worldW - 120, Math.round(t * worldW + jitter)));
    const kinds = ['wood', 'ceramic', 'stone'];
    const kind = kinds[(i + seedOffset) % kinds.length];
    list.push({
      x,
      y: GROUND_Y - 2,
      vx: 0,
      vy: 0,
      rot: ((i * 73) % 360) * Math.PI / 180,
      vrot: 0,
      size: 10 + ((i * 7) % 8),
      kind,
      grounded: true
    });
  }
  return list;
}

const SURFACE_PLATFORMS = [
  // Outskirts (0..4024): clean, readable Silksong ledges & mossy roof eaves (zero overlaps!)
  { x: 350,  y: 432, w: 210, mat: 'tile'  },
  { x: 1410, y: 425, w: 230, mat: 'wood'  },
  { x: 1710, y: 300, w: 220, mat: 'tile'  },
  { x: 2320, y: 430, w: 210, mat: 'stone' },
  { x: 2840, y: 425, w: 230, mat: 'tile'  },
  { x: 3550, y: 425, w: 220, mat: 'wood'  },

  // Ruined Alley (4024..7234): crisp 2-tier rooftop & wooden bridge parkour (135px vertical clearance!)
  ...[
    { x: 360,  y: 432, w: 210, mat: 'stone' },
    { x: 650,  y: 300, w: 250, mat: 'tile'  },
    { x: 1080, y: 428, w: 460, mat: 'wood'  },
    { x: 1680, y: 300, w: 260, mat: 'tile'  },
    { x: 2040, y: 428, w: 380, mat: 'wood'  },
    { x: 2540, y: 305, w: 250, mat: 'tile'  }
  ].map(p => ({ ...p, x: p.x + OFF_ALLEY })),

  // Well Courtyard Hub (7234..8914): open courtyard framing the Well, Shrine & Torii cleanly!
  ...[
    { x: 110,  y: 432, w: 220, mat: 'stone' },
    { x: 1180, y: 432, w: 220, mat: 'stone' }
  ].map(p => ({ ...p, x: p.x + OFF_WELL }))
];

const SURFACE_PUDDLES = [
  ...INITIAL_INK_PUDDLES,
  ...[
    { x0: 145,  x1: 260  },
    { x0: 415,  x1: 560  },
    { x0: 760,  x1: 940  },
    { x0: 1110, x1: 1320 },
    { x0: 2560, x1: 2740 }
  ].map(p => ({ x0: p.x0 + OFF_ALLEY, x1: p.x1 + OFF_ALLEY })),
  ...[
    { x0: 440,  x1: 560  },
    { x0: 790,  x1: 900  },
    { x0: 1060, x1: 1175 }
  ].map(p => ({ x0: p.x0 + OFF_WELL, x1: p.x1 + OFF_WELL }))
];

const SURFACE_PROPS = [
  ...state.props,
  ...[
    { id: 101, type: 'crate',  x: 262,  y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 102, type: 'jar',    x: 1228, y: 428,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 103, type: 'barrel', x: 960,  y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 104, type: 'crate',  x: 1388, y: 428,      w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 105, type: 'jar',    x: 1290, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 106, type: 'jar',    x: 1658, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 107, type: 'barrel', x: 2546, y: GROUND_Y, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 108, type: 'sign',   x: 2945, y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
  ].map(p => ({ ...p, x: p.x + OFF_ALLEY })),
  ...[
    { id: 201, type: 'crate',  x: 495,  y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 202, type: 'jar',    x: 1080, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 203, type: 'barrel', x: 1152, y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 204, type: 'sign',   x: 106,  y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
  ].map(p => ({ ...p, x: p.x + OFF_WELL }))
];

const SURFACE_GRASS = [
  ...state.grass,
  ...[120, 265, 960, 992, 1345, 1380, 1465, 1590, 1740, 1810, 2480, 2518, 2765, 2810, 2885, 3020, 3065, 3110].map((gx, i) => ({
    x: gx + OFF_ALLEY, y: GROUND_Y + 1, h: 15 + ((i * 17) % 19), blades: 3 + (i % 4), angle: 0, angVel: 0, phase: i * 1.43, cut: false
  })),
  ...[160, 220, 390, 565, 678, 975, 1020, 1210, 1595].map((gx, i) => ({
    x: gx + OFF_WELL, y: GROUND_Y + 1, h: 15 + ((i * 15) % 18), blades: 3 + (i % 4), angle: 0, angVel: 0, phase: i * 1.29, cut: false
  }))
];

const SURFACE_EMITTERS = [
  ...state.inkEmitters,
  ...[
    { x: 525,  y: 378, groundY: GROUND_Y, timer: 0.8, period: 2.4, swell: 0 },
    { x: 970,  y: 344, groundY: GROUND_Y, timer: 1.5, period: 2.7, swell: 0 },
    { x: 1365, y: 344, groundY: GROUND_Y, timer: 0.4, period: 2.2, swell: 0 },
    { x: 2050, y: 378, groundY: GROUND_Y, timer: 1.1, period: 2.6, swell: 0 },
    { x: 2630, y: 332, groundY: GROUND_Y, timer: 0.6, period: 2.3, swell: 0 },
    { x: 2745, y: 356, groundY: GROUND_Y, timer: 1.8, period: 2.9, swell: 0 }
  ].map(e => ({ ...e, x: e.x + OFF_ALLEY })),
  ...[
    { x: 960,  y: 298, groundY: GROUND_Y, timer: 0.9, period: 2.3, swell: 0 },
    { x: 1470, y: 318, groundY: GROUND_Y, timer: 1.5, period: 2.8, swell: 0 }
  ].map(e => ({ ...e, x: e.x + OFF_WELL }))
];

const SURFACE_TALISMANS = [
  ...state.talismans,
  { x: 1148 + OFF_ALLEY, y: 362, len: 42, w: 14, angle: 0, angVel: 0, phase: 1.2, isLantern: true },
  { x: 2150 + OFF_ALLEY, y: 334, len: 34, w: 12, angle: 0, angVel: 0, phase: 2.4 }
];

export const ROOMS = [
  {
    // WORLD 0: SEAMLESS SURFACE ("หมู่บ้านจมหมึก" — 8,914px continuous!)
    id: 0,
    name: 'หมู่บ้านจมหมึก',
    sub: 'INK-DROWNED VILLAGE',
    worldW: OFF_WELL + 1680, // 8914
    streetKey: 'street',
    streetSegments: [
      { key: 'street',  x: 0,         w: 4024, yOff: 0   },
      { key: 'street2', x: OFF_ALLEY, w: 3210, yOff: -10 },
      { key: 'street3', x: OFF_WELL,  w: 1680, yOff: -12 }
    ],
    lantern: { x: 1678, y: 380 },
    shrine: { x: 618 + OFF_WELL, y: GROUND_Y },
    wellDown: { x0: 755 + OFF_WELL, x1: 925 + OFF_WELL, y: GROUND_Y, targetRoom: 1 },
    sealedGate: { x: 1485 + OFF_WELL, y: 440 },
    mistTint: 0.04,
    exitLeft: null,
    exitRight: null,
    platforms: SURFACE_PLATFORMS,
    inkPuddles: SURFACE_PUDDLES,
    props: SURFACE_PROPS,
    grass: SURFACE_GRASS,
    inkEmitters: SURFACE_EMITTERS,
    talismans: SURFACE_TALISMANS,
    microProps: makeMicroProps(OFF_WELL + 1680, 44, 1),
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
          'เจ้าจิ้งจอก... หมู่บ้านจมหมึกแห่งนี้ทอดยาวไปจนถึงลานบ่อน้ำกลางหมู่บ้าน',
          'หากเจอศัตรูหรือโคมไฟผีลอยอยู่ ลองกระโดดแล้วกด ลง + โจมตี เพื่อฟันเฉียงดีดตัวขึ้นฟ้าได้นะ',
          'ผู้เฝ้าศาลเจ้ายังรออยู่ที่ลานบ่อน้ำด้านใน... แวะไปแลกเปลี่ยนของวิเศษกับท่านได้'
        ]
      },
      {
        id: 'shrine_keeper',
        name: 'ผู้เฝ้าศาลเจ้าจิ้งจอก',
        spriteKey: 'npcShrineKeeper',
        x: 345 + OFF_WELL,
        y: GROUND_Y,
        facing: 1,
        hasShop: true,
        lines: [
          'ยินดีต้อนรับสู่ลานบ่อน้ำกลางหมู่บ้านจมหมึก เจ้าหนู... ประตูโทริอิฝั่งขวาถูกผนึกด้วยคำสาปหมึกดำ',
          'จงลงบ่อน้ำกลางลาน ประตูโถงผู้พิทักษ์ฝั่งขวาล็อกอยู่ — เจ้าต้องออกสำรวจถ้ำฝั่งซ้ายเพื่อตีระฆังปลดล็อกก่อน',
          'หากเก็บเศษหยกวิญญาณ (Spirit Shards) มาได้ ลองดูของวิเศษในร้านของข้าก่อนลงบ่อเถิด'
        ]
      }
    ],
    worldTargets: [
      { id: 'r0_w1', x: 355,  y: GROUND_Y, w: 34, h: 210, mat: 'wood' },
      { id: 'r0_w2', x: 525,  y: GROUND_Y, w: 34, h: 210, mat: 'wood' },
      { id: 'r0_w3', x: 1678, y: GROUND_Y, w: 28, h: 195, mat: 'lantern' },
      { id: 'r0_w4', x: 2050, y: GROUND_Y, w: 42, h: 190, mat: 'wood' },
      { id: 'r0_w5', x: 3005, y: GROUND_Y, w: 44, h: 200, mat: 'wood' },
      { id: 'r1_w1', x: 520  + OFF_ALLEY, y: GROUND_Y, w: 38, h: 200, mat: 'wood' },
      { id: 'r1_w2', x: 1148 + OFF_ALLEY, y: GROUND_Y, w: 28, h: 190, mat: 'lantern' },
      { id: 'r1_w3', x: 2020 + OFF_ALLEY, y: GROUND_Y, w: 40, h: 200, mat: 'wood' },
      { id: 'r2_w1', x: 618  + OFF_WELL,  y: GROUND_Y, w: 56, h: 120, mat: 'stone' },
      { id: 'r2_w2', x: 745  + OFF_WELL,  y: GROUND_Y, w: 30, h: 210, mat: 'wood' },
      { id: 'r2_w3', x: 935  + OFF_WELL,  y: GROUND_Y, w: 30, h: 210, mat: 'wood' }
    ],
    enemies: [
      createEnemy('r0_e1', 1020, GROUND_Y, 820,  1360, -1, 'inkHusk'),
      createEnemy('r0_e2', 2380, GROUND_Y, 2120, 2600, -1, 'inkHusk'),
      createEnemy('r0_e3', 3480, GROUND_Y, 3260, 3760, -1, 'inkHusk'),
      createEnemy('r1_e1', 780  + OFF_ALLEY, GROUND_Y, 540  + OFF_ALLEY, 1120 + OFF_ALLEY, -1, 'inkHusk'),
      createEnemy('r1_e2', 1480 + OFF_ALLEY, 235,      1080 + OFF_ALLEY, 1820 + OFF_ALLEY, -1, 'lanternWisp'),
      createEnemy('r1_e3', 1320 + OFF_ALLEY, 428,      1100 + OFF_ALLEY, 1520 + OFF_ALLEY,  1, 'inkCrawler'),
      createEnemy('r1_e4', 2380 + OFF_ALLEY, GROUND_Y, 2080 + OFF_ALLEY, 2820 + OFF_ALLEY, -1, 'inkHusk'),
      createEnemy('r2_e1', 1180 + OFF_WELL,  GROUND_Y, 980  + OFF_WELL,  1360 + OFF_WELL,  -1, 'inkHusk')
    ]
  },
  {
    // WORLD 1: SEAMLESS UNDERGROUND (Left Cavern 0..1680 | Well Cistern 1680..3360 | Locked Gate -> Boss Arena 3360..5040)
    id: 1,
    name: 'หมู่บ้านจมหมึก',
    sub: 'UNDERGROUND CISTERN',
    worldW: U_BOSS + 1680, // 5040
    streetKey: 'street4',
    streetSegments: [
      { key: 'street4', x: 0,      w: 1680, flipX: true, yOff: 0   },
      { key: 'street4', x: U_MID,  w: 1680,              yOff: 0   },
      { key: 'street5', x: U_BOSS, w: 1680,              yOff: -10 }
    ],
    isUnderground: true,
    lantern: { x: 840 + U_MID, y: 260 },
    wellUp: { x0: 765 + U_MID, x1: 915 + U_MID, y: GROUND_Y, targetRoom: 0 },
    unlockBell: { x: 280, y: 312 },
    lockedBossGate: { x: U_BOSS, y: GROUND_Y },
    bossArenaMinX: U_BOSS + 40,
    relic: { x: U_BOSS + 840, y: GROUND_Y },
    mistTint: 0.0,
    exitLeft: null,
    exitRight: null,
    platforms: [
      // Left Cavern (0..1680): winding climb to the Unlock Shrine Bell at (280, 312)
      { x: 1210, y: 468, w: 175, mat: 'stone' },
      { x: 965,  y: 382, w: 190, mat: 'stone' },
      { x: 680,  y: 448, w: 180, mat: 'stone' },
      { x: 460,  y: 382, w: 175, mat: 'stone' },
      { x: 160,  y: 312, w: 250, mat: 'tile'  },
      // Center Well Cistern (1680..3360)
      ...[
        { x: 148,  y: 348, w: 288, mat: 'tile'  },
        { x: 565,  y: 468, w: 145, mat: 'stone' },
        { x: 425,  y: 382, w: 175, mat: 'stone' },
        { x: 300,  y: 308, w: 155, mat: 'stone' },
        { x: 965,  y: 468, w: 155, mat: 'stone' },
        { x: 1055, y: 382, w: 185, mat: 'stone' },
        { x: 1210, y: 312, w: 175, mat: 'stone' }
      ].map(p => ({ ...p, x: p.x + U_MID })),
      // Boss Arena (3360..5040)
      { x: 240  + U_BOSS, y: 420, w: 190, mat: 'stone' },
      { x: 1250 + U_BOSS, y: 420, w: 190, mat: 'stone' }
    ],
    inkPuddles: [
      { x0: 360, x1: 520 },
      { x0: 880, x1: 1040 },
      { x0: 410  + U_MID,  x1: 540  + U_MID },
      { x0: 730  + U_MID,  x1: 940  + U_MID },
      { x0: 1230 + U_MID,  x1: 1365 + U_MID },
      { x0: 710  + U_BOSS, x1: 970  + U_BOSS }
    ],
    props: [
      { id: 501, type: 'jar',    x: 1380, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 502, type: 'crate',  x: 840,  y: GROUND_Y, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 503, type: 'jar',    x: 420,  y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 301, type: 'jar',    x: 520  + U_MID, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 302, type: 'crate',  x: 626  + U_MID, y: 468,      w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 303, type: 'jar',    x: 1044 + U_MID, y: 468,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 304, type: 'barrel', x: 1162 + U_MID, y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 401, type: 'jar',    x: 210  + U_BOSS, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 402, type: 'jar',    x: 1470 + U_BOSS, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [],
    inkEmitters: [
      { x: 580,  y: 300, groundY: GROUND_Y, timer: 0.9, period: 2.5, swell: 0 },
      { x: 1120, y: 310, groundY: GROUND_Y, timer: 1.4, period: 2.8, swell: 0 },
      { x: 640  + U_MID,  y: 400, groundY: GROUND_Y, timer: 0.7, period: 2.5, swell: 0 },
      { x: 1085 + U_MID,  y: 400, groundY: GROUND_Y, timer: 1.4, period: 2.9, swell: 0 },
      { x: 420  + U_BOSS, y: 260, groundY: GROUND_Y, timer: 0.8, period: 2.6, swell: 0 },
      { x: 1260 + U_BOSS, y: 260, groundY: GROUND_Y, timer: 1.5, period: 2.8, swell: 0 }
    ],
    talismans: [],
    microProps: makeMicroProps(U_BOSS + 1680, 28, 9),
    npcs: [],
    worldTargets: [
      { id: 'u_w1', x: 260,  y: GROUND_Y, w: 46, h: 210, mat: 'stone' },
      { id: 'u_w2', x: 1450, y: GROUND_Y, w: 46, h: 210, mat: 'stone' },
      { id: 'u_w3', x: 260  + U_MID,  y: GROUND_Y, w: 46, h: 210, mat: 'stone' },
      { id: 'u_w4', x: 165  + U_BOSS, y: GROUND_Y, w: 48, h: 220, mat: 'stone' },
      { id: 'u_w5', x: 1515 + U_BOSS, y: GROUND_Y, w: 48, h: 220, mat: 'stone' }
    ],
    enemies: [
      createEnemy('u_l1', 1240, GROUND_Y, 960,  1560, -1, 'inkCrawler'),
      createEnemy('u_l2', 820,  270,      540,  1080,  1, 'lanternWisp'),
      createEnemy('u_l3', 460,  GROUND_Y, 180,  760,   1, 'inkHusk'),
      createEnemy('u_m1', 420  + U_MID, GROUND_Y, 180  + U_MID, 680  + U_MID,  1, 'inkCrawler'),
      createEnemy('u_m2', 1240 + U_MID, GROUND_Y, 1020 + U_MID, 1490 + U_MID, -1, 'inkHusk'),
      createEnemy('u_m3', 1120 + U_MID, 260,      920  + U_MID, 1400 + U_MID, -1, 'lanternWisp')
    ],
    boss: (() => {
      const b = createDrownedWarden();
      b.x = U_BOSS + 1160;
      b.minX = U_BOSS + 100;
      b.maxX = U_BOSS + 1580;
      return b;
    })()
  }
];

export function currentRoom() { return ROOMS[state.roomId]; }

export function initWorldZero() {
  const rm = ROOMS[0];
  if (state.gateUnlocked) rm.sealedGate = null;
  state.roomId = 0;
  state.worldW = rm.worldW;
  state.arenaRight = state.worldW - 76;
  state.groundSegments[0].x1 = state.worldW;
  state.platforms = rm.platforms;
  state.inkPuddles = rm.inkPuddles;
  state.props = rm.props;
  state.grass = rm.grass;
  state.inkEmitters = rm.inkEmitters;
  state.talismans = rm.talismans;
  state.microProps = rm.microProps;
  state.enemies = rm.enemies || [];
  state.enemyProjectiles = [];
  state.boss = null;
  state.titleName = rm.name;
  state.titleSub = rm.sub;
  state.titleCardTimer = state.zoneTitleShown ? 0 : 3.6;
  state.zoneTitleShown = true;
}

export function switchRoom(targetId, enterSide) {
  const rm = ROOMS[targetId];
  if (!rm) return;
  if (state.gateUnlocked && rm.id === 0) rm.sealedGate = null;
  if (state.bossGateUnlocked && rm.id === 1) rm.lockedBossGate = null;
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
  state.microProps = rm.microProps;
  state.enemies = rm.enemies || [];
  state.enemyProjectiles = [];
  state.boss = (rm.boss && !state.bossDefeated) ? rm.boss : null;
  state.titleName = rm.name;
  state.titleSub = rm.sub;
  // Show the "หมู่บ้านจมหมึก" title card ONLY ONCE per session!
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
  if (enterSide === 'wellTop') {
    h.x = 840 + U_MID;
    h.y = 148;
    h.safeX = h.x;
    h.safeY = GROUND_Y;
    h.vx = 0;
    h.vy = 160;
    h.onGround = false;
    h.anim = 'jump';
    h.jumpPhase = 'fall';
    h.frame = 16;
    h.frameTimer = 0;
  } else if (enterSide === 'wellBottom') {
    h.x = 840 + OFF_WELL;
    h.y = 462;
    h.safeX = h.x;
    h.safeY = 462;
    h.vx = 0;
    h.vy = -420;
    h.onGround = false;
    h.anim = 'jump';
    h.jumpPhase = 'rise';
    h.frame = 2;
    h.frameTimer = 0;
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
