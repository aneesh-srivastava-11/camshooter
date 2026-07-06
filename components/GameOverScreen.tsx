"use client";

import { useState, useEffect, useCallback } from "react";
import type { GameSessionResult } from "@/lib/gameEngine";

interface GameOverScreenProps {
  result: GameSessionResult;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

const MODE_LABELS: Record<string, string> = {
  endless: "Endless",
  timeattack: "Time Attack",
  precision: "Precision",
};

export default function GameOverScreen({
  result,
  onPlayAgain,
  onMainMenu,
}: GameOverScreenProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [playerName, setPlayerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Animate score counter
  useEffect(() => {
    const duration = 1500;
    const start = performance.now();
    const target = result.score;

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(target * eased));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
    setTimeout(() => setShowStats(true), 500);
  }, [result.score]);

  const submitScore = useCallback(async () => {
    if (!playerName.trim() || submitting) return;
    setSubmitting(true);

    try {
      // Save session
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: playerName.trim(),
          ...result,
        }),
      });

      // Submit to leaderboard
      await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: playerName.trim(),
          score: result.score,
          mode: result.mode,
        }),
      });

      setSubmitted(true);
    } catch (err) {
      console.error("Failed to submit score:", err);
    } finally {
      setSubmitting(false);
    }
  }, [playerName, result, submitting]);

  const accuracyPct = (result.accuracy * 100).toFixed(1);
  const isGoodAccuracy = result.accuracy >= 0.7;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto py-8">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-lg" />

      <div
        className="relative z-10 w-full max-w-lg mx-4 p-8 rounded-3xl border border-white/10"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
          boxShadow: "0 25px 50px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)",
        }}
      >
        {/* Header */}
        <div className="text-center mb-6">
          <p className="text-neutral-400 text-sm uppercase tracking-widest mb-1">
            {MODE_LABELS[result.mode]} — Game Over
          </p>
          <h2
            className="text-6xl font-black"
            style={{
              background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {animatedScore.toLocaleString()}
          </h2>
          <p className="text-neutral-500 text-sm mt-1">POINTS</p>
        </div>

        {/* Stats grid */}
        <div
          className={`grid grid-cols-2 gap-3 mb-6 transition-all duration-500 ${
            showStats ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <StatCard
            label="Accuracy"
            value={`${accuracyPct}%`}
            color={isGoodAccuracy ? "#00FFAA" : "#FF3B5C"}
          />
          <StatCard
            label="Best Streak"
            value={`🔥 ${result.bestStreak}`}
            color="#FFD700"
          />
          <StatCard
            label="Shots Fired"
            value={`${result.shotsHit}/${result.shotsFired}`}
            color="#00BFFF"
          />
          <StatCard
            label="Avg Reaction"
            value={result.avgReactionMs ? `${result.avgReactionMs}ms` : "—"}
            color="#A855F7"
          />
          <StatCard
            label="Max Difficulty"
            value={`Level ${result.difficultyMax}`}
            color="#FF6B35"
          />
          <StatCard
            label="Mode"
            value={MODE_LABELS[result.mode]}
            color="#FFFFFF"
          />
        </div>

        {/* Submit to leaderboard */}
        {!submitted ? (
          <div className="mb-6">
            <label className="text-sm text-neutral-400 block mb-2">
              Submit your score to the leaderboard
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name..."
                maxLength={20}
                className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10
                  text-white placeholder:text-neutral-500 outline-none
                  focus:border-[#00FFAA]/50 focus:ring-1 focus:ring-[#00FFAA]/30
                  transition-all"
                onKeyDown={(e) => e.key === "Enter" && submitScore()}
              />
              <button
                onClick={submitScore}
                disabled={!playerName.trim() || submitting}
                className="px-6 py-3 rounded-xl font-bold text-black transition-all
                  hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100
                  cursor-pointer disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
                }}
              >
                {submitting ? "..." : "SUBMIT"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6 text-center py-3 rounded-xl bg-[#00FFAA]/10 border border-[#00FFAA]/20">
            <p className="text-[#00FFAA] font-medium">
              ✓ Score submitted successfully!
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onPlayAgain}
            className="flex-1 py-3.5 rounded-xl font-bold text-black text-lg transition-all
              hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
            }}
          >
            PLAY AGAIN
          </button>
          <button
            onClick={onMainMenu}
            className="flex-1 py-3.5 rounded-xl font-bold text-white/80 text-lg
              border border-white/10 hover:border-white/20 hover:bg-white/5
              transition-all cursor-pointer"
          >
            MENU
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
      <p className="text-xs text-neutral-500 uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-lg font-bold" style={{ color }}>
        {value}
      </p>
    </div>
  );
}
