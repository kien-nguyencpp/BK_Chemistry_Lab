export default function ReactionRateSvg({
  trialIndex,
  isMixed,
  turbidity, // 0 to 1
  elapsedSeconds,
}) {
  // Liquid opacity/color shifts from clear (#e0f2fe) to milky sulfur (#fef9c3 / #fde68a)
  const fillColor = turbidity > 0.4 ? '#fef08a' : '#e0f2fe';
  const opacity = 0.75 + turbidity * 0.25;

  return (
    <svg
      viewBox="0 0 420 260"
      className="lab-svg"
      role="img"
      aria-label="Mô phỏng thí nghiệm xác định bậc phản ứng"
    >
      {/* Bench */}
      <rect x="0" y="218" width="420" height="42" fill="#cbd5e1" rx="4" />
      <line x1="0" y1="218" x2="420" y2="218" stroke="#94a3b8" strokeWidth="2" />

      {/* Test tube (H2SO4 0.4M) */}
      <g
        transform={isMixed ? 'translate(135, 55) rotate(55)' : 'translate(68, 95)'}
        style={{ transition: 'transform 0.4s ease' }}
      >
        <rect
          x="0"
          y="0"
          width="22"
          height="100"
          rx="11"
          fill="#f8fafc"
          stroke="#475569"
          strokeWidth="2"
        />
        {!isMixed && (
          <rect
            x="2"
            y="45"
            width="18"
            height="52"
            rx="9"
            fill="#bae6fd"
            opacity="0.85"
          />
        )}
        <text x="11" y="118" textAnchor="middle" fontSize="10" fill="#334155" fontWeight="600">
          H₂SO₄ 0,4M
        </text>
      </g>

      {/* Round-bottom flask (Na2S2O3 + H2O) */}
      <g transform="translate(185, 88)">
        <rect x="34" y="0" width="22" height="44" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
        <circle cx="45" cy="82" r="46" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
        <circle
          cx="45"
          cy="82"
          r="43"
          fill={fillColor}
          opacity={opacity}
          style={{ transition: 'fill 0.4s ease' }}
        />
        {/* Sulfur precipitate particles */}
        {turbidity > 0.3 && (
          <g fill="#ca8a04" opacity={turbidity}>
            <circle cx="32" cy="75" r="2" />
            <circle cx="55" cy="88" r="2.2" />
            <circle cx="44" cy="96" r="1.8" />
            <circle cx="60" cy="72" r="1.8" />
            <circle cx="28" cy="92" r="2" />
          </g>
        )}
        <text x="45" y="144" textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="600">
          Bình cầu TN {trialIndex + 1} (Na₂S₂O₃ + H₂O)
        </text>
      </g>

      {/* Digital Stopwatch */}
      <g transform="translate(305, 30)">
        <rect x="0" y="0" width="96" height="44" rx="8" fill="#0f172a" />
        <text x="48" y="16" textAnchor="middle" fontSize="9.5" fill="#94a3b8">
          ĐỒNG HỒ BẤM GIÂY
        </text>
        <text
          x="48"
          y="35"
          textAnchor="middle"
          fontSize="15"
          fill="#38bdf8"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
        >
          {elapsedSeconds.toFixed(1)} s
        </text>
      </g>
    </svg>
  );
}
