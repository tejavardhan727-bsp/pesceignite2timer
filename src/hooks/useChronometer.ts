import { useCallback, useEffect, useRef, useState } from 'react';
import { PARTNER_LOGOS } from '../data/igniteEvent';
import {
  EIGHT_HOURS_MS,
  advanceLogoIndex,
  clampRemainingMs,
  computeClockHands,
  detectPeriodicEffect,
  formatCountdown,
  type AnalogClockAngles,
  type CountdownParts,
  type PeriodicEffectEvent,
} from '../utils/timerLogic';

export interface EffectLogEntry {
  id: number;
  timestamp: string;
  label: string;
  detail: string;
}

interface UseChronometerOptions {
  storageKey?: string;
  initialRunning?: boolean;
  autoEffects?: boolean;
  logoIntervalMs?: number;
  shineIntervalMs?: number;
}

interface PersistedTimerState {
  remainingMs: number;
  isRunning: boolean;
  savedAt: number;
}

function loadPersistedState(storageKey?: string): { remainingMs: number; isRunning: boolean } | null {
  if (!storageKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedTimerState;
    if (typeof parsed.remainingMs !== 'number') return null;
    if (parsed.isRunning && typeof parsed.savedAt === 'number') {
      const elapsedSinceSave = Math.max(0, Date.now() - parsed.savedAt);
      const adjusted = clampRemainingMs(parsed.remainingMs - elapsedSinceSave);
      return { remainingMs: adjusted, isRunning: adjusted > 0 };
    }
    return {
      remainingMs: clampRemainingMs(parsed.remainingMs),
      isRunning: Boolean(parsed.isRunning) && parsed.remainingMs > 0,
    };
  } catch {
    return null;
  }
}

