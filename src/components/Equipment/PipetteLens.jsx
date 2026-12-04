/**
 * Kính lúp ống hẹp có vạch mức (thân pipet bầu, cổ bình định mức): vạch mức (vòng đen) và mặt khum.
 * `fill` = ml trên (+) / dưới (−) vạch mức; null = rỗng. `pxPerMl` = độ phóng theo ml.
 */
export default function PipetteLens({ fill, color = 'rgba(254,215,170,0.85)', size = 168, pxPerMl = 70, tubeW = 28, emptyText = 'Pipet rỗng', label = 'Kính lúp vạch mức pipet' }) {
  const c = size / 2;
  const r = c - 6;
  const PX = pxPerMl;
  const center = fill == null ? 0 : Math.max(-35 / PX, Math.min(112 / PX, fill / 2));
  const yOf = (ml) => c - (ml - center) * PX;
  const tubeX = c - tubeW / 2;
  const surf = fill == null ? null : yOf(fill);
  const mark = yOf(0);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="pLensClip">
          <circle cx={c} cy={c} r={r} />
        </clipPath>
        <radialGradient id="pLensGlare" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="0.35" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="1" stopColor="rgba(15,23,42,0.18)" />
        </radialGradient>
        <linearGradient id="pLensTube" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <g clipPath="url(#pLensClip)">
        <rect width={size} height={size} fill="#f8fafc" />
        <rect x={tubeX} y="0" width={tubeW} height={size} fill="url(#pLensTube)" stroke="#94a3b8" />
        {surf !== null && (
          <>
            <path d={`M ${tubeX} ${surf - 6} Q ${c} ${surf + 6} ${tubeX + tubeW} ${surf - 6} L ${tubeX + tubeW} ${size} L ${tubeX} ${size} Z`} fill={color} />
            <path d={`M ${tubeX} ${surf - 6} Q ${c} ${surf + 6} ${tubeX + tubeW} ${surf - 6}`} fill="none" stroke="#1e293b" strokeWidth="1.6" />
          </>
        )}
        <ellipse cx={c} cy={mark} rx={tubeW / 2 + 3} ry="3" fill="none" stroke="#0f172a" strokeWidth="2.4" />
        <text x={tubeX + tubeW + 8} y={mark + 4} fontSize="11.5" fontWeight="700" fill="#0f172a">
          vạch
        </text>
        {fill == null && (
          <text x={c} y={c - 20} textAnchor="middle" fontSize="12" fill="#64748b">
            {emptyText}
          </text>
        )}
      </g>
      <circle cx={c} cy={c} r={r} fill="url(#pLensGlare)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#334155" strokeWidth="6" />
      <circle cx={c} cy={c} r={r + 2.5} fill="none" stroke="#94a3b8" strokeWidth="1.5" />
    </svg>
  );
}
