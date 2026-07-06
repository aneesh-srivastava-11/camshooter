"use client";

import { useState, useEffect } from "react";
import type { GameMode } from "@/lib/gameEngine";

interface StartScreenProps {
  onStartGame: (mode: GameMode) => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: () => void;
}

const MODES: Array<{
  id: GameMode;
  name: string;
  icon: string;
  description: string;
  color: string;
  gradient: string;
}> = [
  {
    id: "endless",
    name: "Endless",
    icon: "♾️",
    description: "Survive as long as you can. 3 lives — miss a shot, lose a life. Hit 10 in a row to earn one back.",
    color: "#00FFAA",
    gradient: "from-emerald-500/20 to-cyan-500/20",
  },
  {
    id: "timeattack",
    name: "Time Attack",
    icon: "⏱️",
    description: "60 seconds on the clock. Score as many points as possible before time runs out.",
    color: "#FFD700",
    gradient: "from-amber-500/20 to-orange-500/20",
  },
  {
    id: "precision",
    name: "Precision",
    icon: "🎯",
    description: "20 shots total. Every bullet counts. Maximize accuracy for the highest score.",
    color: "#A855F7",
    gradient: "from-purple-500/20 to-pink-500/20",
  },
];

// Pre-computed deterministic particle positions to avoid SSR/client hydration mismatch
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  size: (2 + seededRandom(i * 7 + 1) * 4).toFixed(2),
  x: (seededRandom(i * 7 + 2) * 100).toFixed(2),
  y: (seededRandom(i * 7 + 3) * 100).toFixed(2),
  hue: (160 + seededRandom(i * 7 + 4) * 60).toFixed(1),
  alpha: (0.15 + seededRandom(i * 7 + 5) * 0.2).toFixed(3),
  delay: (seededRandom(i * 7 + 6) * 5).toFixed(2),
  duration: (3 + seededRandom(i * 7 + 7) * 4).toFixed(2),
}));

export default function StartScreen({
  onStartGame,
  onOpenSettings,
  onOpenLeaderboard,
}: StartScreenProps) {
  const [selectedMode, setSelectedMode] = useState<GameMode>("endless");
  const [hoveredMode, setHoveredMode] = useState<GameMode | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Animated background particles */}
      {mounted && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {PARTICLES.map((p, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float"
              style={{
                width: `${p.size}px`,
                height: `${p.size}px`,
                left: `${p.x}%`,
                top: `${p.y}%`,
                backgroundColor: `hsla(${p.hue}, 100%, 70%, ${p.alpha})`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Title */}
      <div className="text-center mb-12 z-10">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="w-2 h-2 rounded-full bg-[#00FFAA] animate-pulse shadow-[0_0_12px_#00FFAA]" />
          <span className="text-xs tracking-[0.3em] uppercase text-neutral-400 font-medium">
            Gesture-Controlled
          </span>
          <div className="w-2 h-2 rounded-full bg-[#00FFAA] animate-pulse shadow-[0_0_12px_#00FFAA]" />
        </div>
        <h1
          className="text-7xl md:text-8xl font-black tracking-tight"
          style={{
            background: "linear-gradient(135deg, #00FFAA 0%, #00BFFF 50%, #A855F7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            textShadow: "none",
            filter: "drop-shadow(0 0 30px rgba(0, 255, 170, 0.3))",
          }}
        >
          CAMSHOOTER
        </h1>
        <p className="text-neutral-400 mt-3 text-lg">
          Aim with your finger. Shoot with your thumb.
        </p>
      </div>

      {/* Mode selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl w-full px-6 z-10 mb-8">
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const isHovered = hoveredMode === mode.id;
          return (
            <button
              key={mode.id}
              onClick={() => setSelectedMode(mode.id)}
              onMouseEnter={() => setHoveredMode(mode.id)}
              onMouseLeave={() => setHoveredMode(null)}
              className={`
                relative p-5 rounded-2xl border-2 transition-all duration-300 text-left
                backdrop-blur-md cursor-pointer group
                ${isSelected
                  ? "border-white/30 bg-white/10 scale-[1.03]"
                  : "border-white/8 bg-white/[0.04] hover:border-white/15 hover:bg-white/[0.07]"
                }
              `}
              style={{
                boxShadow: isSelected
                  ? `0 0 30px ${mode.color}22, inset 0 1px 0 rgba(255,255,255,0.1)`
                  : "inset 0 1px 0 rgba(255,255,255,0.05)",
              }}
            >
              {/* Selection indicator */}
              {isSelected && (
                <div
                  className="absolute -top-px left-1/2 -translate-x-1/2 w-12 h-0.5 rounded-full"
                  style={{ backgroundColor: mode.color }}
                />
              )}

              <div className="text-3xl mb-2">{mode.icon}</div>
              <h3
                className="text-lg font-bold mb-1"
                style={{ color: isSelected || isHovered ? mode.color : "#fff" }}
              >
                {mode.name}
              </h3>
              <p className="text-sm text-neutral-400 leading-relaxed">
                {mode.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Start button */}
      <button
        onClick={() => onStartGame(selectedMode)}
        className="
          relative px-12 py-4 rounded-xl font-bold text-lg text-black
          transition-all duration-300 z-10 cursor-pointer
          hover:scale-105 active:scale-95
          shadow-[0_0_30px_rgba(0,255,170,0.3)]
          hover:shadow-[0_0_50px_rgba(0,255,170,0.5)]
        "
        style={{
          background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
        }}
      >
        <span className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          START GAME
        </span>
      </button>

      {/* Bottom nav */}
      <div className="flex gap-6 mt-8 z-10">
        <button
          onClick={onOpenLeaderboard}
          className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors text-sm cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Leaderboard
        </button>
        <button
          onClick={onOpenSettings}
          className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors text-sm cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Settings
        </button>
      </div>

      {/* Desktop notice */}
      <p className="text-neutral-600 text-xs mt-6 z-10">
        Best experienced on desktop with a webcam
      </p>
    </div>
  );
}
