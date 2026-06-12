<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import StartScreen from '@/components/StartScreen.vue';
import EndScreen from '@/components/EndScreen.vue';
import GameHUD from '@/components/GameHUD.vue';
import TrophyRoom from '@/components/TrophyRoom.vue';
import MapSelect from '@/components/MapSelect.vue';
import EquipmentPanel from '@/components/EquipmentPanel.vue';
import JournalView from '@/components/JournalView.vue';
import TournamentView from '@/components/TournamentView.vue';
import { SceneManager } from '@/game/SceneManager';
import { useGameStore } from '@/composables/useGameStore';
import { useInput } from '@/composables/useInput';
import { GAME_CONFIG, WEAPON_CONFIGS, CAMO_CONFIGS } from '@/config/gameConfig';
import type { HitPart, WeaponType, CamoType } from '@/types/game';
import type { Prey } from '@/game/Prey';

const gameStore = useGameStore();
const input = useInput();

const containerRef = ref<HTMLDivElement | null>(null);
let sceneManager: SceneManager | null = null;
let lastTime = 0;
let gameLoopId: number | null = null;
let windTimerId: number | null = null;
let mouseDownTime = 0;
const showEquipmentPanel = ref(false);

const windRef = { current: gameStore.wind };
const sneakRef = { current: gameStore.isSneaking };

const weaponList = computed<WeaponType[]>(() =>
  WEAPON_CONFIGS.map((w) => w.type)
);
const camoList = computed<CamoType[]>(() =>
  CAMO_CONFIGS.map((c) => c.type)
);

watch(
  () => gameStore.wind,
  (newWind) => {
    windRef.current = newWind;
  },
  { deep: true }
);

watch(
  () => gameStore.isSneaking,
  (newSneak) => {
    sneakRef.current = newSneak;
  }
);

watch(
  () => gameStore.equipment.binocularsActive,
  (active) => {
    sceneManager?.toggleBinoculars();
  }
);

function initScene() {
  if (!containerRef.value) return;

  sceneManager = new SceneManager(
    containerRef.value,
    {
      onPreyHit: (prey: Prey, hitPart: HitPart, distance: number) => {
        console.log('猎物受伤:', prey.name, hitPart, distance);
      },
      onPreyKilled: (prey: Prey, hitPart: HitPart, distance: number) => {
        gameStore.registerKill(prey.type, hitPart, distance);
      },
      onTargetSpotted: (distance: number | null) => {
        gameStore.setTargetDistance(distance);
        if (sceneManager && distance !== null && gameStore.isCharging) {
          sceneManager.showAimGuide(distance);
        } else if (sceneManager) {
          sceneManager.removeAimGuide();
        }
      },
    },
    windRef,
    sneakRef,
    gameStore.currentMap,
    gameStore.currentSeason
  );

  sceneManager.getCanvas().addEventListener('click', () => {
    if (gameStore.phase === 'playing' && !input.isPointerLocked.value) {
      input.requestPointerLock(sceneManager!.getCanvas());
    }
  });
}

function syncEquipment() {
  if (!sceneManager) return;
  sceneManager.switchWeapon(gameStore.equipment.currentWeapon);
  sceneManager.switchCamo(gameStore.equipment.currentCamo);
}

function startGame() {
  if (sceneManager) {
    sceneManager.setMap(gameStore.currentMap);
    sceneManager.setSeason(gameStore.currentSeason);
  }
  syncEquipment();
  gameStore.startGame();
  sceneManager?.reset();
  sceneManager?.start();
  lastTime = performance.now();
  startGameLoop();
  startWindTimer();

  setTimeout(() => {
    if (sceneManager) {
      input.requestPointerLock(sceneManager.getCanvas());
    }
  }, 100);
}

function restartGame() {
  stopGameLoop();
  stopWindTimer();
  startGame();
}

function returnToMenu() {
  stopGameLoop();
  stopWindTimer();
  sceneManager?.stop();
  sceneManager?.reset();
  gameStore.resetToMenu();
  input.exitPointerLock();
  showEquipmentPanel.value = false;
}

function handleKeyDown(e: KeyboardEvent) {
  if (gameStore.phase !== 'playing') return;

  if (e.code === 'Digit1') {
    const weapon = weaponList.value[0];
    if (weapon && gameStore.switchWeapon(weapon)) {
      sceneManager?.switchWeapon(weapon);
    }
  } else if (e.code === 'Digit2') {
    const weapon = weaponList.value[1];
    if (weapon && gameStore.switchWeapon(weapon)) {
      sceneManager?.switchWeapon(weapon);
    }
  } else if (e.code === 'Digit3') {
    const weapon = weaponList.value[2];
    if (weapon && gameStore.switchWeapon(weapon)) {
      sceneManager?.switchWeapon(weapon);
    }
  } else if (e.code === 'Digit4') {
    const weapon = weaponList.value[3];
    if (weapon && gameStore.switchWeapon(weapon)) {
      sceneManager?.switchWeapon(weapon);
    }
  } else if (e.code === 'Digit5') {
    const camo = camoList.value[0];
    if (camo && gameStore.switchCamo(camo)) {
      sceneManager?.switchCamo(camo);
    }
  } else if (e.code === 'Digit6') {
    const camo = camoList.value[1];
    if (camo && gameStore.switchCamo(camo)) {
      sceneManager?.switchCamo(camo);
    }
  } else if (e.code === 'Digit7') {
    const camo = camoList.value[2];
    if (camo && gameStore.switchCamo(camo)) {
      sceneManager?.switchCamo(camo);
    }
  } else if (e.code === 'Digit8') {
    const camo = camoList.value[3];
    if (camo && gameStore.switchCamo(camo)) {
      sceneManager?.switchCamo(camo);
    }
  } else if (e.code === 'KeyB') {
    gameStore.toggleBinoculars();
  } else if (e.code === 'KeyF') {
    const baits = gameStore.equipment.equippedBaits;
    if (baits.length > 0) {
      const bait = baits[0];
      if (bait && bait !== 'none') {
        sceneManager?.placeBait(bait);
      }
    }
  } else if (e.code === 'KeyV') {
    showEquipmentPanel.value = !showEquipmentPanel.value;
  } else if (e.code === 'Escape') {
    if (showEquipmentPanel.value) {
      showEquipmentPanel.value = false;
    }
  }
}

