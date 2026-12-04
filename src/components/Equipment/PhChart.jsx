/** Đồ thị pH theo thể tích NaOH. `bands` vẽ khoảng đổi màu của chỉ thị. */
const BANDS = [
  { lo: 8.2, hi: 10, color: 'rgba(236,72,153,0.12)', label: 'Phenolphtalein' },
  { lo: 3.1, hi: 4.4, color: 'rgba(249,115,22,0.14)', label: 'Metyl da cam' },
];

export default function PhChart({ points, vMax = 14, width = 760, height = 200, bands = true, veq = null, now = null }) {
  const pad = { l: 40, r: 16, t: 10, b: 30 };
  const X = (v) => pad.l + (v / vMax) * (width - pad.l - pad.r);
  const Y = (pH) => pad.t + (1 - pH / 14) * (height - pad.t - pad.b);
  const sorted = [...points].sort((a, b) => a.V - b.V);
  const d = sorted.map((p, i) => `${i ? 'L' : 'M'} ${X(p.V).toFixed(1)} ${Y(p.pH).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Đường cong chuẩn độ pH theo V NaOH">
      <rect x={pad.l} y={pad.t} width={width - pad.l - pad.r} height={height - pad.t - pad.b} fill="var(--bg-subtle)" stroke="var(--border-light)" />
      {bands &&
        BANDS.map((b) => (
          <g key={b.label}>
            <rect x={pad.l} y={Y(b.hi)} width={width - pad.l - pad.r} height={Y(b.lo) - Y(b.hi)} fill={b.color} />
            <text x={width - pad.r - 6} y={Y(b.hi) + 11} textAnchor="end" fontSize="10" fill="var(--text-muted)" fontWeight="600">
              {b.label}
            </text>
          </g>
        ))}
      {[0, 2, 4, 6, 7, 8, 10, 12, 14].map((t) => (
        <g key={`y${t}`}>
          <line x1={pad.l} y1={Y(t)} x2={width - pad.r} y2={Y(t)} stroke={t === 7 ? 'var(--border-color)' : 'var(--border-light)'} strokeDasharray={t === 7 ? '4 4' : undefined} />
          <text x={pad.l - 6} y={Y(t) + 3} textAnchor="end" fontSize="10" fill="var(--text-muted)">
            {t}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(vMax) + 1 }, (_, i) => i)
        .filter((v) => v % 2 === 0)
        .map((v) => (
          <text key={`x${v}`} x={X(v)} y={height - pad.b + 14} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
            {v}
          </text>
        ))}
      <text x={(width + pad.l) / 2} y={height - 3} textAnchor="middle" fontSize="10.5" fill="var(--text-primary)" fontWeight="600">
        V NaOH (ml)
      </text>
      <text x="11" y={(height - pad.b) / 2} textAnchor="middle" fontSize="10.5" fill="var(--text-primary)" fontWeight="600" transform={`rotate(-90 11 ${(height - pad.b) / 2})`}>
        pH
      </text>
      {veq !== null && (
        <g>
          <line x1={X(veq)} y1={pad.t} x2={X(veq)} y2={height - pad.b} stroke="var(--ctp-blue)" strokeDasharray="5 4" strokeWidth="1.5" />
          <text x={X(veq) + 5} y={pad.t + 12} fontSize="10.5" fill="var(--accent-blue-dark)" fontWeight="700">
            V_tđ ≈ {veq.toFixed(2).replace('.', ',')} ml
          </text>
        </g>
      )}
      {now !== null && <line x1={X(now)} y1={pad.t} x2={X(now)} y2={height - pad.b} stroke="var(--ctp-yellow)" strokeWidth="1.5" />}
      {sorted.length > 1 && <path d={d} fill="none" stroke="var(--ctp-red)" strokeWidth="2" />}
      {sorted.map((p) => (
        <circle key={`${p.V}-${p.pH}`} cx={X(p.V)} cy={Y(p.pH)} r="3.5" fill="var(--ctp-red)" stroke="var(--bg-surface)" strokeWidth="1.2" />
      ))}
      {sorted.length === 0 && (
        <text x={(width + pad.l) / 2} y={height / 2} textAnchor="middle" fontSize="12" fill="var(--text-muted)">
          Chưa có điểm đo – thêm NaOH và bấm “Ghi” trong bảng số liệu
        </text>
      )}
    </svg>
  );
}
