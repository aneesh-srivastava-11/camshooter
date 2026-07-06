// Canvas renderer: crosshair, targets, muzzle flash, hit markers, HUD
// Everything rendered on a single canvas overlay above the webcam feed

import type { Target } from "./targetManager";
import { drawParticles } from "./particles";
import type { ScoreState } from "./scoring";

export interface HitMarker {
  x: number;
  y: number;
  points: number;
  multiplier: number;
  time: number;
  alpha: number;
}

export interface ScreenShake {
  offsetX: number;
  offsetY: number;
  intensity: number;
  decay: number;
}

const hitMarkers: HitMarker[] = [];
let screenShake: ScreenShake = { offsetX: 0, offsetY: 0, intensity: 0, decay: 0.9 };
let muzzleFlashAlpha = 0;
let muzzleFlashX = 0;
let muzzleFlashY = 0;

export function resetRenderer(): void {
  hitMarkers.length = 0;
  screenShake = { offsetX: 0, offsetY: 0, intensity: 0, decay: 0.9 };
  muzzleFlashAlpha = 0;
}

export function triggerScreenShake(intensity: number = 6): void {
  screenShake.intensity = intensity;
}

export function triggerMuzzleFlash(x: number, y: number): void {
  muzzleFlashAlpha = 1;
  muzzleFlashX = x;
  muzzleFlashY = y;
}

export function addHitMarker(
  x: number,
  y: number,
  points: number,
  multiplier: number,
  now: number
): void {
  hitMarkers.push({ x, y, points, multiplier, time: now, alpha: 1 });
}

export function render(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  aimX: number,
  aimY: number,
  targets: Target[],
  scoreState: ScoreState,
  now: number,
  gameMode: string,
  timeRemaining: number | null,
  lives: number | null,
  isPaused: boolean,
  handDetected: boolean,
  shotsRemaining: number | null
): void {
  const w = canvas.width;
  const h = canvas.height;

  // Update screen shake
  if (screenShake.intensity > 0.1) {
    screenShake.offsetX = (Math.random() - 0.5) * screenShake.intensity * 2;
    screenShake.offsetY = (Math.random() - 0.5) * screenShake.intensity * 2;
    screenShake.intensity *= screenShake.decay;
  } else {
    screenShake.offsetX = 0;
    screenShake.offsetY = 0;
    screenShake.intensity = 0;
  }

  ctx.save();
  ctx.translate(screenShake.offsetX, screenShake.offsetY);

  // Clear canvas (transparent to show video behind)
  ctx.clearRect(-20, -20, w + 40, h + 40);

  // Draw targets
  for (const target of targets) {
    drawTarget(ctx, target, now);
  }

  // Draw particles
  drawParticles(ctx);

  // Draw muzzle flash
  if (muzzleFlashAlpha > 0.05) {
    drawMuzzleFlash(ctx, muzzleFlashX, muzzleFlashY, muzzleFlashAlpha);
    muzzleFlashAlpha *= 0.75;
  }

  // Draw hit markers
  drawHitMarkers(ctx, now);

  // Draw crosshair
  if (handDetected) {
    drawCrosshair(ctx, aimX, aimY, muzzleFlashAlpha > 0.1);
  }

  // Draw HUD
  drawHUD(ctx, w, h, scoreState, gameMode, timeRemaining, lives, shotsRemaining);

  // No hand warning
  if (!handDetected && !isPaused) {
    drawNoHandWarning(ctx, w, h);
  }

  ctx.restore();
}

