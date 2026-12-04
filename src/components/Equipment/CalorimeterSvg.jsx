export default function CalorimeterSvg({
  hasThermometer,
  hasNaOH,
  isStirring,
  temperature,
  onClickCalorimeter,
}) {
  // Map temperature (25°C - 35°C) to mercury height
  const mercuryHeight = Math.min(84, Math.max(24, 24 + (temperature - 25) * 6));
  const mercuryY = 128 - mercuryHeight;

  return (
    <svg
      viewBox="0 0 420 260"
      className="lab-svg"
      role="img"
      aria-label="Mô phỏng nhiệt lượng kế và nhiệt kế 2D"
    >
      {/* Lab Bench Surface */}
      <rect x="0" y="218" width="420" height="42" fill="#cbd5e1" rx="4" />
      <line x1="0" y1="218" x2="420" y2="218" stroke="#94a3b8" strokeWidth="2" />

      {/* Graduated Cylinder (NaOH DEMO) */}
      <g
        transform="translate(46, 95)"
        className={hasNaOH ? 'svg-item--used' : 'svg-item'}
      >
        <rect
          x="8"
          y="10"
          width="34"
          height="110"
          rx="4"
          fill="#f8fafc"
          stroke="#475569"
          strokeWidth="2"
        />
        {!hasNaOH && (
          <rect
            x="10"
            y="48"
            width="30"
            height="70"
            rx="2"
            fill="#bae6fd"
            opacity="0.85"
          />
        )}
        <rect x="2" y="118" width="46" height="6" rx="2" fill="#64748b" />
        {/* Tick marks */}
        <line x1="12" y1="35" x2="20" y2="35" stroke="#64748b" strokeWidth="1.5" />
        <line x1="12" y1="60" x2="20" y2="60" stroke="#64748b" strokeWidth="1.5" />
        <line x1="12" y1="85" x2="20" y2="85" stroke="#64748b" strokeWidth="1.5" />
        <text x="25" y="138" textAnchor="middle" fontSize="11" fill="#334155" fontWeight="600">
          NaOH (DEMO)
        </text>
      </g>

      {/* Calorimeter */}
      <g
        transform="translate(165, 90)"
        onClick={onClickCalorimeter}
        style={{ cursor: 'pointer' }}
      >
        {/* Outer insulated cup */}
        <path
          d="M12 20 L108 20 L98 128 L22 128 Z"
          fill="#e2e8f0"
          stroke="#334155"
          strokeWidth="2.5"
        />
        {/* Inner reaction chamber */}
        <path
          d="M22 28 L98 28 L90 120 L30 120 Z"
          fill="#ffffff"
          stroke="#94a3b8"
          strokeWidth="1.5"
        />
        {/* Liquid inside calorimeter */}
        <path
          d={
            hasNaOH
              ? 'M26 54 L94 54 L90 119 L30 119 Z'
              : 'M28 74 L92 74 L90 119 L30 119 Z'
          }
          fill={hasNaOH ? '#7dd3fc' : '#bae6fd'}
          opacity="0.85"
          style={{ transition: 'all 0.4s ease' }}
        />
        {/* Lid */}
        <rect
          x="6"
          y="12"
          width="108"
          height="10"
          rx="4"
          fill="#475569"
        />
        <text x="60" y="146" textAnchor="middle" fontSize="11.5" fill="#1e293b" fontWeight="600">
          Nhiệt lượng kế
        </text>
      </g>

      {/* Thermometer */}
      {hasThermometer && (
        <g transform="translate(202, 22)" className="svg-thermometer">
          <rect
            x="0"
            y="0"
            width="12"
            height="138"
            rx="6"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="2"
          />
          <rect
            x="3.5"
            y={mercuryY}
            width="5"
            height={mercuryHeight}
            rx="2"
            fill="#dc2626"
            style={{ transition: 'all 0.5s ease' }}
          />
          <circle cx="6" cy="134" r="7" fill="#dc2626" />
          {/* Digital readout tag */}
          <rect
            x="18"
            y="10"
            width="64"
            height="26"
            rx="5"
            fill="#0f172a"
          />
          <text
            x="50"
            y="27"
            textAnchor="middle"
            fontSize="12"
            fill="#38bdf8"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            {temperature.toFixed(1)}°C
          </text>
        </g>
      )}

      {/* Stirring Rod */}
      <g
        transform={isStirring ? 'translate(238, 35) rotate(8)' : 'translate(238, 35)'}
        style={{ transition: 'transform 0.25s ease' }}
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="135"
          stroke="#0284c7"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="4" fill="#0369a1" />
      </g>
    </svg>
  );
}
