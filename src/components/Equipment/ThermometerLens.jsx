/**
 * Kính lúp phóng to đoạn thang chia nhiệt kế quanh đỉnh cột chất lỏng.
 * Thang 0,2°C/vạch – sinh viên phải tự đọc như khi thi.
 */
export default function ThermometerLens({ tempC, size = 176 }) {
  const c = size / 2;
  const r = c - 6;
  const PX_PER_C = 46;
  const yOf = (t) => c - (t - tempC) * PX_PER_C;
  const tubeX = c - 22;
  const tubeW = 26;

  const lo = Math.floor((tempC - 2.2) * 5);
  const hi = Math.ceil((tempC + 2.2) * 5);
  const ticks = [];
  for (let k = lo; k <= hi; k++) ticks.push(k / 5);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Kính lúp thang đo nhiệt kế">
      <defs>
        <clipPath id="lensClip">
          <circle cx={c} cy={c} r={r} />
        </clipPath>
        <radialGradient id="lensGlare" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="0.35" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="1" stopColor="rgba(15,23,42,0.18)" />
        </radialGradient>
        <linearGradient id="lensTube" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      <g clipPath="url(#lensClip)">
        <rect width={size} height={size} fill="#f8fafc" />
        <rect x={tubeX} y="0" width={tubeW} height={size} fill="url(#lensTube)" stroke="#94a3b8" />
        <rect x={tubeX + tubeW / 2 - 4} y={c} width="8" height={size} fill="#dc2626" />
        <rect x={tubeX + tubeW / 2 - 4} y={c - 1.5} width="8" height="3" fill="#b91c1c" />
        {ticks.map((t) => {
          const y = yOf(t);
          const whole = Math.abs(t - Math.round(t)) < 1e-6;
          const half = Math.abs(t * 2 - Math.round(t * 2)) < 1e-6;
          const len = whole ? 26 : half ? 18 : 11;
          return (
            <g key={t.toFixed(1)}>
              <line x1={tubeX + tubeW} y1={y} x2={tubeX + tubeW + len} y2={y} stroke="#0f172a" strokeWidth={whole ? 1.6 : 1} />
              {whole && (
                <text x={tubeX + tubeW + 30} y={y + 4.5} fontSize="13" fontWeight="700" fill="#0f172a" fontFamily="var(--font-mono)">
                  {Math.round(t)}
                </text>
              )}
            </g>
          );
        })}
      </g>
      <circle cx={c} cy={c} r={r} fill="url(#lensGlare)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#334155" strokeWidth="6" />
      <circle cx={c} cy={c} r={r + 2.5} fill="none" stroke="#94a3b8" strokeWidth="1.5" />
    </svg>
  );
}
