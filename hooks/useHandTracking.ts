"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import {
  initHandTracking,
  detectHand,
  destroyHandTracking,
  type HandDetectionResult,
} from "@/lib/handTracking";

interface HandTrackingState {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  result: HandDetectionResult | null;
  initialize: () => Promise<void>;
  startTracking: (videoElement: HTMLVideoElement) => void;
  stopTracking: () => void;
}

export function useHandTracking(): HandTrackingState {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HandDetectionResult | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const trackingRef = useRef(false);

  const initialize = useCallback(async () => {
    if (isInitialized || isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      await initHandTracking();
      setIsInitialized(true);
    } catch (err) {
      setError(
        `Failed to load hand tracking model: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, isLoading]);

  const startTracking = useCallback(
    (videoElement: HTMLVideoElement) => {
      if (!isInitialized || trackingRef.current) return;
      trackingRef.current = true;

      const loop = () => {
        if (!trackingRef.current) return;

        if (videoElement.readyState >= 2) {
          const detection = detectHand(videoElement, performance.now());
          setResult(detection);
        }

        animFrameRef.current = requestAnimationFrame(loop);
      };

      animFrameRef.current = requestAnimationFrame(loop);
    },
    [isInitialized]
  );

  const stopTracking = useCallback(() => {
    trackingRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      trackingRef.current = false;
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      destroyHandTracking();
    };
  }, []);

  return {
    isInitialized,
    isLoading,
    error,
    result,
    initialize,
    startTracking,
    stopTracking,
  };
}
