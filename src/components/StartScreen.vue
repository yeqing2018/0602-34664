<script setup lang="ts">
import { Target, Play, Info, Wind, Gauge, Eye } from 'lucide-vue-next';

defineEmits<{
  (e: 'start'): void;
}>();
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

      <div class="menu-section">
        <button class="start-btn" @click="$emit('start')">
          <Play :size="24" />
          <span>开始狩猎</span>
        </button>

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
                <kbd>ESC</kbd>
              </div>
              <span>释放鼠标</span>
            </div>
          </div>
        </div>

        <div class="tips-card">
          <div class="tips-row">
            <Wind :size="18" />
            <span>注意风向对箭矢轨迹的影响</span>
          </div>
          <div class="tips-row">
            <Gauge :size="18" />
            <span>计算距离调整瞄准角度</span>
          </div>
          <div class="tips-row">
            <Eye :size="18" />
            <span>潜行接近猎物避免被发现</span>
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
  gap: 40px;
  padding: 40px;
}

.title-section {
  text-align: center;
}

.title-icon {
  margin-bottom: 16px;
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
  font-size: 72px;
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
  font-size: 20px;
  color: #d4601e;
  letter-spacing: 12px;
  margin: 8px 0 0;
  opacity: 0.9;
}

.title-underline {
  width: 200px;
  height: 2px;
  background: linear-gradient(90deg, transparent, #d4601e, transparent);
  margin: 20px auto 0;
}

.menu-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
}

.start-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 56px;
  font-size: 22px;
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

.instructions-card,
.tips-card {
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.85) 0%, rgba(61, 40, 23, 0.9) 100%);
  border: 1px solid rgba(139, 105, 20, 0.5);
  border-radius: 8px;
  padding: 20px 28px;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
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

.instructions-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px 32px;
}

.instruction-item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #f5f0e6;
  font-size: 14px;
}

.key-group {
  display: flex;
  gap: 2px;
}

kbd {
  display: inline-block;
  padding: 4px 10px;
  font-size: 12px;
  font-family: monospace;
  color: #f5f0e6;
  background: linear-gradient(180deg, #4a3525 0%, #2d1f15 100%);
  border: 1px solid #6b5040;
  border-radius: 4px;
  box-shadow: 0 2px 0 #1a1210, inset 0 1px 0 rgba(255, 255, 255, 0.1);
  min-width: 24px;
  text-align: center;
}

.tips-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tips-row {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a574;
  font-size: 14px;
}
</style>
