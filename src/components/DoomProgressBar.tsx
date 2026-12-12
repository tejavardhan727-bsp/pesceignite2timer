import { DR_DOOM_SRC } from '../data/igniteEvent';

interface DoomProgressBarProps {
  progressRatio: number; // 0 (start, 8:00:00) -> 1 (complete, 0:00:00)
  isRunning: boolean;
}

export function DoomProgressBar({ progressRatio, isRunning }: DoomProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, progressRatio));
  const percentNum = clamped * 100;
  const percentText = percentNum.toFixed(1);

  return (
    <div
      data-testid="doom-progress-bar"
      className="relative mt-4 lg:mt-5 w-full select-none px-4 sm:px-5"
    >
      {/* Top completion readout */}
      <div className="mb-1 flex items-baseline justify-between text-xs tabular-nums">
        <span className="tracking-[0.16em] uppercase text-[#C69C6D] font-medium">
          Completion Level
        </span>
        <span className="font-mono text-sm font-medium text-white">
          {percentText}%
        </span>
      </div>

      {/* Horizontal Progress Track with Cute Dr. Doom perched directly above the progress dot */}
      <div className="relative pt-[54px] sm:pt-[60px] pb-1.5">
        {/* Cute Dr. Doom (transparent background) riding directly above the dot point */}
        <div
          className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 transition-[left] duration-150 ease-out flex flex-col items-center"
          style={{ left: `${percentNum}%` }}
        >
          <img
            src={DR_DOOM_SRC}
            alt="Dr. Doom completion indicator"
            referrerPolicy="no-referrer"
            className={`h-[48px] sm:h-[54px] w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.9)] ${
              isRunning ? 'animate-doom-bob' : ''
            }`}
          />
        </div>

        {/* Clean Horizontal Completion Bar (no rope — shows completed progress directly) */}
        <div className="relative h-[10px] w-full rounded-full bg-white/10 border border-white/12 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
          {/* Completed Progress Fill */}
          <div
            className="h-full rounded-full transition-[width] duration-150 ease-out"
            style={{
              width: `${percentNum}%`,
              background:
                'linear-gradient(90deg, #4B321C 0%, #9A6B3E 52%, #E5C69F 100%)',
              boxShadow: '0 0 14px rgba(212, 178, 140, 0.5)',
            }}
          />

          {/* Glowing Leading Dot Point directly beneath Dr. Doom */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-30 flex items-center justify-center transition-[left] duration-150 ease-out"
            style={{ left: `${percentNum}%` }}
          >
            <span className="h-4 w-4 rounded-full border-2 border-[#FFF8EE] bg-[#C69C6D] shadow-[0_0_14px_rgba(229,198,159,0.9)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
