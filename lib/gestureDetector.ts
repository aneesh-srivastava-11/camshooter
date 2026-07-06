// Gesture detection: detects thumb fold for "fire" gesture
// Uses distance between thumb tip and index MCP relative to hand size
// Includes cooldown/debounce state machine to prevent rapid-fire

import type { HandLandmarks } from "./handTracking";

export type GestureState = "IDLE" | "FIRING" | "COOLDOWN";

interface GestureDetectorState {
  state: GestureState;
  lastFireTime: number;
  cooldownMs: number;
}

const detectorState: GestureDetectorState = {
  state: "IDLE",
  lastFireTime: 0,
  cooldownMs: 200,
};

export interface FireResult {
  fired: boolean;
  gestureState: GestureState;
  thumbFoldRatio: number;
  cooldownRemaining: number;
}

function distance3D(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number }
): number {
  return Math.sqrt(
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2
  );
}

function distance2D(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function setCooldown(ms: number): void {
  detectorState.cooldownMs = ms;
}

export function resetGestureDetector(): void {
  detectorState.state = "IDLE";
  detectorState.lastFireTime = 0;
}

export function detectFire(
  landmarks: HandLandmarks,
  timestamp: number,
  confidenceThreshold: number = 0.65
): FireResult {
  // Landmark indices:
  // 0 = wrist, 4 = thumb tip, 5 = index MCP, 8 = index tip
  // 2 = thumb IP (proximal), 3 = thumb DIP
  const thumbTip = landmarks[4];
  const indexMCP = landmarks[5];
  const wrist = landmarks[0];
  const middleMCP = landmarks[9];

  // Compute hand size reference: wrist to middle finger MCP
  const handSize = distance2D(wrist, middleMCP);

  // Thumb fold: distance from thumb tip to index MCP, normalized by hand size
  const thumbToIndex = distance2D(thumbTip, indexMCP);
  const thumbFoldRatio = thumbToIndex / (handSize || 1);

  // Also check if thumb tip is below (closer to palm than) thumb IP joint
  const thumbIP = landmarks[3];
  const thumbCurled = thumbTip.y > thumbIP.y || distance2D(thumbTip, wrist) < distance2D(thumbIP, wrist);

  // Fire threshold: thumb is folded when ratio is small
  const FOLD_THRESHOLD = 0.55;
  const UNFOLD_THRESHOLD = 0.75;

  const isThumbFolded = thumbFoldRatio < FOLD_THRESHOLD;
  const isThumbUnfolded = thumbFoldRatio > UNFOLD_THRESHOLD;

  const cooldownRemaining = Math.max(
    0,
    detectorState.cooldownMs - (timestamp - detectorState.lastFireTime)
  );

  let fired = false;

  switch (detectorState.state) {
    case "IDLE":
      if (isThumbFolded) {
        fired = true;
        detectorState.state = "FIRING";
        detectorState.lastFireTime = timestamp;
      }
      break;

    case "FIRING":
      if (isThumbUnfolded) {
        detectorState.state = "COOLDOWN";
      }
      break;

    case "COOLDOWN":
      if (cooldownRemaining <= 0 && isThumbUnfolded) {
        detectorState.state = "IDLE";
      }
      break;
  }

  return {
    fired,
    gestureState: detectorState.state,
    thumbFoldRatio,
    cooldownRemaining,
  };
}
