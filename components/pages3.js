'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/ctx';
import { api } from '@/lib/api';
import { useStore, useRange, usePeriods } from '@/lib/hooks';
import { addDays, eachDay, monthEnd, monthName, monthStart, parse, today, weekStart, pretty } from '@/lib/dates';
import { dayScore, HABITS, streak, sumObj, MODULES, DEFAULT_REMINDERS, BADGES } from '@/lib/score';
import { pushState, enablePush, disablePush } from '@/lib/push-client';
import { Card, Field, Num, Tabs, Click, Toggle, Target, uid } from './ui';

function Ring({ v }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" width="140" height="140" role="img" aria-label={`Score ${v} out of 100`}>
      <circle cx="60" cy="60" r={r} className="rt" />
      <circle cx="60" cy="60" r={r} className="rv" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} transform="rotate(-90 60 60)" />
      <text x="60" y="64" textAnchor="middle" className="rn">{v}</text>
      <text x="60" y="82" textAnchor="middle" className="rs">of 100</text>
    </svg>
  );
}

function PushPrompt() {
  const { readOnly, toast } = useApp();
  const [st, setSt] = useState('');
  useEffect(() => { pushState().then(setSt); }, []);
  if (readOnly || st !== 'off') return null;
  return (
    <Card title="Get the 9 PM reminder">
      <p className="mute">Turn on notifications so Ehtesaab can remind you every evening, even when the app is closed.</p>
      <button className="btn" onClick={() => enablePush().then(() => setSt('on')).catch((e) => toast(e.message))}>Turn on notifications</button>
    </Card>
  );
}

