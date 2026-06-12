<script setup lang="ts">
import { ref, computed } from 'vue';
import { MapPin, Calendar, ArrowLeft, TreePine, Mountain, Droplets, Leaf, Check } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';
import { MAP_CONFIGS, SEASON_CONFIGS } from '@/config/gameConfig';
import type { MapType, HuntingSeason } from '@/types/game';

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'start'): void;
}>();

const gameStore = useGameStore();

const selectedMap = ref<MapType>(gameStore.currentMap);
const selectedSeason = ref<HuntingSeason>(gameStore.currentSeason);

const mapIcons: Record<MapType, any> = {
  forest: TreePine,
  grassland: Leaf,
  wetland: Droplets,
  mountain: Mountain,
};

const canStart = computed(() =>
  gameStore.hasActiveLicense(selectedMap.value, selectedSeason.value)
);

const selectMap = (type: MapType) => {
  selectedMap.value = type;
};

const selectSeason = (type: HuntingSeason) => {
  selectedSeason.value = type;
};

const startHunt = () => {
  gameStore.setMap(selectedMap.value);
  gameStore.setSeason(selectedSeason.value);
  emit('start');
};
</script>

<template>
  <div class="map-select">
    <div class="header">
      <button class="back-btn" @click="emit('back')">
        <ArrowLeft :size="20" />
        <span>返回</span>
      </button>
      <h1 class="title">
        <MapPin :size="28" />
        选择狩猎区域
      </h1>
    </div>

    <div class="content">
      <div class="section maps-section">
        <h2 class="section-title">
          <MapPin :size="18" />
          狩猎地图
        </h2>
        <div class="maps-grid">
          <div
            v-for="map in MAP_CONFIGS"
            :key="map.type"
            class="map-card"
            :class="{ selected: selectedMap === map.type }"
            @click="selectMap(map.type)"
          >
            <div class="map-icon" :style="{ backgroundColor: `#${map.baseColor.toString(16).padStart(6, '0')}` }">
              <component :is="mapIcons[map.type]" :size="32" color="white" />
            </div>
            <div class="map-info">
              <h3 class="map-name">{{ map.name }}</h3>
              <p class="map-desc">{{ map.description }}</p>
              <div class="map-stats">
                <span>地形 {{ map.terrainSize }}</span>
                <span>海拔 {{ map.elevationVariation }}</span>
              </div>
            </div>
            <div v-if="selectedMap === map.type" class="selected-check">
              <Check :size="20" />
            </div>
          </div>
        </div>
      </div>

      <div class="section season-section">
        <h2 class="section-title">
          <Calendar :size="18" />
          狩猎季节
        </h2>
        <div class="seasons-grid">
          <div
            v-for="season in SEASON_CONFIGS"
            :key="season.type"
            class="season-card"
            :class="{ selected: selectedSeason === season.type }"
            @click="selectSeason(season.type)"
          >
            <div
              class="season-color"
              :style="{ backgroundColor: `#${season.foliageColor.toString(16).padStart(6, '0')}` }"
            ></div>
            <div class="season-info">
              <h3 class="season-name">{{ season.name }}</h3>
              <p class="season-desc">{{ season.description }}</p>
              <div class="season-stats">
                <span>温度 {{ season.temperature }}°C</span>
                <span>风力 x{{ season.windModifier }}</span>
              </div>
              <div class="allowed-prey">
                <span class="label">可猎:</span>
                <span class="prey-list">{{ season.allowedPrey.slice(0, 4).join('、') }}{{ season.allowedPrey.length > 4 ? '...' : '' }}</span>
              </div>
            </div>
            <div v-if="selectedSeason === season.type" class="selected-check">
              <Check :size="20" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="license-info" :class="{ valid: canStart }">
        <span v-if="canStart">✓ 持有有效狩猎许可</span>
        <span v-else>⚠ 需要购买该区域/季节的狩猎许可</span>
      </div>
      <button
        class="start-btn"
        :disabled="!canStart"
        @click="startHunt"
      >
        开始狩猎
      </button>
    </div>
  </div>
</template>

<style scoped>
.map-select {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #1a2e1a 0%, #0f1f0f 100%);
  overflow-y: auto;
  padding: 24px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
}

.header {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 28px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(212, 165, 116, 0.3);
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: rgba(212, 96, 30, 0.2);
  border: 1px solid rgba(212, 96, 30, 0.5);
  border-radius: 8px;
  color: #d4601e;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}

.back-btn:hover {
  background: rgba(212, 96, 30, 0.4);
}

.title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-size: 28px;
  color: #d4a574;
  letter-spacing: 2px;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 32px;
  margin-bottom: 100px;
}

.section {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  padding: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px 0;
  font-size: 20px;
  color: #d4a574;
  letter-spacing: 1px;
}

.maps-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.map-card {
  display: flex;
  align-items: stretch;
  gap: 16px;
  padding: 16px;
  background: rgba(26, 46, 26, 0.6);
  border: 2px solid rgba(212, 165, 116, 0.2);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.map-card:hover {
  border-color: rgba(212, 165, 116, 0.5);
  transform: translateY(-2px);
}

.map-card.selected {
  border-color: #50c878;
  background: rgba(80, 200, 120, 0.1);
}

.map-icon {
  width: 72px;
  height: 72px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.map-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.map-name {
  margin: 0;
  font-size: 18px;
  color: #f5f0e6;
}

.map-desc {
  margin: 0;
  font-size: 12px;
  color: #aaa;
  line-height: 1.5;
  flex: 1;
}

.map-stats {
  display: flex;
  gap: 16px;
  font-size: 11px;
  color: #888;
}

.selected-check {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #50c878;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.seasons-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.season-card {
  display: flex;
  align-items: stretch;
  gap: 14px;
  padding: 14px;
  background: rgba(26, 46, 26, 0.6);
  border: 2px solid rgba(212, 165, 116, 0.2);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.season-card:hover {
  border-color: rgba(212, 165, 116, 0.5);
  transform: translateY(-2px);
}

.season-card.selected {
  border-color: #50c878;
  background: rgba(80, 200, 120, 0.1);
}

.season-color {
  width: 16px;
  border-radius: 8px;
  flex-shrink: 0;
}

.season-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.season-name {
  margin: 0;
  font-size: 16px;
  color: #f5f0e6;
}

.season-desc {
  margin: 0;
  font-size: 11px;
  color: #aaa;
  line-height: 1.4;
}

.season-stats {
  display: flex;
  gap: 12px;
  font-size: 11px;
  color: #888;
}

.allowed-prey {
  font-size: 11px;
  color: #777;
}

.allowed-prey .label {
  color: #666;
  margin-right: 4px;
}

.prey-list {
  color: #d4a574;
}

.footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px 32px;
  background: linear-gradient(180deg, transparent 0%, #0f1f0f 30%);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.license-info {
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 8px;
  font-size: 14px;
  color: #ff9999;
}

.license-info.valid {
  color: #50c878;
}

.start-btn {
  padding: 14px 48px;
  background: linear-gradient(180deg, #d4601e 0%, #a04818 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-family: inherit;
  font-size: 18px;
  letter-spacing: 3px;
  cursor: pointer;
  transition: all 0.3s;
}

.start-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(212, 96, 30, 0.4);
}

.start-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
