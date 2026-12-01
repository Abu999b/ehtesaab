'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Ctx } from '@/lib/ctx';
import { api } from '@/lib/api';
import { addDays, pretty, today } from '@/lib/dates';
import { DEFAULT_REMINDERS } from '@/lib/score';

const p2 = (n) => String(n).padStart(2, '0');

function Runner({ uid, toast }) {
  useEffect(() => {
    let last = '';
    const fired = {};
    const t = setInterval(async () => {
      const n = new Date();
      const hm = `${p2(n.getHours())}:${p2(n.getMinutes())}`;
      if (hm === last) return;
      last = hm;
      try {
        const { value } = await api(`/api/store?key=reminders&uid=${uid}`);
        (value || DEFAULT_REMINDERS).forEach((x) => {
          const k = today() + x.id;
          if (x.on && x.time === hm && !fired[k]) {
            fired[k] = 1;
            toast('\u23F0 ' + x.label);
            if ('Notification' in window && Notification.permission === 'granted')
              navigator.serviceWorker?.ready.then((r) => r.showNotification('Ehtesaab', { body: x.label, icon: '/icon-192.png' }));
          }
        });
      } catch {}
    }, 10000);
    return () => clearInterval(t);
  }, [uid, toast]);
  return null;
}

export default function Shell({ children }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState(null);
  const [date, setDate] = useState(today());
  const [view, setViewS] = useState(undefined); // admin: user being viewed (null = none)
  const [day, setDay] = useState({});
  const [msg, setMsg] = useState('');
  const [notes, setNotes] = useState([]);
  const timers = useRef({});

  useEffect(() => {
    api('/api/me').then((r) => setUser(r.user)).catch(() => router.replace('/login'));
    try { setViewS(JSON.parse(localStorage.getItem('eh_view') || 'null')); } catch { setViewS(null); }
  }, [router]);

  const setView = (v) => { setViewS(v); v ? localStorage.setItem('eh_view', JSON.stringify(v)) : localStorage.removeItem('eh_view'); };
  const admin = user?.role === 'admin';
  const uid = admin ? view?.id : user?.id;
  const readOnly = admin;

  // Pages that work without a selected user. Everything else shows a user's data.
  const NO_USER_OK = ['/admin', '/more', '/leaderboard'];
  const needsUser = admin && view === null && !NO_USER_OK.includes(path);
  // Only the home dashboard bounces to the users list; other pages show a prompt instead.
  useEffect(() => { if (user && admin && view === null && path === '/') router.replace('/admin'); }, [user, admin, view, path, router]);

  useEffect(() => {
    if (!uid) { setDay({}); return; }
    let off = false;
    api(`/api/day?date=${date}&uid=${uid}`).then((r) => { if (!off) setDay(r.data || {}); }).catch(() => {});
    return () => { off = true; };
  }, [date, uid]);

  const toast = useCallback((m) => { setMsg(m); setTimeout(() => setMsg(''), 5000); }, []);
  const setMod = useCallback((mod, val) => {
    if (readOnly) return;
    setDay((d) => ({ ...d, [mod]: val }));
    const key = date + mod;
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => api('/api/day', { method: 'PUT', body: JSON.stringify({ date, module: mod, value: val }) }).catch(() => toast('Could not save. Check your connection.')), 500);
  }, [date, readOnly, toast]);

  useEffect(() => {
    if (!user || user.role === 'admin') return;
    let off = false;
    const f = () => api('/api/inbox').then((r) => { if (!off && r.messages.length) setNotes((n) => [...r.messages, ...n]); }).catch(() => {});
    f();
    const t = setInterval(f, 60000);
    return () => { off = true; clearInterval(t); };
  }, [user]);

  if (!user || view === undefined) return <div className="boot"><span className="ar">احتساب</span></div>;

  const logout = async () => { await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }); router.replace('/login'); };
  const nav = admin
    ? [['/admin', 'Users', '👥'], ['/', 'Home', '🏠'], ['/reports', 'Reports', '📊'], ['/more', 'More', '☰']]
    : [['/', 'Home', '🏠'], ['/namaz', 'Namaz', '🕌'], ['/quran', 'Qur\u2019an', '📖'], ['/mutalla', 'Mutalla', '📚'], ['/more', 'More', '☰']];
  const hideBar = path === '/admin' || (needsUser && path !== '/');

  return (
    <Ctx.Provider value={{ user, uid, date, setDate, day, setMod, readOnly, view, setView, toast }}>
      <header className="top">
        <div className="brand"><span className="ar">احتساب</span><b>Ehtesaab</b></div>
        <div className="who">{user.name}{admin && ' (admin)'}<button className="link" onClick={logout}>Log out</button></div>
      </header>
      {admin && view && (
        <div className="banner">Viewing <b>{view.name}</b> – read-only <button className="link" onClick={() => { setView(null); router.push('/admin'); }}>Switch user</button></div>
      )}
      {notes.map((n) => (
        <div className="note" key={n.id}>📩 <span><b>{n.from || 'Admin'}:</b> {n.text}</span><button className="link" onClick={() => setNotes((l) => l.filter((x) => x.id !== n.id))}>Dismiss</button></div>
      ))}
      {!hideBar && (
        <div className="datebar">
          <button onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
          <label><span>{pretty(date)}</span><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
          <button onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
          {date !== today() && <button className="todaybtn" onClick={() => setDate(today())}>Today</button>}
        </div>
      )}
      <main className="page">
        {needsUser && path !== '/'
          ? <div className="card"><p>Choose a user to view their data.</p><button className="btn" onClick={() => router.push('/admin')}>Go to users</button></div>
          : children}
      </main>
      {msg && <div className="toast" onClick={() => setMsg('')}>{msg}</div>}
      {!readOnly && <Runner uid={uid} toast={toast} />}
      <nav className="nav">
        {nav.map(([h, l, i]) => <Link key={h} href={h} className={path === h ? 'on' : ''}><span>{i}</span>{l}</Link>)}
      </nav>
    </Ctx.Provider>
  );
}
