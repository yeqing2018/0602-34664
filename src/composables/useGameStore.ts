import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { GamePhase, PreyKill, Wind, HitPart, PreyType } from '@/types/game';
import { GAME_CONFIG, PREY_CONFIGS, HIT_PART_MULTIPLIERS } from '@/config/gameConfig';

export const useGameStore = defineStore('game', () => {
  const phase = ref<GamePhase>('menu');
  const score = ref(0);
  const timeRemaining = ref(GAME_CONFIG.GAME_DURATION);
  const kills = ref<PreyKill[]>([]);
  const wind = ref<Wind>({ speed: 2, direction: 45 });
  const isSneaking = ref(false);
  const isCharging = ref(false);
  const chargeLevel = ref(0);
  const targetDistance = ref<number | null>(null);
  const hitFlash = ref(false);

  const formattedTime = computed(() => {
    const totalSecs = Math.ceil(timeRemaining.value);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  });

  const windDirectionText = computed(() => {
    const dir = wind.value.direction;
    if (dir >= 337.5 || dir < 22.5) return '北';
    if (dir >= 22.5 && dir < 67.5) return '东北';
    if (dir >= 67.5 && dir < 112.5) return '东';
    if (dir >= 112.5 && dir < 157.5) return '东南';
    if (dir >= 157.5 && dir < 202.5) return '南';
    if (dir >= 202.5 && dir < 247.5) return '西南';
    if (dir >= 247.5 && dir < 292.5) return '西';
    return '西北';
  });

  function startGame() {
    phase.value = 'playing';
    score.value = 0;
    timeRemaining.value = GAME_CONFIG.GAME_DURATION;
    kills.value = [];
    isSneaking.value = false;
    isCharging.value = false;
    chargeLevel.value = 0;
    randomizeWind();
  }

  function endGame() {
    phase.value = 'ended';
  }

  function resetToMenu() {
    phase.value = 'menu';
  }

  function tickTime(delta: number) {
    if (phase.value !== 'playing') return;
    timeRemaining.value = Math.max(0, timeRemaining.value - delta);
    if (timeRemaining.value <= 0) {
      endGame();
    }
  }

  function randomizeWind() {
    wind.value = {
      speed: Math.random() * GAME_CONFIG.MAX_WIND_SPEED,
      direction: Math.random() * 360,
    };
  }

  function setSneaking(value: boolean) {
    isSneaking.value = value;
  }

  function startCharging() {
    isCharging.value = true;
    chargeLevel.value = 0;
  }

  function updateCharge(deltaMs: number) {
    if (!isCharging.value) return;
    chargeLevel.value = Math.min(1, chargeLevel.value + deltaMs / GAME_CONFIG.CHARGE_TIME);
  }

  function releaseCharge(): number {
    const level = chargeLevel.value;
    isCharging.value = false;
    chargeLevel.value = 0;
    return level;
  }

  function setTargetDistance(distance: number | null) {
    targetDistance.value = distance;
  }

  function registerKill(
    preyType: PreyType,
    hitPart: HitPart,
    distance: number
  ): number {
    const config = PREY_CONFIGS.find((p) => p.type === preyType);
    if (!config) return 0;

    const windFactor = 1 + wind.value.speed * 0.03;
    const difficultyMultiplier = config.level * windFactor;
    const partMultiplier = HIT_PART_MULTIPLIERS[hitPart];
    const distanceBonus = 1 + distance / 100;

    const killScore = Math.round(
      config.baseScore * difficultyMultiplier * partMultiplier * distanceBonus
    );

    const kill: PreyKill = {
      id: Math.random().toString(36).substr(2, 9),
      type: preyType,
      name: config.name,
      level: config.level,
      hitPart,
      distance,
      score: killScore,
    };

    kills.value.push(kill);
    score.value += killScore;

    hitFlash.value = true;
    setTimeout(() => {
      hitFlash.value = false;
    }, 300);

    return killScore;
  }

  return {
    phase,
    score,
    timeRemaining,
    kills,
    wind,
    isSneaking,
    isCharging,
    chargeLevel,
    targetDistance,
    hitFlash,
    formattedTime,
    windDirectionText,
    startGame,
    endGame,
    resetToMenu,
    tickTime,
    randomizeWind,
    setSneaking,
    startCharging,
    updateCharge,
    releaseCharge,
    setTargetDistance,
    registerKill,
  };
});
