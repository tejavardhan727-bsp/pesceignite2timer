import type { AnalogClockAngles } from '../utils/timerLogic';

interface ArcReactorClockProps {
  clock: AnalogClockAngles;
  pulseKey: number;
  isUrgent?: boolean;
}

const HOUR_MARKS = Array.from({ length: 12 }, (_, i) => i);
const MINUTE_MARKS = Array.from({ length: 60 }, (_, i) => i);

export function ArcReactorClock({ clock, pulseKey, isUrgent = false }: ArcReactorClockProps) {
  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Straight-on Upright Arc Reactor Face (no 3D tilt, no outer thin ring) */}
      <div className="relative flex items-center justify-center">
        {/* Soft ambient warm glow behind the reactor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(212,178,140,0.18) 0%, rgba(168,124,79,0.06) 45%, rgba(5,6,9,0) 72%)',
          }}
        />

        {/* Soft expanding luminous bloom on milestones */}
        {pulseKey > 0 && (
          <div
            key={`wave-${pulseKey}`}
            aria-hidden="true"
            className="animate-milestone-wave pointer-events-none absolute -inset-4 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(212,178,140,0) 56%, rgba(212,178,140,0.36) 70%, rgba(212,178,140,0) 84%)',
            }}
          />
        )}

        {/* Circular Arc Reactor Analog Clock scaled prominently for laptop and presentation viewports */}
        <div
          className="relative aspect-square max-w-full flex items-center justify-center"
          style={{ width: 'clamp(260px, min(30vw, 54vh), 440px)' }}
        >
          <div
            className="relative h-full w-full rounded-full overflow-hidden"
            style={{
              WebkitMaskImage:
                'radial-gradient(circle, rgba(0,0,0,1) 62%, rgba(0,0,0,0.92) 70%, rgba(0,0,0,0.35) 82%, rgba(0,0,0,0) 94%)',
              maskImage:
                'radial-gradient(circle, rgba(0,0,0,1) 62%, rgba(0,0,0,0.92) 70%, rgba(0,0,0,0.35) 82%, rgba(0,0,0,0) 94%)',
            }}
          >
            <img
              src="/assets/aistudio/arc_reactor_6813667a.jpg"
              alt="Arc Reactor live analog clock face"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover scale-[1.06]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(5,6,9,0.04) 42%, rgba(5,6,9,0.48) 100%)',
              }}
            />
          </div>

          {/* Real-Time Analog Clock Hands */}
          <svg
            viewBox="0 0 400 400"
            role="img"
            aria-label={`Live analog clock reading ${clock.digitalTime} ${clock.meridiem}`}
            className="absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient id="bronzeHand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#C69C6D" />
              </linearGradient>
              <filter id="handShadow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000000" floodOpacity="0.88" />
              </filter>
            </defs>

            {/* 60 Subtle Dial Ticks */}
            {MINUTE_MARKS.map((m) => {
              const isHour = m % 5 === 0;
              const angle = m * 6;
              return (
                <line
                  key={m}
                  x1="200"
                  y1={isHour ? '52' : '58'}
                  x2="200"
                  y2={isHour ? '68' : '64'}
                  stroke={isHour ? 'rgba(255, 250, 244, 0.92)' : 'rgba(212, 178, 140, 0.45)'}
                  strokeWidth={isHour ? '2.4' : '1'}
                  strokeLinecap="round"
                  transform={`rotate(${angle} 200 200)`}
                />
              );
            })}

            {/* Cardinal Hour Numerals (12, 3, 6, 9) */}
            {HOUR_MARKS.filter((h) => h % 3 === 0).map((h) => {
              const label = h === 0 ? '12' : String(h);
              const rad = ((h * 30 - 90) * Math.PI) / 180;
              const r = 114;
              const x = 200 + Math.cos(rad) * r;
              const y = 200 + Math.sin(rad) * r;
              return (
                <text
                  key={h}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FAF6F0"
                  fontFamily="Outfit, sans-serif"
                  fontSize="15"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
                >
                  {label}
                </text>
              );
            })}

            {/* Hour Hand */}
            <g transform={`rotate(${clock.hourDeg} 200 200)`} filter="url(#handShadow)">
              <polygon
                points="195.8,214 204.2,214 202.2,118 200,108 197.8,118"
                fill="url(#bronzeHand)"
              />
            </g>

            {/* Minute Hand */}
            <g transform={`rotate(${clock.minuteDeg} 200 200)`} filter="url(#handShadow)">
              <polygon
                points="197,220 203,220 201.4,78 200,68 198.6,78"
                fill="#FFFFFF"
              />
            </g>

            {/* Continuous Sweep Second Hand */}
            <g transform={`rotate(${clock.secondDeg} 200 200)`} filter="url(#handShadow)">
              <line
                x1="200"
                y1="232"
                x2="200"
                y2="64"
                stroke={isUrgent ? '#F0C086' : '#D4B28C'}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="200" cy="228" r="3.8" fill="#D4B28C" />
            </g>

            {/* Center Pinion */}
            <circle cx="200" cy="200" r="8.5" fill="#101218" stroke="#D4B28C" strokeWidth="2.2" />
            <circle cx="200" cy="200" r="3.2" fill="#FFFFFF" />
          </svg>
        </div>
      </div>

      {/* Prominent Local Time Readout */}
      <div className="mt-2 flex flex-col items-center">
        <div
          data-testid="local-time-readout"
          className="flex items-baseline gap-2.5 font-mono tabular-nums tracking-[0.04em]"
        >
          <span className="text-2xl sm:text-3xl lg:text-[2.1rem] font-semibold text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]">
            {clock.digitalTime}
          </span>
          <span className="text-base sm:text-lg lg:text-xl font-semibold text-[#D4B28C] tracking-[0.08em]">
            {clock.meridiem}
          </span>
        </div>
        <span className="mt-0.5 text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#A39E96]">
          Local Time
        </span>
      </div>
    </div>
  );
}