export function useChronometer(options: UseChronometerOptions = {}) {
  const {
    storageKey,
    initialRunning = false,
    autoEffects: initialAutoEffects = true,
    logoIntervalMs = 4800,
    shineIntervalMs = 9000,
  } = options;

  const restored = loadPersistedState(storageKey);

  const [remainingMs, setRemainingMs] = useState<number>(
    restored ? restored.remainingMs : EIGHT_HOURS_MS,
  );
  const [isRunning, setIsRunning] = useState<boolean>(
    restored ? restored.isRunning : initialRunning,
  );
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [autoEffects, setAutoEffects] = useState<boolean>(initialAutoEffects);
  const [starDriftEnabled, setStarDriftEnabled] = useState<boolean>(true);

  const [clock, setClock] = useState<AnalogClockAngles>(() => computeClockHands(new Date()));
  const [activeLogoIndex, setActiveLogoIndex] = useState<number>(0);
  const [shineKey, setShineKey] = useState<number>(1);
  const [pulseKey, setPulseKey] = useState<number>(0);
  const [activeBanner, setActiveBanner] = useState<PeriodicEffectEvent | null>(null);
  const [effectLogs, setEffectLogs] = useState<EffectLogEntry[]>([
    {
      id: 1,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      label: 'System Initialized',
      detail: '8-hour IGNITE 2.0 chronometer armed with automated specular sweep and partner slide cycle.',
    },
  ]);

  const remainingRef = useRef(remainingMs);
  const isRunningRef = useRef(isRunning);
  const speedRef = useRef(speedMultiplier);
  const autoEffectsRef = useRef(autoEffects);
  const bannerTimerRef = useRef<number | null>(null);
  const logIdRef = useRef<number>(2);

  remainingRef.current = remainingMs;
  isRunningRef.current = isRunning;
  speedRef.current = speedMultiplier;
  autoEffectsRef.current = autoEffects;

  const pushLog = useCallback((label: string, detail: string) => {
    const id = logIdRef.current++;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setEffectLogs((prev) => [{ id, timestamp, label, detail }, ...prev.slice(0, 5)]);
  }, []);

  const showBanner = useCallback((event: PeriodicEffectEvent, durationMs = 4200) => {
    setActiveBanner(event);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setActiveBanner(null);
    }, durationMs);
  }, []);

  const triggerShine = useCallback(
    (source = 'Manual') => {
      setShineKey((k) => k + 1);
      pushLog('Specular Shine Sweep', `${source} metallic highlight reflection swept across countdown numerals.`);
    },
    [pushLog],
  );

  const triggerPulse = useCallback(
    (event: PeriodicEffectEvent) => {
      setPulseKey((k) => k + 1);
      setShineKey((k) => k + 1);
      showBanner(event, event.type === 'hourly_resonance' || event.type === 'completion' ? 5400 : 3800);
      pushLog(event.label, event.detail);
    },
    [pushLog, showBanner],
  );

  const cycleLogo = useCallback(
    (step = 1, manual = false) => {
      setActiveLogoIndex((prev) => {
        const next = advanceLogoIndex(prev, PARTNER_LOGOS.length, step);
        if (manual) {
          const logo = PARTNER_LOGOS[next];
          pushLog('Partner Logo Slide', `Transitioned partner spotlight to ${logo.name}.`);
        }
        return next;
      });
    },
    [pushLog],
  );

  const selectLogoIndex = useCallback(
    (index: number) => {
      const clamped = advanceLogoIndex(index, PARTNER_LOGOS.length, 0);
      setActiveLogoIndex(clamped);
    },
    [],
  );

  // Persist timer state for Official Event page
  useEffect(() => {
    if (!storageKey) return;
    try {
      const payload: PersistedTimerState = {
        remainingMs,
        isRunning,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, isRunning, Math.floor(remainingMs / 1000)]);

  // High-resolution wall-clock delta loop for both 8-hour countdown and real-time analog clock
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();
    let lastUiPush = 0;

    const loop = (now: number) => {
      const delta = Math.min(Math.max(now - lastPerf, 0), 250);
      lastPerf = now;

      if (isRunningRef.current && remainingRef.current > 0) {
        const prev = remainingRef.current;
        const next = clampRemainingMs(prev - delta * speedRef.current);
        remainingRef.current = next;

        if (autoEffectsRef.current) {
          const periodic = detectPeriodicEffect(prev, next);
          if (periodic) {
            triggerPulse(periodic);
          }
        }

        if (next === 0) {
          isRunningRef.current = false;
          setIsRunning(false);
        }
      }

      // Push React state at ~30Hz (~33ms) so milliseconds and sweep hand stay super fluid
      // while remaining gentle on CPU in software-WebGL environments
      if (now - lastUiPush >= 33) {
        lastUiPush = now;
        setRemainingMs(remainingRef.current);
        setClock(computeClockHands(new Date()));
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, [triggerPulse]);

  // Automated Periodic Specular Shine Sweep
  useEffect(() => {
    if (!autoEffects) return;
    const id = window.setInterval(() => {
      setShineKey((k) => k + 1);
    }, shineIntervalMs);
    return () => window.clearInterval(id);
  }, [autoEffects, shineIntervalMs]);

  // Automated Timed Partner Logo Slide Carousel
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveLogoIndex((prev) => advanceLogoIndex(prev, PARTNER_LOGOS.length, 1));
    }, logoIntervalMs);
    return () => window.clearInterval(id);
  }, [logoIntervalMs]);

  const toggleRunning = useCallback(() => {
    setIsRunning((prev) => {
      if (!prev && remainingRef.current <= 0) {
        remainingRef.current = EIGHT_HOURS_MS;
        setRemainingMs(EIGHT_HOURS_MS);
      }
      const next = !prev;
      isRunningRef.current = next;
      return next;
    });
  }, []);

  const resetTimer = useCallback(
    (targetMs = EIGHT_HOURS_MS, autoStart = false) => {
      const clamped = clampRemainingMs(targetMs);
      remainingRef.current = clamped;
      setRemainingMs(clamped);
      isRunningRef.current = autoStart;
      setIsRunning(autoStart);
      setActiveBanner(null);
      if (clamped === EIGHT_HOURS_MS) {
        pushLog('Chronometer Reset', 'Restored countdown duration to 08:00:00.000.');
      } else {
        const parts = formatCountdown(clamped);
        pushLog(
          'Time Checkpoint Loaded',
          `Positioned sample countdown at ${parts.hours}:${parts.minutes}:${parts.seconds}.${parts.milliseconds}.`,
        );
      }
    },
    [pushLog],
  );

  const countdown: CountdownParts = formatCountdown(remainingMs);

  return {
    countdown,
    clock,
    isRunning,
    speedMultiplier,
    setSpeedMultiplier,
    autoEffects,
    setAutoEffects,
    starDriftEnabled,
    setStarDriftEnabled,
    activeLogoIndex,
    selectLogoIndex,
    cycleLogo,
    shineKey,
    pulseKey,
    activeBanner,
    effectLogs,
    toggleRunning,
    resetTimer,
    triggerShine,
    triggerPulse,
  };
}