export function Dashboard() {
  const { date, day, view, user, readOnly, setMod } = useApp();
  const [goals] = useStore('goals', {});
  const days = useRange(addDays(date, -119), date);
  const [rows, setRows] = useState(null);
  const sc = dayScore(day, goals);
  const week = eachDay(addDays(date, -6), date).map((x) => dayScore(days[x] || {}, goals).total);
  const avg = Math.round(week.reduce((a, b) => a + b, 0) / 7);
  const submitted = !!day.submitted?.done;
  const canSubmit = !readOnly && date <= today() && date >= addDays(today(), -2);
  const load = useCallback(() => api(`/api/leaderboard?today=${today()}`).then((r) => setRows(r.rows)).catch(() => {}), []);
  useEffect(() => { const t = setTimeout(load, submitted === undefined ? 0 : 1200); return () => clearTimeout(t); }, [submitted, load]);
  const me = rows?.find((r) => r.id === (readOnly ? view?.id : user.id));
  const next = BADGES.find((b) => b.days > (me?.longest || 0));
  return (
    <>
      <section className="hero">
        <Ring v={sc.total} />
        <div>
          <h2>{date === today() ? 'Today’s Ehtesaab' : pretty(date)}</h2>
          <p>{sc.total >= 80 ? 'Strong day. Keep it steady.' : sc.total >= 50 ? 'Decent. Look at what is left below.' : 'Plenty of room. Start with the next prayer.'}</p>
          <small>7-day average: <b>{avg}</b></small>
        </div>
      </section>
      <PushPrompt />
      <Card title="Ehtesaab streak" right={me && <span className="pill">{me.points} pts · #{me.rank}</span>}>
        <div className="stats">
          <div><b>{me?.current ?? 0}</b><small>day streak</small></div>
          <div><b>{me?.longest ?? 0}</b><small>best streak</small></div>
          <div><b>{me?.badges.length ?? 0}</b><small>badges</small></div>
        </div>
        {next && <p className="mute">{Math.max(0, next.days - (me?.current || 0))} more days for {next.icon} {next.name} (+{next.points} pts)</p>}
        {readOnly
          ? <p><b>{submitted ? 'Submitted for this day ✓' : 'Not submitted for this day'}</b></p>
          : (
            <>
              <button className={'btn wide' + (submitted ? ' ghost' : '')} disabled={!canSubmit} onClick={() => setMod('submitted', { done: !submitted })}>
                {submitted ? 'Submitted ✓ (tap to undo)' : date === today() ? 'Submit today’s Ehtesaab' : 'Submit this day’s Ehtesaab'}
              </button>
              {!canSubmit && <small>You can submit only today or the last 2 days.</small>}
            </>
          )}
      </Card>
      <Card title="Habit streaks">
        <div className="streaks">
          {HABITS.map((h) => <Link href={h.href} key={h.k}><b>{streak(days, h.ok, date)}</b><small>{h.l}</small></Link>)}
        </div>
      </Card>
      <Card title="Done today">
        <div className="checks">
          {HABITS.map((h) => <Link href={h.href} key={h.k} className={h.ok(day) ? 'ok' : ''}>{h.ok(day) ? '✓' : '○'} {h.l}</Link>)}
        </div>
      </Card>
      <Card title="Score breakdown">
        {sc.parts.map((p) => (
          <div className="pr" key={p.name}><span>{p.name}</span><div className="bar"><i style={{ width: (p.got / p.max) * 100 + '%' }} /></div><small>{p.got}/{p.max}</small></div>
        ))}
      </Card>
      <div className="quick">
        <Link href="/leaderboard">🏆 Leaderboard</Link><Link href="/missed">⚠️ Log a miss</Link><Link href="/reflection">✍️ Reflect</Link><Link href="/reports">📊 Reports</Link>
      </div>
    </>
  );
}

export function Calendar() {
  const { date, setDate } = useApp();
  const router = useRouter();
  const [m, setM] = useState(monthStart(date));
  const [goals] = useStore('goals', {});
  const days = useRange(m, monthEnd(m));
  const lead = (parse(m).getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...eachDay(m, monthEnd(m))];
  return (
    <Card title={monthName(m)} right={<span className="navs"><Click onClick={() => setM(monthStart(addDays(m, -1)))}>‹</Click><Click onClick={() => setM(monthStart(addDays(monthEnd(m), 1)))}>›</Click></span>}>
      <div className="cal">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <small key={i}>{d}</small>)}
        {cells.map((x, i) => {
          if (!x) return <span key={i} />;
          const has = days[x] && Object.keys(days[x]).length;
          const s = has ? dayScore(days[x], goals).total : null;
          return (
            <Click key={x} className={'cell' + (x === date ? ' sel' : '') + (x === today() ? ' tod' : '')} onClick={() => { setDate(x); router.push('/'); }}>
              <i style={{ opacity: s == null ? 0 : 0.15 + s / 120 }} /><span>{+x.slice(8)}</span><em>{s ?? ''}</em>
            </Click>
          );
        })}
      </div>
      <small className="mute">Tap a day to review it. Darker = higher score.</small>
    </Card>
  );
}

