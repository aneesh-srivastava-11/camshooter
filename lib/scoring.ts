// Scoring system: points, streak multipliers, accuracy tracking, reaction times

export interface ScoreState {
  score: number;
  shotsFired: number;
  shotsHit: number;
  streak: number;
  bestStreak: number;
  reactionTimes: number[];
  lastHitTime: number;
  multiplier: number;
}

export interface HitResult {
  points: number;
  multiplier: number;
  streak: number;
  reactionMs: number;
}

const BASE_POINTS = 100;

export function createScoreState(): ScoreState {
  return {
    score: 0,
    shotsFired: 0,
    shotsHit: 0,
    streak: 0,
    bestStreak: 0,
    reactionTimes: [],
    lastHitTime: 0,
    multiplier: 1,
  };
}

function calculateMultiplier(streak: number): number {
  return 1 + Math.floor(streak / 5) * 0.5;
}

export function recordHit(
  state: ScoreState,
  targetSpawnTime: number,
  now: number
): HitResult {
  state.shotsFired++;
  state.shotsHit++;
  state.streak++;

  if (state.streak > state.bestStreak) {
    state.bestStreak = state.streak;
  }

  state.multiplier = calculateMultiplier(state.streak);
  const points = Math.round(BASE_POINTS * state.multiplier);
  state.score += points;

  const reactionMs = Math.round(now - targetSpawnTime);
  state.reactionTimes.push(reactionMs);
  state.lastHitTime = now;

  return {
    points,
    multiplier: state.multiplier,
    streak: state.streak,
    reactionMs,
  };
}

export function recordMiss(state: ScoreState): void {
  state.shotsFired++;
  state.streak = 0;
  state.multiplier = 1;
}

export function getAccuracy(state: ScoreState): number {
  if (state.shotsFired === 0) return 0;
  return state.shotsHit / state.shotsFired;
}

export function getAverageReactionMs(state: ScoreState): number | null {
  if (state.reactionTimes.length === 0) return null;
  const sum = state.reactionTimes.reduce((a, b) => a + b, 0);
  return Math.round(sum / state.reactionTimes.length);
}
