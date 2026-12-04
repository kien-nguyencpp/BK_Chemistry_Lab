/**
 * Kính lúp phóng to vạch chia buret quanh mặt khum.
 * Vạch 0 ở trên, số tăng dần xuống dưới; mỗi vạch nhỏ 0,1 ml. Đọc ở đáy mặt khum.
 */
export default function BuretteLens({ reading, color = 'rgba(125,211,252,0.55)', size = 168, capacity = 25 }) {
  const c = size / 2;
  const r = c - 6;
  const PX_PER_ML = 52;
  const center = reading ?? 0;
  const yOf = (ml) => c + (ml - center) * PX_PER_ML;
  const tubeX = c - 34;
  const tubeW = 30;

  const lo = Math.floor((center - 1.8) * 10);
  const hi = Math.ceil((center + 1.8) * 10);
  const ticks = [];
  for (let k = Math.max(0, lo); k <= Math.min(capacity * 10, hi); k++) ticks.push(k / 10);

  const surf = reading === null ? null : yOf(reading);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Kính lúp vạch chia buret">
      <defs>
        <clipPath id="bLensClip">
          <circle cx={c} cy={c} r={r} />
        </clipPath>
        <radialGradient id="bLensGlare" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="0.35" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="1" stopColor="rgba(15,23,42,0.18)" />
        </radialGradient>
        <linearGradient id="bLensTube" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <g clipPath="url(#bLensClip)">
        <rect width={size} height={size} fill="#f8fafc" />
        <rect x={tubeX} y="0" width={tubeW} height={size} fill="url(#bLensTube)" stroke="#94a3b8" />
        {surf !== null && (
          <>
            <path
              d={`M ${tubeX} ${surf - 7} Q ${tubeX + tubeW / 2} ${surf + 7} ${tubeX + tubeW} ${surf - 7} L ${tubeX + tubeW} ${size} L ${tubeX} ${size} Z`}
              fill={color}
            />
            <path d={`M ${tubeX} ${surf - 7} Q ${tubeX + tubeW / 2} ${surf + 7} ${tubeX + tubeW} ${surf - 7}`} fill="none" stroke="#1e293b" strokeWidth="1.6" />
          </>
        )}
        {ticks.map((t) => {
          const y = yOf(t);
          const whole = Math.abs(t - Math.round(t)) < 1e-6;
          const half = Math.abs(t * 2 - Math.round(t * 2)) < 1e-6;
          const len = whole ? 30 : half ? 20 : 12;
          return (
            <g key={t.toFixed(1)}>
              <line x1={tubeX + tubeW} y1={y} x2={tubeX + tubeW + len} y2={y} stroke="#0f172a" strokeWidth={whole ? 1.6 : 1} />
              {whole && (
                <text x={tubeX + tubeW + 34} y={y + 4.5} fontSize="13" fontWeight="700" fill="#0f172a" fontFamily="var(--font-mono)">
                  {Math.round(t)}
                </text>
              )}
            </g>
          );
        })}
        {reading === null && (
          <g>
            <rect x={c - 38} y={c - 52} width="76" height="22" rx="11" fill="#fff" stroke="#cbd5e1" />
            <text x={c} y={c - 37} textAnchor="middle" fontSize="12" fill="#64748b">
              Buret trống
            </text>
          </g>
        )}
      </g>
      <circle cx={c} cy={c} r={r} fill="url(#bLensGlare)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#334155" strokeWidth="6" />
      <circle cx={c} cy={c} r={r + 2.5} fill="none" stroke="#94a3b8" strokeWidth="1.5" />
    </svg>
  );
}
