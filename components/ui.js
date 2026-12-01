'use client';

export const uid = () => Math.random().toString(36).slice(2, 10);
export const Card = ({ title, right, children }) => (
  <section className="card">
    {(title || right) && <div className="ch"><h3>{title}</h3>{right}</div>}
    {children}
  </section>
);
export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
export function Num({ value, onChange, ...p }) {
  return <input type="number" inputMode="decimal" min="0" step="any" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} {...p} />;
}
// Non-<button> clickable so it keeps working inside a disabled (read-only) fieldset
export const Click = ({ onClick, className = '', children }) => (
  <span role="button" tabIndex={0} className={className} onClick={onClick} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick(e)}>{children}</span>
);
export const Tabs = ({ options, value, onChange }) => (
  <div className="tabs">{options.map(([v, l]) => <Click key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</Click>)}</div>
);
export function Seg({ options, value, onChange }) {
  return <div className="seg">{options.map(([v, l]) => <button type="button" key={v} className={value === v ? 'on ' + v : ''} onClick={() => onChange(value === v ? '' : v)}>{l}</button>)}</div>;
}
export const Toggle = ({ on, onChange, children }) => (
  <label className="tog"><input type="checkbox" checked={!!on} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>
);
export function Target({ label, done, target, unit = 'pages' }) {
  const has = +target > 0;
  const pct = has ? Math.round((done / target) * 100) : 0;
  return (
    <div className="tg">
      <div className="tgh"><span>{label}</span><b>{has ? `${pct}%` : 'set a target'}</b></div>
      <div className="bar"><i className={pct >= 100 ? 'full' : ''} style={{ width: Math.min(100, pct) + '%' }} /></div>
      <small>{Math.round(done * 10) / 10} / {has ? target : '\u2014'} {unit}</small>
    </div>
  );
}
export function PagesCard({ today, onToday, week, month, wT, mT, onTargets }) {
  return (
    <div>
      <Field label="Pages read today"><Num value={today} onChange={onToday} /></Field>
      <Target label="This week" done={week} target={wT} />
      <Target label="This month" done={month} target={mT} />
      <div className="grid2">
        <Field label="Weekly target"><Num value={wT} onChange={(v) => onTargets({ wT: v })} /></Field>
        <Field label="Monthly target"><Num value={mT} onChange={(v) => onTargets({ mT: v })} /></Field>
      </div>
    </div>
  );
}
