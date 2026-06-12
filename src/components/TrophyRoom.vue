<script setup lang="ts">
import { computed } from 'vue';
import { Trophy, Star, Target, Calendar, MapPin, ArrowLeft, Medal } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';
import { PREY_CONFIGS, MAP_CONFIGS, SEASON_CONFIGS } from '@/config/gameConfig';

const emit = defineEmits<{
  (e: 'back'): void;
}>();

const gameStore = useGameStore();

const trophies = computed(() => gameStore.stats.trophies);

const mountedTrophies = computed(() =>
  trophies.value.filter((t) => t.isMounted).sort((a, b) => {
    const shelfA = a.mountPosition?.shelf || 0;
    const shelfB = b.mountPosition?.shelf || 0;
    const slotA = a.mountPosition?.slot || 0;
    const slotB = b.mountPosition?.slot || 0;
    return shelfA - shelfB || slotA - slotB;
  })
);

const unmountedTrophies = computed(() =>
  trophies.value.filter((t) => !t.isMounted)
);

const getPreyEmoji = (type: string) => {
  const map: Record<string, string> = {
    rabbit: '🐰',
    fox: '🦊',
    turkey: '🦃',
    deer: '🦌',
    boar: '🐗',
    duck: '🦆',
    moose: '🫎',
    wolf: '🐺',
    bear: '🐻',
  };
  return map[type] || '🎯';
};

const getQualityColor = (quality: string) => {
  const map: Record<string, string> = {
    bronze: '#cd7f32',
    silver: '#c0c0c0',
    gold: '#ffd700',
    diamond: '#b9f2ff',
  };
  return map[quality] || '#888';
};

const getQualityText = (quality: string) => {
  const map: Record<string, string> = {
    bronze: '铜牌',
    silver: '银牌',
    gold: '金牌',
    diamond: '钻石',
  };
  return map[quality] || quality;
};

const getMapName = (type: string) => {
  return MAP_CONFIGS.find((m) => m.type === type)?.name || type;
};

const getSeasonName = (type: string) => {
  return SEASON_CONFIGS.find((s) => s.type === type)?.name || type;
};

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const totalScore = computed(() =>
  trophies.value.reduce((sum, t) => sum + t.score, 0)
);

const statsByQuality = computed(() => {
  const result = { bronze: 0, silver: 0, gold: 0, diamond: 0 };
  trophies.value.forEach((t) => {
    result[t.quality]++;
  });
  return result;
});
</script>

<template>
  <div class="trophy-room">
    <div class="trophy-header">
      <button class="back-btn" @click="emit('back')">
        <ArrowLeft :size="20" />
        <span>返回主菜单</span>
      </button>
      <h1 class="title">
        <Trophy :size="32" />
        战利品室
      </h1>
      <div class="stats-summary">
        <div class="stat">
          <span class="label">总收藏</span>
          <span class="value">{{ trophies.length }}</span>
        </div>
        <div class="stat">
          <span class="label">总分数</span>
          <span class="value gold">{{ totalScore.toLocaleString() }}</span>
        </div>
      </div>
    </div>

    <div class="quality-bar">
      <div class="quality-item" v-for="(count, quality) in statsByQuality" :key="quality">
        <Medal :size="16" :color="getQualityColor(quality)" />
        <span class="q-text">{{ getQualityText(quality) }}</span>
        <span class="q-count">{{ count }}</span>
      </div>
    </div>

    <div class="display-wall">
      <h2 class="section-title">展示墙</h2>
      <div v-if="mountedTrophies.length === 0" class="empty-wall">
        <p>展示墙是空的，点击下方战利品将其挂上展示墙</p>
      </div>
      <div v-else class="shelves">
        <div class="shelf" v-for="shelf in 3" :key="shelf">
          <div class="shelf-label">第 {{ shelf }} 层</div>
          <div class="shelf-items">
            <div
              v-for="slot in 5"
              :key="slot"
              class="trophy-slot"
              :class="{ empty: !mountedTrophies.find(t => t.mountPosition?.shelf === shelf && t.mountPosition?.slot === slot) }"
            >
              <template v-if="mountedTrophies.find(t => t.mountPosition?.shelf === shelf && t.mountPosition?.slot === slot)">
                <div
                  v-for="trophy in mountedTrophies.filter(t => t.mountPosition?.shelf === shelf && t.mountPosition?.slot === slot)"
                  :key="trophy.id"
                  class="trophy-display"
                  :style="{ borderColor: getQualityColor(trophy.quality) }"
                >
                  <div class="trophy-emoji">{{ getPreyEmoji(trophy.preyType) }}</div>
                  <div class="trophy-name">{{ trophy.preyName }}</div>
                  <div class="trophy-score" :style="{ color: getQualityColor(trophy.quality) }">
                    <Star :size="12" :fill="getQualityColor(trophy.quality)" />
                    {{ trophy.score }}
                  </div>
                </div>
              </template>
              <span v-else class="slot-hint">空位</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="trophy-collection">
      <h2 class="section-title">收藏室 ({{ unmountedTrophies.length }})</h2>
      <div v-if="unmountedTrophies.length === 0" class="empty-collection">
        <p>暂无收藏，快去狩猎获取战利品吧！</p>
      </div>
      <div v-else class="trophy-grid">
        <div
          v-for="trophy in unmountedTrophies"
          :key="trophy.id"
          class="trophy-card"
          :style="{ borderTopColor: getQualityColor(trophy.quality) }"
        >
          <div class="trophy-top">
            <span class="trophy-emoji-large">{{ getPreyEmoji(trophy.preyType) }}</span>
            <div class="trophy-badge" :style="{ backgroundColor: getQualityColor(trophy.quality) }">
              {{ getQualityText(trophy.quality) }}
            </div>
          </div>
          <h3 class="prey-name">{{ trophy.preyName }}</h3>
          <div class="trophy-score-large" :style="{ color: getQualityColor(trophy.quality) }">
            {{ trophy.score }} 分
          </div>
          <div class="trophy-details">
            <div class="detail-item">
              <Target :size="14" />
              <span>{{ trophy.hitPart === 'head' ? '爆头' : trophy.hitPart === 'heart' ? '心脏' : trophy.hitPart === 'limb' ? '四肢' : '身体' }}</span>
            </div>
            <div class="detail-item">
              <MapPin :size="14" />
              <span>{{ trophy.distance.toFixed(1) }}m</span>
            </div>
          </div>
          <div class="trophy-meta">
            <div class="meta-item">
              <MapPin :size="12" />
              {{ getMapName(trophy.map) }}
            </div>
            <div class="meta-item">
              <Calendar :size="12" />
              {{ formatDate(trophy.killDate) }}
            </div>
          </div>
          <button
            class="mount-btn"
            :disabled="mountedTrophies.length >= 15"
            @click="gameStore.mountTrophy(trophy.id, Math.ceil((mountedTrophies.length + 1) / 5), (mountedTrophies.length % 5) + 1)"
          >
            挂上展示墙
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.trophy-room {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #1a1a1a 0%, #2a1f1a 100%);
  overflow-y: auto;
  padding: 24px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
}

