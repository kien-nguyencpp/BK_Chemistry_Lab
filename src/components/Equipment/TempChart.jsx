const LOC_COLOR = { beaker1: 'var(--ctp-blue)', b1: 'var(--ctp-blue)', calorimeter: 'var(--ctp-red)', cal: 'var(--ctp-red)', null: 'var(--text-muted)' };

/**
 * Đồ thị nhiệt độ nhiệt kế theo thời gian.
 * `samples`: [{ t, T, loc }], `marks`: [{ t, T, label }], `events`: [{ t, label }]
 */
export default function TempChart({ samples, marks = [], events = [], now, width = 300, height = 180 }) {
  const pad = { l: 34, r: 10, t: 10, b: 24 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;

  const tMax = Math.max(120, now ?? 0, samples.at(-1)?.t ?? 0);
  const tMin = Math.max(0, tMax - 900);
  const visible = samples.filter((s) => s.t >= tMin);
  const Ts = visible.map((s) => s.T).concat(marks.map((m) => m.T));
  let yMin = Ts.length ? Math.min(...Ts) : 25;
  let yMax = Ts.length ? Math.max(...Ts) : 30;
  if (yMax - yMin < 4) {
    const mid = (yMax + yMin) / 2;
    yMin = mid - 2;
    yMax = mid + 2;
  }
  yMin = Math.floor(yMin - 0.5);
  yMax = Math.ceil(yMax + 0.5);

  const x = (t) => pad.l + ((t - tMin) / (tMax - tMin)) * iw;
  const y = (T) => pad.t + (1 - (T - yMin) / (yMax - yMin)) * ih;

  // Tách đường theo vị trí nhiệt kế
  const segments = [];
  let cur = null;
  for (const s of visible) {
    if (!cur || cur.loc !== s.loc) {
      cur = { loc: s.loc, pts: [] };
      segments.push(cur);
    }
    cur.pts.push(`${x(s.t).toFixed(1)},${y(s.T).toFixed(1)}`);
  }

  const yStep = yMax - yMin > 20 ? 10 : yMax - yMin > 8 ? 5 : 1;
  const yTicks = [];
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) yTicks.push(v);
  const xStep = tMax - tMin > 400 ? 120 : 60;
  const xTicks = [];
  for (let v = Math.ceil(tMin / xStep) * xStep; v <= tMax; v += xStep) if (x(v) < pad.l + iw - 22) xTicks.push(v);

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Đồ thị nhiệt độ theo thời gian">
      <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="var(--bg-subtle)" stroke="var(--border-light)" />
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={pad.l + iw} y1={y(v)} y2={y(v)} stroke="var(--border-light)" />
          <text x={pad.l - 5} y={y(v) + 3} textAnchor="end" fontSize="9" fill="var(--text-muted)">
            {v}
          </text>
        </g>
      ))}
      {xTicks.map((v) => (
        <text key={v} x={x(v)} y={height - 8} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
          {Math.round(v / 60)}′
        </text>
      ))}
      {events
        .filter((e) => e.t >= tMin && !e.label.startsWith('Ghi'))
        .map((e, i) => (
          <line key={i} x1={x(e.t)} x2={x(e.t)} y1={pad.t} y2={pad.t + ih} stroke="var(--border-color)" strokeDasharray="3 3" />
        ))}
      {segments.map((seg, i) => (
        <polyline key={i} points={seg.pts.join(' ')} fill="none" stroke={LOC_COLOR[seg.loc]} strokeWidth="2" strokeLinejoin="round" />
      ))}
      {marks
        .filter((m) => m.t >= tMin)
        .map((m) => (
          <g key={m.label}>
            <circle cx={x(m.t)} cy={y(m.T)} r="4.5" fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="2" />
            <text x={x(m.t) + 6} y={y(m.T) - 6} fontSize="10" fontWeight="700" fill="var(--text-primary)">
              {m.label}
            </text>
          </g>
        ))}
      <text x={pad.l + iw} y={height - 8} textAnchor="end" fontSize="8.5" fill="var(--text-muted)">
        phút
      </text>
    </svg>
  );
}
