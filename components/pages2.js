'use client';
import { useState } from 'react';
import { useApp } from '@/lib/ctx';
import { useStore, usePeriods } from '@/lib/hooks';
import { Card, Field, Seg, Toggle, PagesCard, Click, Tabs, uid } from './ui';
import { today } from '@/lib/dates';

export function Tawbah() {
  const { readOnly } = useApp();
  if (readOnly) return <Card title="Tawbah"><p className="mute">This section is private to each user.</p></Card>;
  return <TawbahList />;
}

function TawbahList() {
  const [sins, setSins] = useStore('sins', []);
  const [t, setT] = useState('');
  const add = () => { if (!t.trim()) return; setSins([{ id: uid(), text: t.trim(), date: today(), done: false }, ...sins]); setT(''); };
  const upd = (id, patch) => setSins(sins.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const pending = sins.filter((s) => !s.done), done = sins.filter((s) => s.done);
  const Row = ({ s }) => (
    <div className="item">
      <Toggle on={s.done} onChange={(v) => upd(s.id, { done: v, doneOn: v ? today() : null })}>
        <span className={s.done ? 'strike' : ''}>{s.text}</span>
      </Toggle>
      <small className="mute">Noted {s.date}{s.done && s.doneOn ? ` · tawbah ${s.doneOn}` : ''}</small>
      <Click className="x" onClick={() => confirm('Delete this entry?') && setSins(sins.filter((x) => x.id !== s.id))}>Delete</Click>
    </div>
  );
  return (
    <>
      <Card title="Record a sin">
        <div className="addrow"><input value={t} onChange={(e) => setT(e.target.value)} placeholder="What did I do?" onKeyDown={(e) => e.key === 'Enter' && add()} /><button className="btn" onClick={add}>Add</button></div>
        <small className="mute">Tick it once you have made sincere tawbah: stop the sin, feel regret, resolve not to return, and return any rights owed to people.</small>
      </Card>
      <Card title="Tawbah pending" right={<span className="pill bad">{pending.length}</span>}>
        {pending.length ? pending.map((s) => <Row key={s.id} s={s} />) : <p className="mute">Nothing pending.</p>}
      </Card>
      <Card title="Tawbah done" right={<span className="pill">{done.length}</span>}>
        {done.length ? done.map((s) => <Row key={s.id} s={s} />) : <p className="mute">Nothing yet.</p>}
      </Card>
    </>
  );
}

export function Forgive() {
  const [list, setList] = useStore('forgive', []);
  const [f, setF] = useState({ name: '', what: '' });
  const add = () => { if (!f.name.trim()) return; setList([{ id: uid(), name: f.name.trim(), what: f.what.trim(), forgiven: false, date: today() }, ...list]); setF({ name: '', what: '' }); };
  const upd = (id, patch) => setList(list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <>
      <Card title="Add a person">
        <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="What did they do?"><textarea rows={2} value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} /></Field>
        <button className="btn" onClick={add}>Add person</button>
      </Card>
      <Card title="People" right={<span className="pill">{list.filter((x) => x.forgiven).length}/{list.length} forgiven</span>}>
        {list.length === 0 && <p className="mute">No one added yet.</p>}
        {list.map((s) => (
          <div className="item" key={s.id}>
            <b>{s.name}</b>
            {s.what && <p className="mute">{s.what}</p>}
            <Toggle on={s.forgiven} onChange={(v) => upd(s.id, { forgiven: v })}>I have forgiven</Toggle>
            <Click className="x" onClick={() => confirm('Delete this entry?') && setList(list.filter((x) => x.id !== s.id))}>Delete</Click>
          </div>
        ))}
      </Card>
    </>
  );
}

function BookPanel({ b, today: tv, onToday, P, onTargets, onDelete, pageGetter }) {
  return (
    <div className="bookbody">
      <PagesCard today={tv} onToday={onToday} week={P.week(pageGetter)} month={P.month(pageGetter)} wT={b.wT} mT={b.mT} onTargets={onTargets} />
      <Click className="x" onClick={onDelete}>Delete book</Click>
    </div>
  );
}

