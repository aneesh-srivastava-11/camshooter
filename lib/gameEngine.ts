// Game engine: central state machine and game loop controller
// Orchestrates hand tracking, aim, fire detection, targets, scoring, rendering

import type { CalibrationData } from "./aimProcessor";
import { getSmoothedAimPosition, resetAimSmoothing } from "./aimProcessor";
import { detectFire, resetGestureDetector, setCooldown } from "./gestureDetector";
import { getDifficulty, type DifficultyLevel } from "./difficultyManager";
import {
  spawnTarget,
  updateTarget,
  checkHit,
  isExpired,
  shouldSpawn,
  resetTargetManager,
  type Target,
} from "./targetManager";
import {
  createScoreState,
  recordHit,
  recordMiss,
  getAccuracy,
  getAverageReactionMs,
  type ScoreState,
  type HitResult,
} from "./scoring";
import {
  render,
  triggerScreenShake,
  triggerMuzzleFlash,
  addHitMarker,
  resetRenderer,
} from "./renderer";
import {
  spawnHitParticles,
  spawnMuzzleFlash as spawnMuzzleParticles,
  updateParticles,
  resetParticles,
} from "./particles";
import {
  playGunshot,
  playHit,
  playMiss,
  playCombo,
  playGameOver,
  resumeAudioContext,
} from "./audio";
import type { HandLandmarks } from "./handTracking";

export type GameMode = "endless" | "timeattack" | "precision";
export type GameState = "MENU" | "CALIBRATING" | "PLAYING" | "PAUSED" | "GAME_OVER";

export interface GameSettings {
  sensitivity: number; // EMA alpha (0.1 - 0.8)
  volume: number; // 0-1
  mirrorCamera: boolean;
  fireCooldownMs: number; // 150-500
}

export interface GameSessionResult {
  score: number;
  shotsFired: number;
  shotsHit: number;
  accuracy: number;
  bestStreak: number;
  avgReactionMs: number | null;
  difficultyMax: number;
  mode: GameMode;
}

export interface GameEngineState {
  gameState: GameState;
  gameMode: GameMode;
  scoreState: ScoreState;
  targets: Target[];
  difficulty: DifficultyLevel;
  aimX: number;
  aimY: number;
  handDetected: boolean;
  lives: number;
  timeRemaining: number | null;
  shotsRemaining: number | null;
  maxDifficultyReached: number;
  sessionResult: GameSessionResult | null;
}

const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 0.35,
  volume: 0.7,
  mirrorCamera: true,
  fireCooldownMs: 200,
};

let state: GameEngineState;
let settings: GameSettings = { ...DEFAULT_SETTINGS };
let calibration: CalibrationData | null = null;
let gameStartTime = 0;
let animFrameId: number | null = null;
let canvasRef: HTMLCanvasElement | null = null;
let ctxRef: CanvasRenderingContext2D | null = null;
let onStateChange: ((state: GameEngineState) => void) | null = null;
let onGameOver: ((result: GameSessionResult) => void) | null = null;

// External landmark feed
let currentLandmarks: HandLandmarks | null = null;
let currentHandDetected = false;

function createInitialState(): GameEngineState {
  return {
    gameState: "MENU",
    gameMode: "endless",
    scoreState: createScoreState(),
    targets: [],
    difficulty: getDifficulty(0),
    aimX: 0,
    aimY: 0,
    handDetected: false,
    lives: 3,
    timeRemaining: null,
    shotsRemaining: null,
    maxDifficultyReached: 1,
    sessionResult: null,
  };
}

export function initGameEngine(
  canvas: HTMLCanvasElement,
  stateCallback: (state: GameEngineState) => void,
  gameOverCallback: (result: GameSessionResult) => void
): void {
  canvasRef = canvas;
  ctxRef = canvas.getContext("2d");
  onStateChange = stateCallback;
  onGameOver = gameOverCallback;
  state = createInitialState();
  notifyState();
}

export function updateSettings(newSettings: Partial<GameSettings>): void {
  settings = { ...settings, ...newSettings };
  if (newSettings.fireCooldownMs !== undefined) {
    setCooldown(newSettings.fireCooldownMs);
  }
}

export function getSettings(): GameSettings {
  return { ...settings };
}

export function setCalibration(cal: CalibrationData): void {
  calibration = cal;
}

export function feedLandmarks(
  landmarks: HandLandmarks | null,
  detected: boolean
): void {
  currentLandmarks = landmarks;
  currentHandDetected = detected;
}

export function startGame(mode: GameMode): void {
  state = createInitialState();
  state.gameMode = mode;
  state.gameState = "PLAYING";

  // Mode-specific init
  switch (mode) {
    case "endless":
      state.lives = 3;
      break;
    case "timeattack":
      state.timeRemaining = 60000; // 60 seconds
      break;
    case "precision":
      state.shotsRemaining = 20;
      break;
  }

  gameStartTime = performance.now();
  resetAimSmoothing();
  resetGestureDetector();
  resetTargetManager();
  resetRenderer();
  resetParticles();
  setCooldown(settings.fireCooldownMs);
  resumeAudioContext();

  notifyState();
  startLoop();
}

export function pauseGame(): void {
  if (state.gameState === "PLAYING") {
    state.gameState = "PAUSED";
    stopLoop();
    notifyState();
  }
}

