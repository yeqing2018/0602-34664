<script setup lang="ts">
import { computed } from 'vue';
import { BookOpen, ArrowLeft, Target, Eye, X, Star, MapPin, Calendar, Trophy } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';
import { MAP_CONFIGS, PREY_CONFIGS } from '@/config/gameConfig';
import type { JournalEntryType } from '@/types/game';

const emit = defineEmits<{
  (e: 'back'): void;
}>();

const gameStore = useGameStore();

const entries = computed(() =>
  [...gameStore.stats.journal].sort((a, b) => b.timestamp - a.timestamp)
);

const typeConfig: Record<JournalEntryType, { color: string; bg: string; icon: any; label: string }> = {
  kill: { color: '#e74c3c', bg: 'rgba(231, 76, 60, 0.15)', icon: Target, label: '击杀' },
  sighting: { color: '#3498db', bg: 'rgba(52, 152, 219, 0.15)', icon: Eye, label: '目击' },
  miss: { color: '#e67e22', bg: 'rgba(230, 126, 34, 0.15)', icon: X, label: '未命中' },
  discovery: { color: '#9b59b6', bg: 'rgba(155, 89, 182, 0.15)', icon: Star, label: '发现' },
  achievement: { color: '#f1c40f', bg: 'rgba(241, 196, 15, 0.15)', icon: Trophy, label: '成就' },
};

const getMapName = (type: string) => MAP_CONFIGS.find((m) => m.type === type)?.name || type;
const getPreyName = (type: string) => PREY_CONFIGS.find((p) => p.type === type)?.name || type;

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const stats = computed(() => {
  const result = { kill: 0, sighting: 0, miss: 0, discovery: 0, achievement: 0 };
  entries.value.forEach((e) => {
    result[e.type]++;
  });
  return result;
});
</script>

<template>
  <div class="journal-view">
    <div class="journal-header">
      <button class="back-btn" @click="emit('back')">
        <ArrowLeft :size="20" />
        <span>返回</span>
      </button>
      <h1 class="title">
        <BookOpen :size="28" />
        狩猎日记
      </h1>
    </div>

    <div class="journal-stats">
      <div class="stat-item" v-for="(config, type) in typeConfig" :key="type">
        <component :is="config.icon" :size="18" :color="config.color" />
        <span class="stat-label">{{ config.label }}</span>
        <span class="stat-value">{{ stats[type] }}</span>
      </div>
    </div>

    <div class="journal-content">
      <div v-if="entries.length === 0" class="empty-journal">
        <BookOpen :size="48" color="#555" />
        <p>狩猎日记是空的</p>
        <p class="hint">开始你的狩猎之旅，记录精彩瞬间吧！</p>
      </div>
      <div v-else class="entry-list">
        <div
          v-for="entry in entries"
          :key="entry.id"
          class="journal-entry"
          :style="{
            borderLeftColor: typeConfig[entry.type].color,
            backgroundColor: typeConfig[entry.type].bg,
          }"
        >
          <div class="entry-icon" :style="{ backgroundColor: typeConfig[entry.type].color }">
            <component :is="typeConfig[entry.type].icon" :size="18" color="white" />
          </div>
          <div class="entry-content">
            <div class="entry-header">
              <span class="entry-type" :style="{ color: typeConfig[entry.type].color }">
                {{ typeConfig[entry.type].label }}
              </span>
              <span class="entry-time">
                <Calendar :size="12" />
                {{ formatTime(entry.timestamp) }}
              </span>
            </div>
            <h3 class="entry-title">{{ entry.title }}</h3>
            <p class="entry-description">{{ entry.description }}</p>
            <div v-if="entry.details && Object.keys(entry.details).length > 0" class="entry-details">
              <div v-if="entry.details.preyType" class="detail">
                <Target :size="12" />
                <span>{{ getPreyName(entry.details.preyType as string) }}</span>
              </div>
              <div v-if="entry.details.distance" class="detail">
                <MapPin :size="12" />
                <span>{{ (entry.details.distance as number).toFixed(1) }}m</span>
              </div>
              <div v-if="entry.details.score" class="detail">
                <Trophy :size="12" />
                <span>{{ entry.details.score }}分</span>
              </div>
              <div v-if="entry.details.map" class="detail">
                <MapPin :size="12" />
                <span>{{ getMapName(entry.details.map as string) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.journal-view {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #1a1a2e 0%, #0f0f1a 100%);
  overflow-y: auto;
  padding: 24px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
}

.journal-header {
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
  font-size: 28px;
  color: #d4a574;
  letter-spacing: 2px;
}

.journal-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  border: 1px solid rgba(212, 165, 116, 0.2);
}

.stat-label {
  font-size: 12px;
  color: #aaa;
}

.stat-value {
  font-size: 18px;
  font-weight: 700;
  color: #f5f0e6;
  margin-left: auto;
}

.journal-content {
  max-width: 800px;
  margin: 0 auto;
}

.empty-journal {
  padding: 64px;
  text-align: center;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  border: 1px solid rgba(212, 165, 116, 0.2);
}

.empty-journal p {
  margin: 12px 0 4px 0;
  font-size: 18px;
  color: #aaa;
}

.empty-journal .hint {
  font-size: 13px;
  color: #666;
}

.entry-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.journal-entry {
  display: flex;
  gap: 16px;
  padding: 16px;
  border-radius: 10px;
  border-left: 4px solid;
  transition: transform 0.2s;
}

.journal-entry:hover {
  transform: translateX(4px);
}

.entry-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.entry-content {
  flex: 1;
  min-width: 0;
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.entry-type {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
}

.entry-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #888;
}

.entry-title {
  margin: 0 0 6px 0;
  font-size: 16px;
  color: #f5f0e6;
}

.entry-description {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #aaa;
  line-height: 1.5;
}

.entry-details {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.detail {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #d4a574;
}
</style>
