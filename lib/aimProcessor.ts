// Aim processing: converts hand landmarks to screen-space crosshair position
// Uses exponential moving average (EMA) for jitter smoothing
// Linear bounding-box calibration maps hand range → screen space

import type { HandLandmarks } from "./handTracking";

export interface CalibrationData {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface AimPosition {
  x: number;
  y: number;
  rawX: number;
  rawY: number;
}

// EMA state
let smoothedX = 0.5;
let smoothedY = 0.5;
let initialized = false;

const DEFAULT_ALPHA = 0.35; // Smoothing factor (higher = less smoothing)

export function resetAimSmoothing(): void {
  smoothedX = 0.5;
  smoothedY = 0.5;
  initialized = false;
}

export function getSmoothedAimPosition(
  landmarks: HandLandmarks,
  calibration: CalibrationData | null,
  canvasWidth: number,
  canvasHeight: number,
  alpha: number = DEFAULT_ALPHA,
  mirrored: boolean = true
): AimPosition {
  // Use index fingertip (landmark 8) as primary aim point
  const fingertip = landmarks[8];

  // Raw normalized coords (0-1)
  let rawX = fingertip.x;
  let rawY = fingertip.y;

  // Mirror horizontally for natural left-right mapping
  if (mirrored) {
    rawX = 1 - rawX;
  }

  // Apply calibration mapping if available
  let mappedX: number;
  let mappedY: number;

  if (calibration) {
    const rangeX = calibration.maxX - calibration.minX;
    const rangeY = calibration.maxY - calibration.minY;
    mappedX = (rawX - calibration.minX) / (rangeX || 1);
    mappedY = (rawY - calibration.minY) / (rangeY || 1);
  } else {
    // Without calibration, use a reasonable default mapping
    // Expand the normalized range since fingers typically move in a smaller area
    mappedX = (rawX - 0.15) / 0.7;
    mappedY = (rawY - 0.1) / 0.6;
  }

  // Clamp to 0-1
  mappedX = Math.max(0, Math.min(1, mappedX));
  mappedY = Math.max(0, Math.min(1, mappedY));

  // Apply EMA smoothing
  if (!initialized) {
    smoothedX = mappedX;
    smoothedY = mappedY;
    initialized = true;
  } else {
    smoothedX = alpha * mappedX + (1 - alpha) * smoothedX;
    smoothedY = alpha * mappedY + (1 - alpha) * smoothedY;
  }

  return {
    x: smoothedX * canvasWidth,
    y: smoothedY * canvasHeight,
    rawX: rawX,
    rawY: rawY,
  };
}

// Calibration helpers
export function createCalibrationFromPoints(
  points: Array<{ x: number; y: number }>
): CalibrationData {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);

  // Add a small margin (10%) around the detected range
  const rangeX = Math.max(...xs) - Math.min(...xs);
  const rangeY = Math.max(...ys) - Math.min(...ys);
  const marginX = rangeX * 0.1;
  const marginY = rangeY * 0.1;

  return {
    minX: Math.min(...xs) - marginX,
    maxX: Math.max(...xs) + marginX,
    minY: Math.min(...ys) - marginY,
    maxY: Math.max(...ys) + marginY,
  };
}
