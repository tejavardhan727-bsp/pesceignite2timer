export const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000; // 28,800,000 ms

export interface CountdownParts {
  hours: string;
  minutes: string;
  seconds: string;
  milliseconds: string;
  totalRemainingMs: number;
  elapsedMs: number;
  progressRatio: number; // 0 at 8:00:00 -> 1 at 0:00:00
  isFinalMinute: boolean;
  isFinalTenSeconds: boolean;
  isComplete: boolean;
}

export interface AnalogClockAngles {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
  digitalTime: string;
  meridiem: 'AM' | 'PM';
  formattedDate: string;
}

export type PeriodicEffectType =
  | 'specular_shine'
  | 'minute_pulse'
  | 'quarter_milestone'
  | 'hourly_resonance'
  | 'final_countdown'
  | 'completion'
  | 'logo_slide';

export interface PeriodicEffectEvent {
  type: PeriodicEffectType;
  label: string;
  detail: string;
}

export interface AgendaItem {
  id: string;
  timeLabel: string;
  startMinutes: number; // minutes since 00:00
  endMinutes: number;
  session: string;
  highlight?: boolean;
  isBuildTime?: boolean;
}

export function clampRemainingMs(ms: number, maxDurationMs = EIGHT_HOURS_MS): number {
  if (!Number.isFinite(ms)) return maxDurationMs;
  if (ms <= 0) return 0;
  if (ms >= maxDurationMs) return maxDurationMs;
  return Math.floor(ms);
}

export function formatCountdown(
  remainingMs: number,
  totalDurationMs = EIGHT_HOURS_MS,
): CountdownParts {
  const clamped = clampRemainingMs(remainingMs, totalDurationMs);
  const hoursNum = Math.floor(clamped / 3_600_000);
  const minutesNum = Math.floor((clamped % 3_600_000) / 60_000);
  const secondsNum = Math.floor((clamped % 60_000) / 1_000);
  const millisNum = clamped % 1_000;

  const elapsedMs = Math.max(0, totalDurationMs - clamped);
  const progressRatio = totalDurationMs > 0 ? Math.min(1, Math.max(0, elapsedMs / totalDurationMs)) : 1;

  return {
    hours: String(hoursNum).padStart(2, '0'),
    minutes: String(minutesNum).padStart(2, '0'),
    seconds: String(secondsNum).padStart(2, '0'),
    milliseconds: String(millisNum).padStart(3, '0'),
    totalRemainingMs: clamped,
    elapsedMs,
    progressRatio,
    isFinalMinute: clamped > 0 && clamped <= 60_000,
    isFinalTenSeconds: clamped > 0 && clamped <= 10_000,
    isComplete: clamped === 0,
  };
}

export function computeClockHands(date: Date): AnalogClockAngles {
  const hours24 = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const millis = date.getMilliseconds();

  const smoothSeconds = seconds + millis / 1000;
  const smoothMinutes = minutes + smoothSeconds / 60;
  const smoothHours = (hours24 % 12) + smoothMinutes / 60;

  const secondDeg = smoothSeconds * 6; // 360 / 60
  const minuteDeg = smoothMinutes * 6;
  const hourDeg = smoothHours * 30; // 360 / 12

  const meridiem: 'AM' | 'PM' = hours24 >= 12 ? 'PM' : 'AM';
  const displayHour = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const digitalTime = `${String(displayHour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const formattedDate = `${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;

  return {
    hourDeg,
    minuteDeg,
    secondDeg,
    digitalTime,
    meridiem,
    formattedDate,
  };
}

/**
 * Detects whether stepping from prevMs down to nextMs crossed a formal
 * milestone boundary (completion, hourly, quarter-hour, final minute, or minute).
 */
export function detectPeriodicEffect(
  prevMs: number,
  nextMs: number,
): PeriodicEffectEvent | null {
  if (nextMs >= prevMs) return null;

  if (prevMs > 0 && nextMs <= 0) {
    return {
      type: 'completion',
      label: 'Time Concluded',
      detail: 'The 8-hour IGNITE 2.0 innovation sprint has reached 00:00:00.000.',
    };
  }

  // Final minute entry
  if (prevMs > 60_000 && nextMs <= 60_000) {
    return {
      type: 'final_countdown',
      label: 'Final Minute',
      detail: '60 seconds remaining — final polish and prototype freeze.',
    };
  }

  // Hourly boundary (e.g., crossing 7:00:00, 6:00:00 ... 1:00:00)
  const prevHourBucket = Math.floor((prevMs - 1) / 3_600_000);
  const nextHourBucket = Math.floor((nextMs - 1) / 3_600_000);
  if (nextHourBucket < prevHourBucket && prevHourBucket >= 1) {
    const hoursLeft = prevHourBucket;
    return {
      type: 'hourly_resonance',
      label: `${hoursLeft} ${hoursLeft === 1 ? 'Hour' : 'Hours'} Remaining`,
      detail: `Hourly harmonic resonance triggered at ${String(hoursLeft).padStart(2, '0')}:00:00.`,
    };
  }

  // Quarter-hour milestone (every 15 minutes)
  const prevQuarter = Math.floor((prevMs - 1) / 900_000);
  const nextQuarter = Math.floor((nextMs - 1) / 900_000);
  if (nextQuarter < prevQuarter) {
    const totalMins = prevQuarter * 15;
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return {
      type: 'quarter_milestone',
      label: `${h}h ${String(m).padStart(2, '0')}m Checkpoint`,
      detail: '15-minute formal milestone pulse wave completed.',
    };
  }

  // Minute boundary pulse
  const prevMinute = Math.floor((prevMs - 1) / 60_000);
  const nextMinute = Math.floor((nextMs - 1) / 60_000);
  if (nextMinute < prevMinute) {
    return {
      type: 'minute_pulse',
      label: 'Minute Cadence Pulse',
      detail: 'Automated 60-second architectural ring shimmer.',
    };
  }

  return null;
}

export function advanceLogoIndex(currentIndex: number, total: number, step = 1): number {
  if (total <= 0) return 0;
  return ((currentIndex + step) % total + total) % total;
}

export function getActiveAgendaSession(
  schedule: AgendaItem[],
  minutesSinceMidnight: number,
): { current: AgendaItem | null; next: AgendaItem | null } {
  for (let i = 0; i < schedule.length; i++) {
    const item = schedule[i];
    if (minutesSinceMidnight >= item.startMinutes && minutesSinceMidnight < item.endMinutes) {
      return {
        current: item,
        next: schedule[i + 1] ?? null,
      };
    }
    if (minutesSinceMidnight < item.startMinutes) {
      return {
        current: null,
        next: item,
      };
    }
  }
  return {
    current: null,
    next: null,
  };
}
