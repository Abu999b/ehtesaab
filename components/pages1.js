'use client';
import { useState } from 'react';
import { useApp } from '@/lib/ctx';
import { useStore, usePeriods } from '@/lib/hooks';
import { Card, Field, Num, Seg, Toggle, PagesCard, Target } from './ui';
import { PRAYERS, sumObj } from '@/lib/score';

export function Namaz() {
  const { day, setMod } = useApp();
  const n = day.namaz || {};
  const set = (k, v) => setMod('namaz', { ...n, [k]: v });
  const O = [['jamaat', 'Jamaat'], ['alone', 'On time'], ['qaza', 'Qaza'], ['missed', 'Missed']];
  const done = PRAYERS.filter(([k]) => n[k] && n[k] !== 'missed').length;
  return (
    <>
      <Card title="Five daily prayers" right={<span className="pill">{done}/5 prayed</span>}>
        {PRAYERS.map(([k, l]) => (
          <div className="prow" key={k}><b>{l}</b><Seg options={O} value={n[k]} onChange={(v) => set(k, v)} /></div>
        ))}
      </Card>
      <Card title="Extra prayers">
        <div className="chips">
          {[['tahajjud', 'Tahajjud'], ['duha', 'Duha'], ['witr', 'Witr'], ['sunnah', 'Sunnah rawatib']].map(([k, l]) => (
            <Toggle key={k} on={n[k]} onChange={(v) => set(k, v)}>{l}</Toggle>
          ))}
        </div>
      </Card>
    </>
  );
}

export function Quran() {
  const { day, setMod } = useApp();
  const [g, setG] = useStore('goals', {});
  const P = usePeriods();
  const q = day.quran || {};
  const set = (patch) => setMod('quran', { ...q, ...patch });
  const get = (d) => d.quran?.pages;
  return (
    <>
      <Card title="Pages read">
        <PagesCard
          today={q.pages} onToday={(v) => set({ pages: v })}
          week={P.week(get)} month={P.month(get)} wT={g.quranWeekly} mT={g.quranMonthly}
          onTargets={(t) => setG({ ...g, ...('wT' in t ? { quranWeekly: t.wT } : {}), ...('mT' in t ? { quranMonthly: t.mT } : {}) })}
        />
      </Card>
      <Card title="Listening and understanding">
        <div className="grid2">
          <Field label="Minutes Qur’an listened"><Num value={q.listened} onChange={(v) => set({ listened: v })} /></Field>
          <Field label="Minutes spent understanding Qur’an"><Num value={q.understood} onChange={(v) => set({ understood: v })} /></Field>
        </div>
        <div className="stats">
          <div><b>{P.week((d) => d.quran?.listened)}</b><small>listened this week (min)</small></div>
          <div><b>{P.week((d) => d.quran?.understood)}</b><small>understood this week (min)</small></div>
          <div><b>{P.month((d) => d.quran?.listened)}</b><small>listened this month (min)</small></div>
          <div><b>{P.month((d) => d.quran?.understood)}</b><small>understood this month (min)</small></div>
        </div>
      </Card>
    </>
  );
}

export function Tawasee() {
  const { day, setMod } = useApp();
  const P = usePeriods();
  const s = day.tawasee?.status || '';
  const cnt = (st) => P.month((d) => (d.tawasee?.status === st ? 1 : 0));
  return (
    <>
      <Card title="Tawasee today">
        <Seg options={[['attended', 'Attended'], ['not', 'Not attended'], ['none', 'Not held today']]} value={s} onChange={(v) => setMod('tawasee', { status: v })} />
      </Card>
      <Card title="This month">
        <div className="stats">
          <div><b>{cnt('attended')}</b><small>attended</small></div>
          <div><b>{cnt('not')}</b><small>missed</small></div>
          <div><b>{cnt('none')}</b><small>not held</small></div>
        </div>
      </Card>
    </>
  );
}

