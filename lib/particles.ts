// Particle system: pooled particles for hit effects, muzzle flash, etc.

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  alive: boolean;
}

const POOL_SIZE = 200;
const pool: Particle[] = [];

// Initialize pool
for (let i = 0; i < POOL_SIZE; i++) {
  pool.push({
    x: 0, y: 0, vx: 0, vy: 0,
    radius: 3, color: "#fff", alpha: 0, decay: 0.02,
    gravity: 0, alive: false,
  });
}

function getParticle(): Particle | null {
  for (const p of pool) {
    if (!p.alive) return p;
  }
  return null;
}

export function spawnHitParticles(
  x: number,
  y: number,
  color: string,
  count: number = 12
): void {
  for (let i = 0; i < count; i++) {
    const p = getParticle();
    if (!p) break;

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 2 + Math.random() * 5;

    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.radius = 2 + Math.random() * 4;
    p.color = color;
    p.alpha = 1;
    p.decay = 0.015 + Math.random() * 0.02;
    p.gravity = 0.08 + Math.random() * 0.05;
    p.alive = true;
  }
}

export function spawnMuzzleFlash(x: number, y: number): void {
  const flashColors = ["#FFF8E1", "#FFD54F", "#FF8F00", "#FF6F00"];
  for (let i = 0; i < 8; i++) {
    const p = getParticle();
    if (!p) break;

    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;

    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.radius = 3 + Math.random() * 5;
    p.color = flashColors[Math.floor(Math.random() * flashColors.length)];
    p.alpha = 1;
    p.decay = 0.06 + Math.random() * 0.04;
    p.gravity = 0;
    p.alive = true;
  }
}

export function updateParticles(): void {
  for (const p of pool) {
    if (!p.alive) continue;

    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.alpha -= p.decay;
    p.radius *= 0.98;

    if (p.alpha <= 0 || p.radius < 0.5) {
      p.alive = false;
    }
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D): void {
  for (const p of pool) {
    if (!p.alive) continue;

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.radius * 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function resetParticles(): void {
  for (const p of pool) {
    p.alive = false;
  }
}
