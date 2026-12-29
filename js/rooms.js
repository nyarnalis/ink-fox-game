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

export function getGroundYAt(x, segs = state.groundSegments) {
  if (segs && segs.length > 0) {
    for (const seg of segs) {
      if (x >= seg.x0 && x <= seg.x1) return seg.y;
    }
    // Nearest segment fallback if slightly past edge
    let best = segs[0], bestDist = Infinity;
    for (const seg of segs) {
      const cx = x < seg.x0 ? seg.x0 : (x > seg.x1 ? seg.x1 : x);
      const d = Math.abs(x - cx);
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
  return false;
}

export function isInInkPuddle(x, y) {
  if (Math.abs(y - getGroundYAt(x)) > 14) return false;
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

function makeMicroProps(worldW, count, seedOffset = 0, segs = null) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const jitter = Math.sin((i + seedOffset) * 12.9898) * 65;
    const x = Math.max(120, Math.min(worldW - 120, Math.round(t * worldW + jitter)));
    const kinds = ['wood', 'ceramic', 'stone'];
    const kind = kinds[(i + seedOffset) % kinds.length];
    const gy = segs ? getGroundYAt(x, segs) : GROUND_Y;
    list.push({
      x,
      y: gy - 2,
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

// =========================================================
// ROOM 0: SILKSONG 8-LAYER VERTICAL SLICE ("หมู่บ้านจมหมึก" — 3,400px)
// Screen 1 (0..1180): Left raised mossy cliff + Pilgrim + Torii + glowing lantern
// Passage (1180..1540): Elevated tight overhang terrace with crossing black foreground vines
// Screen 2 (1540..2220): Open misty valley + single iconic floating mossy platform
// Bluff (2220..2560): Elevated mossy stone bluff
// Screen 3 (2560..3400): Forgotten Fox Shrine + Shrine Keeper + Well Shaft down
// =========================================================
const SS_GROUND_SEGMENTS = [
  { x0: 0,    x1: 390,  y: 492 },
  { x0: 390,  x1: 1180, y: 562 },
  { x0: 1180, x1: 1540, y: 494 },
  { x0: 1540, x1: 2220, y: 576 },
  { x0: 2220, x1: 2560, y: 508 },
  { x0: 2560, x1: 3620, y: 554 }
];

const SS_CEILING_BLOCKS = [
  { x0: -60,  x1: 420,  y0: -120, y1: 162 },
  { x0: 1120, x1: 1560, y0: -120, y1: 192 },
  { x0: 3260, x1: 3680, y0: -120, y1: 170 }
];

const SS_PLATFORMS = [
  { x: 1755, y: 450, w: 230, mat: 'stone', size: 'lg' },
  { x: 2565, y: 382, w: 132, mat: 'stone', size: 'sm' }
];

const SS_PUDDLES = [
  { x0: 635,  x1: 775  },
  { x0: 1690, x1: 1850 },
  { x0: 2010, x1: 2135 },
  { x0: 2820, x1: 2945 }
];

const SS_PROPS = [
  { id: 1, type: 'jar',    x: 345,  y: 492, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
  { id: 2, type: 'crate',  x: 1270, y: 494, w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
  { id: 3, type: 'jar',    x: 1460, y: 494, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
  { id: 4, type: 'barrel', x: 2290, y: 508, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
  { id: 5, type: 'sign',   x: 2610, y: 554, w: 50, h: 80, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
  { id: 6, type: 'jar',    x: 2990, y: 554, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
];

const SS_GRASS = [
  165, 210, 325, 455, 515, 625, 790, 960, 1085,
  1220, 1340, 1500, 1605, 1675, 1785, 1915, 2060, 2155,
  2255, 2345, 2490, 2600, 2720, 2860, 3260, 3420
].map((gx, i) => ({
  x: gx,
  y: getGroundYAt(gx, SS_GROUND_SEGMENTS) + 1,
  h: 16 + ((i * 17) % 18),
  blades: 3 + (i % 4),
  angle: 0,
  angVel: 0,
  phase: i * 1.37,
  cut: false
}));

const SURFACE_EMITTERS = [];
const SURFACE_TALISMANS = [];

export const ROOMS = [
  {
    // WORLD 0: SILKSONG 8-LAYER VERTICAL SLICE ("หมู่บ้านจมหมึก" — 3,620px)
    id: 0,
    name: 'หมู่บ้านจมหมึก',
    sub: 'INK-DROWNED VILLAGE',
    worldW: 3620,
    useSilksongEnv: true,
    spawnX: 580,
    spawnY: 562,
    groundSegments: SS_GROUND_SEGMENTS,
    ceilingBlocks: SS_CEILING_BLOCKS,
    streetKey: 'street',
    streetSegments: [],
    lantern: { x: 710, y: 448 },
    shrine: { x: 2880, y: 554 },
    wellDown: { x0: 3040, x1: 3165, y: 554, targetRoom: 1 },
    sealedGate: null,
    mistTint: 0.0,
    exitLeft: null,
    exitRight: null,
    platforms: SS_PLATFORMS,
    inkPuddles: SS_PUDDLES,
    props: SS_PROPS,
    grass: SS_GRASS,
    inkEmitters: SURFACE_EMITTERS,
    talismans: SURFACE_TALISMANS,
    microProps: makeMicroProps(3620, 24, 1, SS_GROUND_SEGMENTS),
    npcs: [
      {
        id: 'pilgrim',
        name: 'นักเดินทางหน้ากากแตก',
        spriteKey: 'npcPilgrim',
        x: 270,
        y: 492,
        facing: 1,
        hasShop: false,
        lines: [
          'เจ้าจิ้งจอก... หุบเขาไผ่แห่งนี้ทอดยาวผ่านอุโมงค์เถาวัลย์ไปจนถึงศาลเจ้าจิ้งจอก',
          'หากเจอศัตรูหรือโคมไฟผีลอยอยู่ ลองกระโดดแล้วกด ลง + โจมตี เพื่อฟันเฉียงดีดตัวขึ้นฟ้าได้นะ',
          'ผู้เฝ้าศาลเจ้ารออยู่ที่ลานบ่อน้ำด้านขวา... แวะพักและแลกเปลี่ยนของวิเศษกับท่านได้'
        ]
      },
      {
        id: 'shrine_keeper',
        name: 'ผู้เฝ้าศาลเจ้าจิ้งจอก',
        spriteKey: 'npcShrineKeeper',
        x: 2665,
        y: 554,
        facing: 1,
        hasShop: true,
        lines: [
          'ยินดีต้อนรับสู่ศาลเจ้าจิ้งจอกกลางหุบเขา... พักฟื้นที่แท่นหินด้านขวาได้ทุกเมื่อ',
          'บ่อน้ำข้างศาลเจ้าทอดลงสู่โถงใต้ดิน ประตูผู้พิทักษ์ฝั่งขวาล็อกอยู่ — จงไปตีระฆังปลดล็อกทางฝั่งซ้ายก่อน',
          'หากเก็บเศษหยกวิญญาณ (Spirit Shards) มาได้ ลองดูของวิเศษในร้านของข้าก่อนลงบ่อเถิด'
        ]
      }
    ],
    worldTargets: [
      { id: 'r0_w1', x: 880,  y: 562, w: 64, h: 250, mat: 'wood' },
      { id: 'r0_w2', x: 710,  y: 562, w: 30, h: 148, mat: 'lantern' },
      { id: 'r0_w3', x: 1380, y: 494, w: 30, h: 138, mat: 'lantern' },
      { id: 'r2_w1', x: 2760, y: 554, w: 30, h: 148, mat: 'lantern' },
      { id: 'r2_w2', x: 2880, y: 554, w: 72, h: 190, mat: 'stone' }
    ],
    enemies: [
      createEnemy('r0_e1', 1030, 562, 840,  1130, -1, 'inkHusk'),
      createEnemy('r1_e1', 1850, 576, 1600, 2140, -1, 'inkHusk'),
      createEnemy('r1_e2', 1880, 285, 1620, 2120, -1, 'lanternWisp'),
      createEnemy('r1_e3', 2390, 508, 2260, 2510,  1, 'inkCrawler')
    ]
  },
  {
    // WORLD 1: SEAMLESS UNDERGROUND (Left Cavern 0..1680 | Well Cistern 1680..3360 | Boss Arena 3360..5040)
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
      // Left Cavern (0..1680): clean climbing path to Unlock Shrine Bell at (280, 312), strictly clear of u_bw_alcove(760) & u_bw_waterfall(1320)
      { x: 1010, y: 446, w: 170, mat: 'stone' },
      { x: 460,  y: 432, w: 170, mat: 'stone' },
      { x: 170,  y: 312, w: 220, mat: 'stone' },
      // Center Well Cistern (1680..3360): clean open bays flanking daylight Well Shaft(2520) & clear of u_bw_temple(2060) & u_boss_arch(3360)
      { x: 1740, y: 442, w: 165, mat: 'stone' },
      { x: 2740, y: 438, w: 165, mat: 'stone' },
      // Boss Arena (3360..5040): symmetrical combat ledges clear of central temple
      { x: 210  + U_BOSS, y: 424, w: 175, mat: 'stone' },
      { x: 1295 + U_BOSS, y: 424, w: 175, mat: 'stone' }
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
      { id: 301, type: 'jar',    x: 2220, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 302, type: 'crate',  x: 2820, y: GROUND_Y, w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 304, type: 'barrel', x: 3080, y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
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
  state.groundSegments = rm.groundSegments ? rm.groundSegments.map(s => ({ ...s })) : [{ x0: 0, x1: rm.worldW, y: GROUND_Y }];
  state.ceilingBlocks = rm.ceilingBlocks ? rm.ceilingBlocks.map(c => ({ ...c })) : [];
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
  const sx = rm.spawnX ?? 438;
  const sy = rm.spawnY ?? getGroundYAt(sx);
  state.hero.x = sx;
  state.hero.y = sy;
  state.hero.safeX = sx;
  state.hero.safeY = sy;
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
  const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
  state.camX = Math.max(halfViewW, Math.min(state.worldW - halfViewW, sx + 85));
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
  state.groundSegments = rm.groundSegments ? rm.groundSegments.map(s => ({ ...s })) : [{ x0: 0, x1: rm.worldW, y: GROUND_Y }];
  state.ceilingBlocks = rm.ceilingBlocks ? rm.ceilingBlocks.map(c => ({ ...c })) : [];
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
    const wx = rm.wellDown ? (rm.wellDown.x0 + rm.wellDown.x1) * 0.5 : (840 + OFF_WELL);
    const wy = rm.wellDown ? rm.wellDown.y : GROUND_Y;
    h.x = wx;
    h.y = wy - 86;
    h.safeX = h.x;
    h.safeY = wy;
    h.vx = 0;
    h.vy = -420;
    h.onGround = false;
    h.anim = 'jump';
    h.jumpPhase = 'rise';
    h.frame = 2;
    h.frameTimer = 0;
  } else {
    h.x = enterSide === 'left' ? 124 : (state.worldW - 124);
    h.y = getGroundYAt(h.x);
    h.safeX = h.x;
    h.safeY = h.y;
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