export function Program({ mod, what }) {
  const { day, setMod } = useApp();
  const P = usePeriods();
  const d = day[mod] || {};
  const week = P.week((x) => x[mod]?.reached);
  return (
    <>
      <Card title={`${what} ground work`}>
        <Field label="Associates reached today"><Num value={d.reached} onChange={(v) => setMod(mod, { ...d, reached: v })} /></Field>
        <Field label="Notes about ground work"><textarea rows={5} value={d.notes || ''} onChange={(e) => setMod(mod, { ...d, notes: e.target.value })} placeholder="Who you met, what was discussed, follow-ups needed" /></Field>
      </Card>
      <Card title="This week"><div className="stats"><div><b>{week}</b><small>associates reached</small></div></div></Card>
    </>
  );
}

const BODY = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Abs / core', 'Glutes', 'Quads', 'Hamstrings', 'Calves', 'Neck', 'Cardio'];
export function Health() {
  const { day, setMod } = useApp();
  const [extra, setExtra] = useStore('muscles', []);
  const [g] = useStore('goals', {});
  const [name, setName] = useState('');
  const P = usePeriods();
  const h = day.health || {};
  const total = sumObj(h);
  const week = P.week((d) => sumObj(d.health));
  return (
    <>
      <Card title="Minutes per muscle group" right={<span className="pill">{total} min today</span>}>
        {[...BODY, ...extra].map((m) => (
          <div className="mrow" key={m}><span>{m}</span><Num value={h[m]} placeholder="0" onChange={(v) => setMod('health', { ...h, [m]: v })} /></div>
        ))}
        <div className="addrow">
          <input placeholder="Add a muscle or activity" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn" onClick={() => { const t = name.trim(); if (t && ![...BODY, ...extra].includes(t)) setExtra([...extra, t]); setName(''); }}>Add</button>
        </div>
      </Card>
      <Card title="Weekly exercise"><Target label="This week" done={week} target={g.exerciseWeekly} unit="min" /><small className="mute">Set the weekly target on the Goals page.</small></Card>
    </>
  );
}

const TW = [['movies', 'Movies'], ['shorts', 'Shorts'], ['reels', 'Reels'], ['social', 'Social media'], ['games', 'Video games']];
export function TimeWaste() {
  const { day, setMod } = useApp();
  const P = usePeriods();
  const t = day.timewaste || {};
  const total = sumObj(t);
  const week = P.week((d) => sumObj(d.timewaste));
  return (
    <>
      <Card title="Hours spent today" right={<span className={'pill ' + (total > 2 ? 'bad' : '')}>{Math.round(total * 10) / 10} h</span>}>
        {TW.map(([k, l]) => <div className="mrow" key={k}><span>{l}</span><Num value={t[k]} placeholder="0" onChange={(v) => setMod('timewaste', { ...t, [k]: v })} /></div>)}
        <small className="mute">Enter 0 if you spent none – it counts as a clean day.</small>
      </Card>
      <Card title="This week"><div className="stats"><div><b>{Math.round(week * 10) / 10}</b><small>hours wasted</small></div></div></Card>
    </>
  );
}

const late = (t) => !!t && (t > '23:00' || t < '05:00');
export function Sleep() {
  const { day, setMod } = useApp();
  const s = day.sleep || {};
  const set = (k, v) => setMod('sleep', { ...s, [k]: v });
  const needReason = late(s.slept) || (s.before11 === false);
  return (
    <>
      <Card title="Sleep log">
        <div className="grid2">
          <Field label="Time I slept yesterday"><input type="time" value={s.slept || ''} onChange={(e) => set('slept', e.target.value)} /></Field>
          <Field label="Time I plan to sleep today"><input type="time" value={s.plan || ''} onChange={(e) => set('plan', e.target.value)} /></Field>
        </div>
        {late(s.plan) && <p className="warn">Your plan is after 11 PM. Sleep before 11, no matter what.</p>}
      </Card>
      <Card title="My commitments">
        <Toggle on={s.before11} onChange={(v) => set('before11', v)}>I slept before 11 PM, no matter what</Toggle>
        <Toggle on={s.fajrOk} onChange={(v) => set('fajrOk', v)}>I did not miss Fajr by sleeping late</Toggle>
      </Card>
      {(needReason || s.reason) && (
        <Card title="Why did I sleep late?">
          <textarea rows={3} value={s.reason || ''} onChange={(e) => set('reason', e.target.value)} placeholder="Be honest – what kept you up, and what will you change?" />
        </Card>
      )}
    </>
  );
}
