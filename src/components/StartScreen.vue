<script setup lang="ts">
import { Target, Play, Info, Wind, Gauge, Eye, Trophy, BookOpen, Award, Shirt, MapPin, Star, Coins, TrendingUp } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';

defineEmits<{
  (e: 'start'): void;
}>();

const gameStore = useGameStore();
</script>

<template>
  <div class="start-screen">
    <div class="vignette-overlay"></div>
    <div class="content-wrapper">
      <div class="title-section">
        <div class="title-icon">
          <Target :size="80" class="icon-target" />
        </div>
        <h1 class="game-title">射箭狩猎</h1>
        <p class="game-subtitle">ARCHERY HUNTER</p>
        <div class="title-underline"></div>
      </div>

      <div class="player-bar">
        <div class="player-stat">
          <Star :size="16" color="#ffd700" />
          <span class="stat-label">等级</span>
          <span class="stat-value">{{ gameStore.stats.level }}</span>
        </div>
        <div class="player-stat">
          <Coins :size="16" color="#ffd700" />
          <span class="stat-label">金币</span>
          <span class="stat-value">{{ gameStore.stats.credits.toLocaleString() }}</span>
        </div>
        <div class="player-stat">
          <Trophy :size="16" color="#d4601e" />
          <span class="stat-label">总击杀</span>
          <span class="stat-value">{{ gameStore.stats.totalKills }}</span>
        </div>
        <div class="player-stat">
          <TrendingUp :size="16" color="#50c878" />
          <span class="stat-label">收藏</span>
          <span class="stat-value">{{ gameStore.stats.trophies.length }}</span>
        </div>
      </div>

      <div class="menu-section">
        <button class="start-btn" @click="$emit('start')">
          <Play :size="24" />
          <span>开始狩猎</span>
        </button>

        <div class="menu-buttons">
          <button class="menu-btn" @click="gameStore.goToMapSelect()">
            <MapPin :size="18" />
            <span>狩猎地图</span>
          </button>
          <button class="menu-btn" @click="gameStore.goToEquipment()">
            <Shirt :size="18" />
            <span>装备管理</span>
          </button>
          <button class="menu-btn" @click="gameStore.goToTrophy()">
            <Trophy :size="18" />
            <span>战利品室</span>
          </button>
          <button class="menu-btn" @click="gameStore.goToJournal()">
            <BookOpen :size="18" />
            <span>狩猎日记</span>
          </button>
          <button class="menu-btn" @click="gameStore.goToTournament()">
            <Award :size="18" />
            <span>狩猎比赛</span>
          </button>
        </div>

        <div class="instructions-card">
          <div class="card-header">
            <Info :size="18" />
            <span>操作指南</span>
          </div>
          <div class="instructions-grid">
            <div class="instruction-item">
              <div class="key-group">
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd>
              </div>
              <span>移动</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>鼠标</kbd>
              </div>
              <span>视角</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>Shift</kbd>
              </div>
              <span>奔跑</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>Ctrl</kbd>
              </div>
              <span>潜行</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>左键</kbd>
              </div>
              <span>拉弓/射击</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>1-4</kbd>
              </div>
              <span>切换武器</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>5-8</kbd>
              </div>
              <span>切换迷彩</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>B</kbd>
              </div>
              <span>望远镜</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>F</kbd>
              </div>
              <span>放置诱饵</span>
            </div>
            <div class="instruction-item">
              <div class="key-group">
                <kbd>ESC</kbd>
              </div>
              <span>释放鼠标</span>
            </div>
          </div>
        </div>

        <div class="tips-card">
          <div class="tips-row">
            <Wind :size="18" />
            <span>注意风向对箭矢和气味传播的影响</span>
          </div>
          <div class="tips-row">
            <Gauge :size="18" />
            <span>计算距离调整瞄准角度，远距离需抬高</span>
          </div>
          <div class="tips-row">
            <Eye :size="18" />
            <span>潜行+迷彩接近猎物，避免发出噪音</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.start-screen {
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
  background: radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.6) 100%);
  pointer-events: none;
}

