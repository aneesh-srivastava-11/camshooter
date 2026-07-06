"use client";

import { useState, useEffect } from "react";
import { getSettings, updateSettings, type GameSettings } from "@/lib/gameEngine";
import { setVolume } from "@/lib/audio";

interface SettingsModalProps {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const [settings, setSettings] = useState<GameSettings>(getSettings());

  useEffect(() => {
    updateSettings(settings);
    setVolume(settings.volume);
  }, [settings]);

  const update = (key: keyof GameSettings, value: number | boolean) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />

      <div
        className="relative z-10 w-full max-w-md mx-4 p-8 rounded-3xl border border-white/10"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
          boxShadow: "0 25px 50px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center
              justify-center text-neutral-400 hover:text-white transition-all cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {/* Sensitivity */}
          <SettingSlider
            label="Aim Sensitivity"
            description="Higher = less smoothing, more responsive but jittery"
            value={settings.sensitivity}
            min={0.1}
            max={0.8}
            step={0.05}
            displayValue={`${(settings.sensitivity * 100).toFixed(0)}%`}
            onChange={(v) => update("sensitivity", v)}
          />

          {/* Volume */}
          <SettingSlider
            label="Sound Volume"
            description="Master volume for all sound effects"
            value={settings.volume}
            min={0}
            max={1}
            step={0.05}
            displayValue={`${(settings.volume * 100).toFixed(0)}%`}
            onChange={(v) => update("volume", v)}
          />

          {/* Fire Cooldown */}
          <SettingSlider
            label="Fire Cooldown"
            description="Minimum time between shots (lower = faster fire rate)"
            value={settings.fireCooldownMs}
            min={100}
            max={500}
            step={25}
            displayValue={`${settings.fireCooldownMs}ms`}
            onChange={(v) => update("fireCooldownMs", v)}
          />

          {/* Mirror Camera */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">Mirror Camera</p>
              <p className="text-xs text-neutral-500">
                Flip the webcam feed horizontally
              </p>
            </div>
            <button
              onClick={() => update("mirrorCamera", !settings.mirrorCamera)}
              className={`
                w-12 h-6 rounded-full transition-all duration-300 cursor-pointer
                ${settings.mirrorCamera ? "bg-[#00FFAA]" : "bg-white/10"}
              `}
            >
              <div
                className={`
                  w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300
                  ${settings.mirrorCamera ? "translate-x-6.5" : "translate-x-0.5"}
                `}
              />
            </button>
          </div>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="w-full mt-8 py-3 rounded-xl font-bold text-black transition-all
            hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
          }}
        >
          DONE
        </button>
      </div>
    </div>
  );
}

function SettingSlider({
  label,
  description,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: {
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div>
          <p className="text-sm font-medium text-white">{label}</p>
          <p className="text-xs text-neutral-500">{description}</p>
        </div>
        <span className="text-sm font-mono text-[#00FFAA]">{displayValue}</span>
      </div>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer
          bg-white/10 accent-[#00FFAA]"
      />
    </div>
  );
}
