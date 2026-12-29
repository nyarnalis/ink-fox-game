// =========================================================
// SILKSONG-STYLE NPC DIALOGUE, SHRINE KEEPER SHOP & INTERACT UI
// =========================================================
import { state } from './config.js';
import { unlockAudio, playShardChime, playShopBuySfx, playBumpSfx } from './audio.js';
import { currentRoom, startRoomTransition } from './rooms.js';
import { saveProgress, showBanner } from './enemies.js';
import { spawnVfx } from './vfx.js';

export const SHOP_ITEMS = [
  {
    id: 'brushOil',
    name: 'น้ำมันลับพู่กันชาด',
    sub: 'CRIMSON BRUSH OIL',
    desc: 'เพิ่มพลังโจมตีพู่กัน +1 (ฟันศัตรูแรงขึ้น 2 เท่า)',
    cost: 25,
    icon: './assets/ui/item_brush_oil.webp'
  },
  {
    id: 'foxMask',
    name: 'หน้ากากจิ้งจอกวิญญาณ',
    sub: 'SPIRIT FOX MASK',
    desc: 'เพิ่มหน้ากากเลือดสูงสุด +1 (5 → 6 ดวง) และฟื้นเต็ม',
    cost: 35,
    icon: './assets/ui/item_fox_mask.webp'
  },
  {
    id: 'magnetCharm',
    name: 'เครื่องรางหยกดึงวิญญาณ',
    sub: 'JADE MAGNET CHARM',
    desc: 'ดูดเศษหยกวิญญาณ (Spirit Shards) ที่ตกพื้นเข้าตัวอัตโนมัติ',
    cost: 20,
    icon: './assets/ui/item_magnet_charm.webp'
  },
  {
    id: 'inkBell',
    name: 'กระดิ่งหมึกศักดิ์สิทธิ์',
    sub: 'SACRED INK BELL',
    desc: 'เพิ่มปริมาณหมึกที่ได้รับจากการฟันศัตรู +50%',
    cost: 25,
    icon: './assets/ui/item_ink_bell.webp'
  }
];

function getEls() {
  return {
    dlgWrap: document.getElementById('dialogue-overlay'),
    dlgName: document.getElementById('dlg-name'),
    dlgText: document.getElementById('dlg-text'),
    dlgHint: document.getElementById('dlg-hint'),
    dlgShopBtn: document.getElementById('dlg-open-shop'),
    shopWrap: document.getElementById('shop-overlay'),
    shopShards: document.getElementById('shop-shards-count'),
    shopList: document.getElementById('shop-items-list')
  };
}

export function renderDialogueUI() {
  const els = getEls();
  if (!els.dlgWrap) return;
  if (!state.dialogue) {
    els.dlgWrap.classList.remove('open');
    return;
  }
  const d = state.dialogue;
  els.dlgName.textContent = d.name;
  els.dlgText.textContent = d.lines[d.idx] || '';
  const isLast = d.idx >= d.lines.length - 1;
  els.dlgHint.textContent = isLast ? 'แตะเพื่อปิด' : 'แตะเพื่ออ่านต่อ ▸';
  if (els.dlgShopBtn) {
    els.dlgShopBtn.style.display = d.hasShop ? 'inline-flex' : 'none';
  }
  els.dlgWrap.classList.add('open');
}

export function closeDialogue() {
  state.dialogue = null;
  renderDialogueUI();
}

export function advanceDialogue() {
  if (!state.dialogue) return;
  unlockAudio();
  playShardChime(2);
  if (state.dialogue.idx < state.dialogue.lines.length - 1) {
    state.dialogue.idx += 1;
    renderDialogueUI();
  } else {
    closeDialogue();
  }
}

export function openShop() {
  unlockAudio();
  state.dialogue = null;
  renderDialogueUI();
  state.shopOpen = true;
  renderShopUI();
}

