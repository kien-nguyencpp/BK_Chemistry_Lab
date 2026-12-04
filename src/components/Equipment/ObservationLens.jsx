/**
 * Kính lúp phóng to sát thành bình tam giác (nhìn ngang).
 * `haze` 0..1 – độ đục: lưu huỳnh kết tủa làm dung dịch trong → trắng đục ánh vàng,
 * xuất hiện các hạt li ti lơ lửng. Nét hoa văn ở mặt sau bình mờ dần theo độ đục.
 */
import { useMemo } from 'react';

const PARTICLES = Array.from({ length: 90 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return { x: a - Math.floor(a), y: b - Math.floor(b), r: 0.6 + ((i * 7) % 5) * 0.28, t: (i % 10) / 10 };
});

export default function ObservationLens({ haze = 0, tint = null, present = true, size = 168 }) {
  const c = size / 2;
  const r = c - 6;
  const surface = 46; // mặt thoáng chất lỏng
  const parts = useMemo(() => PARTICLES, []);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Phóng to thành bình để quan sát độ đục">
      <defs>
        <clipPath id="oLensClip">
          <circle cx={c} cy={c} r={r} />
        </clipPath>
        <radialGradient id="oLensGlare" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.45)" />
          <stop offset="0.35" stopColor="rgba(255,255,255,0.03)" />
          <stop offset="1" stopColor="rgba(15,23,42,0.18)" />
        </radialGradient>
        <linearGradient id="oWall" x1="0" x2="1">
          <stop offset="0" stopColor="rgba(148,163,184,0.35)" />
          <stop offset="0.12" stopColor="rgba(255,255,255,0.0)" />
          <stop offset="0.85" stopColor="rgba(255,255,255,0.0)" />
          <stop offset="1" stopColor="rgba(148,163,184,0.3)" />
        </linearGradient>
      </defs>
      <g clipPath="url(#oLensClip)">
        {/* nền phía sau bình */}
        <rect width={size} height={size} fill="#eef2f6" />
        {present ? (
          <>
            {/* hoa văn sọc mảnh phía sau – càng đục càng khó thấy */}
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <line key={k} x1={20 + k * 26} y1={surface + 8} x2={20 + k * 26} y2={size} stroke="#334155" strokeWidth="2" opacity={Math.max(0, 0.55 - haze * 0.75)} />
            ))}
            {/* dung dịch */}
            <rect x="0" y={surface} width={size} height={size - surface} fill={tint ?? 'rgba(186,230,253,0.25)'} opacity="0.55" />
            <rect x="0" y={surface} width={size} height={size - surface} fill={`rgba(250,244,214,${Math.min(0.94, haze * 0.98)})`} style={{ transition: 'fill 0.4s' }} />
            {/* hạt lưu huỳnh lơ lửng */}
            <g className="obs-particles">
              {parts.map((p, i) => {
                const shown = haze > p.t * 0.6;
                return shown ? (
                  <circle key={i} cx={p.x * size} cy={surface + 4 + p.y * (size - surface - 4)} r={p.r} fill="#d6c57a" opacity={Math.min(0.85, (haze - p.t * 0.6) * 3)} />
                ) : null;
              })}
            </g>
            {/* mặt khum + thành bình */}
            <path d={`M 0 ${surface - 3} Q ${c} ${surface + 4} ${size} ${surface - 3}`} stroke="rgba(51,65,85,0.55)" strokeWidth="1.5" fill="none" />
            <rect width={size} height={size} fill="url(#oWall)" />
          </>
        ) : (
          <>
            <rect x={c - 62} y={c - 12} width="124" height="24" rx="12" fill="rgba(255,255,255,0.95)" stroke="#cbd5e1" />
            <text x={c} y={c + 4} textAnchor="middle" fontSize="11" fill="#475569" fontWeight="600">
              Chưa có bình ở vị trí quan sát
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
