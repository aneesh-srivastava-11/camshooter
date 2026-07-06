// Hand tracking initialization and detection using MediaPipe Tasks Vision
// Runs entirely client-side via WASM for zero-latency hand detection

import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

let handLandmarker: HandLandmarker | null = null;
let lastVideoTime = -1;

export type HandLandmarks = NormalizedLandmark[];

export interface HandDetectionResult {
  landmarks: HandLandmarks | null;
  worldLandmarks: HandLandmarks | null;
  handedness: string | null;
  confidence: number;
  detected: boolean;
}

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export async function initHandTracking(): Promise<void> {
  if (handLandmarker) return;

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
  );

  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.65,
    minHandPresenceConfidence: 0.65,
    minTrackingConfidence: 0.5,
  });
}

export function detectHand(
  videoElement: HTMLVideoElement,
  timestamp: number
): HandDetectionResult {
  if (!handLandmarker) {
    return { landmarks: null, worldLandmarks: null, handedness: null, confidence: 0, detected: false };
  }

  // Avoid processing the same frame twice
  if (timestamp <= lastVideoTime) {
    timestamp = lastVideoTime + 1;
  }
  lastVideoTime = timestamp;

  let result: HandLandmarkerResult;
  try {
    result = handLandmarker.detectForVideo(videoElement, timestamp);
  } catch {
    return { landmarks: null, worldLandmarks: null, handedness: null, confidence: 0, detected: false };
  }

  if (!result.landmarks || result.landmarks.length === 0) {
    return { landmarks: null, worldLandmarks: null, handedness: null, confidence: 0, detected: false };
  }

  const landmarks = result.landmarks[0];
  const worldLandmarks = result.worldLandmarks?.[0] || null;
  const handedness = result.handednesses?.[0]?.[0]?.categoryName || null;
  const confidence = result.handednesses?.[0]?.[0]?.score || 0;

  return {
    landmarks,
    worldLandmarks,
    handedness,
    confidence,
    detected: confidence > 0.6,
  };
}

export function destroyHandTracking(): void {
  if (handLandmarker) {
    handLandmarker.close();
    handLandmarker = null;
  }
  lastVideoTime = -1;
}
