## 1. 架构设计

```mermaid
graph TD
    subgraph "前端 (Vue 3 + TypeScript)"
        A["App.vue (主入口)"]
        B["游戏场景页 (GameScene.vue)"]
        C["开始界面 (StartScreen.vue)"]
        D["结束界面 (EndScreen.vue)"]
        E["HUD组件 (GameHUD.vue)"]
        F["风速指示器 (WindIndicator.vue)"]
        G["蓄力条 (ChargeBar.vue)"]
    end
    subgraph "3D引擎层 (Three.js)"
        H["场景管理器 (SceneManager)"]
        I["玩家控制器 (PlayerController)"]
        J["猎物AI系统 (PreySystem)"]
        K["弓箭物理 (ArrowPhysics)"]
        L["血迹系统 (BloodSystem)"]
    end
    subgraph "状态与逻辑"
        M["游戏状态 (useGameStore)"]
        N["评分系统 (useScore)"]
        O["输入处理 (useInput)"]
    end
    subgraph "数据层"
        P["猎物配置 (preyConfig)"]
        Q["游戏常量 (gameConfig)"]
    end
    A --> B
    B --> C
    B --> D
    B --> E
    E --> F
    E --> G
    B --> H
    H --> I
    H --> J
    H --> K
    H --> L
    B --> M
    B --> N
    B --> O
    M --> P
    M --> Q
```

## 2. 技术说明

- **前端框架**：Vue 3 + TypeScript + Vite
- **3D渲染引擎**：Three.js（原生，不使用R3F，因Vue环境）
- **CSS框架**：Tailwind CSS 3
- **状态管理**：Pinia（Vue官方状态管理）
- **物理计算**：自定义弓箭弹道物理（重力+空气阻力+风力影响）
- **初始化工具**：vite-init 模板 vue-ts

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 游戏主场景（包含开始→游戏→结束的状态切换） |

本游戏为单页面应用，通过游戏状态（menu/playing/ended）切换不同界面显示。

## 4. 核心数据模型

### 4.1 游戏状态

```typescript
interface GameState {
  phase: 'menu' | 'playing' | 'ended';
  score: number;
  timeRemaining: number;
  kills: PreyKill[];
  wind: {
    speed: number;      // 风速 m/s
    direction: number;  // 风向角度 0-360°
  };
}

interface PreyKill {
  id: string;
  type: PreyType;
  level: number;
  hitPart: 'body' | 'head' | 'heart' | 'limb';
  distance: number;
  score: number;
}
```

### 4.2 猎物配置

```typescript
type PreyType = 'rabbit' | 'deer' | 'fox' | 'boar' | 'wolf';

interface PreyConfig {
  type: PreyType;
  name: string;
  level: 1 | 2 | 3 | 4 | 5;  // 猎物等级
  baseScore: number;
  health: number;
  speed: number;             // 移动速度
  alertDistance: number;     // 警觉距离
  fleeDistance: number;      // 逃跑触发距离
  size: number;              // 体型大小
  color: number;             // 皮肤颜色
}
```

### 4.3 箭矢物理参数

```typescript
interface ArrowState {
  position: Vector3;
  velocity: Vector3;
  mass: number;          // 箭矢质量
  dragCoefficient: number;  // 空气阻力系数
  isFlying: boolean;
  hasHit: boolean;
}
```

## 5. 目录结构

```
src/
├── components/
│   ├── StartScreen.vue      # 开始界面
│   ├── EndScreen.vue        # 结束界面
│   ├── GameHUD.vue          # 游戏HUD
│   ├── WindIndicator.vue    # 风速指示器
│   ├── ChargeBar.vue        # 蓄力条
│   └── Crosshair.vue        # 准星
├── composables/
│   ├── useGameStore.ts      # 游戏状态管理(Pinia)
│   ├── useInput.ts          # 键盘鼠标输入处理
│   └── useScore.ts          # 评分计算
├── game/
│   ├── SceneManager.ts      # Three.js场景管理
│   ├── PlayerController.ts  # 玩家控制器
│   ├── PreySystem.ts        # 猎物AI系统
│   ├── Prey.ts              # 单只猎物类
│   ├── ArrowPhysics.ts      # 箭矢物理
│   ├── Arrow.ts             # 箭矢类
│   ├── BloodSystem.ts       # 血迹系统
│   └── TerrainGenerator.ts  # 地形生成器
├── config/
│   ├── preyConfig.ts        # 猎物配置数据
│   └── gameConfig.ts        # 游戏常量配置
├── types/
│   └── game.ts              # 类型定义
├── App.vue
├── main.ts
└── style.css
```

## 6. 关键技术实现

### 6.1 弓箭弹道计算

箭矢飞行采用物理模拟：
- 初始速度由蓄力程度决定（max 60m/s）
- 每帧更新：`velocity.y -= gravity * deltaTime`
- 风力影响：`velocity.xz += windForce * deltaTime`
- 空气阻力：`velocity *= (1 - drag * deltaTime)`

### 6.2 玩家控制

- Pointer Lock API 锁定鼠标实现FPS视角
- WASD 平移，Shift 奔跑，Ctrl 潜行（降低移动噪音）
- 鼠标左键按下蓄力，松开发射
- 空格键跳跃（可选）

### 6.3 猎物AI状态机

```
IDLE（空闲）→ GRAZE（觅食）→ ALERT（警觉）→ FLEE（逃跑）→ DEAD（死亡）
```

- IDLE/GRAZE：随机巡逻，低头觅食动画
- ALERT：抬头观察玩家方向，发出警觉音效
- FLEE：朝远离玩家方向快速奔跑
- 状态转换基于与玩家距离和玩家是否潜行

### 6.4 评分公式

```
总分 = 猎物基础分 × 难度系数 × 命中部位倍率 × 距离加成
其中：
- 难度系数 = 猎物等级 × (1 + 风速影响)
- 命中部位倍率：头部×3.0，心脏×2.5，身体×1.0，四肢×0.5
- 距离加成：1 + (距离 / 100)，远距离奖励
```