export function Reports() {
  const { date } = useApp();
  const [mode, setMode] = useState('week');
  const [goals] = useStore('goals', {});
  const a = mode === 'week' ? weekStart(date) : monthStart(date);
  const b = mode === 'week' ? addDays(a, 6) : monthEnd(date);
  const len = eachDay(a, b).length;
  const pa = addDays(a, -len), pb = addDays(a, -1);
  const days = useRange(pa, b);
  const cur = eachDay(a, b), prev = eachDay(pa, pb);
  const el = cur.filter((x) => x <= today());
  const pct = (list, ok) => (list.length ? Math.round((list.filter((x) => ok(days[x] || {})).length / list.length) * 100) : 0);
  const sc = (list) => (list.length ? Math.round(list.reduce((t, x) => t + dayScore(days[x] || {}, goals).total, 0) / list.length) : 0);
  const sum = (get) => cur.reduce((t, x) => t + (+get(days[x] || {}) || 0), 0);
  const rows = HABITS.map((h) => ({ ...h, now: pct(el, h.ok), before: pct(prev, h.ok) }));
  const behind = rows.filter((r) => r.now < 50 || r.now < r.before).sort((x, y) => x.now - y.now);
  const missed = cur.flatMap((x) => (days[x]?.missed || []).map((m) => ({ ...m, x }))).slice(-8).reverse();
  const avg = sc(el), pavg = sc(prev);
  return (
    <>
      <Tabs options={[['week', 'This week'], ['month', 'This month']]} value={mode} onChange={setMode} />
      <Card title="Daily scores" right={<span className="pill">avg {avg} {el.length ? (avg >= pavg ? '▲' : '▼') : ''} vs {pavg}</span>}>
        <div className="chart">{cur.map((x) => { const s = dayScore(days[x] || {}, goals).total; return <div key={x} title={`${x}: ${s}`}><i style={{ height: Math.max(2, s) + '%' }} className={x > today() ? 'fut' : ''} /><small>{+x.slice(8)}</small></div>; })}</div>
      </Card>
      <Card title="Completion by habit">
        {rows.map((r) => (
          <div className="pr" key={r.k}><span>{r.l}</span><div className="bar"><i style={{ width: r.now + '%' }} /></div><small>{r.now}% <em className={r.now >= r.before ? 'up' : 'dn'}>{r.now >= r.before ? '▲' : '▼'}{Math.abs(r.now - r.before)}</em></small></div>
        ))}
      </Card>
      <Card title="Improving">
        {rows.filter((r) => r.now > r.before).map((r) => <p key={r.k}>✓ {r.l} is up {r.now - r.before} points</p>)}
        {!rows.some((r) => r.now > r.before) && <p className="mute">Nothing up yet versus the previous period.</p>}
      </Card>
      <Card title="Falling behind">
        {behind.length ? behind.map((r) => <p key={r.k}><Link href={r.href}>{r.l}</Link>: {r.now}% {r.now < r.before ? `(was ${r.before}%)` : ''}</p>) : <p className="mute">No weak areas. Keep going.</p>}
      </Card>
      <Card title="Totals">
        <div className="stats">
          <div><b>{sum((d) => d.quran?.pages)}</b><small>Qur’an pages</small></div>
          <div><b>{sum((d) => sumObj(d.mutalla))}</b><small>Mutalla pages</small></div>
          <div><b>{sum((d) => sumObj(d.health))}</b><small>exercise min</small></div>
          <div><b>{Math.round(sum((d) => sumObj(d.timewaste)) * 10) / 10}</b><small>hours wasted</small></div>
          <div><b>{sum((d) => d.youth?.reached)}</b><small>youth reached</small></div>
          <div><b>{sum((d) => d.ica?.reached)}</b><small>ICA reached</small></div>
          <div><b>{sum((d) => d.dawah?.reached)}</b><small>dawah reached</small></div>
          <div><b>{sum((d) => (d.tawasee?.status === 'attended' ? 1 : 0))}</b><small>tawasee attended</small></div>
        </div>
      </Card>
      {missed.length > 0 && (
        <Card title="Recent misses">{missed.map((m, i) => <div className="item" key={i}><b>{m.what}</b> <small className="mute">{m.x}</small><p className="mute">Why: {m.why || '—'}</p><p className="mute">Fix: {m.fix || '—'}</p></div>)}</Card>
      )}
    </>
  );
}