.content-wrapper {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
  padding: 24px;
  max-height: 100vh;
  overflow-y: auto;
}

.title-section {
  text-align: center;
}

.title-icon {
  margin-bottom: 12px;
  animation: pulse 2s ease-in-out infinite;
}

.icon-target {
  color: #d4601e;
  filter: drop-shadow(0 0 20px rgba(212, 96, 30, 0.5));
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.game-title {
  font-family: 'Cinzel', serif;
  font-size: 64px;
  font-weight: 700;
  color: #f5f0e6;
  letter-spacing: 8px;
  margin: 0;
  text-shadow: 
    0 0 40px rgba(212, 96, 30, 0.4),
    2px 2px 4px rgba(0, 0, 0, 0.8);
  background: linear-gradient(180deg, #f5f0e6 0%, #d4a574 50%, #8b6914 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.game-subtitle {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #d4601e;
  letter-spacing: 12px;
  margin: 6px 0 0;
  opacity: 0.9;
}

.title-underline {
  width: 180px;
  height: 2px;
  background: linear-gradient(90deg, transparent, #d4601e, transparent);
  margin: 16px auto 0;
}

.player-bar {
  display: flex;
  gap: 24px;
  padding: 12px 28px;
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.7) 0%, rgba(61, 40, 23, 0.85) 100%);
  border: 1px solid rgba(139, 105, 20, 0.4);
  border-radius: 10px;
}

.player-stat {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-label {
  font-size: 11px;
  color: #888;
  letter-spacing: 1px;
}

.stat-value {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  font-weight: 700;
  color: #f5f0e6;
}

.menu-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.start-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 56px;
  font-size: 20px;
  font-family: 'Cinzel', serif;
  font-weight: 600;
  color: #f5f0e6;
  background: linear-gradient(180deg, #5c4033 0%, #3d2817 100%);
  border: 2px solid #8b6914;
  border-radius: 8px;
  cursor: pointer;
  letter-spacing: 4px;
  transition: all 0.3s ease;
  box-shadow: 
    0 4px 15px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.start-btn:hover {
  background: linear-gradient(180deg, #6d4a3a 0%, #4d3520 100%);
  border-color: #d4601e;
  transform: translateY(-2px);
  box-shadow: 
    0 6px 25px rgba(212, 96, 30, 0.3),
    0 4px 15px rgba(0, 0, 0, 0.5);
}

.start-btn:active {
  transform: translateY(0);
}

.menu-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  width: 100%;
  max-width: 520px;
}

.menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  font-family: 'Cinzel', serif;
  font-size: 13px;
  color: #d4a574;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 165, 116, 0.3);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.menu-btn:hover {
  background: rgba(212, 96, 30, 0.15);
  border-color: rgba(212, 96, 30, 0.6);
  color: #d4601e;
  transform: translateY(-1px);
}

.instructions-card,
.tips-card {
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.7) 0%, rgba(61, 40, 23, 0.85) 100%);
  border: 1px solid rgba(139, 105, 20, 0.4);
  border-radius: 8px;
  padding: 16px 24px;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  max-width: 520px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'Cinzel', serif;
  font-size: 14px;
  color: #d4a574;
  font-weight: 600;
  letter-spacing: 2px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(139, 105, 20, 0.25);
}

.instructions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 24px;
}

.instruction-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #f5f0e6;
  font-size: 12px;
}

.key-group {
  display: flex;
  gap: 2px;
}

kbd {
  display: inline-block;
  padding: 3px 8px;
  font-size: 11px;
  font-family: monospace;
  color: #f5f0e6;
  background: linear-gradient(180deg, #4a3525 0%, #2d1f15 100%);
  border: 1px solid #6b5040;
  border-radius: 4px;
  box-shadow: 0 2px 0 #1a1210, inset 0 1px 0 rgba(255, 255, 255, 0.1);
  min-width: 20px;
  text-align: center;
}

.tips-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tips-row {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a574;
  font-size: 13px;
}
</style>
