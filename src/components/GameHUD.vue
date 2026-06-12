<script setup lang="ts">
import { computed } from 'vue';
import { Clock, Trophy, Eye, EyeOff, Wind, Target, Shirt, Package, MapPin, Calendar, Crosshair, ZoomIn, Keyboard } from 'lucide-vue-next';
import WindIndicator from './WindIndicator.vue';
import ChargeBar from './ChargeBar.vue';
import { useGameStore } from '@/composables/useGameStore';
import { WEAPON_CONFIGS, CAMO_CONFIGS, MAP_CONFIGS, SEASON_CONFIGS } from '@/config/gameConfig';

const gameStore = useGameStore();

const currentWeapon = computed(() =>
  WEAPON_CONFIGS.find((w) => w.type === gameStore.equipment.currentWeapon)
);

const currentCamo = computed(() =>
  CAMO_CONFIGS.find((c) => c.type === gameStore.equipment.currentCamo)
);

const currentMap = computed(() =>
  MAP_CONFIGS.find((m) => m.type === gameStore.currentMap)
);

const currentSeason = computed(() =>
  SEASON_CONFIGS.find((s) => s.type === gameStore.currentSeason)
);

const equippedBaits = computed(() => gameStore.equipment.equippedBaits);

const getWeaponIcon = (type: string) => {
  const map: Record<string, string> = {
    bow_recurve: '🏹',
    bow_compound: '🎯',
    bow_long: '➹',
    crossbow: '🔫',
  };
  return map[type] || '🏹';
};
</script>

<template>
  <div class="game-hud">
    <div v-if="gameStore.equipment.binocularsActive" class="binoculars-overlay">
      <div class="binoculars-frame"></div>
      <div class="binoculars-label">
        <ZoomIn :size="16" />
        望远镜模式 [B]
      </div>
    </div>

    <div class="hud-top-left">
      <WindIndicator />
      <div class="location-panel">
        <div class="loc-item">
          <MapPin :size="14" />
          <span>{{ currentMap?.name || '未知区域' }}</span>
        </div>
        <div class="loc-item">
          <Calendar :size="14" />
          <span>{{ currentSeason?.name || '未知季节' }}</span>
        </div>
      </div>
    </div>

    <div class="hud-top-right">
      <div class="stats-panel">
        <div class="stat-item time">
          <Clock :size="18" />
          <span class="label">时间</span>
          <span class="value">{{ gameStore.formattedTime }}</span>
        </div>
        <div class="stat-item score">
          <Trophy :size="18" />
          <span class="label">得分</span>
          <span class="value">{{ gameStore.score.toLocaleString() }}</span>
        </div>
        <div class="stat-item kills">
          <Target :size="18" />
          <span class="label">击杀</span>
          <span class="value">{{ gameStore.stats.totalKills }}</span>
        </div>
      </div>
    </div>

    <div class="hud-bottom-left">
      <div class="equipment-panel">
        <div class="equip-item weapon">
          <span class="equip-icon">{{ getWeaponIcon(gameStore.equipment.currentWeapon) }}</span>
          <div class="equip-info">
            <span class="equip-label">武器</span>
            <span class="equip-name">{{ currentWeapon?.name || '无' }}</span>
          </div>
        </div>
        <div class="equip-item camo">
          <Shirt :size="20" />
          <div class="equip-info">
            <span class="equip-label">迷彩</span>
            <span class="equip-name">{{ currentCamo?.name || '无' }}</span>
          </div>
        </div>
        <div v-if="equippedBaits.length > 0" class="equip-item bait">
          <Package :size="20" />
          <div class="equip-info">
            <span class="equip-label">诱饵 [1-3]</span>
            <span class="equip-name">{{ equippedBaits.length }}个</span>
          </div>
        </div>
      </div>
      <div class="sneak-indicator" :class="{ active: gameStore.isSneaking }">
        <component :is="gameStore.isSneaking ? EyeOff : Eye" :size="18" />
        <span>{{ gameStore.isSneaking ? '潜行中' : '正常模式' }}</span>
      </div>
    </div>

    <div class="hud-bottom-right">
      <div class="controls-hint">
        <Keyboard :size="14" />
        <div class="hint-items">
          <span>[1-4] 武器</span>
          <span>[5-8] 迷彩</span>
          <span>[1-3] 诱饵</span>
          <span>[B] 望远镜</span>
          <span>[V] 装备</span>
        </div>
      </div>
    </div>

    <div class="crosshair-container">
      <div class="crosshair" :class="{ zoomed: gameStore.equipment.binocularsActive }">
        <Crosshair :size="20" />
      </div>
    </div>

    <ChargeBar />

    <div v-if="gameStore.hitFlash" class="hit-flash"></div>
  </div>