export function resumeGame(): void {
  if (state.gameState === "PAUSED") {
    state.gameState = "PLAYING";
    notifyState();
    startLoop();
  }
}

export function quitGame(): void {
  stopLoop();
  state.gameState = "MENU";
  state.targets = [];
  resetParticles();
  notifyState();
}

function endGame(): void {
  stopLoop();
  state.gameState = "GAME_OVER";

  const result: GameSessionResult = {
    score: state.scoreState.score,
    shotsFired: state.scoreState.shotsFired,
    shotsHit: state.scoreState.shotsHit,
    accuracy: getAccuracy(state.scoreState),
    bestStreak: state.scoreState.bestStreak,
    avgReactionMs: getAverageReactionMs(state.scoreState),
    difficultyMax: state.maxDifficultyReached,
    mode: state.gameMode,
  };

  state.sessionResult = result;
  playGameOver();
  notifyState();
  onGameOver?.(result);
}

function startLoop(): void {
  if (animFrameId !== null) return;
  const loop = () => {
    if (state.gameState !== "PLAYING") return;
    gameLoop();
    animFrameId = requestAnimationFrame(loop);
  };
  animFrameId = requestAnimationFrame(loop);
}

function stopLoop(): void {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

function gameLoop(): void {
  if (!canvasRef || !ctxRef) return;

  const now = performance.now();
  const w = canvasRef.width;
  const h = canvasRef.height;

  // Update hand tracking state
  state.handDetected = currentHandDetected;

  // Process aim
  if (currentLandmarks && currentHandDetected) {
    const aim = getSmoothedAimPosition(
      currentLandmarks,
      calibration,
      w,
      h,
      settings.sensitivity,
      settings.mirrorCamera
    );
    state.aimX = aim.x;
    state.aimY = aim.y;

    // Process fire
    const fireResult = detectFire(currentLandmarks, now);

    if (fireResult.fired) {
      handleFire(now);
    }
  }

  // Update time remaining (Time Attack)
  if (state.gameMode === "timeattack" && state.timeRemaining !== null) {
    state.timeRemaining = 60000 - (now - gameStartTime);
    if (state.timeRemaining <= 0) {
      state.timeRemaining = 0;
      endGame();
      return;
    }
  }

  // Spawn targets
  const activeTargets = state.targets.filter((t) => !t.hit);
  if (shouldSpawn(now, activeTargets.length, state.difficulty)) {
    const newTarget = spawnTarget(w, h, state.difficulty, now);
    state.targets.push(newTarget);
  }

  // Update targets
  for (const target of state.targets) {
    updateTarget(target, now, w, h);
  }

  // Remove expired targets
  const expiredUnhit = state.targets.filter(
    (t) => !t.hit && isExpired(t, now)
  );

  // In endless mode, expired targets cost lives
  if (state.gameMode === "endless") {
    for (const _expired of expiredUnhit) {
      // Only penalize for targets that timed out (not ones that were hit)
      // Don't penalize — just let them disappear. Lives are lost on miss shots only.
    }
  }

  state.targets = state.targets.filter((t) => !isExpired(t, now));

  // Update difficulty
  state.difficulty = getDifficulty(state.scoreState.score);
  if (state.difficulty.level > state.maxDifficultyReached) {
    state.maxDifficultyReached = state.difficulty.level;
  }

  // Update particles
  updateParticles();

  // Render
  render(
    ctxRef,
    canvasRef,
    state.aimX,
    state.aimY,
    state.targets,
    state.scoreState,
    now,
    state.gameMode,
    state.timeRemaining,
    state.gameMode === "endless" ? state.lives : null,
    false,
    state.handDetected,
    state.gameMode === "precision" ? state.shotsRemaining : null
  );
}

function handleFire(now: number): void {
  playGunshot();
  triggerMuzzleFlash(state.aimX, state.aimY);
  spawnMuzzleParticles(state.aimX, state.aimY);

  // Check hits against all active targets
  let hitAny = false;
  for (const target of state.targets) {
    if (target.hit) continue;
    if (checkHit(target, state.aimX, state.aimY)) {
      // Hit!
      target.hit = true;
      target.hitTime = now;

      const hitResult = recordHit(state.scoreState, target.spawnTime, now);

      // Visual feedback
      spawnHitParticles(target.x, target.y, target.color, 14);
      triggerScreenShake(8);
      addHitMarker(target.x, target.y, hitResult.points, hitResult.multiplier, now);
      playHit();

      // Combo sound on streak milestones
      if (hitResult.streak > 0 && hitResult.streak % 5 === 0) {
        playCombo(Math.floor(hitResult.streak / 5));
      }

      hitAny = true;
      break; // Only hit one target per shot
    }
  }

  if (!hitAny) {
    // Miss
    recordMiss(state.scoreState);
    playMiss();

    // Mode-specific miss handling
    if (state.gameMode === "endless") {
      state.lives--;
      if (state.lives <= 0) {
        endGame();
        return;
      }
    }
  }

  // Precision mode: decrement shots
  if (state.gameMode === "precision" && state.shotsRemaining !== null) {
    state.shotsRemaining--;
    if (state.shotsRemaining <= 0) {
      endGame();
      return;
    }
  }
}

function notifyState(): void {
  onStateChange?.({ ...state });
}

export function destroyGameEngine(): void {
  stopLoop();
  canvasRef = null;
  ctxRef = null;
  onStateChange = null;
  onGameOver = null;
  resetParticles();
}
