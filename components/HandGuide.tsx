"use client";

export default function HandGuide() {
  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <div className="grid grid-cols-2 gap-6 max-w-md">
        {/* Aim gesture */}
        <div className="text-center p-4 rounded-2xl bg-white/[0.03] border border-white/5">
          <div className="text-5xl mb-3">👆</div>
          <h3 className="text-sm font-bold text-[#00FFAA] mb-1">AIM</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Point your index finger at the screen to move the crosshair
          </p>
        </div>

        {/* Fire gesture */}
        <div className="text-center p-4 rounded-2xl bg-white/[0.03] border border-white/5">
          <div className="text-5xl mb-3">👍</div>
          <h3 className="text-sm font-bold text-[#FF3B5C] mb-1">FIRE</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Fold your thumb inward to shoot at the target
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 text-neutral-500 text-xs">
        <div className="w-8 h-px bg-white/10" />
        <span>Keep your hand visible to the camera at all times</span>
        <div className="w-8 h-px bg-white/10" />
      </div>
    </div>
  );
}
