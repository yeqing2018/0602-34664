<script setup lang="ts">
import { ref, computed } from 'vue';
import { Target, Shirt, Package, Crosshair, Eye, Coins, Star, Lock, Check } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';
import { WEAPON_CONFIGS, CAMO_CONFIGS, BAIT_CONFIGS } from '@/config/gameConfig';
import type { WeaponType, CamoType, BaitType } from '@/types/game';

const gameStore = useGameStore();

const activeTab = ref<'weapon' | 'camo' | 'bait'>('weapon');

const currentWeapon = computed(() => gameStore.equipment.currentWeapon);
const currentCamo = computed(() => gameStore.equipment.currentCamo);
const equippedBaits = computed(() => gameStore.equipment.equippedBaits);

const isWeaponOwned = (type: WeaponType) => gameStore.stats.ownedWeapons.includes(type);
const isCamoOwned = (type: CamoType) => gameStore.stats.ownedCamos.includes(type);

const canBuyWeapon = (type: WeaponType) => {
  const config = WEAPON_CONFIGS.find((w) => w.type === type)!;
  return !isWeaponOwned(type) &&
    gameStore.stats.level >= config.unlockLevel &&
    gameStore.stats.credits >= config.price;
};

const canBuyCamo = (type: CamoType) => {
  const config = CAMO_CONFIGS.find((c) => c.type === type)!;
  return !isCamoOwned(type) &&
    gameStore.stats.level >= config.unlockLevel &&
    gameStore.stats.credits >= config.price;
};

const selectWeapon = (type: WeaponType) => {
  if (isWeaponOwned(type)) {
    gameStore.switchWeapon(type);
  }
};

const selectCamo = (type: CamoType) => {
  if (isCamoOwned(type)) {
    gameStore.switchCamo(type);
  }
};

const buyWeapon = (type: WeaponType) => {
  gameStore.buyWeapon(type);
};

const buyCamo = (type: CamoType) => {
  gameStore.buyCamo(type);
};

const toggleBait = (type: BaitType) => {
  if (equippedBaits.value.includes(type)) {
    const idx = equippedBaits.value.indexOf(type);
    if (idx > -1) gameStore.equipment.equippedBaits.splice(idx, 1);
  } else {
    gameStore.equipBait(type);
  }
};

const getWeaponIcon = (type: WeaponType) => {
  const icons: Record<WeaponType, string> = {
    bow_recurve: '🏹',
    bow_compound: '🎯',
    bow_long: '➹',
    crossbow: '🔫',
  };
  return icons[type] || '🏹';
};
</script>

