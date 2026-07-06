"use client";

import { useRef, useState, useCallback, useEffect } from "react";

interface WebcamState {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isReady: boolean;
  error: string | null;
  start: () => Promise<void>;
  stop: () => void;
  stream: MediaStream | null;
}

export function useWebcam(): WebcamState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const start = useCallback(async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
      setIsReady(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch((err) => console.error("Error playing video:", err));
      }
    } catch (err) {
      if (err instanceof DOMException) {
        switch (err.name) {
          case "NotAllowedError":
            setError(
              "Camera permission denied. Please allow camera access in your browser settings and refresh."
            );
            break;
          case "NotFoundError":
            setError("No camera found. Please connect a webcam and try again.");
            break;
          case "NotReadableError":
            setError(
              "Camera is in use by another application. Close other apps using the camera and try again."
            );
            break;
          default:
            setError(`Camera error: ${err.message}`);
        }
      } else {
        setError("Failed to access camera. Please check your permissions.");
      }
    }
  }, []);

  const stop = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  }, [stream]);

  // Sync stream to video element whenever it mounts or updates
  useEffect(() => {
    const video = videoRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      video.play().catch((err) => console.error("Error auto-playing video:", err));
    }
  });

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  return { videoRef, isReady, error, start, stop, stream };
}