export function Goals() {
  const [g, setG] = useStore('goals', {});
  const [cg, setCg] = useStore('customGoals', []);
  const P = usePeriods();
  const [f, setF] = useState({ title: '', target: '', unit: '' });
  const add = () => { if (!f.title.trim() || !(+f.target > 0)) return; setCg([...cg, { id: uid(), title: f.title.trim(), target: +f.target, unit: f.unit.trim(), progress: 0 }]); setF({ title: '', target: '', unit: '' }); };
  const upd = (id, patch) => setCg(cg.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return (
    <>
      <Card title="Targets">
        <div className="grid2">
          <Field label="Qur’an pages / week"><Num value={g.quranWeekly} onChange={(v) => setG({ ...g, quranWeekly: v })} /></Field>
          <Field label="Qur’an pages / month"><Num value={g.quranMonthly} onChange={(v) => setG({ ...g, quranMonthly: v })} /></Field>
          <Field label="Exercise minutes / week"><Num value={g.exerciseWeekly} onChange={(v) => setG({ ...g, exerciseWeekly: v })} /></Field>
          <Field label="Mutalla pages / week"><Num value={g.mutallaWeekly} onChange={(v) => setG({ ...g, mutallaWeekly: v })} /></Field>
        </div>
        <Target label="Qur’an this week" done={P.week((d) => d.quran?.pages)} target={g.quranWeekly} />
        <Target label="Qur’an this month" done={P.month((d) => d.quran?.pages)} target={g.quranMonthly} />
        <Target label="Exercise this week" done={P.week((d) => sumObj(d.health))} target={g.exerciseWeekly} unit="min" />
        <Target label="Mutalla this week" done={P.week((d) => sumObj(d.mutalla))} target={g.mutallaWeekly} />
        <small className="mute">Per-book Mutalla targets are set inside each book.</small>
      </Card>
      <Card title="My own goals">
        {cg.length === 0 && <p className="mute">Add a goal with a number to reach, then update your progress as you go.</p>}
        {cg.map((x) => (
          <div className="item" key={x.id}>
            <Target label={x.title} done={x.progress} target={x.target} unit={x.unit} />
            <div className="stepper">
              <Click className="btn ghost" onClick={() => upd(x.id, { progress: Math.max(0, x.progress - 1) })}>−1</Click>
              <Click className="btn" onClick={() => upd(x.id, { progress: x.progress + 1 })}>+1</Click>
              <Click className="x" onClick={() => confirm('Delete goal?') && setCg(cg.filter((y) => y.id !== x.id))}>Delete</Click>
            </div>
          </div>
        ))}
        <div className="grid3">
          <input placeholder="Goal" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Num placeholder="Target" value={f.target} onChange={(v) => setF({ ...f, target: v })} />
          <input placeholder="Unit" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} />
        </div>
        <button className="btn" onClick={add}>Add goal</button>
      </Card>
    </>
  );
}

export function Reminders() {
  const { toast } = useApp();
  const [list, setList] = useStore('reminders', DEFAULT_REMINDERS);
  const [ps, setPs] = useState('');
  useEffect(() => { pushState().then(setPs); }, []);
  const upd = (id, patch) => setList(list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <>
      <Card title="Push notifications" right={ps === 'on' ? <span className="pill">On</span> : null}>
        <p className="mute">Daily 9 PM reminder to give Ehtesaab, plus messages from your admin, even when the app is closed.</p>
        {ps === 'unsupported' && <p className="warn">This browser can’t receive push notifications. On iPhone, add Ehtesaab to your Home Screen first, then open it from there.</p>}
        {ps === 'blocked' && <p className="warn">Notifications are blocked. Allow them in your browser or phone settings, then come back.</p>}
        {ps === 'off' && <button className="btn" onClick={() => enablePush().then(() => setPs('on')).catch((e) => toast(e.message))}>Turn on notifications</button>}
        {ps === 'on' && <button className="btn ghost" onClick={() => disablePush().then(() => setPs('off'))}>Turn off</button>}
      </Card>
      <Card title="In-app reminders">
        <small className="mute">These show while the app is open. Set the time for each.</small>
        {list.map((r) => (
          <div className="rem" key={r.id}>
            <Toggle on={r.on} onChange={(v) => upd(r.id, { on: v })}>{''}</Toggle>
            <input value={r.label} onChange={(e) => upd(r.id, { label: e.target.value })} />
            <input type="time" value={r.time} onChange={(e) => upd(r.id, { time: e.target.value })} />
            <Click className="x" onClick={() => setList(list.filter((x) => x.id !== r.id))}>✕</Click>
          </div>
        ))}
        <button className="btn ghost" onClick={() => setList([...list, { id: uid(), label: 'New reminder', time: '12:00', on: true }])}>Add reminder</button>
      </Card>
    </>
  );
}

