/**
 * Kính lúp nhìn từ trên xuống qua đáy bình tam giác: tờ giấy trắng có dấu X.
 * `haze` 0..1 – độ đục của dung dịch (lưu huỳnh kết tủa) làm dấu X mờ dần.
 */
export default function ObservationLens({ haze = 0, tint = null, present = true, size = 168 }) {
  const c = size / 2;
  const r = c - 6;
  const xOpacity = present ? Math.max(0, 1 - haze * 1.15) : 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Quan sát dấu X qua đáy bình">
      <defs>
        <clipPath id="oLensClip">
          <circle cx={c} cy={c} r={r} />
        </clipPath>
        <radialGradient id="oLensGlare" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.5)" />
          <stop offset="0.35" stopColor="rgba(255,255,255,0.04)" />
          <stop offset="1" stopColor="rgba(15,23,42,0.18)" />
        </radialGradient>
      </defs>
      <g clipPath="url(#oLensClip)">
        <rect width={size} height={size} fill="#fafafa" />
        <path d={`M ${c - 40} ${c - 40} L ${c + 40} ${c + 40} M ${c + 40} ${c - 40} L ${c - 40} ${c + 40}`} stroke="#0f172a" strokeWidth="13" strokeLinecap="round" opacity={xOpacity} />
        {present && (
          <>
            <circle cx={c} cy={c} r={r - 10} fill={tint ?? 'rgba(186,230,253,0.25)'} opacity="0.45" />
            <circle cx={c} cy={c} r={r - 10} fill={`rgba(250,246,224,${Math.min(0.97, haze)})`} />
            <circle cx={c} cy={c} r={r - 10} fill="none" stroke="rgba(100,116,139,0.45)" strokeWidth="2" />
          </>
        )}
        {!present && (
          <>
            <rect x={c - 62} y={18} width="124" height="20" rx="10" fill="rgba(255,255,255,0.92)" stroke="#cbd5e1" />
            <text x={c} y={32} textAnchor="middle" fontSize="11" fill="#475569" fontWeight="600">
              Chưa có bình trên giấy
            </text>
          </>
        )}
      </g>
      <circle cx={c} cy={c} r={r} fill="url(#oLensGlare)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#334155" strokeWidth="6" />
      <circle cx={c} cy={c} r={r + 2.5} fill="none" stroke="#94a3b8" strokeWidth="1.5" />
    </svg>
  );
}
