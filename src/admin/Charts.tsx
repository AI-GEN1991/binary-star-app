import { KeyboardEvent, PointerEvent, ReactNode, useState } from 'react';
import type { Bar } from './people';

/** The smallest round step that fits the tallest bar into four grid lines. */
export function axis(max: number) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000].find((x) => max <= x * 4) || 10000, top = Math.max(step, Math.ceil(max / step) * step);
  return { top, lines: Array.from({ length: top / step }, (_, i) => step * (i + 1)) };
}
type Col = Bar & { m?: number; mark?: boolean; none?: boolean };
/** Upright bars with a tooltip. Point, tap, or focus the chart and use the arrow keys. A table with the same numbers is there for screen readers. */
export function Columns({ label, data, unit, second, onPick, max }: { label: string; data: Col[]; unit: string; second?: string; onPick?: (i: number) => void; max?: number }) {
  const [at, setAt] = useState(-1), { top, lines } = axis(max || Math.max(...data.map((d) => Math.max(d.n, d.m || 0)))), d = data[at], pct = unit === '%';
  const over = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(data.length - 1, Math.floor(((e.clientX - r.left) / r.width) * data.length)))); };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at < 0 ? data.length - 1 : at - 1, Home: 0, End: data.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); setAt(Math.max(0, Math.min(data.length - 1, to))); } else if (e.key === 'Enter' && at >= 0) onPick?.(at); else if (e.key === 'Escape') setAt(-1);
  };
  const say = (x: Col) => (x.none ? 'Not enough yet' : pct ? x.n + '%' : second ? '' : `${x.n} ${unit}`), every = Math.ceil(data.length / 7);
  return (
    <figure className="vb" aria-label={label}>
      {second && <p className="vb-k" aria-hidden="true"><span><i />{unit}</span><span><i className="two" />{second}</span></p>}
      <div className="vb-p">
        {lines.map((v) => <div className="vb-g" key={v} style={{ bottom: (100 * v) / top + '%' }} aria-hidden="true"><span>{v}{pct && '%'}</span></div>)}
        <div className={'vb-b' + (onPick ? ' go' : '')} tabIndex={0} role="group" aria-label={`${label}. Use the arrow keys.`} onPointerMove={over} onPointerDown={over} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(-1); }} onKeyDown={key} onBlur={() => setAt(-1)} onClick={() => { if (at >= 0) onPick?.(at); }} style={{ gap: data.length > 40 ? 1 : 2 }}>
          {data.map((x, i) => <div key={i} className={(i === at ? 'on' : '') + (x.mark ? ' mark' : '')}><i style={{ height: (100 * x.n) / top + '%' }} />{second && <i className="two" style={{ height: (100 * (x.m || 0)) / top + '%' }} />}</div>)}
        </div>
        {d && <div className="vb-t" role="status" style={{ left: `clamp(84px, ${(100 * (at + 0.5)) / data.length}%, calc(100% - 84px))` }}><strong>{d.full}</strong>{second ? <><span><i />{d.n} {unit.toLowerCase()}</span><span><i className="two" />{d.m} {second.toLowerCase()}</span></> : <span>{say(d)}</span>}</div>}
      </div>
      <div className="vb-x" aria-hidden="true">{data.map((x, i) => (i % every === 0 && (i === 0 || data.length - i > every * 0.6) ? <span key={i} style={{ left: (100 * (i + 0.5)) / data.length + '%' }}>{x.name}</span> : null))}</div>
      <div className="sr"><table><caption>{label}</caption><tbody>{data.map((x, i) => <tr key={i}><th scope="row">{x.full}</th><td>{second ? `${x.n} ${unit}, ${x.m} ${second}` : say(x)}</td></tr>)}</tbody></table></div>
    </figure>
  );
}
/** One bar for each row, with its value at the end. */
export function Rows({ rows }: { rows: { key: string; name: ReactNode; pct: number; value: string; note?: string; href?: string; onPick?: () => void; hue?: string }[] }) {
  return <ul className="rw">{rows.map((r) => {
    const x = <><span className="rw-n"><strong>{r.name}</strong>{r.note && <small>{r.note}</small>}</span><b>{r.value}</b><i className="rw-m" aria-hidden="true"><i style={{ width: r.pct + '%' }} /></i></>;
    return <li key={r.key} data-hue={r.hue}>{r.href ? <a href={r.href} target="_blank" rel="noopener">{x}</a> : r.onPick ? <button type="button" onClick={r.onPick}>{x}</button> : <div>{x}</div>}</li>;
  })}</ul>;
}
/** Weekdays by time of day: the darker the square, the fewer. */
export function Heat({ days, times, unit }: { days: number[][]; times: string[]; unit: string }) {
  const top = Math.max(1, ...days.flat()), names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return <table className="ht"><caption className="sr">{unit} by weekday and time of day</caption><thead><tr><td />{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
    <tbody>{times.map((t, k) => <tr key={t}><th scope="row">{t}</th>{days.map((d, i) => <td key={i} title={`${names[i]} ${t.toLowerCase()}: ${d[k]} ${unit}`} style={{ '--p': d[k] ? 18 + Math.round((82 * d[k]) / top) + '%' : '0%' } as React.CSSProperties}><span className={d[k] > top * 0.55 ? 'in' : ''}>{d[k] || ''}</span></td>)}</tr>)}</tbody></table>;
}
