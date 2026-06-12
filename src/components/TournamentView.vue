<script setup lang="ts">
import { ref, computed } from 'vue';
import { Trophy, ArrowLeft, Medal, Clock, Users, Target, Star, Calendar, Zap } from 'lucide-vue-next';
import { useGameStore } from '@/composables/useGameStore';

const emit = defineEmits<{
  (e: 'back'): void;
}>();

const gameStore = useGameStore();

const activeTab = ref<'active' | 'ended' | 'rankings'>('active');

const mockTournaments = [
  {
    id: 't1',
    name: '秋季森林狩猎赛',
    description: '在森林地图中猎杀最多鹿群获得胜利',
    map: 'forest' as const,
    preyType: 'deer' as const,
    startTime: Date.now() - 1000 * 60 * 30,
    duration: 3600,
    entryFee: 100,
    prize: 1000,
    participants: 12,
    status: 'active' as const,
    conditions: ['击杀数量', '最高质量'],
  },
  {
    id: 't2',
    name: '山地精英挑战赛',
    description: '远距离射击挑战，考验你的精准度',
    map: 'mountain' as const,
    preyType: 'moose' as const,
    startTime: Date.now() + 1000 * 60 * 60 * 2,
    duration: 7200,
    entryFee: 200,
    prize: 3000,
    participants: 8,
    status: 'upcoming' as const,
    conditions: ['最远击杀', '爆头数'],
  },
  {
    id: 't3',
    name: '湿地猎鸭大赛',
    description: '经典湿地猎鸭，考验快速射击',
    map: 'wetland' as const,
    preyType: 'duck' as const,
    startTime: Date.now() - 1000 * 60 * 60 * 5,
    duration: 3600,
    entryFee: 50,
    prize: 500,
    participants: 24,
    status: 'ended' as const,
    conditions: ['击杀数量'],
    results: [
      { rank: 1, player: '猎人之王', kills: 18, score: 2450 },
      { rank: 2, player: '神射手', kills: 15, score: 2100 },
      { rank: 3, player: '自然之友', kills: 12, score: 1680 },
    ],
  },
];

const active = computed(() => mockTournaments.filter((t) => t.status === 'active' || t.status === 'upcoming'));
const ended = computed(() => mockTournaments.filter((t) => t.status === 'ended'));

const getMapName = (type: string) => {
  const map: Record<string, string> = {
    forest: '密林深处',
    grassland: '辽阔草原',
    wetland: '芦苇湿地',
    mountain: '雪山之巅',
  };
  return map[type] || type;
};

const getPreyName = (type: string) => {
  const map: Record<string, string> = {
    rabbit: '野兔',
    fox: '狐狸',
    turkey: '野火鸡',
    deer: '梅花鹿',
    boar: '野猪',
    duck: '野鸭',
    moose: '驼鹿',
    wolf: '狼',
    bear: '黑熊',
  };
  return map[type] || type;
};

