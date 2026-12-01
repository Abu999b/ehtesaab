import { addDays } from './dates';

export const PRAYERS = [['fajr', 'Fajr'], ['zuhr', 'Zuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];
const PW = { jamaat: 1, alone: 0.8, qaza: 0.4, missed: 0 };
export const sumObj = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const filled = (r) => !!(r && (r.good || r.mistakes || r.improve));

// Daily Ehtesaab score out of 100
export function dayScore(d = {}, goals = {}) {
  const qT = goals.quranWeekly ? goals.quranWeekly / 7 : 1;
  const parts = [
    ['Salah', 35, PRAYERS.reduce((s, [k]) => s + (PW[d.namaz?.[k]] || 0), 0) / 5],
    ['Qur\u2019an', 15, Math.min(1, (+d.quran?.pages || 0) / qT)],
    ['Mutalla', 10, sumObj(d.mutalla) > 0 ? 1 : 0],
    ['Exercise', 10, Math.min(1, sumObj(d.health) / 20)],
    ['Sleep', 15, (d.sleep?.before11 ? 0.5 : 0) + (d.sleep?.fajrOk ? 0.5 : 0)],
    ['Career', 5, d.career?.shortWork || d.career?.longWork ? 1 : 0],
    ['Reflection', 5, filled(d.reflection) ? 1 : 0],
    ['Time saved', 5, d.timewaste ? Math.max(0, 1 - sumObj(d.timewaste) / 3) : 0],
  ].map(([name, max, f]) => ({ name, max, got: Math.round(max * f * 10) / 10 }));
  return { parts, total: Math.round(parts.reduce((a, p) => a + p.got, 0)) };
}

export const HABITS = [
  { k: 'salah', l: 'Salah', href: '/namaz', ok: (d) => PRAYERS.every(([k]) => d.namaz?.[k] && d.namaz[k] !== 'missed') },
  { k: 'quran', l: 'Qur\u2019an', href: '/quran', ok: (d) => +d.quran?.pages > 0 },
  { k: 'mutalla', l: 'Mutalla', href: '/mutalla', ok: (d) => sumObj(d.mutalla) > 0 },
  { k: 'exercise', l: 'Exercise', href: '/health', ok: (d) => sumObj(d.health) > 0 },
  { k: 'sleep', l: 'Early sleep', href: '/sleep', ok: (d) => !!(d.sleep?.before11 && d.sleep?.fajrOk) },
  { k: 'reflect', l: 'Reflection', href: '/reflection', ok: (d) => filled(d.reflection) },
];

// consecutive days up to `end` (today counts only if already done)
export function streak(days, ok, end) {
  let c = end;
  if (!ok(days[c] || {})) c = addDays(c, -1);
  let n = 0;
  while (ok(days[c] || {})) { n++; c = addDays(c, -1); }
  return n;
}

export const DEFAULT_REMINDERS = [
  { id: 'r1', label: 'Fajr', time: '05:00', on: true },
  { id: 'r2', label: 'Read Qur\u2019an', time: '06:00', on: true },
  { id: 'r3', label: 'Zuhr', time: '13:00', on: true },
  { id: 'r4', label: 'Asr', time: '16:30', on: true },
  { id: 'r5', label: 'Maghrib', time: '18:00', on: true },
  { id: 'r6', label: 'Isha', time: '19:30', on: true },
  { id: 'r7', label: 'Mutalla time', time: '21:00', on: true },
  { id: 'r10', label: 'Give today\u2019s Ehtesaab', time: '21:00', on: true },
  { id: 'r8', label: 'Daily reflection', time: '22:00', on: true },
  { id: 'r9', label: 'Time to sleep \u2013 before 11', time: '22:30', on: true },
];

export const MODULES = [
  ['namaz', 'Namaz', '🕌'], ['quran', 'Qur\u2019an', '📖'], ['tawbah', 'Tawbah', '🤲'], ['forgive', 'Forgiving others', '🤝'],
  ['tawasee', 'Tawasee', '🕋'], ['youth', 'Youth program', '🧑‍🤝‍🧑'], ['ica', 'ICA program', '📣'], ['dawah', 'Dawah program', '🌙'],
  ['mutalla', 'Mutalla', '📚'], ['health', 'Physical health', '💪'], ['career', 'Career building', '🎯'], ['timewaste', 'Time waste', '⏳'],
  ['sleep', 'Sleep', '😴'], ['reflection', 'Daily reflection', '✍️'], ['missed', 'Missed responsibilities', '⚠️'], ['goals', 'Goals', '🏁'],
  ['calendar', 'Calendar', '📅'], ['reports', 'Reports', '📊'], ['reminders', 'Reminders', '⏰'], ['leaderboard', 'Leaderboard', '🏆'],
].map(([slug, title, icon]) => ({ slug, title, icon }));

// Streak badges: earned the first time the daily-submission streak reaches `days`
export const BADGES = [
  { days: 30, name: 'Steadfast', points: 100, icon: '🥉' },
  { days: 100, name: 'Devoted', points: 400, icon: '🥈' },
  { days: 180, name: 'Resolute', points: 800, icon: '🥇' },
  { days: 365, name: 'One Full Year', points: 2000, icon: '🏅' },
  { days: 500, name: 'Unshaken', points: 3000, icon: '💎' },
  { days: 730, name: 'Two Years', points: 5000, icon: '🌟' },
  { days: 1000, name: 'Thousand Days', points: 10000, icon: '👑' },
];
