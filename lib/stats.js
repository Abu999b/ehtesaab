import { dayScore, BADGES } from './score';
import { addDays } from './dates';

// Points = sum of daily scores on submitted days + badge bonus points.
export async function computeStats(d, today) {
  const users = await d.collection('users').find({ role: 'user' }, { projection: { name: 1 } }).toArray();
  const ids = users.map((u) => String(u._id));
  const [days, goalDocs] = await Promise.all([
    d.collection('days').find({ uid: { $in: ids }, 'data.submitted.done': true }, { projection: { uid: 1, date: 1, data: 1 } }).toArray(),
    d.collection('store').find({ uid: { $in: ids }, key: 'goals' }).toArray(),
  ]);
  const goals = Object.fromEntries(goalDocs.map((g) => [g.uid, g.value || {}]));
  const by = {};
  days.forEach((x) => { (by[x.uid] = by[x.uid] || []).push(x); });
  const rows = users.map((u) => {
    const id = String(u._id);
    const list = (by[id] || []).sort((a, b) => (a.date < b.date ? -1 : 1));
    const set = new Set(list.map((x) => x.date));
    let longest = 0, run = 0, prev = null;
    for (const x of list) { run = prev && addDays(prev, 1) === x.date ? run + 1 : 1; longest = Math.max(longest, run); prev = x.date; }
    let c = set.has(today) ? today : addDays(today, -1), current = 0;
    while (set.has(c)) { current++; c = addDays(c, -1); }
    const earned = BADGES.filter((b) => longest >= b.days);
    const dayPts = list.reduce((s, x) => s + dayScore(x.data, goals[id] || {}).total, 0);
    const badgePts = earned.reduce((s, b) => s + b.points, 0);
    return { id, name: u.name, days: list.length, current, longest, badges: earned.map((b) => b.days), dayPts, badgePts, points: dayPts + badgePts, submittedToday: set.has(today) };
  });
  rows.sort((a, b) => b.points - a.points || b.badges.length - a.badges.length || b.longest - a.longest);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
