"use client";

import { useRef, useEffect, useCallback } from "react";
import {
  initGameEngine,
  startGame,
  feedLandmarks,
  setCalibration,
  destroyGameEngine,
  updateSettings,
  type GameMode,
  type GameEngineState,
  type GameSessionResult,
} from "@/lib/gameEngine";
import type { CalibrationData } from "@/lib/aimProcessor";
import type { HandDetectionResult } from "@/lib/handTracking";

interface GameCanvasProps {
  handResult: HandDetectionResult | null;
  gameMode: GameMode;
  calibration: CalibrationData | null;
  mirrorCamera: boolean;
  onStateChange: (state: GameEngineState) => void;
  onGameOver: (result: GameSessionResult) => void;
}

export default function GameCanvas({
  handResult,
  gameMode,
  calibration,
  mirrorCamera,
  onStateChange,
  onGameOver,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initializedRef = useRef(false);

  // Resize canvas
  const updateCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.parentElement?.getBoundingClientRect();
    if (rect) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
  }, []);

  // Initialize game engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || initializedRef.current) return;

    updateCanvasSize();
    initGameEngine(canvas, onStateChange, onGameOver);
    initializedRef.current = true;

    if (calibration) {
      setCalibration(calibration);
    }

    updateSettings({ mirrorCamera });
    startGame(gameMode);

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize();
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    return () => {
      resizeObserver.disconnect();
      destroyGameEngine();
      initializedRef.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Feed hand data to game engine
  useEffect(() => {
    if (handResult) {
      feedLandmarks(
        handResult.landmarks,
        handResult.detected
      );
    }
  }, [handResult]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)",
        }}
      />

      {/* Game canvas overlay */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-20"
        style={{ cursor: "none" }}
      />
    </div>
  );
}
