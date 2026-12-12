import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EIGHT_HOURS_MS,
  advanceLogoIndex,
  clampRemainingMs,
  computeClockHands,
  detectPeriodicEffect,
  formatCountdown,
  getActiveAgendaSession,
  type AgendaItem,
} from './timerLogic';

test('formatCountdown renders 8:00:00.000 cleanly at full duration', () => {
  const parts = formatCountdown(EIGHT_HOURS_MS);
  assert.equal(parts.hours, '08');
  assert.equal(parts.minutes, '00');
  assert.equal(parts.seconds, '00');
  assert.equal(parts.milliseconds, '000');
  assert.equal(parts.progressRatio, 0);
  assert.equal(parts.isComplete, false);
  assert.equal(parts.isFinalMinute, false);
});

test('formatCountdown clamps negative and overflow values safely', () => {
  assert.equal(clampRemainingMs(-500), 0);
  assert.equal(clampRemainingMs(EIGHT_HOURS_MS + 99999), EIGHT_HOURS_MS);

  const zero = formatCountdown(-120);
  assert.equal(zero.hours, '00');
  assert.equal(zero.minutes, '00');
  assert.equal(zero.seconds, '00');
  assert.equal(zero.milliseconds, '000');
  assert.equal(zero.isComplete, true);
  assert.equal(zero.progressRatio, 1);
});

test('formatCountdown formats sub-second precision and final-minute flags accurately', () => {
  const parts = formatCountdown(9_456);
  assert.equal(parts.hours, '00');
  assert.equal(parts.minutes, '00');
  assert.equal(parts.seconds, '09');
  assert.equal(parts.milliseconds, '456');
  assert.equal(parts.isFinalMinute, true);
  assert.equal(parts.isFinalTenSeconds, true);
});

test('computeClockHands calculates exact continuous analog angles', () => {
  // 03:15:30.000 -> second=180deg, minute=93deg, hour=97.75deg
  const sampleDate = new Date(2026, 11, 14, 15, 15, 30, 0);
  const hands = computeClockHands(sampleDate);
  assert.equal(hands.secondDeg, 180);
  assert.equal(hands.minuteDeg, 93);
  assert.equal(hands.hourDeg, 97.75);
  assert.equal(hands.digitalTime, '03:15:30');
  assert.equal(hands.meridiem, 'PM');
  assert.equal(hands.formattedDate, '14 Dec 2026');
});

test('detectPeriodicEffect identifies hourly, quarter-hour, minute, final-minute, and completion crossings', () => {
  const hourly = detectPeriodicEffect(7 * 3_600_000 + 250, 7 * 3_600_000 - 50);
  assert.equal(hourly?.type, 'hourly_resonance');

  const quarter = detectPeriodicEffect(45 * 60_000 + 100, 45 * 60_000 - 10);
  assert.equal(quarter?.type, 'quarter_milestone');

  const minute = detectPeriodicEffect(12 * 60_000 + 100, 12 * 60_000 - 10);
  assert.equal(minute?.type, 'minute_pulse');

  const finalMin = detectPeriodicEffect(60_100, 59_900);
  assert.equal(finalMin?.type, 'final_countdown');

  const complete = detectPeriodicEffect(40, 0);
  assert.equal(complete?.type, 'completion');

  const none = detectPeriodicEffect(50_000, 49_500);
  assert.equal(none, null);
});

test('advanceLogoIndex wraps forward and backward cleanly', () => {
  assert.equal(advanceLogoIndex(5, 6, 1), 0);
  assert.equal(advanceLogoIndex(0, 6, -1), 5);
  assert.equal(advanceLogoIndex(2, 6, 1), 3);
});

test('getActiveAgendaSession resolves current and next session accurately', () => {
  const schedule: AgendaItem[] = [
    { id: '1', timeLabel: '9:00 – 10:00 AM', startMinutes: 540, endMinutes: 600, session: 'Inauguration' },
    { id: '2', timeLabel: '10:00 – 11:30 AM', startMinutes: 600, endMinutes: 690, session: 'Mentoring Round 1' },
  ];
  const during = getActiveAgendaSession(schedule, 565);
  assert.equal(during.current?.session, 'Inauguration');
  assert.equal(during.next?.session, 'Mentoring Round 1');

  const before = getActiveAgendaSession(schedule, 500);
  assert.equal(before.current, null);
  assert.equal(before.next?.session, 'Inauguration');
});
