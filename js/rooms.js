// =========================================================
// ZONE 0: "หุบเขาป่าไผ่หมอกหมึก" (MISTY BAMBOO RAVINE — R1..R8)
// 8 Interconnected Silksong-Grade Exploration Rooms (ZERO NPCs / ZERO Town Houses)
// =========================================================
import {
  state, VIEW_W, WORLD_H, GROUND_Y
} from './config.js';
import { createEnemy, createDrownedWarden } from './enemies.js';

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
    // Nearest segment fallback if over a pit/gap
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
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 10) return true;
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && Math.abs(y - sb.y0) <= 10) return true;
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && Math.abs(y - br.y) <= 10) return true;
      }
    }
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
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && sb.y0 >= y - 4) {
        if (best === null || sb.y0 < best) best = sb.y0;
      }
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && br.y >= y - 4) {
          if (best === null || br.y < best) best = br.y;
        }
      }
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

function makeGrass(xs, segs, seed = 0) {
  return xs.map((gx, i) => ({
    x: gx,
    y: getGroundYAt(gx, segs) + 1,
    h: 15 + (((i + seed) * 17) % 18),
    blades: 3 + ((i + seed) % 4),
    angle: 0,
    angVel: 0,
    phase: (i + seed) * 1.37,
    cut: false
  }));
}

function makeMicroProps(worldW, count, seedOffset, segs) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const jitter = Math.sin((i + seedOffset) * 12.9898) * 55;
    const x = Math.max(120, Math.min(worldW - 120, Math.round(t * worldW + jitter)));
    // Skip any open gap where nearest segment is far horizontally
    const inSeg = segs.some(s => x >= s.x0 + 18 && x <= s.x1 - 18);
    if (!inSeg) continue;
    const kinds = ['wood', 'ceramic', 'stone'];
    list.push({
      x,
      y: getGroundYAt(x, segs) - 2,
      vx: 0, vy: 0,
      rot: ((i * 73) % 360) * Math.PI / 180,
      vrot: 0,
      size: 9 + ((i * 7) % 7),
      kind: kinds[(i + seedOffset) % kinds.length],
      grounded: true
    });
  }
  return list;
}

// =========================================================
// ROOM DEFINITIONS: R1 (0) .. R8 (7)
// =========================================================

const R1_SEGS = [
  { x0: 0,    x1: 420,  y: 506 },
  { x0: 420,  x1: 1180, y: 566 },
  { x0: 1180, x1: 1640, y: 516 },
  { x0: 1640, x1: 2400, y: 566 }
];

const R2_SEGS = [
  { x0: 0,    x1: 980,  y: 536 },
  { x0: 980,  x1: 1165, y: 732 },
  { x0: 1315, x1: 1650, y: 732 },
  { x0: 1650, x1: 2600, y: 536 }
];

const R3_SEGS = [
  { x0: 0,   x1: 230,  y: 560 },
  { x0: 370, x1: 500,  y: 560 },
  { x0: 650, x1: 2400, y: 560 }
];

const R4_SEGS = [
  { x0: 0,   x1: 680,  y: 2020 },
  { x0: 920, x1: 1600, y: 2020 }
];

const R5_SEGS = [
  { x0: 0,    x1: 540,  y: 490 },
  { x0: 1760, x1: 2400, y: 560 }
];

const R6_SEGS = [
  { x0: 0,    x1: 1710, y: 540 },
  { x0: 1890, x1: 2000, y: 540 }
];

const R7_SEGS = [
  { x0: 0, x1: 2400, y: 552 }
];

const R8_SEGS = [
  { x0: 0, x1: 2600, y: 700 }
];

