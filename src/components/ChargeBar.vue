<script setup lang="ts">
import { computed } from 'vue';
import { Target } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';

const gameStore = useGameStore();

const chargePercent = computed(() => gameStore.chargeLevel * 100);

const chargeColor = computed(() => {
  const level = gameStore.chargeLevel;
  if (level < 0.3) return '#50c878';
  if (level < 0.6) return '#d4a574';
  if (level < 0.85) return '#d4601e';
  return '#cc3333';
});

const chargeZone = computed(() => {
  const level = gameStore.chargeLevel;
  if (level < 0.3) return '弱';
  if (level < 0.6) return '中';
  if (level < 0.85) return '强';
  return '满';
});
</script>

<template>
  <div class="charge-wrapper" v-if="gameStore.isCharging">
    <div class="charge-label">
      <Target :size="14" />
      <span>蓄力</span>
      <span class="zone" :style="{ color: chargeColor }">{{ chargeZone }}</span>
    </div>
    <div class="charge-bar-container">
      <div class="charge-bar">
        <div 
          class="charge-fill" 
          :style="{ width: `${chargePercent}%`, background: `linear-gradient(90deg, #50c878, ${chargeColor})` }"
        ></div>
        <div class="charge-zones">
          <div class="zone-marker weak"></div>
          <div class="zone-marker medium"></div>
          <div class="zone-marker strong"></div>
        </div>
      </div>
      <div class="charge-ticks">
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.charge-wrapper {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateX(-50%) translateY(10px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

.charge-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
  font-size: 14px;
  letter-spacing: 2px;
  background: rgba(0, 0, 0, 0.5);
  padding: 4px 16px;
  border-radius: 4px;
}

.zone {
  font-weight: 700;
  font-size: 16px;
}

.charge-bar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.charge-bar {
  position: relative;
  width: 320px;
  height: 20px;
  background: rgba(0, 0, 0, 0.6);
  border: 2px solid rgba(212, 165, 116, 0.5);
  border-radius: 4px;
  overflow: hidden;
}

.charge-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.05s linear;
  box-shadow: 0 0 10px currentColor;
}

.charge-zones {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
}

.zone-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.2);
}

.zone-marker.weak { left: 30%; }
.zone-marker.medium { left: 60%; }
.zone-marker.strong { left: 85%; }

.charge-ticks {
  display: flex;
  justify-content: space-between;
  width: 320px;
  font-size: 10px;
  color: #888;
}
</style>