function drawTarget(
  ctx: CanvasRenderingContext2D,
  target: Target,
  now: number
): void {
  ctx.save();
  ctx.globalAlpha = target.opacity;

  const { x, y, radius, color, hit, spawnTime } = target;

  // Spawn animation (scale up from 0)
  const age = now - spawnTime;
  const spawnScale = hit ? 1 : Math.min(1, age / 200);
  const r = radius * spawnScale;

  if (hit) {
    // Hit animation — shrink and fade
    const hitAge = now - target.hitTime;
    const hitProgress = hitAge / 300;
    const hitScale = 1 + hitProgress * 0.5;
    const hitAlpha = 1 - hitProgress;
    ctx.globalAlpha = hitAlpha;

    // Expanding ring
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(x, y, r * hitScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Outer glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 15 + Math.sin(age / 200) * 5;

  // Gradient fill
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color + "CC");
  gradient.addColorStop(0.6, color + "88");
  gradient.addColorStop(1, color + "22");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner circle
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing ring
  const pulse = 0.85 + Math.sin(age / 150) * 0.15;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.stroke();

  // Crosshair lines on target
  ctx.strokeStyle = color + "66";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.6, y);
  ctx.lineTo(x + r * 0.6, y);
  ctx.moveTo(x, y - r * 0.6);
  ctx.lineTo(x, y + r * 0.6);
  ctx.stroke();

  ctx.restore();
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  firing: boolean
): void {
  ctx.save();

  const baseSize = firing ? 18 : 14;
  const gap = firing ? 6 : 8;
  const lineLen = firing ? 14 : 10;
  const color = firing ? "#FF3B5C" : "#00FFAA";

  // Outer glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  // Four lines (gap in center)
  ctx.beginPath();
  // Top
  ctx.moveTo(x, y - gap);
  ctx.lineTo(x, y - gap - lineLen);
  // Bottom
  ctx.moveTo(x, y + gap);
  ctx.lineTo(x, y + gap + lineLen);
  // Left
  ctx.moveTo(x - gap, y);
  ctx.lineTo(x - gap - lineLen, y);
  // Right
  ctx.moveTo(x + gap, y);
  ctx.lineTo(x + gap + lineLen, y);
  ctx.stroke();

  // Center dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, firing ? 3 : 2, 0, Math.PI * 2);
  ctx.fill();

  // Outer ring
  ctx.strokeStyle = color + "66";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, baseSize + lineLen, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawMuzzleFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, 40);
  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.2, "#FFD54F");
  gradient.addColorStop(0.5, "#FF8F00");
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHitMarkers(
  ctx: CanvasRenderingContext2D,
  now: number
): void {
  for (let i = hitMarkers.length - 1; i >= 0; i--) {
    const hm = hitMarkers[i];
    const age = now - hm.time;
    const maxAge = 800;

    if (age > maxAge) {
      hitMarkers.splice(i, 1);
      continue;
    }

    const progress = age / maxAge;
    hm.alpha = 1 - progress;
    const yOffset = -progress * 60;

    ctx.save();
    ctx.globalAlpha = hm.alpha;

    // X-shaped hit marker
    const size = 10;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#FFFFFF";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(hm.x - size, hm.y + yOffset - size);
    ctx.lineTo(hm.x + size, hm.y + yOffset + size);
    ctx.moveTo(hm.x + size, hm.y + yOffset - size);
    ctx.lineTo(hm.x - size, hm.y + yOffset + size);
    ctx.stroke();

    // Points text
    const text = `+${hm.points}`;
    ctx.font = "bold 20px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = hm.multiplier > 1 ? "#FFD700" : "#FFFFFF";
    ctx.shadowColor = hm.multiplier > 1 ? "#FFD700" : "#FFFFFF";
    ctx.shadowBlur = 10;
    ctx.fillText(text, hm.x, hm.y + yOffset - 20);

    if (hm.multiplier > 1) {
      ctx.font = "bold 14px 'Inter', sans-serif";
      ctx.fillStyle = "#FFD700";
      ctx.fillText(`${hm.multiplier.toFixed(1)}x`, hm.x, hm.y + yOffset - 40);
    }

    ctx.restore();
  }
}

