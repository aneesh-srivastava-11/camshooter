"use client";

import { useState, useEffect, useCallback } from "react";
import type { GameMode } from "@/lib/gameEngine";

interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  mode: string;
  createdAt: string;
}

interface LeaderboardScreenProps {
  onBack: () => void;
}

const MODES: Array<{ id: GameMode; label: string; color: string }> = [
  { id: "endless", label: "Endless", color: "#00FFAA" },
  { id: "timeattack", label: "Time Attack", color: "#FFD700" },
  { id: "precision", label: "Precision", color: "#A855F7" },
];

const RANK_STYLES = [
  { emoji: "🥇", color: "#FFD700", glow: "rgba(255,215,0,0.3)" },
  { emoji: "🥈", color: "#C0C0C0", glow: "rgba(192,192,192,0.2)" },
  { emoji: "🥉", color: "#CD7F32", glow: "rgba(205,127,50,0.2)" },
];

export default function LeaderboardScreen({ onBack }: LeaderboardScreenProps) {
  const [activeMode, setActiveMode] = useState<GameMode>("endless");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async (mode: GameMode) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leaderboard?mode=${mode}&limit=10`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setEntries(data.entries || []);
    } catch {
      setError("Failed to load leaderboard");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(activeMode);
  }, [activeMode, fetchLeaderboard]);

  const modeConfig = MODES.find((m) => m.id === activeMode)!;

  return (
    <div className="min-h-screen flex flex-col items-center pt-16 pb-8 px-4">
      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-6 left-6 flex items-center gap-2 text-neutral-400 hover:text-white
          transition-colors text-sm cursor-pointer z-10"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      {/* Title */}
      <h1
        className="text-4xl font-black mb-8"
        style={{
          background: `linear-gradient(135deg, ${modeConfig.color}, #00BFFF)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        LEADERBOARD
      </h1>

      {/* Mode tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/5 mb-8">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setActiveMode(mode.id)}
            className={`
              px-5 py-2.5 rounded-lg font-medium text-sm transition-all cursor-pointer
              ${activeMode === mode.id
                ? "bg-white/10 text-white shadow-lg"
                : "text-neutral-400 hover:text-neutral-200"
              }
            `}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Leaderboard table */}
      <div className="w-full max-w-xl">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#00FFAA] rounded-full animate-spin mx-auto mb-3" />
            <p className="text-neutral-500">Loading...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-neutral-400">{error}</p>
            <button
              onClick={() => fetchLeaderboard(activeMode)}
              className="mt-3 text-[#00FFAA] hover:underline text-sm cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">🏆</p>
            <p className="text-neutral-400">No scores yet. Be the first!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry, i) => {
              const rankStyle = i < 3 ? RANK_STYLES[i] : null;
              return (
                <div
                  key={entry.id}
                  className={`
                    flex items-center gap-4 p-4 rounded-xl border transition-all
                    ${i < 3
                      ? "border-white/10 bg-white/[0.04]"
                      : "border-white/5 bg-white/[0.02]"
                    }
                  `}
                  style={{
                    boxShadow: rankStyle
                      ? `inset 0 0 20px ${rankStyle.glow}`
                      : undefined,
                    animationDelay: `${i * 50}ms`,
                  }}
                >
                  {/* Rank */}
                  <div className="w-10 text-center">
                    {rankStyle ? (
                      <span className="text-2xl">{rankStyle.emoji}</span>
                    ) : (
                      <span className="text-neutral-500 font-bold text-lg">
                        {i + 1}
                      </span>
                    )}
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p
                      className="font-bold truncate"
                      style={{ color: rankStyle?.color || "#fff" }}
                    >
                      {entry.playerName}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <p
                      className="text-xl font-black"
                      style={{ color: modeConfig.color }}
                    >
                      {entry.score.toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
