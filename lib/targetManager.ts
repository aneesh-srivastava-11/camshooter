// Target manager: spawning, movement, hit detection, and lifecycle
// Targets spawn at random positions, move according to patterns, and expire after a lifetime

import type { DifficultyLevel, MovementPattern } from "./difficultyManager";

export interface Target {
  id: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  radius: number;
  speed: number;
  pattern: MovementPattern;
  spawnTime: number;
  lifetime: number;
  color: string;
  phase: number; // For sine/zigzag movement
  direction: { x: number; y: number }; // For linear movement
  hit: boolean;
  hitTime: number;
  opacity: number;
}

let nextId = 0;
let lastSpawnTime = 0;

const TARGET_COLORS = [
  "#FF3B5C", // Hot pink-red
  "#FF6B35", // Vivid orange
  "#FFB800", // Golden yellow
  "#00E5A0", // Neon green
  "#00BFFF", // Deep sky blue
  "#A855F7", // Vivid purple
  "#FF1493", // Deep pink
];

export function resetTargetManager(): void {
  nextId = 0;
  lastSpawnTime = 0;
}

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shouldSpawn(
  now: number,
  activeCount: number,
  difficulty: DifficultyLevel
): boolean {
  if (activeCount >= difficulty.maxActiveTargets) return false;
  if (now - lastSpawnTime < difficulty.spawnIntervalMs) return false;
  return true;
}

export function spawnTarget(
  canvasWidth: number,
  canvasHeight: number,
  difficulty: DifficultyLevel,
  now: number
): Target {
  const margin = difficulty.targetRadius * 2;
  const x = randomInRange(margin, canvasWidth - margin);
  const y = randomInRange(margin, canvasHeight - margin);
  const pattern = pickRandom(difficulty.availablePatterns);
  const speed =
    pattern === "static" ? 0 : randomInRange(difficulty.maxSpeed * 0.4, difficulty.maxSpeed);

  // Random direction for linear movement
  const angle = Math.random() * Math.PI * 2;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };

  lastSpawnTime = now;
  nextId++;

  return {
    id: `target-${nextId}`,
    x,
    y,
    baseX: x,
    baseY: y,
    radius: difficulty.targetRadius,
    speed,
    pattern,
    spawnTime: now,
    lifetime: difficulty.targetLifetimeMs,
    color: pickRandom(TARGET_COLORS),
    phase: Math.random() * Math.PI * 2,
    direction,
    hit: false,
    hitTime: 0,
    opacity: 1,
  };
}

export function updateTarget(
  target: Target,
  now: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  if (target.hit) return;

  const elapsed = now - target.spawnTime;
  const t = elapsed / 1000; // seconds
  const amplitude = 80 + target.speed * 25;

  switch (target.pattern) {
    case "static":
      // No movement
      break;

    case "linear":
      target.x = target.baseX + target.direction.x * target.speed * t * 50;
      target.y = target.baseY + target.direction.y * target.speed * t * 50;
      // Bounce off edges
      if (target.x < target.radius || target.x > canvasWidth - target.radius) {
        target.direction.x *= -1;
        target.baseX = target.x;
        target.baseY = target.y;
        target.spawnTime = now;
      }
      if (target.y < target.radius || target.y > canvasHeight - target.radius) {
        target.direction.y *= -1;
        target.baseX = target.x;
        target.baseY = target.y;
        target.spawnTime = now;
      }
      break;

    case "sine":
      target.x = target.baseX + Math.sin(t * target.speed + target.phase) * amplitude;
      target.y = target.baseY + Math.cos(t * target.speed * 0.7 + target.phase) * amplitude * 0.5;
      break;

    case "zigzag":
      const zigPeriod = 0.8 / Math.max(target.speed, 0.5);
      const zigPhase = ((t + target.phase) % zigPeriod) / zigPeriod;
      const zigValue = zigPhase < 0.5 ? zigPhase * 2 - 0.5 : 1.5 - zigPhase * 2;
      target.x = target.baseX + zigValue * amplitude;
      target.y = target.baseY + Math.sin(t * target.speed * 0.5) * amplitude * 0.3;
      break;
  }

  // Clamp within canvas
  target.x = Math.max(target.radius, Math.min(canvasWidth - target.radius, target.x));
  target.y = Math.max(target.radius, Math.min(canvasHeight - target.radius, target.y));

  // Fade out as lifetime approaches
  const remaining = target.lifetime - elapsed;
  if (remaining < 500) {
    target.opacity = Math.max(0, remaining / 500);
  }
}

export function checkHit(
  target: Target,
  aimX: number,
  aimY: number
): boolean {
  if (target.hit) return false;
  const dx = target.x - aimX;
  const dy = target.y - aimY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist <= target.radius;
}

export function isExpired(target: Target, now: number): boolean {
  if (target.hit) {
    // Keep hit targets for 300ms for animation
    return now - target.hitTime > 300;
  }
  return now - target.spawnTime > target.lifetime;
}
