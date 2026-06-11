<script setup lang="ts">
import { computed } from 'vue';
import { Wind } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';

const gameStore = useGameStore();

const windRotation = computed(() => gameStore.wind.direction);
const windSpeedPercent = computed(() => Math.min(100, (gameStore.wind.speed / 8) * 100));
const windIntensity = computed(() => {
  const speed = gameStore.wind.speed;
  if (speed < 2) return { text: '微风', color: '#50c878' };
  if (speed < 4) return { text: '轻风', color: '#d4a574' };
  if (speed < 6) return { text: '中风', color: '#d4601e' };
  return { text: '强风', color: '#cc3333' };
});
</script>

<template>
  <div class="wind-indicator">
    <div class="wind-header">
      <Wind :size="16" />
      <span>风速</span>
    </div>
    <div class="compass">
      <div class="compass-ring"></div>
      <div class="compass-marks">
        <span class="mark north">N</span>
        <span class="mark east">E</span>
        <span class="mark south">S</span>
        <span class="mark west">W</span>
      </div>
      <div class="wind-arrow" :style="{ transform: `rotate(${windRotation}deg)` }">
        <svg width="40" height="40" viewBox="0 0 40 40">
          <path d="M20 4 L26 24 L20 20 L14 24 Z" :fill="windIntensity.color" />
          <circle cx="20" cy="24" r="3" fill="rgba(0,0,0,0.3)" />
        </svg>
      </div>
      <div class="center-dot"></div>
    </div>
    <div class="wind-info">
      <span class="direction-text">{{ gameStore.windDirectionText }}</span>
      <span class="speed-text" :style="{ color: windIntensity.color }">
        {{ gameStore.wind.speed.toFixed(1) }} m/s
      </span>
      <span class="intensity-text" :style="{ color: windIntensity.color }">
        {{ windIntensity.text }}
      </span>
    </div>
    <div class="speed-bar">
      <div class="speed-fill" :style="{ width: `${windSpeedPercent}%`, background: windIntensity.color }"></div>
    </div>
  </div>
</template>

<style scoped>
.wind-indicator {
  background: linear-gradient(180deg, rgba(26, 46, 26, 0.9) 0%, rgba(15, 31, 15, 0.95) 100%);
  border: 1px solid rgba(212, 165, 116, 0.4);
  border-radius: 8px;
  padding: 12px;
  backdrop-filter: blur(8px);
  min-width: 160px;
}

.wind-header {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #d4a574;
  font-family: 'Cinzel', serif;
  font-size: 12px;
  letter-spacing: 2px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(212, 165, 116, 0.2);
}

.compass {
  position: relative;
  width: 80px;
  height: 80px;
  margin: 0 auto 8px;
}

.compass-ring {
  position: absolute;
  inset: 0;
  border: 2px solid rgba(212, 165, 116, 0.3);
  border-radius: 50%;
  background: radial-gradient(circle, rgba(61, 40, 23, 0.5) 0%, rgba(26, 46, 26, 0.3) 100%);
}

.compass-marks {
  position: absolute;
  inset: 0;
}

.mark {
  position: absolute;
  font-size: 10px;
  color: #888;
  font-weight: 600;
}

.mark.north { top: 2px; left: 50%; transform: translateX(-50%); color: #d4601e; }
.mark.east { right: 4px; top: 50%; transform: translateY(-50%); }
.mark.south { bottom: 2px; left: 50%; transform: translateX(-50%); }
.mark.west { left: 4px; top: 50%; transform: translateY(-50%); }

.wind-arrow {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 40px;
  height: 40px;
  margin: -20px 0 0 -20px;
  transition: transform 0.5s ease;
  filter: drop-shadow(0 0 4px currentColor);
}

.center-dot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  background: #d4a574;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.wind-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  margin-bottom: 8px;
}

.direction-text {
  font-family: 'Cinzel', serif;
  font-size: 14px;
  color: #f5f0e6;
  letter-spacing: 2px;
}

.speed-text {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  font-weight: 700;
}

.intensity-text {
  font-size: 11px;
  opacity: 0.8;
}

.speed-bar {
  height: 4px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 2px;
  overflow: hidden;
}

.speed-fill {
  height: 100%;
  border-radius: 2px;
  transition: all 0.3s ease;
}
</style>
