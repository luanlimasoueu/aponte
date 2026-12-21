"use client";

import { useMemo, useState } from "react";
import type { EvolutionMonth, EvolutionSeries } from "@/lib/evolution";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const label = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`;
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs transition-colors ${on ? "border-accent bg-accent/15 text-fg" : "border-line text-muted hover:text-fg"}`;

export function MonthlyChart({ months, series, title }: { months: EvolutionMonth[]; series: EvolutionSeries[]; title: string }) {
  const [cumulative, setCumulative] = useState(false);
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(series.map((s) => [s.key, true])));
  const [hover, setHover] = useState<number | null>(null);

  const points = useMemo(() => {
    const acc: Record<string, number> = {};
    return months.map((m) => {
      const values: Record<string, number> = {};
      for (const s of series) { acc[s.key] = (acc[s.key] ?? 0) + (m.values[s.key] ?? 0); values[s.key] = cumulative ? acc[s.key] : m.values[s.key] ?? 0; }
      return { month: m.month, values };
    });
  }, [months, series, cumulative]);

  const W = 640, H = 240, L = 30, B = 26, T = 10;
  const active = series.filter((s) => on[s.key]);
  const max = Math.max(1, ...points.flatMap((p) => active.map((s) => p.values[s.key])));
  const x = (i: number) => L + (points.length <= 1 ? (W - L) / 2 : (i * (W - L - 26)) / (points.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [...new Set([0, Math.round(max / 2), max])];
  const h = hover !== null ? points[hover] : null;
  const empty = months.every((m) => series.every((s) => !m.values[s.key]));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setCumulative(false)} className={chip(!cumulative)}>Por mes</button>
        <button type="button" onClick={() => setCumulative(true)} className={chip(cumulative)}>Acumulado</button>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {series.map((s) => (
          <button key={s.key} type="button" aria-pressed={on[s.key]} onClick={() => setOn({ ...on, [s.key]: !on[s.key] })} className={chip(on[s.key])}>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />{s.label}
          </button>
        ))}
      </div>
      {empty && <p className="mb-2 text-sm text-muted">Sem dados ainda.</p>}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            let best = 0;
            points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
            setHover(points.length ? best : null);
          }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="currentColor" className="text-line" strokeDasharray="3 4" />
              <text x={L - 6} y={y(t) + 4} textAnchor="end" className="fill-current text-muted" fontSize="12">{t}</text>
            </g>
          ))}
          {points.map((p, i) => i % 2 === (points.length - 1) % 2 && (
            <text key={p.month} x={x(i)} y={H - 6} textAnchor="middle" className="fill-current text-muted" fontSize="12">{label(p.month)}</text>
          ))}
          {active.map((s) => (
            <g key={s.key}>
              <polyline fill="none" stroke={s.color} strokeWidth="2" points={points.map((p, i) => `${x(i)},${y(p.values[s.key])}`).join(" ")} />
              {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.values[s.key])} r="3" fill={s.color} />)}
            </g>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="currentColor" className="text-muted" />}
        </svg>
        {h && (
          <div className="pointer-events-none absolute right-2 top-2 rounded-md border border-line bg-surface/95 p-2 text-xs shadow-lg">
            <p className="mb-1 font-semibold">{label(h.month)}</p>
            {active.map((s) => <p key={s.key}><span style={{ color: s.color }}>●</span> {s.label}: {h.values[s.key]}</p>)}
          </div>
        )}
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-accent">Ver em tabela</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left">
            <thead><tr className="text-muted"><th className="py-1 pr-3 font-medium">Mes</th>{series.map((s) => <th key={s.key} className="py-1 pr-3 font-medium">{s.label}</th>)}</tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month} className="border-t border-line">
                  <td className="py-1 pr-3">{label(m.month)}</td>
                  {series.map((s) => <td key={s.key} className="py-1 pr-3">{m.values[s.key] ?? 0}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function PickChart({ options, series, title }: { options: { key: string; label: string; months: EvolutionMonth[] }[]; series: EvolutionSeries[]; title: string }) {
  const [pick, setPick] = useState(options[0]?.key ?? "");
  const current = options.find((o) => o.key === pick) ?? options[0];
  if (!current) return <p className="text-sm text-muted">Sem dados ainda.</p>;
  return (
    <div>
      <label className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        Ver
        <select value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-md border border-line bg-surface px-2 py-1 text-sm text-fg">
          {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </label>
      <MonthlyChart key={current.key} months={current.months} series={series} title={title} />
    </div>
  );
}