export const ROOMS = [
  // =======================================================
  // R1 (0): ก้นเหวกรงผนึก (SEALED CAGE HOLLOW) — 2400 x 720
  // =======================================================
  {
    id: 0,
    name: 'หุบเขาป่าไผ่หมอกหมึก',
    sub: 'MISTY BAMBOO RAVINE',
    roomLabel: 'ก้นเหวกรงผนึก',
    subBiome: 'hollow',
    worldW: 2400,
    worldH: 720,
    useSilksongEnv: true,
    spawnX: 680,
    spawnY: 566,
    mapRect: { x: 0.4, y: 4.5, w: 1.9, h: 1.0, label: 'ก้นเหวกรงผนึก' },
    groundSegments: R1_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 380,  y0: -120, y1: 196 },
      { x0: 1160, x1: 1620, y0: -120, y1: 180 }
    ],
    solidBlocks: [
      { x0: 2050, x1: 2460, y0: -120, y1: 352 }
    ],
    platforms: [],
    inkPuddles: [{ x0: 880, x1: 1020 }, { x0: 1760, x1: 1900 }],
    props: [
      { id: 101, type: 'jar',   x: 1320, y: 516, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 102, type: 'crate', x: 1470, y: 516, w: 58, h: 62, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false }
    ],
    grass: makeGrass([470, 560, 770, 910, 1080, 1240, 1560, 1710, 1980, 2240], R1_SEGS, 1),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(2400, 16, 1, R1_SEGS),
    npcs: [],
    portals: [
      { id: 'r1_r2', dir: 'right', x0: 2300, x1: 2420, y0: 352, y1: 620, targetRoom: 1, targetX: 150, targetY: 536, enterFacing: 1 }
    ],
    breakables: [
      { id: 'r1_sec_shards', kind: 'shardCluster', x: 190,  y: 506, w: 86, h: 92,  hp: 2, shards: 6 },
      { id: 'r1_vines',      kind: 'vineBarrier',  x: 2110, y: 566, w: 84, h: 225, hp: 3, blocksRight: true }
    ],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    secretZones: [
      { id: 'r1_sec', x0: 65, x1: 355, y0: 195, y1: 515, sprite: 'sp_secret_rock_veil', flip: 1 }
    ],
    pickups: [],
    hazardPits: [],
    worldTargets: [
      { id: 'r1_wt1', x: 520,  y: 566, w: 68, h: 165, mat: 'metal' },
      { id: 'r1_wt2', x: 830,  y: 566, w: 30, h: 148, mat: 'lantern' },
      { id: 'r1_wt3', x: 1400, y: 516, w: 30, h: 138, mat: 'lantern' }
    ],
    enemies: [
      createEnemy('r1_e1', 1840, 566, 1665, 2040, -1, 'inkHusk')
    ],
    clearings: [
      { x: 760,  y: 255, r: 480, a: 0.36 },
      { x: 1960, y: 260, r: 460, a: 0.34 }
    ],
    godRays: [
      { x: 640,  w: 160, tilt: 72, a: 0.24, rgb: '190, 232, 214' },
      { x: 960,  w: 130, tilt: 60, a: 0.16, rgb: '165, 216, 198' },
      { x: 1920, w: 170, tilt: 80, a: 0.24, rgb: '188, 234, 214' }
    ],
    bgMidL2: [
      { key: 'bg_mid_pillar', x: 260,  y: 600, h: 520, flip: 1,  alpha: 0.36 },
      { key: 'bg_mid_bamboo', x: 660,  y: 605, h: 540, flip: 1,  alpha: 0.34 },
      { key: 'bg_mid_torii',  x: 1180, y: 595, h: 430, flip: 1,  alpha: 0.30 },
      { key: 'bg_mid_bamboo', x: 1640, y: 605, h: 530, flip: -1, alpha: 0.38 }
    ],
    bgMidL3: [
      { key: 'bg_mid_bamboo', x: 220,  y: 615, h: 560, flip: -1, alpha: 0.56 },
      { key: 'bg_mid_arch',   x: 540,  y: 615, h: 500, flip: -1, alpha: 0.58 },
      { key: 'bg_mid_pillar', x: 1080, y: 620, h: 540, flip: 1,  alpha: 0.62 },
      { key: 'bg_mid_bamboo', x: 1720, y: 615, h: 530, flip: 1,  alpha: 0.56 }
    ],
    landmarks: [
      { key: 'sp_broken_cage', x: 520,  y: 568, h: 192, flip: 1 },
      { key: 'lm_lantern',     x: 830,  y: 568, h: 148, flip: 1, glow: true },
      { key: 'lm_lantern',     x: 1400, y: 518, h: 138, flip: -1, glow: true },
      { key: 'lm_lantern',     x: 2000, y: 568, h: 142, flip: 1, glow: true }
    ],
    ceilVines: [
      { x: 180,  y: 186, h: 120, flip: 1 },
      { x: 1240, y: 170, h: 132, flip: 1 },
      { x: 1475, y: 170, h: 124, flip: -1 },
      { x: 2220, y: 344, h: 104, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 160,  y: 572, h: 90, flip: 1 },
      { key: 'foot_moss_2', x: 350,  y: 570, h: 92, flip: -1 },
      { key: 'foot_moss_1', x: 455,  y: 636, h: 94, flip: 1 },
      { key: 'foot_fern',   x: 615,  y: 590, h: 52, flip: -1 },
      { key: 'foot_moss_2', x: 960,  y: 634, h: 92, flip: 1 },
      { key: 'foot_moss_1', x: 1135, y: 636, h: 96, flip: -1 },
      { key: 'foot_fern',   x: 1255, y: 540, h: 50, flip: 1 },
      { key: 'foot_moss_2', x: 1560, y: 584, h: 90, flip: 1 },
      { key: 'foot_moss_1', x: 1690, y: 634, h: 96, flip: -1 },
      { key: 'foot_fern',   x: 1930, y: 590, h: 52, flip: 1 },
      { key: 'foot_moss_2', x: 2225, y: 636, h: 92, flip: -1 }
    ],
    fgTop: [
      { key: 'fg_stalactite_root', x: 240,  y: -14, h: 220, flip: 1 },
      { key: 'fg_vine_curtain',    x: 1380, y: -12, h: 195, flip: -1 },
      { key: 'fg_stalactite_root', x: 2180, y: -14, h: 205, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_shroom_pair', x: 465,  y: 726, h: 210, flip: 1 },
      { key: 'fg_moss_frame',  x: 820,  y: 734, h: 145, flip: 1 },
      { key: 'fg_shroom_pair', x: 1125, y: 726, h: 225, flip: -1 },
      { key: 'fg_moss_frame',  x: 1580, y: 734, h: 155, flip: -1 },
      { key: 'fg_shroom_pair', x: 2240, y: 726, h: 215, flip: -1 }
    ]
  },

  // =======================================================
  // R2 (1): ลำธารสะพานหินโบราณ (ARCHED BRIDGE STREAM) — 2600 x 960
  // =======================================================
  {
    id: 1,
    name: 'ลำธารสะพานหินโบราณ',
    sub: 'ARCHED BRIDGE STREAM',
    subBiome: 'stream',
    worldW: 2600,
    worldH: 960,
    useSilksongEnv: true,
    spawnX: 220,
    spawnY: 536,
    mapRect: { x: 2.5, y: 4.5, w: 2.0, h: 1.2, label: 'ลำธารสะพานหิน' },
    groundSegments: R2_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 310,  y0: -120, y1: 165 },
      { x0: 2290, x1: 2660, y0: -120, y1: 175 }
    ],
    solidBlocks: [],
    platforms: [
      // Strict 0-degree side-view arched stone bridge spanning cleanly over the centered R8 waterfall sinkhole
      { x: 965,  y: 528, w: 545, mat: 'stone', bridge: true, drawX: 952, drawY: 518, drawW: 572, drawH: 234 },
      // Sleek 0-degree tangled root ledge jutting out of right cliff (replaces mismatched 3/4 stairs!)
      { x: 1522, y: 634, w: 142, mat: 'stone', root: true }
    ],
    inkPuddles: [{ x0: 260, x1: 390 }, { x0: 1920, x1: 2050 }],
    props: [
      { id: 201, type: 'barrel', x: 640,  y: 536, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
      { id: 202, type: 'jar',    x: 1900, y: 536, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: makeGrass([190, 340, 560, 740, 1810, 1980, 2240, 2410], R2_SEGS, 3),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(2600, 18, 4, R2_SEGS),
    npcs: [],
    portals: [
      { id: 'r2_r1', dir: 'left',  x0: -20,  x1: 100,  y0: 280, y1: 620, targetRoom: 0, targetX: 2240, targetY: 566, enterFacing: -1 },
      { id: 'r2_r3', dir: 'right', x0: 2490, x1: 2620, y0: 280, y1: 620, targetRoom: 2, targetX: 140,  targetY: 560, enterFacing: 1 },
      { id: 'r2_r8', dir: 'down',  x0: 1155, x1: 1325, y0: 880, y1: 1000, targetRoom: 7, targetX: 290, targetY: 165, enterFacing: 1 }
    ],
    breakables: [],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    waterfalls: [
      { x: 1240, y: 568, w: 170, h: 405, flip: 1, alpha: 0.72 }
    ],
    secretZones: [],
    pickups: [],
    hazardPits: [],
    worldTargets: [
      { id: 'r2_wt1', x: 700,  y: 536, w: 30, h: 148, mat: 'lantern' },
      { id: 'r2_wt2', x: 1835, y: 536, w: 30, h: 148, mat: 'lantern' }
    ],
    enemies: [
      createEnemy('r2_e1', 500,  536, 260,  710,  1, 'inkHusk'),
      createEnemy('r2_e2', 1260, 325, 920,  1580, -1, 'lanternWisp'),
      createEnemy('r2_e3', 2060, 536, 1850, 2320, -1, 'inkCrawler')
    ],
    clearings: [
      { x: 1260, y: 270, r: 580, a: 0.42 },
      { x: 460,  y: 280, r: 380, a: 0.28 },
      { x: 2080, y: 290, r: 400, a: 0.30 }
    ],
    godRays: [
      { x: 1120, w: 190, tilt: 76, a: 0.28, rgb: '192, 236, 222' },
      { x: 1420, w: 160, tilt: 64, a: 0.22, rgb: '170, 224, 208' },
      { x: 520,  w: 140, tilt: 60, a: 0.16, rgb: '175, 224, 206' }
    ],
    bgMidL2: [
      { key: 'bg_mid_bamboo', x: 280,  y: 620, h: 560, flip: 1,  alpha: 0.34 },
      { key: 'bg_mid_torii',  x: 1160, y: 615, h: 480, flip: 1,  alpha: 0.32 },
      { key: 'bg_mid_pillar', x: 1680, y: 625, h: 560, flip: -1, alpha: 0.34 },
      { key: 'bg_mid_bamboo', x: 2150, y: 620, h: 550, flip: 1,  alpha: 0.36 }
    ],
    bgMidL3: [
      { key: 'bg_mid_arch',   x: 420,  y: 620, h: 520, flip: 1,  alpha: 0.56 },
      { key: 'bg_mid_bamboo', x: 860,  y: 635, h: 560, flip: -1, alpha: 0.48 },
      { key: 'bg_mid_pillar', x: 1580, y: 640, h: 570, flip: 1,  alpha: 0.54 },
      { key: 'bg_mid_arch',   x: 2120, y: 620, h: 520, flip: -1, alpha: 0.58 }
    ],
    landmarks: [
      { key: 'lm_lantern',  x: 700,  y: 538, h: 148, flip: 1, glow: true },
      { key: 'lm_lantern',  x: 1835, y: 538, h: 148, flip: -1, glow: true },
      { key: 'sp_waystone', x: 2190, y: 538, h: 132, flip: 1, glowJade: true }
    ],
    ceilVines: [
      { x: 160,  y: 155, h: 130, flip: 1 },
      { x: 2440, y: 165, h: 124, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 200,  y: 606, h: 90, flip: 1 },
      { key: 'foot_fern',   x: 440,  y: 560, h: 52, flip: -1 },
      { key: 'foot_moss_2', x: 820,  y: 606, h: 92, flip: 1 },
      { key: 'foot_moss_1', x: 1740, y: 606, h: 94, flip: -1 },
      { key: 'foot_fern',   x: 2090, y: 560, h: 52, flip: 1 },
      { key: 'foot_moss_2', x: 2360, y: 606, h: 92, flip: -1 }
    ],
    fgTop: [
      { key: 'fg_stalactite_root', x: 220,  y: -14, h: 215, flip: 1 },
      { key: 'fg_vine_curtain',    x: 2295, y: -12, h: 195, flip: 1 },
      { key: 'fg_stalactite_root', x: 2440, y: -14, h: 220, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_shroom_pair', x: 380,  y: 715, h: 210, flip: 1 },
      { key: 'fg_moss_frame',  x: 740,  y: 720, h: 155, flip: 1 },
      { key: 'fg_moss_frame',  x: 1890, y: 720, h: 150, flip: -1 },
      { key: 'fg_shroom_pair', x: 2280, y: 715, h: 215, flip: -1 }
    ]
  },

  // =======================================================
  // R3 (2): ลานแท่นพักจิ้งจอก (FOX BENCH SANCTUARY) — 2400 x 880
  // =======================================================
  {
    id: 2,
    name: 'ลานแท่นพักจิ้งจอก',
    sub: 'FOX BENCH SANCTUARY',
    subBiome: 'sanctuary',
    worldW: 2400,
    worldH: 880,
    useSilksongEnv: true,
    spawnX: 1410,
    spawnY: 560,
    mapRect: { x: 4.7, y: 4.5, w: 2.1, h: 1.2, label: 'ลานแท่นพักจิ้งจอก' },
    groundSegments: R3_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 760,  y0: -120, y1: 165 },
      { x0: 1040, x1: 1845, y0: -120, y1: 165 },
      { x0: 2280, x1: 2460, y0: -120, y1: 165 }
    ],
    solidBlocks: [
      // Solid stone gatehouse lintel sealing above locked shortcut grate (prevents jumping over!)
      { x0: 1825, x1: 1980, y0: -120, y1: 356 }
    ],
    platforms: [
      // One-way weathered bamboo-and-rope hatch over R8 return chimney (230..370)
      { x: 230,  y: 560, w: 140, mat: 'wood', hatch: true },
      // Chimney climb UP to R4 Bamboo Shaft (760..1040)
      { x: 790,  y: 432, w: 195, mat: 'stone', size: 'lg' },
      { x: 930,  y: 308, w: 135, mat: 'stone', size: 'sm' },
      { x: 790,  y: 184, w: 145, mat: 'stone', size: 'sm' },
      // Right shortcut climb UP to R6 Bell Cavern (1980..2280)
      { x: 2050, y: 432, w: 145, mat: 'stone', size: 'sm' },
      { x: 2015, y: 306, w: 135, mat: 'stone', size: 'sm' },
      { x: 2075, y: 182, w: 145, mat: 'stone', size: 'sm' }
    ],
    inkPuddles: [{ x0: 1120, x1: 1245 }],
    props: [
      { id: 301, type: 'jar',    x: 420,  y: 560, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
      { id: 302, type: 'barrel', x: 1640, y: 560, w: 60, h: 64, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false }
    ],
    grass: makeGrass([130, 445, 710, 990, 1280, 1520, 1790, 2180], R3_SEGS, 6),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(2400, 14, 7, R3_SEGS),
    npcs: [],
    shrine: { x: 1410, y: 560, isBench: true },
    portals: [
      { id: 'r3_r2',      dir: 'left', x0: -20,  x1: 100,  y0: 280, y1: 620, targetRoom: 1, targetX: 2450, targetY: 536, enterFacing: -1 },
      { id: 'r3_r4',      dir: 'up',   x0: 760,  x1: 1040, y0: -50, y1: 90,  targetRoom: 3, targetX: 615,  targetY: 2005, enterFacing: 1 },
      { id: 'r3_r6',      dir: 'up',   x0: 1980, x1: 2280, y0: -50, y1: 90,  targetRoom: 5, targetX: 1645, targetY: 520,  enterFacing: -1 },
      { id: 'r3_r8_ret',  dir: 'down', x0: 225,  x1: 375,  y0: 790, y1: 920, targetRoom: 7, targetX: 1775, targetY: 220, enterFacing: -1 },
      { id: 'r3_r8_dive', dir: 'down', x0: 495,  x1: 655,  y0: 790, y1: 920, targetRoom: 7, targetX: 2250, targetY: 175, enterFacing: -1 }
    ],
    breakables: [
      { id: 'r3_dive_slab', kind: 'crackedFloor', x0: 500, x1: 650, y: 560, hp: 1 }
    ],
    gates: [
      { id: 'r3_r6_shortcut', x: 1895, y: 560, h: 215, open: false, hint: 'เปิดจากคันโยกในถ้ำระฆังศิลาด้านบนขวา' }
    ],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    secretZones: [],
    pickups: [],
    hazardPits: [],
    worldTargets: [
      { id: 'r3_wt1', x: 1030, y: 560, w: 30, h: 148, mat: 'lantern' },
      { id: 'r3_wt2', x: 1170, y: 560, w: 72, h: 190, mat: 'stone' },
      { id: 'r3_wt3', x: 1585, y: 560, w: 30, h: 148, mat: 'lantern' }
    ],
    enemies: [],
    clearings: [
      { x: 900,  y: 190, r: 460, a: 0.36 },
      { x: 1360, y: 310, r: 520, a: 0.38 },
      { x: 2130, y: 210, r: 400, a: 0.28 }
    ],
    godRays: [
      { x: 890,  w: 175, tilt: 30, a: 0.28, rgb: '192, 238, 218' },
      { x: 1360, w: 165, tilt: 50, a: 0.22, rgb: '245, 220, 168' },
      { x: 2130, w: 140, tilt: 22, a: 0.20, rgb: '176, 228, 210' }
    ],
    bgMidL2: [
      { key: 'bg_mid_bamboo', x: 300,  y: 620, h: 540, flip: 1,  alpha: 0.32 },
      { key: 'bg_mid_torii',  x: 1150, y: 615, h: 460, flip: 1,  alpha: 0.34 },
      { key: 'bg_mid_pillar', x: 1740, y: 620, h: 540, flip: -1, alpha: 0.36 }
    ],
    bgMidL3: [
      { key: 'bg_mid_pillar', x: 480,  y: 620, h: 560, flip: 1,  alpha: 0.52 },
      { key: 'bg_mid_bamboo', x: 1040, y: 625, h: 540, flip: -1, alpha: 0.52 },
      { key: 'bg_mid_arch',   x: 1560, y: 620, h: 520, flip: 1,  alpha: 0.56 }
    ],
    landmarks: [
      { key: 'lm_lantern',    x: 1030, y: 562, h: 148, flip: 1, glow: true },
      { key: 'lm_shrine',     x: 1170, y: 562, h: 210, flip: 1 },
      { key: 'sp_fox_bench',  x: 1410, y: 562, h: 98,  flip: 1, benchGlow: true },
      { key: 'lm_lantern',    x: 1585, y: 562, h: 148, flip: -1, glow: true },
      { key: 'sp_waystone',   x: 1730, y: 562, h: 134, flip: 1, glowJade: true }
    ],
    ceilVines: [
      { x: 180,  y: 155, h: 125, flip: 1 },
      { x: 650,  y: 155, h: 118, flip: -1 },
      { x: 1220, y: 155, h: 132, flip: 1 },
      { x: 1680, y: 155, h: 120, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 125,  y: 628, h: 92, flip: 1 },
      { key: 'foot_fern',   x: 430,  y: 584, h: 50, flip: -1 },
      { key: 'foot_moss_2', x: 710,  y: 628, h: 94, flip: 1 },
      { key: 'foot_fern',   x: 1030, y: 584, h: 52, flip: 1 },
      { key: 'foot_moss_1', x: 1515, y: 646, h: 92, flip: -1 },
      { key: 'foot_fern',   x: 1815, y: 584, h: 50, flip: -1 },
      { key: 'foot_moss_2', x: 2230, y: 628, h: 96, flip: 1 }
    ],
    fgTop: [
      { key: 'fg_stalactite_root', x: 220,  y: -14, h: 210, flip: 1 },
      { key: 'fg_vine_curtain',    x: 1480, y: -12, h: 190, flip: 1 }
    ],
    fgBottom: [
      { key: 'fg_moss_frame',  x: 1090, y: 742, h: 155, flip: 1 },
      { key: 'fg_shroom_pair', x: 1930, y: 738, h: 215, flip: -1 },
      { key: 'fg_moss_frame',  x: 2240, y: 742, h: 150, flip: -1 }
    ]
  },

  // =======================================================
  // R4 (3): ปล่องผาไผ่แนวตั้ง (VERTICAL BAMBOO SHAFT) — 1600 x 2160
  // =======================================================
  {
    id: 3,
    name: 'ปล่องผาไผ่แนวตั้ง',
    sub: 'VERTICAL BAMBOO SHAFT',
    subBiome: 'shaft',
    worldW: 1600,
    worldH: 2160,
    useSilksongEnv: true,
    spawnX: 520,
    spawnY: 2020,
    mapRect: { x: 4.8, y: 0.7, w: 1.1, h: 3.6, label: 'ปล่องผาไผ่' },
    groundSegments: R4_SEGS,
    ceilingBlocks: [
      { x0: -60, x1: 1660, y0: -120, y1: 100 }
    ],
    solidBlocks: [
      // Central 0-degree climbable mossy rock column (pure black core + 0-deg vertical rock walls & moss cushions!)
      { x0: 675,  x1: 875,  y0: 960,  y1: 1270, wallClimb: true },
      // Bottom-right secret cavern roof sealing top of Silksong 2D secret cave vine/moss mask cleanly
      { x0: 1215, x1: 1640, y0: 1630, y1: 1808 },
      // Unified summit solid cliff shelf anchoring both lm_lantern (1165) & locked sanctum gate (1320)
      { x0: 1030, x1: 1640, y0: 310,  y1: 465 }
    ],
    platforms: [
      // Bottom -> Mid Left (R5)
      { x: 985,  y: 1890, w: 145, mat: 'stone', size: 'sm' },
      { x: 420,  y: 1780, w: 235, mat: 'stone', size: 'lg' },
      { x: 910,  y: 1650, w: 235, mat: 'stone', size: 'lg' },
      { x: 560,  y: 1525, w: 155, mat: 'stone', size: 'sm' },
      { x: 110,  y: 1400, w: 340, mat: 'stone', size: 'lg' },
      // Mid -> Upper Right (R6)
      { x: 955,  y: 1275, w: 150, mat: 'stone', size: 'sm' },
      { x: 1210, y: 1155, w: 155, mat: 'stone', size: 'sm' },
      { x: 965,  y: 1030, w: 150, mat: 'stone', size: 'sm' },
      { x: 260,  y: 940,  w: 235, mat: 'stone', root: true },
      { x: 1010, y: 855,  w: 155, mat: 'stone', size: 'sm' },
      { x: 1220, y: 740,  w: 320, mat: 'stone', size: 'lg' },
      // Upper -> Summit Right (R7, locked behind sanctum grate on unified cliff shelf!)
      { x: 910,  y: 620,  w: 155, mat: 'stone', size: 'sm' },
      { x: 420,  y: 500,  w: 240, mat: 'stone', root: true },
      { x: 810,  y: 392,  w: 155, mat: 'stone', size: 'sm' }
    ],
    inkPuddles: [],
    props: [
      { id: 401, type: 'jar', x: 310, y: 2020, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: makeGrass([190, 440, 1020, 1180], R4_SEGS, 9),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(1600, 10, 11, R4_SEGS),
    npcs: [],
    portals: [
      { id: 'r4_r3', dir: 'down',  x0: 660,  x1: 940,  y0: 2095, y1: 2220, targetRoom: 2, targetX: 890,  targetY: 160, enterFacing: 1 },
      { id: 'r4_r5', dir: 'left',  x0: -20,  x1: 105,  y0: 1120, y1: 1440, targetRoom: 4, targetX: 2240, targetY: 560, enterFacing: -1 },
      { id: 'r4_r6', dir: 'right', x0: 1495, x1: 1620, y0: 490,  y1: 775,  targetRoom: 5, targetX: 150,  targetY: 540, enterFacing: 1 },
      { id: 'r4_r7', dir: 'right', x0: 1495, x1: 1620, y0: 95,   y1: 315,  targetRoom: 6, targetX: 150,  targetY: 552, enterFacing: 1 }
    ],
    breakables: [
      { id: 'r4_sec_shards', kind: 'shardCluster', x: 1405, y: 2020, w: 86, h: 92, hp: 2, shards: 6 }
    ],
    gates: [
      { id: 'r7_sanctum_seal', x: 1320, y: 310, h: 215, open: false, hint: 'ตีระฆังโบราณในถ้ำระฆังศิลาฝั่งขวาชั้นกลาง' }
    ],
    levers: [],
    pogoNodes: [
      { id: 'r4_pg1', x: 545, y: 1180, pulse: 0 },
      { id: 'r4_pg2', x: 545, y: 1035, pulse: 0 }
    ],
    waterPools: [],
    secretZones: [
      { id: 'r4_sec', x0: 1235, x1: 1545, y0: 1802, y1: 2028, sprite: 'sp_secret_rock_veil', flip: -1 }
    ],
    pickups: [],
    hazardPits: [],
    worldTargets: [
      { id: 'r4_wt1', x: 350,  y: 1400, w: 30, h: 140, mat: 'lantern' },
      { id: 'r4_wt2', x: 1165, y: 310,  w: 30, h: 148, mat: 'lantern' }
    ],
    enemies: [
      createEnemy('r4_e1', 1100, 2020, 960,  1250, -1, 'inkCrawler'),
      createEnemy('r4_e2', 780,  1570, 460,  1120,  1, 'lanternWisp'),
      createEnemy('r4_e3', 1350, 740,  1230, 1485, -1, 'inkHusk'),
      createEnemy('r4_e4', 440,  760,  220,  780,   1, 'lanternWisp')
    ],
    clearings: [
      { x: 800, y: 350,  r: 520, a: 0.36 },
      { x: 800, y: 1080, r: 540, a: 0.32 },
      { x: 800, y: 1780, r: 520, a: 0.30 }
    ],
    godRays: [
      { x: 760, w: 220, tilt: 28, a: 0.24, rgb: '192, 236, 220' }
    ],
    bgMidL2: [
      { key: 'bg_mid_bamboo', x: 380,  y: 1000, h: 900, flip: 1,  alpha: 0.32 },
      { key: 'bg_mid_pillar', x: 1120, y: 1450, h: 860, flip: -1, alpha: 0.30 },
      { key: 'bg_mid_bamboo', x: 720,  y: 2080, h: 860, flip: -1, alpha: 0.34 }
    ],
    bgMidL3: [
      { key: 'bg_mid_pillar', x: 240,  y: 1650, h: 820, flip: 1,  alpha: 0.50 },
      { key: 'bg_mid_bamboo', x: 1320, y: 1200, h: 820, flip: -1, alpha: 0.50 }
    ],
    landmarks: [
      { key: 'lm_lantern', x: 350,  y: 1402, h: 136, flip: 1, glow: true },
      { key: 'lm_lantern', x: 1380, y: 742,  h: 132, flip: -1, glow: true },
      { key: 'lm_lantern', x: 1165, y: 312,  h: 148, flip: 1, glow: true }
    ],
    ceilVines: [
      { x: 260,  y: 95, h: 155, flip: 1 },
      { x: 640,  y: 95, h: 135, flip: -1 },
      { x: 1060, y: 95, h: 150, flip: 1 },
      { x: 1420, y: 95, h: 125, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 200,  y: 2098, h: 92, flip: 1 },
      { key: 'foot_moss_2', x: 520,  y: 2098, h: 94, flip: -1 },
      { key: 'foot_moss_1', x: 1140, y: 2098, h: 96, flip: 1 }
    ],
    fgTop: [
      { key: 'fg_hanging_vine', x: 420,  y: -14, h: 250, flip: 1 },
      { key: 'fg_hanging_vine', x: 1180, y: -14, h: 240, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_bamboo_tall', x: 85,   y: 2160, h: 520, flip: 1 },
      { key: 'fg_bamboo_tall', x: 1515, y: 2160, h: 520, flip: -1 }
    ]
  },

  // =======================================================
  // R5 (4): ชะง่อนผาสายลม (WINDSWEPT POGO CANOPY) — 2400 x 920
  // =======================================================
  {
    id: 4,
    name: 'ชะง่อนผาสายลม',
    sub: 'WINDSWEPT CANOPY',
    subBiome: 'canopy',
    worldW: 2400,
    worldH: 920,
    useSilksongEnv: true,
    spawnX: 2180,
    spawnY: 560,
    mapRect: { x: 2.3, y: 2.1, w: 2.3, h: 1.1, label: 'ชะง่อนผาสายลม' },
    groundSegments: R5_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 280,  y0: -120, y1: 140 },
      { x0: 1960, x1: 2460, y0: -120, y1: 155 }
    ],
    solidBlocks: [],
    platforms: [
      { x: 1070, y: 495, w: 215, mat: 'stone', root: true },
      // Sleek 0-deg mossy root stepping ledge up to the right-upper treasure vault (generous headroom!)
      { x: 1785, y: 430, w: 128, mat: 'stone', root: true },
      // Optional right-upper treasure alcove guarded by cracked wall under stone ceiling!
      { x: 1965, y: 350, w: 345, mat: 'stone', size: 'lg' }
    ],
    inkPuddles: [],
    props: [],
    grass: makeGrass([150, 320, 460, 1840, 2040], R5_SEGS, 12),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(2400, 12, 13, R5_SEGS),
    npcs: [],
    portals: [
      { id: 'r5_r4', dir: 'right', x0: 2295, x1: 2420, y0: 365, y1: 620, targetRoom: 3, targetX: 165, targetY: 1340, enterFacing: 1 }
    ],
    breakables: [
      { id: 'r5_wall',   kind: 'stoneWall',    x: 2045, y: 350, w: 72, h: 195, hp: 3 },
      { id: 'r5_shards', kind: 'shardCluster', x: 2205, y: 350, w: 86, h: 92,  hp: 2, shards: 8 }
    ],
    gates: [],
    levers: [],
    pogoNodes: [
      { id: 'r5_pg1', x: 705,  y: 525, pulse: 0 },
      { id: 'r5_pg2', x: 935,  y: 465, pulse: 0 },
      { id: 'r5_pg3', x: 1390, y: 465, pulse: 0 },
      { id: 'r5_pg4', x: 1605, y: 525, pulse: 0 }
    ],
    waterPools: [],
    secretZones: [],
    pickups: [
      {
        id: 'ravine_mask_1', kind: 'foxMask', x: 270, y: 490,
        name: 'หน้ากากจิ้งจอกวิญญาณ',
        sub: 'เพิ่มหน้ากากเลือดสูงสุด +1 (5 → 6 ดวง) และฟื้นพลังเต็ม!'
      }
    ],
    hazardPits: [
      { x0: 540, x1: 1760, y: 860 }
    ],
    worldTargets: [
      { id: 'r5_wt1', x: 405, y: 490, w: 30, h: 148, mat: 'lantern' }
    ],
    enemies: [
      createEnemy('r5_e1', 1175, 290, 940, 1440, -1, 'lanternWisp')
    ],
    clearings: [
      { x: 1180, y: 240, r: 660, a: 0.44 },
      { x: 340,  y: 260, r: 420, a: 0.36 }
    ],
    godRays: [
      { x: 290,  w: 170, tilt: 68, a: 0.28, rgb: '205, 240, 232' },
      { x: 1160, w: 230, tilt: 85, a: 0.26, rgb: '198, 240, 228' },
      { x: 1750, w: 165, tilt: 70, a: 0.20, rgb: '180, 230, 218' }
    ],
    bgMidL2: [
      { key: 'bg_mid_bamboo', x: 320,  y: 650, h: 580, flip: 1,  alpha: 0.30 },
      { key: 'bg_mid_pillar', x: 980,  y: 720, h: 660, flip: -1, alpha: 0.26 },
      { key: 'bg_mid_bamboo', x: 1660, y: 700, h: 620, flip: 1,  alpha: 0.30 }
    ],
    bgMidL3: [
      { key: 'bg_mid_arch',   x: 420,  y: 660, h: 540, flip: 1,  alpha: 0.48 },
      { key: 'bg_mid_pillar', x: 1920, y: 660, h: 580, flip: -1, alpha: 0.50 }
    ],
    landmarks: [
      { key: 'sp_sanctum_pillar', x: 170,  y: 492, h: 205, flip: 1 },
      { key: 'lm_lantern',        x: 405,  y: 492, h: 148, flip: 1, glow: true },
      { key: 'lm_lantern',        x: 1975, y: 562, h: 142, flip: -1, glow: true }
    ],
    ceilVines: [
      { x: 140,  y: 132, h: 135, flip: 1 },
      { x: 2140, y: 148, h: 105, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 210,  y: 558, h: 92, flip: 1 },
      { key: 'foot_moss_2', x: 470,  y: 560, h: 92, flip: -1 },
      { key: 'foot_moss_1', x: 1830, y: 632, h: 94, flip: 1 },
      { key: 'foot_moss_2', x: 2210, y: 632, h: 94, flip: -1 }
    ],
    fgTop: [
      { key: 'fg_stalactite_root', x: 240,  y: -10, h: 175, flip: 1 },
      { key: 'fg_vine_curtain',    x: 2180, y: -8,  h: 175, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_moss_frame',  x: 210,  y: 690, h: 148, flip: 1 },
      { key: 'fg_shroom_pair', x: 2150, y: 742, h: 165, flip: -1 }
    ]
  },

  // =======================================================
  // R6 (5): ถ้ำระฆังศิลา (STONE BELL CAVERN) — 2000 x 960
  // =======================================================
  {
    id: 5,
    name: 'ถ้ำระฆังศิลา',
    sub: 'STONE BELL CAVERN',
    subBiome: 'cavern',
    worldW: 2000,
    worldH: 960,
    useSilksongEnv: true,
    spawnX: 200,
    spawnY: 540,
    mapRect: { x: 6.1, y: 2.1, w: 2.0, h: 1.3, label: 'ถ้ำระฆังศิลา' },
    groundSegments: R6_SEGS,
    ceilingBlocks: [
      { x0: -60, x1: 2060, y0: -120, y1: 112 }
    ],
    solidBlocks: [],
    platforms: [
      { x: 500,  y: 440, w: 210, mat: 'stone', root: true },
      { x: 800,  y: 346, w: 260, mat: 'stone', size: 'lg' },
      { x: 1145, y: 422, w: 155, mat: 'stone', size: 'sm' }
    ],
    inkPuddles: [{ x0: 420, x1: 560 }, { x0: 1020, x1: 1160 }],
    props: [
      { id: 601, type: 'jar', x: 340, y: 540, w: 34, h: 56, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false }
    ],
    grass: [],
    inkEmitters: [
      { x: 660,  y: 120, groundY: 540, timer: 1.0, period: 2.6, swell: 0 },
      { x: 1380, y: 120, groundY: 540, timer: 1.7, period: 3.1, swell: 0 }
    ],
    talismans: [],
    microProps: makeMicroProps(2000, 12, 17, R6_SEGS),
    npcs: [],
    portals: [
      { id: 'r6_r4', dir: 'left', x0: -20,  x1: 105,  y0: 260, y1: 600, targetRoom: 3, targetX: 1410, targetY: 740, enterFacing: -1 },
      { id: 'r6_r3', dir: 'down', x0: 1705, x1: 1895, y0: 880, y1: 1000, targetRoom: 2, targetX: 2130, targetY: 165, enterFacing: -1 }
    ],
    breakables: [],
    gates: [],
    levers: [
      {
        id: 'r6_sanctum_bell', kind: 'bell', x: 930, y: 346,
        unlocks: 'r7_sanctum_seal',
        bannerTitle: 'เสียงระฆังก้องทั่วหุบเขา!',
        bannerSub: 'ประตูผนึกสู่วิหารร้างยอดผาเปิดออกแล้ว'
      },
      {
        id: 'r6_short_lever', kind: 'lever', x: 1555, y: 540,
        unlocks: 'r3_r6_shortcut',
        bannerTitle: 'กลไกประตูศิลาทำงาน!',
        bannerSub: 'ทางลัดกลับสู่ลานแท่นพักจิ้งจอกเปิดออกแล้ว'
      }
    ],
    pogoNodes: [],
    waterPools: [],
    secretZones: [],
    pickups: [],
    hazardPits: [],
    worldTargets: [],
    enemies: [
      createEnemy('r6_e1', 640,  540, 390,  890,  1, 'inkHusk'),
      createEnemy('r6_e2', 1270, 540, 1010, 1470, -1, 'inkCrawler'),
      createEnemy('r6_e3', 1320, 255, 1120, 1620, -1, 'lanternWisp')
    ],
    clearings: [
      { x: 930, y: 260, r: 440, a: 0.30 }
    ],
    godRays: [
      { x: 930, w: 180, tilt: 16, a: 0.22, rgb: '150, 232, 206' }
    ],
    bgMidL2: [
      { key: 'bg_mid_roots', x: 480,  y: 590, h: 420, flip: 1,  alpha: 0.62 },
      { key: 'bg_mid_roots', x: 1180, y: 590, h: 430, flip: -1, alpha: 0.60 }
    ],
    bgMidL3: [
      { key: 'bg_mid_pillar', x: 300,  y: 620, h: 520, flip: 1,  alpha: 0.48 },
      { key: 'bg_mid_pillar', x: 1520, y: 620, h: 520, flip: -1, alpha: 0.48 }
    ],
    landmarks: [
      { key: 'sp_glow_fungus', x: 420,  y: 544, h: 108, flip: 1,  glowJade: true },
      { key: 'lm_lantern',     x: 780,  y: 542, h: 140, flip: 1,  glow: true },
      { key: 'sp_glow_fungus', x: 1415, y: 544, h: 122, flip: -1, glowJade: true },
      { key: 'lm_lantern',     x: 1645, y: 542, h: 136, flip: -1, glow: true }
    ],
    ceilVines: [
      { x: 260,  y: 106, h: 138, flip: 1 },
      { x: 640,  y: 106, h: 122, flip: -1 },
      { x: 1260, y: 106, h: 140, flip: 1 },
      { x: 1640, y: 106, h: 125, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 240,  y: 620, h: 92, flip: 1 },
      { key: 'foot_moss_2', x: 860,  y: 620, h: 94, flip: -1 },
      { key: 'foot_moss_1', x: 1480, y: 620, h: 96, flip: 1 }
    ],
    fgTop: [
      { key: 'fg_vine_curtain',    x: 420,  y: -10, h: 178, flip: 1 },
      { key: 'fg_stalactite_root', x: 1460, y: -10, h: 185, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_shroom_pair', x: 240,  y: 724, h: 165, flip: 1 },
      { key: 'fg_moss_frame',  x: 1020, y: 726, h: 152, flip: -1 }
    ]
  },

  // =======================================================
  // R7 (6): วิหารร้างยอดผา (CLIFFSIDE SANCTUM BOSS) — 2400 x 720
  // =======================================================
  {
    id: 6,
    name: 'วิหารร้างยอดผา',
    sub: 'CLIFFSIDE SANCTUM',
    subBiome: 'sanctum',
    worldW: 2400,
    worldH: 720,
    useSilksongEnv: true,
    spawnX: 220,
    spawnY: 552,
    mapRect: { x: 6.1, y: 0.7, w: 2.3, h: 1.1, label: 'วิหารร้างยอดผา' },
    groundSegments: R7_SEGS,
    ceilingBlocks: [],
    solidBlocks: [],
    platforms: [
      { x: 640,  y: 422, w: 165, mat: 'stone', size: 'sm' },
      { x: 1515, y: 422, w: 165, mat: 'stone', size: 'sm' }
    ],
    inkPuddles: [{ x0: 1080, x1: 1320 }],
    props: [],
    grass: makeGrass([180, 380, 810, 1460, 1980, 2240], R7_SEGS, 21),
    inkEmitters: [],
    talismans: [],
    microProps: makeMicroProps(2400, 14, 21, R7_SEGS),
    npcs: [],
    bossArenaMinX: 480,
    relic: { x: 1200, y: 552 },
    interactables: [
      {
        id: 'r7_vista', kind: 'vista', x: 2130, y: 552, label: 'ชมหุบเขาเบื้องล่าง',
        title: 'สิ้นสุดโซนทางเข้า: หุบเขาป่าไผ่หมอกหมึก',
        sub: 'เบื้องล่างคือหมู่บ้านจมหมึกกลางสายหมอก...'
      }
    ],
    portals: [
      { id: 'r7_r4', dir: 'left', x0: -20, x1: 105, y0: 280, y1: 620, targetRoom: 3, targetX: 1410, targetY: 310, enterFacing: -1 }
    ],
    breakables: [],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    secretZones: [],
    pickups: [],
    hazardPits: [],
    worldTargets: [
      { id: 'r7_wt1', x: 320,  y: 552, w: 30, h: 148, mat: 'lantern' },
      { id: 'r7_wt2', x: 1960, y: 552, w: 30, h: 148, mat: 'lantern' }
    ],
    enemies: [],
    boss: (() => {
      const b = createDrownedWarden();
      b.name = 'ผู้เฝ้าวิหารยอดผา';
      b.sub = 'CLIFFSIDE SANCTUM WARDEN';
      b.x = 1480;
      b.y = 552;
      b.floorY = 552;
      b.minX = 520;
      b.maxX = 1860;
      return b;
    })(),
    clearings: [
      { x: 1200, y: 245, r: 620, a: 0.44 },
      { x: 2130, y: 260, r: 440, a: 0.42 }
    ],
    godRays: [
      { x: 960,  w: 185, tilt: 72, a: 0.25, rgb: '215, 240, 232' },
      { x: 1380, w: 190, tilt: 68, a: 0.28, rgb: '245, 224, 180' },
      { x: 2120, w: 200, tilt: 60, a: 0.30, rgb: '220, 244, 236' }
    ],
    bgMidL2: [
      { key: 'bg_mid_torii',  x: 640,  y: 615, h: 520, flip: 1,  alpha: 0.32 },
      { key: 'bg_mid_pillar', x: 1260, y: 615, h: 560, flip: -1, alpha: 0.34 },
      { key: 'bg_mid_torii',  x: 1840, y: 615, h: 480, flip: 1,  alpha: 0.30 }
    ],
    bgMidL3: [
      { key: 'bg_mid_arch',   x: 520,  y: 620, h: 520, flip: 1,  alpha: 0.48 },
      { key: 'bg_mid_arch',   x: 1620, y: 620, h: 520, flip: -1, alpha: 0.48 }
    ],
    landmarks: [
      { key: 'lm_lantern',        x: 320,  y: 554, h: 148, flip: 1, glow: true },
      { key: 'sp_sanctum_pillar', x: 540,  y: 554, h: 242, flip: 1 },
      { key: 'sp_sanctum_pillar', x: 960,  y: 554, h: 262, flip: -1 },
      { key: 'sp_sanctum_pillar', x: 1410, y: 554, h: 256, flip: 1 },
      { key: 'sp_sanctum_pillar', x: 1790, y: 554, h: 238, flip: -1 },
      { key: 'lm_lantern',        x: 1960, y: 554, h: 148, flip: -1, glow: true },
      { key: 'lm_torii',          x: 2130, y: 554, h: 295, flip: 1 }
    ],
    ceilVines: [],
    footDressing: [
      { key: 'foot_moss_1', x: 175,  y: 620, h: 92, flip: 1 },
      { key: 'foot_moss_2', x: 740,  y: 624, h: 92, flip: -1 },
      { key: 'foot_moss_1', x: 1630, y: 624, h: 94, flip: 1 },
      { key: 'foot_moss_2', x: 2290, y: 620, h: 92, flip: -1 }
    ],
    fgTop: [
      { key: 'fg_vine_curtain',    x: 210,  y: -10, h: 170, flip: 1 },
      { key: 'fg_stalactite_root', x: 2240, y: -10, h: 175, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_moss_frame',  x: 220,  y: 732, h: 148, flip: 1 },
      { key: 'fg_shroom_pair', x: 2255, y: 732, h: 168, flip: -1 }
    ]
  },

  // =======================================================
  // R8 (7): โพรงรากไม้ใต้น้ำ (GLOWING ROOT GROTTO) — 2600 x 960
  // =======================================================
  {
    id: 7,
    name: 'โพรงรากไม้ใต้น้ำ',
    sub: 'BIOLUMINESCENT ROOT GROTTO',
    subBiome: 'grotto',
    worldW: 2600,
    worldH: 960,
    useSilksongEnv: true,
    spawnX: 290,
    spawnY: 540,
    mapRect: { x: 2.5, y: 6.0, w: 4.3, h: 1.2, label: 'โพรงรากไม้ใต้น้ำ' },
    groundSegments: R8_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 190,  y0: -120, y1: 185 },
      { x0: 390,  x1: 735,  y0: -120, y1: 185 },
      { x0: 1050, x1: 1680, y0: -120, y1: 185 },
      { x0: 1870, x1: 2150, y0: -120, y1: 185 },
      { x0: 2350, x1: 2660, y0: -120, y1: 185 }
    ],
    solidBlocks: [
      // Cave roof overhang sealing top of cracked wall & secret curtain on Magnet Charm terrace!
      { x0: 715, x1: 1070, y0: -120, y1: 302 }
    ],
    platforms: [
      // Left climb out -> R2 under-bridge stream
      { x: 205,  y: 565, w: 190, mat: 'stone', root: true },
      { x: 335,  y: 440, w: 145, mat: 'stone', size: 'sm' },
      { x: 180,  y: 315, w: 190, mat: 'stone', root: true },
      { x: 235,  y: 190, w: 145, mat: 'stone', size: 'sm' },
      // Mid secret terrace (Magnet Charm behind cracked wall + curtain!)
      { x: 510,  y: 585, w: 135, mat: 'stone', size: 'sm' },
      { x: 675,  y: 480, w: 350, mat: 'stone', root: true },
      // Return chimney climb -> R3 one-way slab
      { x: 1665, y: 565, w: 150, mat: 'stone', size: 'sm' },
      { x: 1755, y: 440, w: 190, mat: 'stone', root: true },
      { x: 1675, y: 315, w: 150, mat: 'stone', size: 'sm' },
      { x: 1710, y: 190, w: 145, mat: 'stone', size: 'sm' },
      // Isolated Dive-Slash high crystal ledge (entered from R3!)
      { x: 2055, y: 360, w: 395, mat: 'stone', root: true }
    ],
    inkPuddles: [{ x0: 1290, x1: 1460 }],
    props: [],
    grass: [],
    inkEmitters: [
      { x: 620,  y: 192, groundY: 678, timer: 0.9, period: 2.5, swell: 0 },
      { x: 1120, y: 192, groundY: 678, timer: 1.5, period: 2.9, swell: 0 },
      { x: 1520, y: 192, groundY: 700, timer: 1.9, period: 3.1, swell: 0 }
    ],
    talismans: [],
    microProps: makeMicroProps(2600, 14, 29, R8_SEGS),
    npcs: [],
    portals: [
      { id: 'r8_r2', dir: 'up', x0: 190,  x1: 390,  y0: -50, y1: 105, targetRoom: 1, targetX: 1085, targetY: 710, enterFacing: 1 },
      { id: 'r8_r3', dir: 'up', x0: 1680, x1: 1875, y0: -50, y1: 105, targetRoom: 2, targetX: 300,  targetY: 530, enterFacing: 1 }
    ],
    breakables: [
      { id: 'r8_charm_wall',    kind: 'stoneWall',    x: 748,  y: 480, w: 68, h: 185, hp: 3 },
      { id: 'r8_dive_treasure', kind: 'shardCluster', x: 2255, y: 360, w: 104, h: 112, hp: 2, shards: 14 }
    ],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [
      { x0: 440, x1: 1180, y: 700, surfaceY: 678, glow: true }
    ],
    waterfalls: [
      { x: 290, y: -12, w: 140, h: 250, flip: 1 }
    ],
    secretZones: [],
    pickups: [
      {
        id: 'ravine_magnet_charm', kind: 'magnetCharm', x: 925, y: 480,
        name: 'เครื่องรางหยกดึงวิญญาณ',
        sub: 'ดูดเศษหยกวิญญาณ (Spirit Shards) ที่ตกพื้นเข้าตัวอัตโนมัติ!'
      }
    ],
    hazardPits: [],
    worldTargets: [],
    enemies: [
      createEnemy('r8_e1', 660,  700, 460,  1020,  1, 'inkCrawler'),
      createEnemy('r8_e2', 1420, 700, 1210, 1620, -1, 'inkCrawler'),
      createEnemy('r8_e3', 1290, 430, 1125, 1600, -1, 'lanternWisp')
    ],
    clearings: [
      { x: 290,  y: 230, r: 340, a: 0.30 },
      { x: 860,  y: 560, r: 440, a: 0.28 },
      { x: 1775, y: 230, r: 340, a: 0.26 },
      { x: 2255, y: 300, r: 380, a: 0.34 }
    ],
    godRays: [
      { x: 290,  w: 155, tilt: 12, a: 0.26, rgb: '148, 240, 212' },
      { x: 1775, w: 145, tilt: -8, a: 0.22, rgb: '148, 240, 212' },
      { x: 2250, w: 165, tilt: 10, a: 0.26, rgb: '160, 248, 224' }
    ],
    bgMidL2: [
      { key: 'bg_mid_roots', x: 640,  y: 740, h: 480, flip: 1,  alpha: 0.68 },
      { key: 'bg_mid_roots', x: 1380, y: 740, h: 500, flip: -1, alpha: 0.68 },
      { key: 'bg_mid_roots', x: 2140, y: 740, h: 490, flip: 1,  alpha: 0.65 }
    ],
    bgMidL3: [
      { key: 'bg_mid_pillar', x: 1020, y: 760, h: 560, flip: 1,  alpha: 0.44 },
      { key: 'bg_mid_pillar', x: 1960, y: 760, h: 560, flip: -1, alpha: 0.44 }
    ],
    landmarks: [
      { key: 'sp_glow_fungus', x: 470,  y: 704, h: 118, flip: 1,  glowJade: true },
      { key: 'sp_glow_fungus', x: 1080, y: 704, h: 134, flip: -1, glowJade: true },
      { key: 'sp_glow_fungus', x: 1540, y: 704, h: 112, flip: 1,  glowJade: true },
      { key: 'sp_glow_fungus', x: 2120, y: 704, h: 130, flip: -1, glowJade: true }
    ],
    ceilVines: [
      { x: 520,  y: 178, h: 145, flip: 1 },
      { x: 905,  y: 296, h: 115, flip: -1 },
      { x: 1420, y: 178, h: 138, flip: 1 },
      { x: 2010, y: 178, h: 142, flip: -1 }
    ],
    footDressing: [
      { key: 'foot_moss_1', x: 160,  y: 768, h: 94, flip: 1 },
      { key: 'foot_moss_1', x: 432,  y: 768, h: 92, flip: 1 },
      { key: 'foot_moss_2', x: 1188, y: 768, h: 92, flip: -1 },
      { key: 'foot_moss_2', x: 1295, y: 768, h: 96, flip: -1 },
      { key: 'foot_moss_1', x: 1960, y: 768, h: 96, flip: 1 },
      { key: 'foot_moss_2', x: 2420, y: 768, h: 94, flip: -1 }
    ],
    fgTop: [
      { key: 'fg_vine_curtain',    x: 560,  y: -10, h: 180, flip: 1 },
      { key: 'fg_stalactite_root', x: 1360, y: -10, h: 185, flip: -1 }
    ],
    fgBottom: [
      { key: 'fg_shroom_pair', x: 170,  y: 882, h: 170, flip: 1 },
      { key: 'fg_moss_frame',  x: 1220, y: 886, h: 156, flip: -1 },
      { key: 'fg_shroom_pair', x: 2410, y: 882, h: 170, flip: -1 }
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
  state.secretZones = (rm.secretZones || []).map(sz => ({ ...sz, alpha: 0.96 }));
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
  state.camX = Math.max(halfViewW, Math.min(state.worldW - halfViewW, hx + lookX));
  const rawCamY = state.worldH <= WORLD_H + 16 && !isPortrait ? state.worldH / 2 : (hy - 78);
  state.camY = Math.max(halfViewH, Math.min(state.worldH - halfViewH, rawCamY));
}

export function initWorldZero(startRoomId = 0, customX = null, customY = null) {
  const rm = ROOMS[startRoomId] || ROOMS[0];
  hydrateRoom(rm);
  const sx = customX !== null ? customX : (rm.spawnX ?? 680);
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
  const rm = ROOMS[targetId];
  if (!rm) return;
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
    h.x = portalSpec.targetX ?? (rm.spawnX ?? 200);
    h.y = portalSpec.targetY ?? getGroundYAt(h.x);
    h.facing = portalSpec.enterFacing ?? h.facing;
    h.targetFacing = h.facing;
    if (portalSpec.dir === 'down') {
      h.vx = h.facing * 80;
      h.vy = 190;
      h.onGround = false;
      h.anim = 'jump';
      h.jumpPhase = 'fall';
      h.frame = 16;
    } else if (portalSpec.dir === 'up') {
      h.vx = h.facing * 90;
      h.vy = -520;
      h.onGround = false;
      h.anim = 'jump';
      h.jumpPhase = 'rise';
      h.frame = 2;
    } else {
      h.vx = h.facing * 200;
      h.vy = 0;
      h.onGround = Math.abs(h.y - getGroundYAt(h.x, h.y)) <= 18;
      if (h.onGround) { h.y = getGroundYAt(h.x, h.y); h.anim = 'run'; }
      else { h.anim = 'jump'; h.jumpPhase = 'fall'; }
      h.frame = 0;
    }
    h.safeX = h.x;
    h.safeY = h.onGround ? h.y : getGroundYAt(h.x, h.y);
  } else {
    h.x = portalSpec === 'left' ? 140 : (state.worldW - 140);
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