<template>
  <div class="equipment-panel">
    <div class="panel-header">
      <h3 class="panel-title">装备管理</h3>
      <div class="credits-display">
        <Coins :size="16" />
        <span>{{ gameStore.stats.credits.toLocaleString() }}</span>
      </div>
    </div>

    <div class="tabs">
      <button
        class="tab"
        :class="{ active: activeTab === 'weapon' }"
        @click="activeTab = 'weapon'"
      >
        <Crosshair :size="16" />
        武器
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'camo' }"
        @click="activeTab = 'camo'"
      >
        <Shirt :size="16" />
        迷彩
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'bait' }"
        @click="activeTab = 'bait'"
      >
        <Package :size="16" />
        诱饵
      </button>
    </div>

    <div class="tab-content">
      <div v-if="activeTab === 'weapon'" class="items-grid">
        <div
          v-for="weapon in WEAPON_CONFIGS"
          :key="weapon.type"
          class="item-card"
          :class="{
            selected: currentWeapon === weapon.type,
            locked: !isWeaponOwned(weapon.type)
          }"
        >
          <div class="item-icon">{{ getWeaponIcon(weapon.type) }}</div>
          <div class="item-info">
            <h4 class="item-name">{{ weapon.name }}</h4>
            <p class="item-desc">{{ weapon.description }}</p>
            <div class="item-stats">
              <span class="stat">伤害 {{ weapon.damage }}</span>
              <span class="stat">精准 {{ (weapon.accuracy * 100).toFixed(0) }}%</span>
              <span class="stat">射程 {{ weapon.range }}m</span>
            </div>
          </div>
          <div class="item-action">
            <template v-if="isWeaponOwned(weapon.type)">
              <button
                v-if="currentWeapon !== weapon.type"
                class="equip-btn"
                @click="selectWeapon(weapon.type)"
              >装备</button>
              <div v-else class="equipped-badge">
                <Check :size="14" /> 使用中
              </div>
            </template>
            <template v-else>
              <div v-if="gameStore.stats.level < weapon.unlockLevel" class="lock-info">
                <Lock :size="12" />
                <span>Lv.{{ weapon.unlockLevel }}</span>
              </div>
              <button
                class="buy-btn"
                :class="{ can: canBuyWeapon(weapon.type) }"
                :disabled="!canBuyWeapon(weapon.type)"
                @click="buyWeapon(weapon.type)"
              >
                <Coins :size="12" />
                {{ weapon.price }}
              </button>
            </template>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'camo'" class="items-grid">
        <div
          v-for="camo in CAMO_CONFIGS"
          :key="camo.type"
          class="item-card"
          :class="{
            selected: currentCamo === camo.type,
            locked: !isCamoOwned(camo.type)
          }"
        >
          <div
            class="item-icon camo-icon"
            :style="{
              background: camo.type === 'none'
                ? '#5c4033'
                : camo.type === 'forest'
                ? 'linear-gradient(135deg, #2d5a27, #1e4620, #3a6b35)'
                : camo.type === 'grassland'
                ? 'linear-gradient(135deg, #9cae4a, #c9a227, #8b7355)'
                : camo.type === 'wetland'
                ? 'linear-gradient(135deg, #4a7c59, #5a8c3a, #7cb342)'
                : camo.type === 'mountain'
                ? 'linear-gradient(135deg, #6b7b6b, #8b8b8b, #6b6b6b)'
                : 'linear-gradient(135deg, #e0e0e0, #ffffff, #e8e8e8)'
            }"
          >
            <Shirt :size="24" color="rgba(255,255,255,0.8)" />
          </div>
          <div class="item-info">
            <h4 class="item-name">{{ camo.name }}</h4>
            <p class="item-desc">{{ camo.description }}</p>
            <div class="item-stats">
              <span class="stat">效果 {{ (camo.effectiveness * 100).toFixed(0) }}%</span>
              <span class="stat">适用: {{ camo.maps.length > 0 ? camo.maps.join('、') : '无' }}</span>
            </div>
          </div>
          <div class="item-action">
            <template v-if="isCamoOwned(camo.type)">
              <button
                v-if="currentCamo !== camo.type"
                class="equip-btn"
                @click="selectCamo(camo.type)"
              >装备</button>
              <div v-else class="equipped-badge">
                <Check :size="14" /> 使用中
              </div>
            </template>
            <template v-else>
              <div v-if="gameStore.stats.level < camo.unlockLevel" class="lock-info">
                <Lock :size="12" />
                <span>Lv.{{ camo.unlockLevel }}</span>
              </div>
              <button
                class="buy-btn"
                :class="{ can: canBuyCamo(camo.type) }"
                :disabled="!canBuyCamo(camo.type)"
                @click="buyCamo(camo.type)"
              >
                <Coins :size="12" />
                {{ camo.price }}
              </button>
            </template>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'bait'" class="items-grid">
        <div
          v-for="bait in BAIT_CONFIGS.filter(b => b.type !== 'none')"
          :key="bait.type"
          class="item-card"
          :class="{ selected: equippedBaits.includes(bait.type) }"
        >
          <div class="item-icon bait-icon">
            {{ bait.type.includes('call') ? '📯' : bait.type === 'corn' ? '🌽' : bait.type === 'apple' ? '🍎' : '🧂' }}
          </div>
          <div class="item-info">
            <h4 class="item-name">{{ bait.name }}</h4>
            <p class="item-desc">{{ bait.description }}</p>
            <div class="item-stats">
              <span class="stat">范围 {{ bait.attractRadius }}m</span>
              <span class="stat">持续 {{ bait.duration }}s</span>
            </div>
          </div>
          <div class="item-action">
            <button
              class="equip-btn"
              :class="{ active: equippedBaits.includes(bait.type) }"
              @click="toggleBait(bait.type)"
            >
              {{ equippedBaits.includes(bait.type) ? '已装备' : '装备' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="panel-footer">
      <div class="level-info">
        <Star :size="14" color="#ffd700" />
        <span>Lv.{{ gameStore.stats.level }}</span>
        <div class="exp-bar">
          <div
            class="exp-fill"
            :style="{ width: `${(gameStore.stats.experience / (gameStore.stats.level * 100)) * 100}%` }"
          ></div>
        </div>
      </div>
      <div class="binoculars-info">
        <Eye :size="14" />
        <span>望远镜: {{ gameStore.equipment.hasBinoculars ? '✓' : '✗' }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.equipment-panel {
  position: absolute;
  top: 80px;
  right: 20px;
  width: 380px;
  max-height: calc(100vh - 120px);
  background: linear-gradient(180deg, rgba(26, 46, 26, 0.98) 0%, rgba(15, 31, 15, 0.98) 100%);
  border: 1px solid rgba(212, 165, 116, 0.4);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  font-family: 'Cinzel', serif;
  color: #f5f0e6;
  z-index: 100;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid rgba(212, 165, 116, 0.2);
}

.panel-title {
  margin: 0;
  font-size: 16px;
  color: #d4a574;
  letter-spacing: 2px;
}

.credits-display {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ffd700;
  font-size: 14px;
  font-weight: 700;
}

.tabs {
  display: flex;
  border-bottom: 1px solid rgba(212, 165, 116, 0.2);
}

.tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  background: transparent;
  border: none;
  color: #888;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  border-bottom: 2px solid transparent;
}

.tab:hover {
  color: #d4a574;
}

.tab.active {
  color: #50c878;
  border-bottom-color: #50c878;
  background: rgba(80, 200, 120, 0.05);
}

.tab-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.items-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.item-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 165, 116, 0.15);
  border-radius: 8px;
  transition: all 0.2s;
}

