"use client";

import { Camera, Pause, Play, RefreshCw, StepForward } from "lucide-react";

type SceneControlsProps = {
  cameraOnly?: boolean;
  isPlaying: boolean;
  autoRotate: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  onResetCamera: () => void;
  onToggleAutoRotate: () => void;
};

export function SceneControls({
  cameraOnly,
  isPlaying,
  onTogglePlay,
  onReplay,
  onResetCamera,
  autoRotate,
  onToggleAutoRotate,
}: SceneControlsProps) {
  const btn =
    "inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-1 py-2 text-sm sm:px-3 font-semibold text-[var(--text)] transition hover:border-[var(--brand)]/50 hover:text-[var(--brand)]";

  return (
    <div className="grid grid-cols-2 items-stretch gap-1.5 rounded-2xl sm:flex sm:flex-wrap sm:justify-center sm:rounded-full border border-[var(--border)] bg-[var(--panel-strong)] p-1 shadow-[0_4px_14px_rgba(15,23,42,0.1)]">
      {!cameraOnly && <>
      <button type="button" onClick={onTogglePlay} className={btn}>
        {isPlaying ? (
          <Pause className="h-4 w-4 shrink-0" />
        ) : (
          <Play className="h-4 w-4 shrink-0" />
        )}
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button type="button" onClick={onReplay} className={btn}>
        <StepForward className="h-4 w-4 shrink-0" />
        Replay
      </button>
      </>}
      <button type="button" onClick={onResetCamera} className={btn}>
        <Camera className="h-4 w-4 shrink-0" />
        Reset Camera
      </button>
      <button type="button" aria-pressed={autoRotate} onClick={onToggleAutoRotate} className={btn}>
        <RefreshCw
          className={`h-4 w-4 shrink-0 ${autoRotate ? "animate-spin" : ""}`}
        />
        Auto-Rotate
      </button>
    </div>
  );
}
