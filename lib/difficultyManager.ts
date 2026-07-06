// Difficulty manager: scales game parameters based on score thresholds
// Controls spawn rate, target size, speed, movement patterns, and active target count

export type MovementPattern = "static" | "linear" | "sine" | "zigzag";

export interface DifficultyLevel {
  level: number;
  spawnIntervalMs: number;
  targetRadius: number;
  maxSpeed: number;
  maxActiveTargets: number;
  availablePatterns: MovementPattern[];
  targetLifetimeMs: number;
}

interface DifficultyThreshold {
  scoreMin: number;
  config: DifficultyLevel;
}

const DIFFICULTY_TABLE: DifficultyThreshold[] = [
  {
    scoreMin: 0,
    config: {
      level: 1,
      spawnIntervalMs: 1500,
      targetRadius: 50,
      maxSpeed: 0,
      maxActiveTargets: 2,
      availablePatterns: ["static"],
      targetLifetimeMs: 4000,
    },
  },
  {
    scoreMin: 500,
    config: {
      level: 2,
      spawnIntervalMs: 1300,
      targetRadius: 45,
      maxSpeed: 0.8,
      maxActiveTargets: 3,
      availablePatterns: ["static", "linear"],
      targetLifetimeMs: 3500,
    },
  },
  {
    scoreMin: 1500,
    config: {
      level: 3,
      spawnIntervalMs: 1100,
      targetRadius: 40,
      maxSpeed: 1.5,
      maxActiveTargets: 4,
      availablePatterns: ["static", "linear", "sine"],
      targetLifetimeMs: 3200,
    },
  },
  {
    scoreMin: 3000,
    config: {
      level: 4,
      spawnIntervalMs: 900,
      targetRadius: 35,
      maxSpeed: 2.2,
      maxActiveTargets: 5,
      availablePatterns: ["static", "linear", "sine", "zigzag"],
      targetLifetimeMs: 2800,
    },
  },
  {
    scoreMin: 5000,
    config: {
      level: 5,
      spawnIntervalMs: 750,
      targetRadius: 30,
      maxSpeed: 3.0,
      maxActiveTargets: 6,
      availablePatterns: ["static", "linear", "sine", "zigzag"],
      targetLifetimeMs: 2500,
    },
  },
  {
    scoreMin: 8000,
    config: {
      level: 6,
      spawnIntervalMs: 600,
      targetRadius: 25,
      maxSpeed: 3.8,
      maxActiveTargets: 7,
      availablePatterns: ["static", "linear", "sine", "zigzag"],
      targetLifetimeMs: 2200,
    },
  },
  {
    scoreMin: 12000,
    config: {
      level: 7,
      spawnIntervalMs: 450,
      targetRadius: 22,
      maxSpeed: 4.5,
      maxActiveTargets: 8,
      availablePatterns: ["linear", "sine", "zigzag"],
      targetLifetimeMs: 2000,
    },
  },
];

export function getDifficulty(score: number): DifficultyLevel {
  let result = DIFFICULTY_TABLE[0].config;

  for (const threshold of DIFFICULTY_TABLE) {
    if (score >= threshold.scoreMin) {
      result = threshold.config;
    }
  }

  return result;
}

export function getMaxDifficultyLevel(): number {
  return DIFFICULTY_TABLE[DIFFICULTY_TABLE.length - 1].config.level;
}
