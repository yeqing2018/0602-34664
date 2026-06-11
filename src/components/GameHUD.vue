<script setup lang="ts">
import { Clock, Trophy, Eye, EyeOff } from 'lucide-vue-next';
import WindIndicator from './WindIndicator.vue';
import ChargeBar from './ChargeBar.vue';
import Crosshair from './Crosshair.vue';
import { useGameStore } from '@/composables/useGameStore';

const gameStore = useGameStore();
</script>

<template>
  <div class="game-hud">
    <div class="hud-top-left">
      <WindIndicator />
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
      </div>
    </div>

    <div class="hud-bottom-left">
      <div class="sneak-indicator" :class="{ active: gameStore.isSneaking }">
        <component :is="gameStore.isSneaking ? EyeOff : Eye" :size="18" />
        <span>{{ gameStore.isSneaking ? '潜行中' : '正常模式' }}</span>
      </div>
    </div>

    <Crosshair />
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

.hud-top-left {
  position: absolute;
  top: 20px;
  left: 20px;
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
  min-width: 140px;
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
  font-size: 18px;
  font-weight: 700;
  color: #f5f0e6;
}

.stat-item.time .value {
  color: #ffd700;
}

.stat-item.score .value {
  color: #50c878;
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
}

.sneak-indicator.active {
  background: rgba(80, 200, 120, 0.2);
  border-color: rgba(80, 200, 120, 0.5);
  color: #50c878;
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