function startGameLoop() {
  function loop() {
    if (gameStore.phase !== 'playing') return;

    const now = performance.now();
    const deltaTime = Math.min((now - lastTime) / 1000, 0.1);
    const deltaMs = now - lastTime;
    lastTime = now;

    gameStore.tickTime(deltaTime);

    if (gameStore.phase !== 'playing') {
      if (gameStore.phase === 'ended') {
        sceneManager?.stop();
        input.exitPointerLock();
      }
      return;
    }

    const keys = {
      forward: input.isKeyPressed('KeyW'),
      backward: input.isKeyPressed('KeyS'),
      left: input.isKeyPressed('KeyA'),
      right: input.isKeyPressed('KeyD'),
      run: input.isKeyPressed('ShiftLeft') || input.isKeyPressed('ShiftRight'),
      sneak: input.isKeyPressed('ControlLeft') || input.isKeyPressed('ControlRight'),
    };

    gameStore.setSneaking(keys.sneak);

    if (sceneManager) {
      const playerController = sceneManager.getPlayerController();
      const mouseMovement = input.consumeMouseMovement();
      playerController.updateRotation(mouseMovement.x, mouseMovement.y);
      playerController.update(deltaTime, keys);
    }

    if (input.isMouseButtonPressed(0) && !gameStore.isCharging) {
      gameStore.startCharging();
      mouseDownTime = now;
      if (sceneManager && gameStore.targetDistance !== null) {
        sceneManager.showAimGuide(gameStore.targetDistance);
      }
    }

    if (gameStore.isCharging) {
      gameStore.updateCharge(deltaMs);
      sceneManager?.updateBowString(gameStore.chargeLevel);
    }

    if (!input.isMouseButtonPressed(0) && gameStore.isCharging) {
      const chargeLevel = gameStore.releaseCharge();
      sceneManager?.removeAimGuide();
      if (chargeLevel > 0.1) {
        sceneManager?.fireArrow(chargeLevel);
      }
      sceneManager?.updateBowString(0);
    }

    gameLoopId = requestAnimationFrame(loop);
  }

  gameLoopId = requestAnimationFrame(loop);
}

function stopGameLoop() {
  if (gameLoopId !== null) {
    cancelAnimationFrame(gameLoopId);
    gameLoopId = null;
  }
}

function startWindTimer() {
  windTimerId = window.setInterval(() => {
    if (gameStore.phase === 'playing') {
      gameStore.randomizeWind();
    }
  }, GAME_CONFIG.WIND_CHANGE_INTERVAL);
}

function stopWindTimer() {
  if (windTimerId !== null) {
    clearInterval(windTimerId);
    windTimerId = null;
  }
}

onMounted(() => {
  initScene();
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  stopGameLoop();
  stopWindTimer();
  window.removeEventListener('keydown', handleKeyDown);
  sceneManager?.dispose();
});
</script>

<template>
  <div class="game-container">
    <div ref="containerRef" class="canvas-container"></div>

    <StartScreen v-if="gameStore.phase === 'menu'" @start="startGame" />

    <MapSelect
      v-if="gameStore.phase === 'mapSelect'"
      @back="gameStore.resetToMenu()"
      @start="startGame"
    />

    <TrophyRoom
      v-if="gameStore.phase === 'trophy'"
      @back="gameStore.resetToMenu()"
    />

    <JournalView
      v-if="gameStore.phase === 'journal'"
      @back="gameStore.resetToMenu()"
    />

    <TournamentView
      v-if="gameStore.phase === 'tournament'"
      @back="gameStore.resetToMenu()"
    />

    <template v-if="gameStore.phase === 'playing'">
      <GameHUD />
      <EquipmentPanel v-if="showEquipmentPanel" />
    </template>

    <EndScreen
      v-if="gameStore.phase === 'ended'"
      @restart="restartGame"
      @menu="returnToMenu"
    />

    <div v-if="gameStore.phase === 'playing' && !input.isPointerLocked" class="pointer-lock-hint">
      点击屏幕锁定鼠标开始游戏
    </div>
  </div>
</template>

<style scoped>
.game-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #1a2e1a;
}

.canvas-container {
  position: absolute;
  inset: 0;
}

.pointer-lock-hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 16px 32px;
  background: rgba(0, 0, 0, 0.8);
  border: 1px solid #d4601e;
  border-radius: 8px;
  color: #f5f0e6;
  font-family: 'Cinzel', serif;
  font-size: 18px;
  letter-spacing: 2px;
  pointer-events: none;
  animation: pulseHint 1.5s ease-in-out infinite;
  z-index: 200;
}

@keyframes pulseHint {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}
</style>
