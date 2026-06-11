<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/composables/useGameStore';

const gameStore = useGameStore();

const distanceText = computed(() => {
  if (gameStore.targetDistance === null) return '--';
  return gameStore.targetDistance.toFixed(1);
});

const isTargeted = computed(() => gameStore.targetDistance !== null);
</script>

<template>
  <div class="crosshair-wrapper">
    <div class="crosshair" :class="{ targeted: isTargeted, charging: gameStore.isCharging }">
      <div class="crosshair-line horizontal"></div>
      <div class="crosshair-line vertical"></div>
      <div class="crosshair-center"></div>
      <div class="crosshair-circle"></div>
      <div class="crosshair-ticks">
        <span class="tick top"></span>
        <span class="tick right"></span>
        <span class="tick bottom"></span>
        <span class="tick left"></span>
      </div>
    </div>
    <div class="distance-display" :class="{ active: isTargeted }">
      <span class="distance-value">{{ distanceText }}</span>
      <span class="distance-unit">米</span>
    </div>
  </div>
</template>

<style scoped>
.crosshair-wrapper {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.crosshair {
  position: relative;
  width: 44px;
  height: 44px;
  transition: transform 0.2s ease;
}

.crosshair.targeted {
  transform: scale(1.1);
}

.crosshair.charging {
  animation: crosshairPulse 1s ease-in-out infinite;
}

@keyframes crosshairPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.crosshair-line {
  position: absolute;
  background: rgba(245, 240, 230, 0.9);
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.8);
}

.crosshair-line.horizontal {
  top: 50%;
  left: 6px;
  right: 6px;
  height: 1px;
  transform: translateY(-50%);
}

.crosshair-line.vertical {
  left: 50%;
  top: 6px;
  bottom: 6px;
  width: 1px;
  transform: translateX(-50%);
}

.crosshair-center {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 4px;
  height: 4px;
  background: #d4601e;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 6px rgba(212, 96, 30, 0.8);
}

.crosshair.targeted .crosshair-center {
  background: #cc3333;
  box-shadow: 0 0 10px rgba(204, 51, 51, 1);
}

.crosshair-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(245, 240, 230, 0.3);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: all 0.2s ease;
}

.crosshair.targeted .crosshair-circle {
  border-color: rgba(204, 51, 51, 0.6);
  border-width: 2px;
}

.crosshair-ticks .tick {
  position: absolute;
  background: rgba(245, 240, 230, 0.6);
}

.crosshair-ticks .tick.top {
  top: 0;
  left: 50%;
  width: 1px;
  height: 6px;
  transform: translateX(-50%);
}

.crosshair-ticks .tick.right {
  right: 0;
  top: 50%;
  width: 6px;
  height: 1px;
  transform: translateY(-50%);
}

.crosshair-ticks .tick.bottom {
  bottom: 0;
  left: 50%;
  width: 1px;
  height: 6px;
  transform: translateX(-50%);
}

.crosshair-ticks .tick.left {
  left: 0;
  top: 50%;
  width: 6px;
  height: 1px;
  transform: translateY(-50%);
}

.distance-display {
  display: flex;
  align-items: baseline;
  gap: 4px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  opacity: 0.6;
  transition: all 0.2s ease;
}

.distance-display.active {
  opacity: 1;
  background: rgba(204, 51, 51, 0.4);
  border: 1px solid rgba(204, 51, 51, 0.6);
}

.distance-value {
  font-family: 'Cinzel', serif;
  font-size: 20px;
  font-weight: 700;
  color: #f5f0e6;
}

.distance-display.active .distance-value {
  color: #ff6b6b;
}

.distance-unit {
  font-size: 12px;
  color: #aaa;
}
</style>
