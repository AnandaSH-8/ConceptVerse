"use client";

import { Camera, Pause, Play, RefreshCw, StepForward } from "lucide-react";

type SceneControlsProps = {
  isPlaying: boolean;
  autoRotate: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  onResetCamera: () => void;
  onToggleAutoRotate: () => void;
};

export function SceneControls({
  isPlaying,
  onTogglePlay,
  onReplay,
  onResetCamera,
  autoRotate,
  onToggleAutoRotate,
}: SceneControlsProps) {
  const btn =
    "inline-flex items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] transition hover:border-[var(--brand)]/50 hover:text-[var(--brand)]";

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--panel-strong)] p-1 shadow-[0_4px_14px_rgba(15,23,42,0.1)]">
      <button type="button" onClick={onTogglePlay} className={btn}>
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5" />
        )}
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button type="button" onClick={onReplay} className={btn}>
        <StepForward className="h-3.5 w-3.5" />
        Replay
      </button>
      <button type="button" onClick={onResetCamera} className={btn}>
        <Camera className="h-3.5 w-3.5" />
        Reset Camera
      </button>
      <button type="button" onClick={onToggleAutoRotate} className={btn}>
        <RefreshCw
          className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`}
        />
        Auto-Rotate
      </button>
    </div>
  );
}
