import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  GamePhase,
  PreyKill,
  Wind,
  HitPart,
  PreyType,
  MapType,
  HuntingSeason,
  WeaponType,
  CamoType,
  BaitType,
  TrophyItem,
  HuntingJournalEntry,
  HuntingLicense,
  PlayerEquipment,
  PlayerStats,
  Tournament,
  TournamentParticipant,
} from '@/types/game';
import {
  GAME_CONFIG,
  PREY_CONFIGS,
  HIT_PART_MULTIPLIERS,
  TROPHY_QUALITY_THRESHOLDS,
  WEAPON_CONFIGS,
  CAMO_CONFIGS,
  MAP_CONFIGS,
  SEASON_CONFIGS,
} from '@/config/gameConfig';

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
  const tracksFound = ref(0);

  const currentMap = ref<MapType>('forest');
  const currentSeason = ref<HuntingSeason>('autumn');

  const equipment = ref<PlayerEquipment>({
    currentWeapon: 'bow_recurve',
    currentCamo: 'none',
    equippedBaits: ['corn', 'deer_call'],
    hasBinoculars: true,
    hasGameCall: true,
    hasScentMask: false,
  });

  const stats = ref<PlayerStats>({
    totalKills: 0,
    totalScore: 0,
    totalShots: 0,
    totalHits: 0,
    headshots: 0,
    heartShots: 0,
    longestKill: 0,
    level: 1,
    experience: 0,
    credits: 500,
    ownedWeapons: ['bow_recurve'],
    ownedCamos: ['none'],
    ownedBaits: ['none', 'corn', 'apple', 'salt', 'deer_call', 'duck_call'],
    trophies: [],
    journal: [],
    licenses: [
      {
        id: 'license_default',
        name: '基础狩猎许可',
        season: 'autumn',
        map: 'forest',
        allowedPrey: ['rabbit', 'fox', 'deer', 'boar', 'turkey'],
        bagLimit: { rabbit: 5, deer: 2, boar: 1 },
        price: 0,
        duration: 999999,
        isActive: true,
      },
    ],
  });

  const activeTournament = ref<Tournament | null>(null);
  const tournamentParticipants = ref<TournamentParticipant[]>([]);

  const isBinocularsActive = ref(false);
  const selectedBait = ref<BaitType>('none');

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

  const currentWeaponConfig = computed(() =>
    WEAPON_CONFIGS.find((w) => w.type === equipment.value.currentWeapon)
  );

  const currentCamoConfig = computed(() =>
    CAMO_CONFIGS.find((c) => c.type === equipment.value.currentCamo)
  );

  const currentMapConfig = computed(() =>
    MAP_CONFIGS.find((m) => m.type === currentMap.value)
  );

  const currentSeasonConfig = computed(() =>
    SEASON_CONFIGS.find((s) => s.type === currentSeason.value)
  );

  const totalSessionKills = computed(() => kills.value.length);

  const sessionScore = computed(() =>
    kills.value.reduce((sum, k) => sum + k.score, 0)
  );

  function startGame() {
    phase.value = 'playing';
    score.value = 0;
    timeRemaining.value = GAME_CONFIG.GAME_DURATION;
    kills.value = [];
    isSneaking.value = false;
    isCharging.value = false;
    chargeLevel.value = 0;
    tracksFound.value = 0;
    randomizeWind();
    addJournalEntry({
      type: 'achievement',
      title: '开始狩猎',
      description: `进入${currentMapConfig.value?.name || '森林'}，${currentSeasonConfig.value?.name || '秋季'}狩猎开始！`,
    });
  }

  function endGame() {
    phase.value = 'ended';
    stats.value.totalScore += score.value;
    addExperience(sessionScore.value / 10);

    if (kills.value.length > 0) {
      addJournalEntry({
        type: 'achievement',
        title: '狩猎结束',
        description: `本次狩猎获得 ${score.value} 分，击杀 ${kills.value.length} 只猎物。`,
      });
    }
  }

  function resetToMenu() {
    phase.value = 'menu';
  }

  function goToTrophy() {
    phase.value = 'trophy';
  }

  function goToMapSelect() {
    phase.value = 'mapSelect';
  }

  function goToJournal() {
    phase.value = 'journal';
  }

  function goToTournament() {
    phase.value = 'tournament';
  }

  function goToEquipment() {
    phase.value = 'equipment';
  }

  function tickTime(delta: number) {
    if (phase.value !== 'playing') return;
    timeRemaining.value = Math.max(0, timeRemaining.value - delta);
    if (timeRemaining.value <= 0) {
      endGame();
    }
  }

  function randomizeWind() {
    const seasonConfig = currentSeasonConfig.value;
    const modifier = seasonConfig?.windModifier || 1;
    wind.value = {
      speed: Math.random() * GAME_CONFIG.MAX_WIND_SPEED * modifier,
      direction: Math.random() * 360,
    };
  }

  function setSneaking(value: boolean) {
    isSneaking.value = value;
  }

  function startCharging() {
    isCharging.value = true;
    chargeLevel.value = 0;
    stats.value.totalShots++;
  }

  function updateCharge(deltaMs: number) {
    if (!isCharging.value) return;
    const weaponConfig = currentWeaponConfig.value;
    const drawTime = weaponConfig?.drawTime || GAME_CONFIG.CHARGE_TIME;
    chargeLevel.value = Math.min(1, chargeLevel.value + deltaMs / drawTime);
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

  function setTracksFound(count: number) {
    tracksFound.value = count;
    if (count > 0) {
      addJournalEntry({
        type: 'discovery',
        title: '发现痕迹',
        description: `在附近发现了 ${count} 处动物痕迹。`,
      });
    }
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

    let trophyQuality: TrophyItem['quality'] = 'bronze';
    const qualityScore = killScore / (config.baseScore * config.level * 3);
    if (qualityScore >= TROPHY_QUALITY_THRESHOLDS.diamond) trophyQuality = 'diamond';
    else if (qualityScore >= TROPHY_QUALITY_THRESHOLDS.gold) trophyQuality = 'gold';
    else if (qualityScore >= TROPHY_QUALITY_THRESHOLDS.silver) trophyQuality = 'silver';

    let antlerScore: number | undefined;
    if (config.hasAntlers) {
      antlerScore = Math.round(
        (killScore / config.baseScore) * GAME_CONFIG.ANTLER_SCORE_FACTOR
      );
    }

    const kill: PreyKill = {
      id: Math.random().toString(36).substr(2, 9),
      type: preyType,
      name: config.name,
      level: config.level,
      hitPart,
      distance,
      score: killScore,
      timestamp: Date.now(),
      map: currentMap.value,
      season: currentSeason.value,
      trophyQuality,
      antlerScore,
    };

    kills.value.push(kill);
    score.value += killScore;
    stats.value.totalKills++;
    stats.value.totalHits++;
    if (hitPart === 'head') stats.value.headshots++;
    if (hitPart === 'heart') stats.value.heartShots++;
    if (distance > stats.value.longestKill) stats.value.longestKill = distance;

    addTrophy(kill);
    addJournalEntry({
      type: 'kill',
      preyType,
      title: `击杀 ${config.name}`,
      description: `使用${currentWeaponConfig.value?.name || '弓箭'}，${hitPart === 'head' ? '爆头' : hitPart === 'heart' ? '心脏射击' : '命中'}，距离 ${distance.toFixed(1)} 米，获得 ${killScore} 分。`,
      score: killScore,
      wind: { ...wind.value },
    });

    addExperience(killScore / 5);
    addCredits(Math.round(killScore * 0.3));

    hitFlash.value = true;
    setTimeout(() => {
      hitFlash.value = false;
    }, 300);

    return killScore;
  }

  function registerMiss() {
    addJournalEntry({
      type: 'miss',
      title: '射失',
      description: '一箭射空，猎物逃走了。',
    });
  }

  function addTrophy(kill: PreyKill) {
    const trophy: TrophyItem = {
      id: Math.random().toString(36).substr(2, 9),
      killId: kill.id,
      preyType: kill.type,
      preyName: kill.name,
      quality: kill.trophyQuality,
      score: kill.score,
      antlerScore: kill.antlerScore,
      killDate: kill.timestamp,
      map: kill.map,
      season: kill.season,
      hitPart: kill.hitPart,
      distance: kill.distance,
      isMounted: false,
    };
    stats.value.trophies.push(trophy);
  }

  function mountTrophy(trophyId: string, shelf: number, slot: number) {
    const trophy = stats.value.trophies.find((t) => t.id === trophyId);
    if (trophy) {
      trophy.isMounted = true;
      trophy.mountPosition = { shelf, slot };
    }
  }

  function unmountTrophy(trophyId: string) {
    const trophy = stats.value.trophies.find((t) => t.id === trophyId);
    if (trophy) {
      trophy.isMounted = false;
      trophy.mountPosition = undefined;
    }
  }

  function addJournalEntry(
    entry: Partial<HuntingJournalEntry> & {
      type: HuntingJournalEntry['type'];
      title: string;
      description: string;
    }
  ) {
    const fullEntry: HuntingJournalEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      type: entry.type,
      map: currentMap.value,
      season: currentSeason.value,
      title: entry.title,
      description: entry.description,
      preyType: entry.preyType,
      score: entry.score,
      weather: entry.weather,
      wind: entry.wind,
      screenshot: entry.screenshot,
    };
    stats.value.journal.unshift(fullEntry);
    if (stats.value.journal.length > 100) {
      stats.value.journal = stats.value.journal.slice(0, 100);
    }
  }

  function addExperience(amount: number) {
    stats.value.experience += amount;
    while (stats.value.experience >= stats.value.level * 100) {
      stats.value.experience -= stats.value.level * 100;
      stats.value.level++;
      addCredits(stats.value.level * 100);
      addJournalEntry({
        type: 'achievement',
        title: `升级到 ${stats.value.level} 级`,
        description: '狩猎技能提升，解锁了新的装备！',
      });
    }
  }

  function addCredits(amount: number) {
    stats.value.credits += amount;
  }

  function spendCredits(amount: number): boolean {
    if (stats.value.credits >= amount) {
      stats.value.credits -= amount;
      return true;
    }
    return false;
  }

  function buyWeapon(weaponType: WeaponType): boolean {
    const config = WEAPON_CONFIGS.find((w) => w.type === weaponType);
    if (!config) return false;
    if (stats.value.ownedWeapons.includes(weaponType)) return false;
    if (stats.value.level < config.unlockLevel) return false;
    if (!spendCredits(config.price)) return false;
    stats.value.ownedWeapons.push(weaponType);
    return true;
  }

  function buyCamo(camoType: CamoType): boolean {
    const config = CAMO_CONFIGS.find((c) => c.type === camoType);
    if (!config) return false;
    if (stats.value.ownedCamos.includes(camoType)) return false;
    if (stats.value.level < config.unlockLevel) return false;
    if (!spendCredits(config.price)) return false;
    stats.value.ownedCamos.push(camoType);
    return true;
  }

  function switchWeapon(weaponType: WeaponType): boolean {
    if (!stats.value.ownedWeapons.includes(weaponType)) return false;
    equipment.value.currentWeapon = weaponType;
    return true;
  }

  function switchCamo(camoType: CamoType): boolean {
    if (!stats.value.ownedCamos.includes(camoType)) return false;
    equipment.value.currentCamo = camoType;
    return true;
  }

  function selectBait(baitType: BaitType) {
    if (stats.value.ownedBaits.includes(baitType)) {
      selectedBait.value = baitType;
    }
  }

  function equipBait(baitType: BaitType): boolean {
    if (!stats.value.ownedBaits.includes(baitType)) return false;
    if (equipment.value.equippedBaits.length >= 3) {
      equipment.value.equippedBaits.shift();
    }
    if (!equipment.value.equippedBaits.includes(baitType)) {
      equipment.value.equippedBaits.push(baitType);
    }
    return true;
  }

  function setMap(mapType: MapType) {
    currentMap.value = mapType;
  }

  function setSeason(season: HuntingSeason) {
    currentSeason.value = season;
  }

  function toggleBinoculars(): boolean {
    isBinocularsActive.value = !isBinocularsActive.value;
    return isBinocularsActive.value;
  }

  function hasActiveLicense(map: MapType, season: HuntingSeason): boolean {
    return stats.value.licenses.some(
      (l) => l.isActive && l.map === map && l.season === season
    );
  }

  function buyLicense(license: Omit<HuntingLicense, 'id' | 'isActive'>): boolean {
    if (!spendCredits(license.price)) return false;
    const newLicense: HuntingLicense = {
      ...license,
      id: Math.random().toString(36).substr(2, 9),
      isActive: true,
    };
    stats.value.licenses.push(newLicense);
    return true;
  }

  function joinTournament(tournament: Tournament) {
    activeTournament.value = tournament;
    tournamentParticipants.value = tournament.participants.map((p) => ({ ...p }));
    phase.value = 'playing';
    startGame();
  }

  function updateTournamentScore() {
    if (!activeTournament.value) return;
    const me = tournamentParticipants.value.find((p) => p.isCurrentPlayer);
    if (me) {
      me.score = score.value;
      me.kills = [...kills.value];
    }
    tournamentParticipants.value.sort((a, b) => b.score - a.score);
    tournamentParticipants.value.forEach((p, i) => {
      p.rank = i + 1;
    });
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
    tracksFound,
    currentMap,
    currentSeason,
    equipment,
    stats,
    activeTournament,
    tournamentParticipants,
    isBinocularsActive,
    selectedBait,
    formattedTime,
    windDirectionText,
    currentWeaponConfig,
    currentCamoConfig,
    currentMapConfig,
    currentSeasonConfig,
    totalSessionKills,
    sessionScore,
    startGame,
    endGame,
    resetToMenu,
    goToTrophy,
    goToMapSelect,
    goToJournal,
    goToTournament,
    goToEquipment,
    tickTime,
    randomizeWind,
    setSneaking,
    startCharging,
    updateCharge,
    releaseCharge,
    setTargetDistance,
    setTracksFound,
    registerKill,
    registerMiss,
    mountTrophy,
    unmountTrophy,
    addJournalEntry,
    addExperience,
    addCredits,
    spendCredits,
    buyWeapon,
    buyCamo,
    switchWeapon,
    switchCamo,
    selectBait,
    equipBait,
    setMap,
    setSeason,
    toggleBinoculars,
    hasActiveLicense,
    buyLicense,
    joinTournament,
    updateTournamentScore,
  };
});