export function Mutalla() {
  const { day, setMod } = useApp();
  const [books, setBooks] = useStore('books', []);
  const P = usePeriods();
  const [sec, setSec] = useState('pre');
  const [open, setOpen] = useState(null);
  const [title, setTitle] = useState('');
  const m = day.mutalla || {};
  const list = books.filter((b) => b.section === sec);
  const add = () => { if (!title.trim()) return; const b = { id: uid(), title: title.trim(), section: sec }; setBooks([...books, b]); setTitle(''); setOpen(b.id); };
  const upd = (id, patch) => setBooks(books.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  return (
    <>
      <Tabs options={[['pre', 'Pre-membership'], ['post', 'Post-membership'], ['my', 'My books']]} value={sec} onChange={(v) => { setSec(v); setOpen(null); }} />
      <Card title="Add a book">
        <div className="addrow"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title" onKeyDown={(e) => e.key === 'Enter' && add()} /><button className="btn" onClick={add}>Add</button></div>
      </Card>
      <Card title="Books" right={<span className="pill">{list.reduce((s, b) => s + (+m[b.id] || 0), 0)} pages today</span>}>
        {list.length === 0 && <p className="mute">No books in this section yet. Add one above.</p>}
        {list.map((b) => (
          <div className="book" key={b.id}>
            <Click className="bookhead" onClick={() => setOpen(open === b.id ? null : b.id)}>
              <span>{b.title}</span><em>{m[b.id] ? `${m[b.id]} pg today` : ''}</em><i>{open === b.id ? '▴' : '▾'}</i>
            </Click>
            {open === b.id && (
              <BookPanel b={b} P={P} today={m[b.id]} onToday={(v) => setMod('mutalla', { ...m, [b.id]: v })}
                pageGetter={(d) => d.mutalla?.[b.id]}
                onTargets={(t) => upd(b.id, t)}
                onDelete={() => confirm(`Delete "${b.title}"?`) && (setBooks(books.filter((x) => x.id !== b.id)), setOpen(null))} />
            )}
          </div>
        ))}
      </Card>
    </>
  );
}

export function Career() {
  const { day, setMod } = useApp();
  const [tab, setTab] = useState('goals');
  const [cg, setCg] = useStore('careerGoals', {});
  const [books, setBooks] = useStore('careerBooks', []);
  const P = usePeriods();
  const [open, setOpen] = useState(null);
  const [title, setTitle] = useState('');
  const [prob, setProb] = useState('');
  const c = day.career || {};
  const cp = day.careerpages || {};
  const probs = day.problems || [];
  const setC = (patch) => setMod('career', { shortGoal: c.shortGoal ?? cg.short ?? '', longGoal: c.longGoal ?? cg.long ?? '', ...c, ...patch });
  const upd = (id, patch) => setBooks(books.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const addBook = () => { if (!title.trim()) return; const b = { id: uid(), title: title.trim() }; setBooks([...books, b]); setTitle(''); setOpen(b.id); };
  const addProb = () => { if (!prob.trim()) return; setMod('problems', [...probs, { id: uid(), t: prob.trim() }]); setProb(''); };
  return (
    <>
      <Tabs options={[['goals', 'Goals'], ['books', 'Books'], ['problems', 'Problems done']]} value={tab} onChange={setTab} />
      {tab === 'goals' && (
        <>
          <Card title="Short-term goal">
            <Field label="Rewrite today"><textarea rows={2} value={c.shortGoal ?? cg.short ?? ''} onChange={(e) => { setC({ shortGoal: e.target.value }); setCg({ ...cg, short: e.target.value }); }} /></Field>
            <Field label="Work done today for it"><textarea rows={3} value={c.shortWork || ''} onChange={(e) => setC({ shortWork: e.target.value })} /></Field>
          </Card>
          <Card title="Long-term goal">
            <Field label="Rewrite today"><textarea rows={2} value={c.longGoal ?? cg.long ?? ''} onChange={(e) => { setC({ longGoal: e.target.value }); setCg({ ...cg, long: e.target.value }); }} /></Field>
            <Field label="Work done today for it"><textarea rows={3} value={c.longWork || ''} onChange={(e) => setC({ longWork: e.target.value })} /></Field>
          </Card>
        </>
      )}
      {tab === 'books' && (
        <>
          <Card title="Add a book"><div className="addrow"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title" onKeyDown={(e) => e.key === 'Enter' && addBook()} /><button className="btn" onClick={addBook}>Add</button></div></Card>
          <Card title="Career books">
            {books.length === 0 && <p className="mute">No books yet.</p>}
            {books.map((b) => (
              <div className="book" key={b.id}>
                <Click className="bookhead" onClick={() => setOpen(open === b.id ? null : b.id)}><span>{b.title}</span><em>{cp[b.id] ? `${cp[b.id]} pg today` : ''}</em><i>{open === b.id ? '▴' : '▾'}</i></Click>
                {open === b.id && (
                  <BookPanel b={b} P={P} today={cp[b.id]} onToday={(v) => setMod('careerpages', { ...cp, [b.id]: v })}
                    pageGetter={(d) => d.careerpages?.[b.id]} onTargets={(t) => upd(b.id, t)}
                    onDelete={() => confirm(`Delete "${b.title}"?`) && (setBooks(books.filter((x) => x.id !== b.id)), setOpen(null))} />
                )}
              </div>
            ))}
          </Card>
        </>
      )}
      {tab === 'problems' && (
        <>
          <Card title="Problem solved today" right={<span className="pill">{probs.length} today · {P.month((d) => d.problems?.length)} this month</span>}>
            <div className="addrow"><input value={prob} onChange={(e) => setProb(e.target.value)} placeholder="Problem / exercise name" onKeyDown={(e) => e.key === 'Enter' && addProb()} /><button className="btn" onClick={addProb}>Add</button></div>
            {probs.map((p) => <div className="item" key={p.id}>{p.t}<Click className="x" onClick={() => setMod('problems', probs.filter((x) => x.id !== p.id))}>Remove</Click></div>)}
          </Card>
        </>
      )}
    </>
  );
}
