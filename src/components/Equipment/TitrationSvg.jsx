import BuretteSvg from './BuretteSvg';

export default function TitrationSvg({
  isClamped,
  isStopcockClosed,
  hasFunnel,
  buretteLevel,
  hasAirBubble,
  isDripping,
  meniscusAtZero,
  hasHCl,
  hasIndicator,
  isEndpoint,
  volumeAdded,
}) {
  let flaskColor = '#e0f2fe';
  if (isEndpoint) {
    flaskColor = '#fbcfe8'; // Pale pink (phenolphthalein endpoint)
  } else if (hasIndicator) {
    flaskColor = '#f0f9ff';
  }

  return (
    <svg
      viewBox="0 0 420 260"
      className="lab-svg"
      role="img"
      aria-label="Mô phỏng chuẩn độ axit - bazơ với buret và bình erlen"
    >
      {/* Bench */}
      <rect x="0" y="218" width="420" height="42" fill="#cbd5e1" rx="4" />
      <line x1="0" y1="218" x2="420" y2="218" stroke="#94a3b8" strokeWidth="2" />

      {/* Burette on Stand */}
      <BuretteSvg
        isClamped={isClamped}
        isStopcockClosed={isStopcockClosed}
        hasFunnel={hasFunnel}
        liquidLevel={buretteLevel}
        hasAirBubble={hasAirBubble}
        isDripping={isDripping}
        meniscusAtZero={meniscusAtZero}
        label="Buret (NaOH 0,1M)"
      />

      {/* Erlenmeyer Flask under Burette */}
      <g transform="translate(175, 130)">
        <path
          d="M28 0 L42 0 L42 22 L66 78 A6 6 0 0 1 60 86 L10 86 A6 6 0 0 1 4 78 L28 22 Z"
          fill="#f8fafc"
          stroke="#334155"
          strokeWidth="2"
        />
        {hasHCl && (
          <path
            d="M18 52 L52 52 L63 78 A4 4 0 0 1 59 84 L11 84 A4 4 0 0 1 7 78 Z"
            fill={flaskColor}
            opacity="0.9"
            style={{ transition: 'fill 0.35s ease' }}
          />
        )}
        <text x="35" y="102" textAnchor="middle" fontSize="10.5" fill="#1e293b" fontWeight="600">
          Erlen (10 ml HCl)
        </text>
      </g>

      {/* Volume Readout */}
      <g transform="translate(290, 26)">
        <rect x="0" y="0" width="112" height="46" rx="8" fill="#0f172a" />
        <text x="56" y="16" textAnchor="middle" fontSize="9.5" fill="#94a3b8">
          THỂ TÍCH NaOH ĐÃ NHỎ
        </text>
        <text
          x="56"
          y="36"
          textAnchor="middle"
          fontSize="15"
          fill={isEndpoint ? '#f472b6' : '#38bdf8'}
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
        >
          {volumeAdded.toFixed(1)} ml
        </text>
      </g>
    </svg>
  );
}
