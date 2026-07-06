"use client";

import { useState, useCallback, useEffect } from "react";
import { useWebcam } from "@/hooks/useWebcam";
import { useHandTracking } from "@/hooks/useHandTracking";
import type { CalibrationData } from "@/lib/aimProcessor";
import type { GameMode, GameEngineState, GameSessionResult } from "@/lib/gameEngine";
import { pauseGame, resumeGame, quitGame } from "@/lib/gameEngine";
import { resumeAudioContext } from "@/lib/audio";
import StartScreen from "@/components/StartScreen";
import CalibrationScreen from "@/components/CalibrationScreen";
import GameCanvas from "@/components/GameCanvas";
import GameOverScreen from "@/components/GameOverScreen";
import LeaderboardScreen from "@/components/LeaderboardScreen";
import PauseMenu from "@/components/PauseMenu";
import SettingsModal from "@/components/SettingsModal";
import HandGuide from "@/components/HandGuide";

type AppScreen =
  | "start"
  | "calibrating"
  | "playing"
  | "gameover"
  | "leaderboard";

export default function Home() {
  const [screen, setScreen] = useState<AppScreen>("start");
  const [gameMode, setGameMode] = useState<GameMode>("endless");
  const [calibration, setCalibration] = useState<CalibrationData | null>(null);
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [gameState, setGameState] = useState<GameEngineState | null>(null);
  const [sessionResult, setSessionResult] = useState<GameSessionResult | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileWarning, setShowMobileWarning] = useState(true);

  const webcam = useWebcam();
  const handTracking = useHandTracking();

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        ) || window.innerWidth < 768
      );
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && screen === "playing") {
        if (isPaused) {
          resumeGame();
          setIsPaused(false);
        } else {
          pauseGame();
          setIsPaused(true);
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [screen, isPaused]);

  // Start game flow
  const handleStartGame = useCallback(
    async (mode: GameMode) => {
      setGameMode(mode);
      resumeAudioContext();

      // Start webcam if not ready
      if (!webcam.isReady) {
        await webcam.start();
      }

      // Initialize hand tracking if not done
      if (!handTracking.isInitialized) {
        await handTracking.initialize();
      }

      setScreen("calibrating");
    },
    [webcam, handTracking]
  );

  const handleCalibrated = useCallback((data: CalibrationData) => {
    setCalibration(data);
    setScreen("playing");
  }, []);

  const handleSkipCalibration = useCallback(() => {
    setCalibration(null);
    setScreen("playing");
  }, []);

  const handleGameStateChange = useCallback((state: GameEngineState) => {
    setGameState(state);
  }, []);

  const handleGameOver = useCallback((result: GameSessionResult) => {
    setSessionResult(result);
    setScreen("gameover");
  }, []);

  const handlePlayAgain = useCallback(() => {
    setScreen("playing");
  }, []);

  const handleMainMenu = useCallback(() => {
    quitGame();
    webcam.stop();
    setScreen("start");
    setIsPaused(false);
  }, [webcam]);

  const handleResume = useCallback(() => {
    resumeGame();
    setIsPaused(false);
  }, []);

  const handleQuit = useCallback(() => {
    quitGame();
    webcam.stop();
    setScreen("start");
    setIsPaused(false);
  }, [webcam]);

  // Sync hand tracking lifecycle with video element mounting and game screen state
  useEffect(() => {
    const video = webcam.videoRef.current;
    const shouldTrack =
      (screen === "calibrating" || screen === "playing") &&
      webcam.isReady &&
      handTracking.isInitialized &&
      video;

    if (shouldTrack) {
      handTracking.startTracking(video);
    } else {
      handTracking.stopTracking();
    }
  }, [screen, webcam.isReady, handTracking.isInitialized, webcam.videoRef.current]);

  return (
    <main className="min-h-screen bg-[#0A0A0F] text-white overflow-hidden relative">
      {/* Mobile warning */}
      {isMobile && showMobileWarning && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <div className="text-6xl mb-4">🖥️</div>
            <h2 className="text-2xl font-bold mb-3">Desktop Recommended</h2>
            <p className="text-neutral-400 mb-6">
              CamShooter uses webcam hand tracking which works best on desktop
              browsers with a proper webcam.
            </p>
            <button
              onClick={() => setShowMobileWarning(false)}
              className="px-8 py-3 rounded-xl font-bold text-black cursor-pointer"
              style={{
                background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
              }}
            >
              Continue Anyway
            </button>
          </div>
        </div>
      )}

      {/* Loading overlay for hand tracking init */}
      {handTracking.isLoading && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-3 border-white/20 border-t-[#00FFAA] rounded-full animate-spin mb-4" />
          <p className="text-neutral-300 text-lg font-medium">Loading hand tracking model...</p>
          <p className="text-neutral-500 text-sm mt-2">This may take a few seconds</p>
        </div>
      )}

      {/* Webcam error */}
      {webcam.error && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex flex-col items-center justify-center p-6">
          <div className="text-5xl mb-4">📷</div>
          <h2 className="text-xl font-bold mb-2 text-red-400">Camera Error</h2>
          <p className="text-neutral-400 text-center max-w-md mb-6">{webcam.error}</p>
          <button
            onClick={() => webcam.start()}
            className="px-8 py-3 rounded-xl font-bold text-black cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Hand tracking error */}
      {handTracking.error && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex flex-col items-center justify-center p-6">
          <div className="text-5xl mb-4">🤖</div>
          <h2 className="text-xl font-bold mb-2 text-red-400">
            Hand Tracking Error
          </h2>
          <p className="text-neutral-400 text-center max-w-md mb-6">
            {handTracking.error}
          </p>
          <button
            onClick={() => handTracking.initialize()}
            className="px-8 py-3 rounded-xl font-bold text-black cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Screens */}
      {screen === "start" && (
        <StartScreen
          onStartGame={handleStartGame}
          onOpenSettings={() => setShowSettings(true)}
          onOpenLeaderboard={() => setScreen("leaderboard")}
        />
      )}

      {screen === "calibrating" && (
        <div className="relative">
          <CalibrationScreen
            handResult={handTracking.result}
            onCalibrated={handleCalibrated}
            onSkip={handleSkipCalibration}
          />
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
            <HandGuide />
          </div>
        </div>
      )}
 
      {screen === "playing" && (
        <>
          <GameCanvas
            handResult={handTracking.result}
            gameMode={gameMode}
            calibration={calibration}
            mirrorCamera={mirrorCamera}
            onStateChange={handleGameStateChange}
            onGameOver={handleGameOver}
          />
 
          {/* Pause button */}
          <button
            onClick={() => {
              pauseGame();
              setIsPaused(true);
            }}
            className="fixed top-4 right-4 z-40 w-10 h-10 rounded-xl bg-black/40 backdrop-blur-sm
              border border-white/10 flex items-center justify-center text-white/60
              hover:text-white hover:bg-black/60 transition-all cursor-pointer"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          </button>
 
          {isPaused && (
            <PauseMenu onResume={handleResume} onQuit={handleQuit} />
          )}
        </>
      )}
 
      {screen === "gameover" && sessionResult && (
        <GameOverScreen
          result={sessionResult}
          onPlayAgain={handlePlayAgain}
          onMainMenu={handleMainMenu}
        />
      )}
 
      {screen === "leaderboard" && (
        <LeaderboardScreen onBack={() => setScreen("start")} />
      )}
 
      {/* Root Background Webcam Video */}
      <video
        ref={webcam.videoRef}
        autoPlay
        playsInline
        muted
        className={`fixed inset-0 w-full h-full object-cover transition-all duration-500 pointer-events-none ${
          screen === "calibrating" || screen === "playing" ? "opacity-100 z-0" : "opacity-0 -z-10"
        }`}
        style={{
          transform: mirrorCamera ? "scaleX(-1)" : "none",
          filter: screen === "playing" ? "brightness(0.6) contrast(1.1)" : "brightness(0.8) opacity(0.3)",
        }}
      />
 
      {/* Settings modal (accessible from any screen) */}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </main>
  );
}
