import { num } from "./kit";

export interface Series { name: string; color: string; values: number[] }

const niceMax = (m: number) => {
  if (m <= 5) return 5;
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  const n = m / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};

/** Multi-series line chart. All numbers come from the database; nothing is smoothed or invented. */
export function LineChart({ labels, series, height = 240, money = false }: { labels: string[]; series: Series[]; height?: number; money?: boolean }) {
  const W = 640, H = height, L = money ? 62 : 36, R = 14, T = 12, B = 28;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = Math.max(labels.length, 1);
  const x = (i: number) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const step = Math.max(1, Math.ceil(n / 7));
  const fmt = (v: number) => (money ? (v >= 1e6 ? `₦${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `₦${+(v / 1e3).toFixed(0)}k` : `₦${v}`) : num(v));
  return (
    <div className="ad-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart of ${series.map((s) => s.name).join(" and ")}`}>
        {ticks.map((t) => (
          <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="ad-grid" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="ad-axis">{fmt(t)}</text></g>
        ))}
        {labels.map((l, i) => (i % step === 0 || i === n - 1) && <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" className="ad-axis">{l}</text>)}
        {series.map((s) => (
          <g key={s.name}>
            <polyline fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
            {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={n > 24 ? 0 : 3.6} fill={s.color}><title>{`${s.name} · ${labels[i]}: ${money ? fmt(v) : v}`}</title></circle>)}
          </g>
        ))}
      </svg>
      <ul className="ad-legend">{series.map((s) => <li key={s.name}><i style={{ background: s.color }} />{s.name}</li>)}</ul>
    </div>
  );
}

export function Donut({ data, center }: { data: { label: string; value: number; color: string }[]; center: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const R = 62, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="ad-donut">
      <svg viewBox="0 0 160 160" role="img" aria-label={`Distribution: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        <circle cx="80" cy="80" r={R} fill="none" stroke="#eef0f2" strokeWidth="22" />
        {total > 0 && data.map((d) => {
          const len = (d.value / total) * C;
          const el = <circle key={d.label} cx="80" cy="80" r={R} fill="none" stroke={d.color} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 80 80)"><title>{`${d.label}: ${d.value}`}</title></circle>;
          off += len;
          return el;
        })}
        <text x="80" y="82" textAnchor="middle" className="ad-donut-n">{num(total)}</text>
        <text x="80" y="100" textAnchor="middle" className="ad-axis">{center}</text>
      </svg>
      <ul className="ad-legend ad-legend--col">
        {data.map((d) => <li key={d.label}><i style={{ background: d.color }} />{d.label}<b>{total ? Math.round((d.value / total) * 100) : 0}%</b><small>{d.value}</small></li>)}
      </ul>
    </div>
  );
}

export function HBars({ rows, unit = "" }: { rows: { label: string; value: number; sub?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="ad-hbars">
      {rows.map((r) => (
        <li key={r.label}>
          <div><span>{r.label}</span><b>{num(r.value)}{unit}</b></div>
          <div className="ad-hbar"><i style={{ width: `${(r.value / max) * 100}%` }} /></div>
          {r.sub && <small>{r.sub}</small>}
        </li>
      ))}
    </ul>
  );
}

export function ColumnChart({ labels, values, color = "#101d2b", name }: { labels: string[]; values: number[]; color?: string; name: string }) {
  const W = 640, H = 200, L = 30, B = 26, T = 10;
  const max = niceMax(Math.max(1, ...values));
  const bw = (W - L) / Math.max(values.length, 1);
  return (
    <div className="ad-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Column chart of ${name}`}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W} y1={T + (1 - f) * (H - T - B)} y2={T + (1 - f) * (H - T - B)} className="ad-grid" /><text x={L - 6} y={T + (1 - f) * (H - T - B) + 4} textAnchor="end" className="ad-axis">{Math.round(f * max)}</text></g>)}
        {values.map((v, i) => {
          const h = (v / max) * (H - T - B);
          return <g key={labels[i]}><rect x={L + i * bw + bw * 0.2} y={H - B - h} width={bw * 0.6} height={h} rx="3" fill={color}><title>{`${labels[i]}: ${v}`}</title></rect><text x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="ad-axis">{labels[i]}</text></g>;
        })}
      </svg>
    </div>
  );
}

export function Sparkline({ values, color = "#c99a36" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const W = 84, H = 34, max = Math.max(...values, 1), min = Math.min(...values, 0);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 3 - ((v - min) / (max - min || 1)) * (H - 8)}`);
  return (
    <svg className="ad-spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polygon points={`0,${H} ${pts.join(" ")} ${W},${H}`} fill={color} opacity=".14" />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