export function Reflection() {
  const { day, setMod } = useApp();
  const r = day.reflection || {};
  const F = [['good', 'What did I do well?'], ['mistakes', 'What mistakes did I make?'], ['improve', 'What should I improve tomorrow?']];
  return (
    <Card title="Muhasabah">
      {F.map(([k, l]) => <Field key={k} label={l}><textarea rows={4} value={r[k] || ''} onChange={(e) => setMod('reflection', { ...r, [k]: e.target.value })} /></Field>)}
    </Card>
  );
}

export function Missed() {
  const { day, setMod } = useApp();
  const list = day.missed || [];
  const [f, setF] = useState({ what: '', why: '', fix: '' });
  const gaps = HABITS.filter((h) => !h.ok(day)).map((h) => h.l);
  const add = () => { if (!f.what.trim()) return; setMod('missed', [...list, { id: uid(), ...f }]); setF({ what: '', why: '', fix: '' }); };
  return (
    <>
      <Card title="What did I miss?">
        {gaps.length > 0 && <div className="chips">{gaps.map((g) => <Click key={g} className="chip" onClick={() => setF({ ...f, what: g })}>{g}</Click>)}</div>}
        <Field label="Responsibility missed"><input value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} /></Field>
        <Field label="Why did I miss it?"><textarea rows={2} value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} /></Field>
        <Field label="How will I improve?"><textarea rows={2} value={f.fix} onChange={(e) => setF({ ...f, fix: e.target.value })} /></Field>
        <button className="btn" onClick={add}>Save</button>
      </Card>
      <Card title="Logged for this day">
        {list.length === 0 && <p className="mute">Nothing logged.</p>}
        {list.map((m) => (
          <div className="item" key={m.id}><b>{m.what}</b><p className="mute">Why: {m.why || '—'}</p><p className="mute">Fix: {m.fix || '—'}</p>
            <Click className="x" onClick={() => setMod('missed', list.filter((x) => x.id !== m.id))}>Delete</Click></div>
        ))}
      </Card>
    </>
  );
}

