"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { CalibrationData } from "@/lib/aimProcessor";
import { createCalibrationFromPoints } from "@/lib/aimProcessor";
import type { HandDetectionResult } from "@/lib/handTracking";

interface CalibrationScreenProps {
  handResult: HandDetectionResult | null;
  onCalibrated: (data: CalibrationData) => void;
  onSkip: () => void;
}

const CORNER_LABELS = [
  { label: "TOP-LEFT", icon: "↖", x: "15%", y: "20%" },
  { label: "TOP-RIGHT", icon: "↗", x: "85%", y: "20%" },
  { label: "BOTTOM-RIGHT", icon: "↘", x: "85%", y: "80%" },
  { label: "BOTTOM-LEFT", icon: "↙", x: "15%", y: "80%" },
];

export default function CalibrationScreen({
  handResult,
  onCalibrated,
  onSkip,
}: CalibrationScreenProps) {
  const [currentCorner, setCurrentCorner] = useState(0);
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdStartRef = useRef<number | null>(null);
  const lastDetectedRef = useRef<number>(performance.now());
  const HOLD_DURATION = 600; // ms to hold at each corner (down from 1500 for easier calibration)

  const recordPoint = useCallback(() => {
    if (!handResult?.landmarks) return;

    const fingertip = handResult.landmarks[8];
    const newPoints = [...points, { x: fingertip.x, y: fingertip.y }];
    setPoints(newPoints);

    if (newPoints.length >= 4) {
      const calibration = createCalibrationFromPoints(newPoints);
      onCalibrated(calibration);
    } else {
      setCurrentCorner((prev) => prev + 1);
      holdStartRef.current = null;
      setHoldProgress(0);
    }
  }, [handResult, points, onCalibrated]);

  // Track hold progress with a 1-second grace window to pause instead of instant reset
  useEffect(() => {
    const interval = setInterval(() => {
      const now = performance.now();
      const detected = !!handResult?.detected;

      if (detected) {
        lastDetectedRef.current = now;
        if (holdStartRef.current === null) {
          // Adjust holdStart to resume smoothly from where it was paused
          holdStartRef.current = now - holdProgress * HOLD_DURATION;
        }

        const elapsed = now - holdStartRef.current;
        const progress = Math.min(1, elapsed / HOLD_DURATION);
        setHoldProgress(progress);

        if (progress >= 1) {
          recordPoint();
          clearInterval(interval);
        }
      } else {
        // Hand lost detection: pause progress, only reset if missing for > 1000ms
        const missingDuration = now - lastDetectedRef.current;
        if (missingDuration > 1000) {
          holdStartRef.current = null;
          setHoldProgress(0);
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [handResult?.detected, currentCorner, holdProgress, recordPoint]);

  const corner = CORNER_LABELS[currentCorner];

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
      {/* Corner targets */}
      {CORNER_LABELS.map((c, i) => (
        <div
          key={i}
          className="absolute transition-all duration-500"
          style={{ left: c.x, top: c.y, transform: "translate(-50%, -50%)" }}
        >
          <div
            className={`
              w-16 h-16 rounded-full border-2 flex items-center justify-center
              transition-all duration-300
              ${i === currentCorner
                ? "border-[#00FFAA] bg-[#00FFAA]/10 scale-125 shadow-[0_0_30px_rgba(0,255,170,0.4)]"
                : i < currentCorner
                ? "border-[#00FFAA]/50 bg-[#00FFAA]/20"
                : "border-white/10 bg-white/5"
              }
            `}
          >
            {i < currentCorner ? (
              <svg className="w-6 h-6 text-[#00FFAA]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <span className="text-2xl">{c.icon}</span>
            )}
          </div>
          {i === currentCorner && (
            <p className="text-[#00FFAA] text-xs font-bold text-center mt-2 animate-pulse">
              {c.label}
            </p>
          )}
        </div>
      ))}

      {/* Center instructions */}
      <div className="text-center z-10 max-w-md px-6">
        <h2 className="text-3xl font-bold mb-4 text-white">Calibration</h2>
        <p className="text-neutral-300 mb-6">
          Point your index finger at the{" "}
          <span className="text-[#00FFAA] font-bold">{corner?.label}</span>{" "}
          marker and hold steady for a moment.
        </p>

        {/* Progress ring */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="42"
              fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4"
            />
            <circle
              cx="50" cy="50" r="42"
              fill="none" stroke="#00FFAA" strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${holdProgress * 264} 264`}
              className="transition-all duration-100"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {currentCorner + 1}/4
            </span>
          </div>
        </div>

        {!handResult?.detected && (
          <p className="text-amber-400 text-sm animate-pulse">
            ✋ Show your hand to the camera
          </p>
        )}

        <button
          onClick={onSkip}
          className="mt-6 text-neutral-500 hover:text-neutral-300 text-sm transition-colors cursor-pointer"
        >
          Skip calibration →
        </button>
      </div>
    </div>
  );
}