.item-card.selected {
  border-color: #50c878;
  background: rgba(80, 200, 120, 0.1);
}

.item-card.locked {
  opacity: 0.7;
}

.item-icon {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: rgba(212, 96, 30, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}

.camo-icon {
  font-size: 0;
}

.bait-icon {
  background: rgba(100, 180, 80, 0.2);
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  margin: 0 0 2px 0;
  font-size: 14px;
  color: #f5f0e6;
}

.item-desc {
  margin: 0 0 4px 0;
  font-size: 10px;
  color: #888;
  line-height: 1.3;
}

.item-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.stat {
  font-size: 10px;
  color: #d4a574;
  padding: 2px 6px;
  background: rgba(212, 165, 116, 0.1);
  border-radius: 4px;
}

.item-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 70px;
}

.equip-btn, .buy-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 5px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 4px;
}

.equip-btn {
  background: rgba(212, 96, 30, 0.3);
  color: #d4601e;
  border: 1px solid rgba(212, 96, 30, 0.4);
}

.equip-btn:hover, .equip-btn.active {
  background: #d4601e;
  color: white;
}

.equip-btn.active {
  background: #50c878;
  border-color: #50c878;
}

.buy-btn {
  background: rgba(100, 100, 100, 0.3);
  color: #888;
  border: 1px solid rgba(100, 100, 100, 0.4);
}

.buy-btn.can {
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
  border-color: rgba(255, 215, 0, 0.5);
}

.buy-btn.can:hover {
  background: #ffd700;
  color: #1a1a1a;
}

.buy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.equipped-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  background: rgba(80, 200, 120, 0.2);
  border: 1px solid #50c878;
  border-radius: 5px;
  color: #50c878;
  font-size: 11px;
}

.lock-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #ff9999;
}

.panel-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.4);
  border-top: 1px solid rgba(212, 165, 116, 0.2);
  gap: 16px;
}

.level-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  font-size: 12px;
}

.exp-bar {
  flex: 1;
  height: 6px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 3px;
  overflow: hidden;
}

.exp-fill {
  height: 100%;
  background: linear-gradient(90deg, #ffd700, #ffed4e);
  border-radius: 3px;
  transition: width 0.3s;
}

.binoculars-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #888;
}
</style>