.trophy-header {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 24px;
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
  font-size: 32px;
  color: #d4a574;
  letter-spacing: 2px;
}

.stats-summary {
  margin-left: auto;
  display: flex;
  gap: 32px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat .label {
  font-size: 12px;
  color: #888;
  letter-spacing: 1px;
}

.stat .value {
  font-size: 24px;
  font-weight: 700;
  color: #f5f0e6;
}

.stat .value.gold {
  color: #ffd700;
}

.quality-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 32px;
  padding: 16px 24px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
}

.quality-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.q-text {
  font-size: 13px;
  opacity: 0.8;
}

.q-count {
  font-size: 18px;
  font-weight: 700;
}

.section-title {
  font-size: 22px;
  color: #d4a574;
  margin: 0 0 16px 0;
  letter-spacing: 1px;
}

.display-wall {
  margin-bottom: 40px;
}

.empty-wall, .empty-collection {
  padding: 48px;
  text-align: center;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  color: #888;
}

.shelves {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.shelf {
  background: linear-gradient(180deg, rgba(92, 64, 51, 0.6) 0%, rgba(60, 40, 30, 0.8) 100%);
  border: 1px solid rgba(212, 165, 116, 0.3);
  border-radius: 8px;
  padding: 16px;
}

.shelf-label {
  font-size: 12px;
  color: #888;
  margin-bottom: 12px;
  letter-spacing: 2px;
}

.shelf-items {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.trophy-slot {
  width: 120px;
  height: 140px;
  border: 2px dashed rgba(212, 165, 116, 0.3);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.trophy-slot.empty {
  background: rgba(0, 0, 0, 0.2);
}

.slot-hint {
  font-size: 12px;
  color: #555;
}

.trophy-display {
  width: 100%;
  height: 100%;
  border: 2px solid;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px;
  gap: 4px;
}

.trophy-emoji {
  font-size: 36px;
}

.trophy-name {
  font-size: 12px;
  color: #d4a574;
}

.trophy-score {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 700;
}

.trophy-collection {
  margin-bottom: 32px;
}

.trophy-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.trophy-card {
  background: linear-gradient(180deg, rgba(40, 30, 25, 0.95) 0%, rgba(25, 20, 18, 0.98) 100%);
  border: 1px solid rgba(212, 165, 116, 0.2);
  border-top: 4px solid;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trophy-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.trophy-emoji-large {
  font-size: 48px;
}

.trophy-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  color: #1a1a1a;
}

.prey-name {
  margin: 0;
  font-size: 18px;
  color: #f5f0e6;
}

.trophy-score-large {
  font-size: 24px;
  font-weight: 700;
}

.trophy-details {
  display: flex;
  gap: 16px;
  padding: 8px 0;
  border-top: 1px solid rgba(212, 165, 116, 0.1);
  border-bottom: 1px solid rgba(212, 165, 116, 0.1);
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #aaa;
}

.trophy-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #666;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mount-btn {
  margin-top: 8px;
  padding: 10px;
  background: linear-gradient(180deg, #d4601e 0%, #a04818 100%);
  border: none;
  border-radius: 6px;
  color: white;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 1px;
}

.mount-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(212, 96, 30, 0.4);
}

.mount-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