const formatTime = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}h ${m}m ${s}s`;
};

const getTimeRemaining = (tournament: typeof mockTournaments[0]) => {
  const end = tournament.startTime + tournament.duration * 1000;
  return Math.max(0, end - Date.now());
};

const getTimeUntilStart = (tournament: typeof mockTournaments[0]) => {
  return Math.max(0, tournament.startTime - Date.now());
};

const joinTournament = (t: typeof mockTournaments[0]) => {
  if (gameStore.stats.credits >= t.entryFee) {
    gameStore.spendCredits(t.entryFee);
    gameStore.addJournalEntry('achievement', '参加比赛', `报名参加了「${t.name}」比赛`);
  }
};

const getRankColor = (rank: number) => {
  if (rank === 1) return '#ffd700';
  if (rank === 2) return '#c0c0c0';
  if (rank === 3) return '#cd7f32';
  return '#888';
};
</script>

<template>
  <div class="tournament-view">
    <div class="tournament-header">
      <button class="back-btn" @click="emit('back')">
        <ArrowLeft :size="20" />
        <span>返回</span>
      </button>
      <h1 class="title">
        <Trophy :size="28" />
        狩猎比赛
      </h1>
      <div class="credits-display">
        <Star :size="16" color="#ffd700" />
        <span>{{ gameStore.stats.credits.toLocaleString() }}</span>
      </div>
    </div>

    <div class="tabs">
      <button class="tab" :class="{ active: activeTab === 'active' }" @click="activeTab = 'active'">
        <Zap :size="16" />
        进行中 / 即将开始
      </button>
      <button class="tab" :class="{ active: activeTab === 'ended' }" @click="activeTab = 'ended'">
        <Clock :size="16" />
        已结束
      </button>
      <button class="tab" :class="{ active: activeTab === 'rankings' }" @click="activeTab = 'rankings'">
        <Medal :size="16" />
        排行榜
      </button>
    </div>

    <div class="tournament-content">
      <div v-if="activeTab === 'active'" class="tournament-list">
        <div v-if="active.length === 0" class="empty">
          <p>暂无进行中的比赛</p>
        </div>
        <div v-for="t in active" :key="t.id" class="tournament-card active">
          <div class="card-header">
            <h3 class="tournament-name">{{ t.name }}</h3>
            <span v-if="t.status === 'active'" class="badge active">进行中</span>
            <span v-else class="badge upcoming">即将开始</span>
          </div>
          <p class="tournament-desc">{{ t.description }}</p>
          <div class="tournament-info">
            <div class="info-item">
              <Target :size="14" />
              <span>{{ getMapName(t.map) }} - {{ getPreyName(t.preyType) }}</span>
            </div>
            <div class="info-item">
              <Users :size="14" />
              <span>{{ t.participants }} 名参赛者</span>
            </div>
          </div>
          <div class="tournament-conditions">
            <span class="label">评判条件:</span>
            <span v-for="c in t.conditions" :key="c" class="condition-tag">{{ c }}</span>
          </div>
          <div v-if="t.status === 'active'" class="time-remaining">
            <Clock :size="14" />
            <span>剩余时间: {{ formatTime(getTimeRemaining(t)) }}</span>
          </div>
          <div v-else class="time-remaining upcoming">
            <Calendar :size="14" />
            <span>开始时间: {{ formatTime(getTimeUntilStart(t)) }} 后</span>
          </div>
          <div class="card-footer">
            <div class="prize-info">
              <span class="entry-fee">报名费: {{ t.entryFee }}</span>
              <span class="prize">奖励: {{ t.prize }}</span>
            </div>
            <button
              class="join-btn"
              :disabled="gameStore.stats.credits < t.entryFee"
              @click="joinTournament(t)"
            >
              参加比赛
            </button>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'ended'" class="tournament-list">
        <div v-if="ended.length === 0" class="empty">
          <p>暂无已结束的比赛</p>
        </div>
        <div v-for="t in ended" :key="t.id" class="tournament-card ended">
          <div class="card-header">
            <h3 class="tournament-name">{{ t.name }}</h3>
            <span class="badge ended">已结束</span>
          </div>
          <p class="tournament-desc">{{ t.description }}</p>
          <div v-if="t.results" class="results">
            <h4 class="results-title">
              <Medal :size="16" />
              比赛结果
            </h4>
            <div class="results-list">
              <div v-for="r in t.results" :key="r.rank" class="result-row">
                <span class="rank" :style="{ color: getRankColor(r.rank) }">#{{ r.rank }}</span>
                <span class="player">{{ r.player }}</span>
                <span class="kills">{{ r.kills }} 击杀</span>
                <span class="score">{{ r.score }} 分</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'rankings'" class="rankings">
        <h3 class="rankings-title">
          <Trophy :size="20" />
          猎人排行榜
        </h3>
        <div class="rankings-list">
          <div
            v-for="(r, idx) in [
              { rank: 1, player: '猎人之王', level: 45, score: 128500, kills: 1240 },
              { rank: 2, player: '神射手', level: 42, score: 105300, kills: 980 },
              { rank: 3, player: '自然之友', level: 38, score: 89200, kills: 850 },
              { rank: 4, player: '暗夜猎手', level: 35, score: 75600, kills: 720 },
              { rank: 5, player: '荒野行者', level: 32, score: 62400, kills: 590 },
              { rank: 6, player: '你', level: gameStore.stats.level, score: gameStore.stats.totalKills * 50, kills: gameStore.stats.totalKills, isPlayer: true },
            ]"
            :key="idx"
            class="ranking-row"
            :class="{ 'is-player': r.isPlayer }"
          >
            <span class="rank" :style="{ color: getRankColor(r.rank) }">
              <Medal v-if="r.rank <= 3" :size="18" />
              <span v-else>#{{ r.rank }}</span>
            </span>
            <span class="player-name">{{ r.player }}</span>
            <span class="player-level">Lv.{{ r.level }}</span>
            <span class="player-kills">{{ r.kills }} 击杀</span>
            <span class="player-score">{{ r.score.toLocaleString() }} 分</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tournament-view {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #2e1a1a 0%, #1f0f0f 100%);
  overflow-y: auto;
  padding: 24px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
}

.tournament-header {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 20px;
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

.credits-display {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffd700;
  font-weight: 700;
  font-size: 16px;
}

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 24px;
  background: rgba(0, 0, 0, 0.3);
  padding: 4px;
  border-radius: 8px;
  max-width: 600px;
}

.tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: #888;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.tab:hover {
  color: #d4a574;
}

.tab.active {
  background: rgba(212, 96, 30, 0.3);
  color: #d4601e;
}

.tournament-content {
  max-width: 900px;
  margin: 0 auto;
}

.empty {
  padding: 48px;
  text-align: center;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  color: #888;
}

.tournament-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tournament-card {
  padding: 20px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(212, 165, 116, 0.2);
  border-radius: 12px;
}

.tournament-card.active {
  border-color: rgba(80, 200, 120, 0.4);
}

.tournament-card.ended {
  opacity: 0.85;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.tournament-name {
  margin: 0;
  font-size: 20px;
  color: #f5f0e6;
}

.badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
}

.badge.active {
  background: rgba(80, 200, 120, 0.2);
  color: #50c878;
}

.badge.upcoming {
  background: rgba(52, 152, 219, 0.2);
  color: #3498db;
}

.badge.ended {
  background: rgba(128, 128, 128, 0.2);
  color: #888;
}

.tournament-desc {
  margin: 0 0 14px 0;
  font-size: 13px;
  color: #aaa;
  line-height: 1.5;
}

.tournament-info {
  display: flex;
  gap: 24px;
  margin-bottom: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #d4a574;
}

.tournament-conditions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.tournament-conditions .label {
  font-size: 12px;
  color: #888;
}

.condition-tag {
  padding: 3px 10px;
  background: rgba(212, 165, 116, 0.15);
  border-radius: 10px;
  font-size: 11px;
  color: #d4a574;
}

.time-remaining {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: rgba(80, 200, 120, 0.1);
  border-radius: 8px;
  font-size: 13px;
  color: #50c878;
  margin-bottom: 14px;
}

.time-remaining.upcoming {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 14px;
  border-top: 1px solid rgba(212, 165, 116, 0.15);
}

.prize-info {
  display: flex;
  gap: 20px;
  font-size: 13px;
}

.entry-fee {
  color: #aaa;
}

.prize {
  color: #ffd700;
  font-weight: 700;
}

.join-btn {
  padding: 10px 28px;
  background: linear-gradient(180deg, #d4601e 0%, #a04818 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-family: inherit;
  font-size: 14px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.3s;
}

.join-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(212, 96, 30, 0.4);
}

.join-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.results {
  margin-top: 16px;
  padding: 14px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
}

.results-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #d4a574;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.result-row {
  display: grid;
  grid-template-columns: 60px 1fr 80px 100px;
  align-items: center;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 6px;
}

.result-row .rank {
  font-size: 18px;
  font-weight: 700;
}

.result-row .player {
  font-size: 14px;
}

.result-row .kills {
  font-size: 13px;
  color: #aaa;
}

.result-row .score {
  font-size: 14px;
  color: #ffd700;
  font-weight: 700;
}

.rankings {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  padding: 20px;
}

.rankings-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px 0;
  font-size: 18px;
  color: #d4a574;
}

.rankings-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ranking-row {
  display: grid;
  grid-template-columns: 80px 1fr 80px 100px 120px;
  align-items: center;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;
  transition: background 0.2s;
}

.ranking-row:hover {
  background: rgba(255, 255, 255, 0.05);
}

.ranking-row.is-player {
  background: rgba(212, 96, 30, 0.1);
  border: 1px solid rgba(212, 96, 30, 0.3);
}

.ranking-row .rank {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 18px;
  font-weight: 700;
}

.player-name {
  font-size: 15px;
}

.player-level, .player-kills {
  font-size: 13px;
  color: #aaa;
}

.player-score {
  font-size: 15px;
  color: #ffd700;
  font-weight: 700;
}
</style>