export function Admin() {
  const { user, setView, toast } = useApp();
  const router = useRouter();
  const [tab, setTab] = useState('today');
  const [us, setUs] = useState(null);
  const [st, setSt] = useState(null);
  const [msg, setMsg] = useState('Assalamu alaikum. You have not given today’s Ehtesaab yet. Please do it before you sleep.');
  const loadStatus = useCallback(() => api(`/api/status?date=${today()}`).then((r) => setSt(r.rows)).catch(() => setSt([])), []);
  useEffect(() => { api('/api/users').then((r) => setUs(r.users)).catch(() => setUs([])); loadStatus(); }, [loadStatus]);
  if (user.role !== 'admin') return <Card><p>This page is for admins.</p></Card>;
  const ring = async (uids) => {
    try { const r = await api('/api/ring', { method: 'POST', body: JSON.stringify({ uids, message: msg }) }); toast(`Sent to ${r.users} user(s). Push delivered to ${r.pushed} device(s); the rest will see it when they open the app.`); }
    catch (e) { toast(e.message); }
  };
  const pending = (st || []).filter((r) => !r.done), done = (st || []).filter((r) => r.done);
  return (
    <>
      <Tabs options={[['today', 'Today'], ['users', 'All users']]} value={tab} onChange={setTab} />
      {tab === 'today' && (
        <>
          <Card title="Message to send">
            <textarea rows={3} maxLength={200} value={msg} onChange={(e) => setMsg(e.target.value)} />
            <button className="btn wide" disabled={!pending.length || !msg.trim()} onClick={() => ring(pending.map((r) => r.id))}>Ring all pending ({pending.length})</button>
          </Card>
          <Card title="Pending" right={<span className="pill bad">{pending.length}</span>}>
            {st && !pending.length && <p className="mute">Everyone has given Ehtesaab today.</p>}
            {pending.map((r) => (
              <div className="urow2" key={r.id}>
                <div><b>{r.name}</b><small>{r.push ? 'Notifications on' : 'Notifications off – message shows when they open the app'}</small></div>
                <button className="btn" disabled={!msg.trim()} onClick={() => ring([r.id])}>Ring</button>
              </div>
            ))}
          </Card>
          <Card title="Done today" right={<span className="pill">{done.length}</span>}>
            {!done.length && <p className="mute">No one yet.</p>}
            {done.map((r) => (
              <button className="urow" key={r.id} onClick={() => { setView({ id: r.id, name: r.name }); router.push('/'); }}>
                <b>✓ {r.name}</b><small>Submitted {r.at ? new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</small>
              </button>
            ))}
          </Card>
        </>
      )}
      {tab === 'users' && (
        <Card title="All users" right={<span className="pill">{us?.length ?? '…'}</span>}>
          <p className="mute">Tap a user to view their data. Admin access is read-only.</p>
          {us && us.length === 0 && <p className="mute">No users have registered yet.</p>}
          {us?.map((u) => (
            <button className="urow" key={u.id} onClick={() => { setView({ id: u.id, name: u.name }); router.push('/'); }}>
              <b>{u.name}</b><small>{u.email}</small><small>{u.last ? `Last entry ${u.last} · ${u.days} days logged` : 'No entries yet'}</small>
            </button>
          ))}
        </Card>
      )}
    </>
  );
}

export function Leaderboard() {
  const { user, readOnly } = useApp();
  const [rows, setRows] = useState(null);
  useEffect(() => { api(`/api/leaderboard?today=${today()}`).then((r) => setRows(r.rows)).catch(() => setRows([])); }, []);
  const me = readOnly ? null : rows?.find((r) => r.id === user.id);
  const longest = me?.longest || 0;
  return (
    <>
      {me && (
        <Card title="You" right={<span className="pill">#{me.rank} of {rows.length}</span>}>
          <div className="stats">
            <div><b>{me.points}</b><small>points</small></div>
            <div><b>{me.current}</b><small>day streak</small></div>
            <div><b>{me.longest}</b><small>best streak</small></div>
          </div>
          <small className="mute">{me.dayPts} pts from daily scores + {me.badgePts} pts from badges</small>
        </Card>
      )}
      <Card title="Badges">
        <div className="badges">
          {BADGES.map((b) => (
            <div key={b.days} className={longest >= b.days ? 'bd on' : 'bd'}>
              <span>{b.icon}</span><b>{b.name}</b><small>{b.days} days</small><small>+{b.points} pts</small>
            </div>
          ))}
        </div>
        <small className="mute">Submit your Ehtesaab every day. A badge is earned when your streak reaches its length, and it stays yours.</small>
      </Card>
      <Card title="Ranking">
        {!rows && <p className="mute">Loading…</p>}
        {rows?.length === 0 && <p className="mute">No users yet.</p>}
        {rows?.map((r) => (
          <div className={'rank' + (me && r.id === me.id ? ' me' : '')} key={r.id}>
            <em>{r.rank}</em>
            <div><b>{r.name}</b><small>{BADGES.filter((b) => r.badges.includes(b.days)).map((b) => b.icon).join(' ') || 'no badges yet'} · 🔥 {r.current}</small></div>
            <strong>{r.points}</strong>
          </div>
        ))}
        <small className="mute">Points = daily scores on submitted days + badge points.</small>
      </Card>
    </>
  );
}

export function More() {
  const { user } = useApp();
  return (
    <div className="grid-more">
      {MODULES.filter((m) => !(user.role === 'admin' && m.slug === 'tawbah')).map((m) => <Link key={m.slug} href={'/' + m.slug}><span>{m.icon}</span>{m.title}</Link>)}
      {user.role === 'admin' && <Link href="/admin"><span>👥</span>Users</Link>}
    </div>
  );
}