</template>

<style scoped>
.game-hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 50;
}

.binoculars-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.binoculars-frame {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(0, 0, 0, 0.95) 55%);
}

.binoculars-label {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid rgba(80, 200, 120, 0.5);
  border-radius: 6px;
  color: #50c878;
  font-size: 13px;
  font-family: 'Cinzel', serif;
}

.hud-top-left {
  position: absolute;
  top: 20px;
  left: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.location-panel {
  background: linear-gradient(180deg, rgba(26, 46, 26, 0.9) 0%, rgba(15, 31, 15, 0.95) 100%);
  border: 1px solid rgba(212, 165, 116, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.loc-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #d4a574;
}

.hud-top-right {
  position: absolute;
  top: 20px;
  right: 20px;
}

.hud-bottom-left {
  position: absolute;
  bottom: 20px;
  left: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.hud-bottom-right {
  position: absolute;
  bottom: 20px;
  right: 20px;
}

.stats-panel {
  background: linear-gradient(180deg, rgba(26, 46, 26, 0.9) 0%, rgba(15, 31, 15, 0.95) 100%);
  border: 1px solid rgba(212, 165, 116, 0.4);
  border-radius: 8px;
  padding: 12px 16px;
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 160px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a574;
}

.stat-item .label {
  flex: 1;
  font-size: 12px;
  opacity: 0.8;
  letter-spacing: 1px;
}

.stat-item .value {
  font-family: 'Cinzel', serif;
  font-size: 16px;
  font-weight: 700;
  color: #f5f0e6;
}

.stat-item.time .value {
  color: #ffd700;
}

.stat-item.score .value {
  color: #50c878;
}

.stat-item.kills .value {
  color: #e74c3c;
}

.equipment-panel {
  background: linear-gradient(180deg, rgba(26, 46, 26, 0.9) 0%, rgba(15, 31, 15, 0.95) 100%);
  border: 1px solid rgba(212, 165, 116, 0.3);
  border-radius: 8px;
  padding: 10px 12px;
  backdrop-filter: blur(8px);
  display: flex;
  gap: 12px;
}

.equip-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.2);
}

.equip-item.weapon {
  border-left: 3px solid #d4601e;
}

.equip-item.camo {
  border-left: 3px solid #3498db;
}

.equip-item.bait {
  border-left: 3px solid #9b59b6;
}

.equip-icon {
  font-size: 20px;
}

.equip-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.equip-label {
  font-size: 9px;
  color: #888;
  letter-spacing: 1px;
}

.equip-name {
  font-size: 12px;
  color: #f5f0e6;
  font-weight: 600;
}

.sneak-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 6px;
  color: #888;
  font-size: 13px;
  letter-spacing: 1px;
  transition: all 0.3s ease;
  width: fit-content;
}

.sneak-indicator.active {
  background: rgba(80, 200, 120, 0.2);
  border-color: rgba(80, 200, 120, 0.5);
  color: #50c878;
}

.controls-hint {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(212, 165, 116, 0.2);
  border-radius: 6px;
  color: #888;
  font-size: 11px;
}

.hint-items {
  display: flex;
  gap: 12px;
}

.hint-items span {
  color: #aaa;
}

.crosshair-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.crosshair {
  color: #d4601e;
  transition: transform 0.3s ease;
}

.crosshair.zoomed {
  transform: scale(0.6);
}

.hit-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 40%, rgba(204, 51, 51, 0.3) 100%);
  animation: hitFlash 0.3s ease-out;
  pointer-events: none;
}

@keyframes hitFlash {
  0% { opacity: 1; }
  100% { opacity: 0; }
}
</style>
