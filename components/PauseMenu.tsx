"use client";

interface PauseMenuProps {
  onResume: () => void;
  onQuit: () => void;
}

export default function PauseMenu({ onResume, onQuit }: PauseMenuProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />

      {/* Menu card */}
      <div
        className="relative z-10 w-80 p-8 rounded-3xl border border-white/10 text-center"
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
          boxShadow: "0 25px 50px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)",
        }}
      >
        <h2 className="text-3xl font-bold text-white mb-2">PAUSED</h2>
        <div className="w-12 h-0.5 bg-gradient-to-r from-[#00FFAA] to-[#00BFFF] mx-auto mb-8 rounded-full" />

        <div className="space-y-3">
          <button
            onClick={onResume}
            className="w-full py-3.5 rounded-xl font-bold text-black text-lg transition-all
              hover:scale-105 active:scale-95 cursor-pointer
              shadow-[0_0_20px_rgba(0,255,170,0.3)]"
            style={{
              background: "linear-gradient(135deg, #00FFAA, #00BFFF)",
            }}
          >
            RESUME
          </button>

          <button
            onClick={onQuit}
            className="w-full py-3.5 rounded-xl font-bold text-white/80 text-lg
              border border-white/10 hover:border-white/20 hover:bg-white/5
              transition-all cursor-pointer"
          >
            QUIT TO MENU
          </button>
        </div>
      </div>
    </div>
  );
}