function drawHUD(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scoreState: ScoreState,
  gameMode: string,
  timeRemaining: number | null,
  lives: number | null,
  shotsRemaining: number | null
): void {
  ctx.save();

  // Semi-transparent HUD background strips
  const hudHeight = 52;
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.fillRect(0, 0, w, hudHeight);

  ctx.font = "bold 16px 'Inter', sans-serif";
  ctx.textBaseline = "middle";
  const midY = hudHeight / 2;

  // Score (left)
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.fillText("SCORE", 20, midY - 10);
  ctx.font = "bold 22px 'Inter', sans-serif";
  ctx.fillStyle = "#00FFAA";
  ctx.shadowColor = "#00FFAA";
  ctx.shadowBlur = 8;
  ctx.fillText(scoreState.score.toLocaleString(), 20, midY + 12);

  // Accuracy (right side)
  ctx.shadowBlur = 0;
  ctx.font = "bold 16px 'Inter', sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("ACCURACY", w - 20, midY - 10);
  const accuracy = scoreState.shotsFired > 0
    ? ((scoreState.shotsHit / scoreState.shotsFired) * 100).toFixed(1)
    : "0.0";
  ctx.font = "bold 22px 'Inter', sans-serif";
  const accColor = parseFloat(accuracy) >= 70 ? "#00FFAA" : parseFloat(accuracy) >= 40 ? "#FFD700" : "#FF3B5C";
  ctx.fillStyle = accColor;
  ctx.shadowColor = accColor;
  ctx.shadowBlur = 8;
  ctx.fillText(`${accuracy}%`, w - 20, midY + 12);

  // Streak (center)
  if (scoreState.streak > 0) {
    ctx.shadowBlur = 0;
    ctx.textAlign = "center";
    ctx.font = "bold 16px 'Inter', sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("STREAK", w / 2, midY - 10);
    ctx.font = "bold 22px 'Inter', sans-serif";
    const streakColor = scoreState.streak >= 10 ? "#FF3B5C" : scoreState.streak >= 5 ? "#FFD700" : "#FFFFFF";
    ctx.fillStyle = streakColor;
    ctx.shadowColor = streakColor;
    ctx.shadowBlur = scoreState.streak >= 5 ? 12 : 0;
    ctx.fillText(`🔥 ${scoreState.streak}`, w / 2, midY + 12);
  }

  // Mode-specific displays
  ctx.shadowBlur = 0;

  // Timer (Time Attack)
  if (timeRemaining !== null) {
    ctx.textAlign = "center";
    ctx.font = "bold 14px 'Inter', sans-serif";
    ctx.fillStyle = "#FFFFFF88";
    ctx.fillText("TIME", w / 2 + 120, midY - 10);
    ctx.font = "bold 20px 'Inter', sans-serif";
    const secs = Math.ceil(timeRemaining / 1000);
    ctx.fillStyle = secs <= 10 ? "#FF3B5C" : "#FFFFFF";
    ctx.fillText(`${secs}s`, w / 2 + 120, midY + 12);
  }

  // Lives (Endless)
  if (lives !== null) {
    ctx.textAlign = "center";
    ctx.font = "bold 14px 'Inter', sans-serif";
    ctx.fillStyle = "#FFFFFF88";
    ctx.fillText("LIVES", w / 2 - 120, midY - 10);
    ctx.font = "bold 20px 'Inter', sans-serif";
    ctx.fillStyle = lives <= 1 ? "#FF3B5C" : "#FF6B35";
    ctx.fillText("❤️".repeat(lives), w / 2 - 120, midY + 12);
  }

  // Shots remaining (Precision)
  if (shotsRemaining !== null) {
    ctx.textAlign = "center";
    ctx.font = "bold 14px 'Inter', sans-serif";
    ctx.fillStyle = "#FFFFFF88";
    ctx.fillText("SHOTS", w / 2 - 120, midY - 10);
    ctx.font = "bold 20px 'Inter', sans-serif";
    ctx.fillStyle = shotsRemaining <= 5 ? "#FF3B5C" : "#00BFFF";
    ctx.fillText(`${shotsRemaining}`, w / 2 - 120, midY + 12);
  }

  // Multiplier indicator
  if (scoreState.multiplier > 1) {
    ctx.textAlign = "left";
    ctx.font = "bold 16px 'Inter', sans-serif";
    ctx.fillStyle = "#FFD700";
    ctx.shadowColor = "#FFD700";
    ctx.shadowBlur = 10;
    ctx.fillText(`${scoreState.multiplier.toFixed(1)}x MULTI`, 180, midY);
  }

  ctx.restore();
}

function drawNoHandWarning(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.save();

  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(w / 2 - 180, h / 2 - 40, 360, 80);

  // Border
  ctx.strokeStyle = "#FF6B35";
  ctx.lineWidth = 2;
  ctx.strokeRect(w / 2 - 180, h / 2 - 40, 360, 80);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 18px 'Inter', sans-serif";
  ctx.fillStyle = "#FF6B35";
  ctx.fillText("✋ Show your hand to the camera", w / 2, h / 2 - 8);

  ctx.font = "14px 'Inter', sans-serif";
  ctx.fillStyle = "#FFFFFF88";
  ctx.fillText("Point your index finger to aim", w / 2, h / 2 + 18);

  ctx.restore();
}
