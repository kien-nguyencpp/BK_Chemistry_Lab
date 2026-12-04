export default function BuretteSvg({
  isClamped,
  isStopcockClosed,
  hasFunnel,
  liquidLevel, // 0 to 100 (%)
  hasAirBubble,
  isDripping,
  meniscusAtZero,
  label = 'Buret 25 ml',
}) {
  // Map liquidLevel (0..100) to SVG y (38..178)
  const maxH = 140;
  const h = (liquidLevel / 100) * maxH;
  const y = 178 - h;

  return (
    <g className="burette-group">
      {/* Stand & Clamp */}
      <rect x="35" y="18" width="6" height="200" fill="#475569" rx="2" />
      <rect x="15" y="212" width="56" height="8" fill="#334155" rx="2" />
      {isClamped && (
        <g>
          <rect x="41" y="75" width="38" height="6" fill="#64748b" rx="2" />
          <circle cx="80" cy="78" r="5" fill="none" stroke="#334155" strokeWidth="2.5" />
        </g>
      )}

      {/* Burette Body */}
      <g transform={isClamped ? 'translate(74, 24)' : 'translate(105, 34)'}>
        {/* Funnel */}
        {hasFunnel && (
          <path
            d="M-4 -14 L16 -14 L8 -2 L8 6 L4 6 L4 -2 Z"
            fill="#e2e8f0"
            stroke="#475569"
            strokeWidth="1.5"
          />
        )}

        {/* Glass tube */}
        <rect
          x="0"
          y="10"
          width="12"
          height="148"
          rx="2"
          fill="#f8fafc"
          stroke="#334155"
          strokeWidth="1.8"
        />

        {/* Liquid inside */}
        {liquidLevel > 0 && (
          <rect
            x="1.5"
            y={y - 20}
            width="9"
            height={h}
            fill="#7dd3fc"
            opacity="0.85"
            style={{ transition: 'all 0.35s ease' }}
          />
        )}

        {/* Scale ticks (0 at top) */}
        <line x1="0" y1="22" x2="5" y2="22" stroke="#334155" strokeWidth="1.2" />
        <text x="-6" y="25" fontSize="8" textAnchor="end" fill="#334155">
          0
        </text>
        <line x1="0" y1="58" x2="4" y2="58" stroke="#64748b" strokeWidth="1" />
        <line x1="0" y1="94" x2="4" y2="94" stroke="#64748b" strokeWidth="1" />
        <line x1="0" y1="130" x2="4" y2="130" stroke="#64748b" strokeWidth="1" />

        {/* Meniscus indicator */}
        {meniscusAtZero && (
          <line x1="-10" y1="22" x2="22" y2="22" stroke="#059669" strokeWidth="1.5" strokeDasharray="3 2" />
        )}

        {/* Stopcock */}
        <rect x="2" y="158" width="8" height="10" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
        <line
          x1={isStopcockClosed ? '-5' : '6'}
          y1={isStopcockClosed ? '163' : '155'}
          x2={isStopcockClosed ? '17' : '6'}
          y2={isStopcockClosed ? '163' : '171'}
          stroke="#0284c7"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Tip */}
        <path d="M3 168 L9 168 L7 184 L5 184 Z" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />

        {/* Air bubble */}
        {hasAirBubble && (
          <circle cx="6" cy="174" r="2.2" fill="#ffffff" stroke="#ef4444" strokeWidth="1" />
        )}

        {/* Dripping */}
        {isDripping && (
          <circle cx="6" cy="190" r="2.5" fill="#38bdf8" />
        )}

        <text x="6" y="202" textAnchor="middle" fontSize="10" fill="#1e293b" fontWeight="600">
          {label}
        </text>
      </g>
    </g>
  );
}
