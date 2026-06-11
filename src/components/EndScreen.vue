<script setup lang="ts">
import { computed } from 'vue';
import { Trophy, Target, Clock, RotateCcw, Home, Star, Crosshair } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';
import type { HitPart } from '@/types/game';

defineEmits<{
  (e: 'restart'): void;
  (e: 'menu'): void;
}>();

const gameStore = useGameStore();

const killCount = computed(() => gameStore.kills.length);
const totalScore = computed(() => gameStore.score);

const hitPartText: Record<HitPart, string> = {
  head: '头部',
  heart: '心脏',
  body: '身体',
  limb: '四肢',
};

const rankInfo = computed(() => {
  const score = totalScore.value;
  if (score >= 5000) return { rank: 'S', text: '传奇猎手', color: '#ffd700' };
  if (score >= 3000) return { rank: 'A', text: '精英猎手', color: '#c0c0c0' };
  if (score >= 1500) return { rank: 'B', text: '熟练猎手', color: '#cd7f32' };
  if (score >= 500) return { rank: 'C', text: '初级猎手', color: '#8b8b8b' };
  return { rank: 'D', text: '新手', color: '#6b6b6b' };
});
</script>

<template>
  <div class="end-screen">
    <div class="vignette-overlay"></div>
    <div class="content-wrapper">
      <div class="title-section">
        <Trophy :size="60" class="trophy-icon" />
        <h1 class="end-title">狩猎结束</h1>
      </div>

      <div class="rank-badge">
        <span class="rank-letter" :style="{ color: rankInfo.color }">{{ rankInfo.rank }}</span>
        <span class="rank-text">{{ rankInfo.text }}</span>
      </div>

      <div class="stats-card">
        <div class="stat-row main-score">
          <div class="stat-icon">
            <Star :size="28" />
          </div>
          <div class="stat-label">总得分</div>
          <div class="stat-value">{{ totalScore.toLocaleString() }}</div>
        </div>

        <div class="stats-grid">
          <div class="stat-item">
            <Crosshair :size="22" />
            <span class="label">击杀数</span>
            <span class="value">{{ killCount }}</span>
          </div>
        </div>
      </div>

      <div class="kills-card" v-if="gameStore.kills.length > 0">
        <div class="card-header">
          <Target :size="18" />
          <span>狩猎记录</span>
        </div>
        <div class="kills-list">
          <div class="kill-item" v-for="kill in gameStore.kills" :key="kill.id">
            <div class="kill-info">
              <span class="kill-name">{{ kill.name }}</span>
              <span class="kill-level">Lv.{{ kill.level }}</span>
            </div>
            <div class="kill-details">
              <span>{{ hitPartText[kill.hitPart] }}</span>
              <span>{{ kill.distance.toFixed(1) }}m</span>
            </div>
            <div class="kill-score">+{{ kill.score }}</div>
          </div>
        </div>
      </div>

      <div class="empty-kills" v-else>
        <Target :size="40" class="empty-icon" />
        <p>本次没有任何收获</p>
        <p class="hint">继续努力，下次一定能成功！</p>
      </div>

      <div class="button-group">
        <button class="action-btn primary" @click="$emit('restart')">
          <RotateCcw :size="20" />
          <span>再来一局</span>
        </button>
        <button class="action-btn secondary" @click="$emit('menu')">
          <Home :size="20" />
          <span>返回主菜单</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.end-screen {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #1a2e1a 0%, #0f1f0f 50%, #1a2e1a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: 100;
}

.vignette-overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.7) 100%);
  pointer-events: none;
}

.content-wrapper {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding: 30px;
  max-height: 100vh;
  overflow-y: auto;
}

.title-section {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.trophy-icon {
  color: #ffd700;
  filter: drop-shadow(0 0 20px rgba(255, 215, 0, 0.5));
}

.end-title {
  font-family: 'Cinzel', serif;
  font-size: 48px;
  color: #f5f0e6;
  letter-spacing: 6px;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.rank-badge {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 32px;
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.9) 0%, rgba(61, 40, 23, 0.95) 100%);
  border: 2px solid rgba(139, 105, 20, 0.5);
  border-radius: 8px;
}

.rank-letter {
  font-family: 'Cinzel', serif;
  font-size: 48px;
  font-weight: 700;
  text-shadow: 0 0 20px currentColor;
}

.rank-text {
  font-family: 'Cinzel', serif;
  font-size: 20px;
  color: #f5f0e6;
  letter-spacing: 4px;
}

.stats-card,
.kills-card {
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.85) 0%, rgba(61, 40, 23, 0.9) 100%);
  border: 1px solid rgba(139, 105, 20, 0.5);
  border-radius: 8px;
  padding: 20px;
  min-width: 400px;
  backdrop-filter: blur(10px);
}

.stat-row.main-score {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(139, 105, 20, 0.3);
}

.stat-icon {
  color: #ffd700;
}

.stat-label {
  flex: 1;
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #d4a574;
  letter-spacing: 2px;
}

.stat-value {
  font-family: 'Cinzel', serif;
  font-size: 36px;
  font-weight: 700;
  color: #ffd700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  padding-top: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: #d4a574;
}

.stat-item .label {
  font-size: 13px;
  opacity: 0.8;
}

.stat-item .value {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: #f5f0e6;
  font-weight: 600;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'Cinzel', serif;
  font-size: 16px;
  color: #d4a574;
  font-weight: 600;
  letter-spacing: 2px;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(139, 105, 20, 0.3);
}

.kills-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.kill-item {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 6px;
  border-left: 3px solid #d4601e;
}

.kill-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.kill-name {
  font-family: 'Cinzel', serif;
  font-size: 15px;
  color: #f5f0e6;
  font-weight: 600;
}

.kill-level {
  font-size: 12px;
  color: #d4a574;
  background: rgba(139, 105, 20, 0.3);
  padding: 2px 8px;
  border-radius: 4px;
}

.kill-details {
  display: flex;
  gap: 16px;
  color: #a0a0a0;
  font-size: 13px;
  margin: 0 20px;
}

.kill-score {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #50c878;
  font-weight: 600;
}

.empty-kills {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 30px;
  color: #888;
}

.empty-icon {
  opacity: 0.4;
}

.empty-kills p {
  margin: 0;
  font-size: 16px;
}

.empty-kills .hint {
  font-size: 13px;
  opacity: 0.7;
}

.button-group {
  display: flex;
  gap: 20px;
  margin-top: 10px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 32px;
  font-size: 16px;
  font-family: 'Cinzel', serif;
  font-weight: 600;
  color: #f5f0e6;
  border: 2px solid #8b6914;
  border-radius: 8px;
  cursor: pointer;
  letter-spacing: 2px;
  transition: all 0.3s ease;
}

.action-btn.primary {
  background: linear-gradient(180deg, #5c4033 0%, #3d2817 100%);
}

.action-btn.primary:hover {
  background: linear-gradient(180deg, #6d4a3a 0%, #4d3520 100%);
  border-color: #d4601e;
  transform: translateY(-2px);
}

.action-btn.secondary {
  background: transparent;
}

.action-btn.secondary:hover {
  background: rgba(92, 64, 51, 0.5);
  border-color: #d4a574;
}
</style>
