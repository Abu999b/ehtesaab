'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { useApp } from './ctx';
import { addDays, eachDay, monthEnd, monthStart, weekStart } from './dates';

// Persistent per-user list/object (sins, books, goals, reminders...)
export function useStore(key, def) {
  const { uid, readOnly } = useApp();
  const [v, setV] = useState(def);
  const [ok, setOk] = useState(false);
  const t = useRef();
  useEffect(() => {
    if (!uid) return;
    let off = false;
    setOk(false);
    api(`/api/store?key=${key}&uid=${uid}`).then((r) => { if (!off) { setV(r.value ?? def); setOk(true); } }).catch(() => {});
    return () => { off = true; };
    // eslint-disable-next-line
  }, [key, uid]);
  const set = useCallback((nv) => {
    if (readOnly) return;
    setV((prev) => {
      const val = typeof nv === 'function' ? nv(prev) : nv;
      clearTimeout(t.current);
      t.current = setTimeout(() => api('/api/store', { method: 'PUT', body: JSON.stringify({ key, value: val }) }).catch(() => {}), 400);
      return val;
    });
  }, [key, readOnly]);
  return [v, set, ok];
}

// All days between from..to; the currently-open day is overlaid live so percentages update instantly
export function useRange(from, to) {
  const { uid, day, date } = useApp();
  const [m, setM] = useState({});
  useEffect(() => {
    if (!uid) return;
    let off = false;
    api(`/api/range?from=${from}&to=${to}&uid=${uid}`).then((r) => {
      if (off) return;
      const o = {};
      r.days.forEach((x) => { o[x.date] = x.data; });
      setM(o);
    }).catch(() => {});
    return () => { off = true; };
  }, [from, to, uid]);
  return useMemo(() => (date >= from && date <= to ? { ...m, [date]: day } : m), [m, date, day, from, to]);
}

// Week (Mon-Sun) and month containing the selected date
export function usePeriods() {
  const { date } = useApp();
  const ws = weekStart(date), we = addDays(ws, 6), ms = monthStart(date), me = monthEnd(date);
  const days = useRange(ws < ms ? ws : ms, we > me ? we : me);
  const sum = (get, a, b) => eachDay(a, b).reduce((t, x) => t + (+get(days[x] || {}) || 0), 0);
  return { days, ws, we, ms, me, week: (get) => sum(get, ws, we), month: (get) => sum(get, ms, me) };
}