export function closeShop() {
  state.shopOpen = false;
  const els = getEls();
  if (els.shopWrap) els.shopWrap.classList.remove('open');
}

export function buyShopItem(itemId) {
  unlockAudio();
  const item = SHOP_ITEMS.find(it => it.id === itemId);
  if (!item) return;
  if (state.upgrades[itemId]) return;
  if (state.hero.shards < item.cost) {
    playBumpSfx();
    return;
  }
  state.hero.shards -= item.cost;
  state.upgrades[itemId] = true;
  if (itemId === 'foxMask') {
    state.hero.maxHp = 6;
    state.hero.hp = 6;
  }
  playShopBuySfx();
  saveProgress();
  showBanner(`ได้รับ ${item.name}`, item.desc, 3.2);
  renderShopUI();
}

export function renderShopUI() {
  const els = getEls();
  if (!els.shopWrap || !els.shopList) return;
  if (!state.shopOpen) {
    els.shopWrap.classList.remove('open');
    return;
  }
  els.shopShards.textContent = String(state.hero.shards);
  els.shopList.innerHTML = '';
  for (const it of SHOP_ITEMS) {
    const owned = !!state.upgrades[it.id];
    const canAfford = state.hero.shards >= it.cost;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'shop-item-row' + (owned ? ' owned' : (!canAfford ? ' locked' : ''));
    row.innerHTML = `
      <img class="shop-item-icon" src="${it.icon}" alt="${it.name}" />
      <div class="shop-item-info">
        <div class="shop-item-title">${it.name}</div>
        <div class="shop-item-desc">${it.desc}</div>
      </div>
      <div class="shop-item-price">
        ${owned ? '<span class="sold-tag">มีแล้ว</span>' : `<img src="./assets/vfx/fx_shard.webp" alt="" /><span>${it.cost}</span>`}
      </div>
    `;
    row.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      buyShopItem(it.id);
    });
    els.shopList.appendChild(row);
  }
  els.shopWrap.classList.add('open');
}

export function toggleMiniMap() {
  unlockAudio();
  if (state.dialogue) closeDialogue();
  if (state.shopOpen) closeShop();
  state.mapOpen = !state.mapOpen;
  playShardChime(state.mapOpen ? 4 : 1);
}

export function triggerContextualInteract() {
  unlockAudio();
  if (state.mapOpen) { state.mapOpen = false; return; }
  if (state.shopOpen) { closeShop(); return; }
  if (state.dialogue) { advanceDialogue(); return; }

  const target = state.nearInteract;
  if (!target) return;
  const h = state.hero;
  const rm = currentRoom();

  if (target.kind === 'npc') {
    const npc = target.npc;
    state.dialogue = {
      npcId: npc.id,
      name: npc.name,
      lines: npc.lines,
      idx: 0,
      hasShop: !!npc.hasShop
    };
    playShardChime(3);
    renderDialogueUI();
  } else if (target.kind === 'shrine' && rm.shrine) {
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
  } else if (target.kind === 'vista' && target.item) {
    playShardChime(5);
    showBanner(target.item.title || 'สิ้นสุดโซนทางเข้า', target.item.sub || '', 4.8);
  } else if (target.kind === 'wellDown' && rm.wellDown) {
    startRoomTransition(rm.wellDown.targetRoom, 'wellTop');
  } else if (target.kind === 'wellUp' && rm.wellUp) {
    startRoomTransition(rm.wellUp.targetRoom, 'wellBottom');
  }
}

export function bindOverlayUI() {
  const els = getEls();
  if (els.dlgWrap) {
    els.dlgWrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#dlg-open-shop')) return;
      e.preventDefault();
      advanceDialogue();
    });
  }
  if (els.dlgShopBtn) {
    els.dlgShopBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openShop();
    });
  }
  const closeShopBtn = document.getElementById('shop-close-btn');
  if (closeShopBtn) {
    closeShopBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeShop();
    });
  }
}
