import React, { useRef, useState } from 'react';

export default function Bai2SubBenchSvg({
  state,
  onPourNaohToHcl,
  onAddSolid,
  onMoveThermometer,
  onStir,
}) {
  const { subId, thermometerLocation, isStirring, becher2VolumeMl, becher2TempC } = state;
  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [pouringAnim, setPouringAnim] = useState(false);

  const getSvgPoint = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * 860) / rect.width,
      y: ((e.clientY - rect.top) * 380) / rect.height,
    };
  };

  const handlePointerDown = (id, baseX, baseY) => (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getSvgPoint(e);
    setDragging({ id, x: baseX, y: baseY, offsetX: pt.x - baseX, offsetY: pt.y - baseY });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const pt = getSvgPoint(e);
    setDragging((prev) =>
      prev ? { ...prev, x: pt.x - prev.offsetX, y: pt.y - prev.offsetY } : null
    );
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    const { id, x, y } = dragging;
    const nearBecher2 = Math.hypot(x - 485, y - 225) < 110;

    if (id === 'becher1' && nearBecher2 && subId === 'tn2') {
      setPouringAnim(true);
      onPourNaohToHcl?.();
      setTimeout(() => setPouringAnim(false), 950);
    } else if (id === 'solidDish' && nearBecher2 && subId !== 'tn2') {
      onAddSolid?.();
    } else if (id === 'thermometer') {
      const bulbX = x + 4.5;
      const bulbY = y + 162;
      const inBecher1 =
        subId === 'tn2' && bulbX >= 200 && bulbX <= 335 && bulbY >= 150 && bulbY <= 315;
      const inBecher2 = bulbX >= 390 && bulbX <= 580 && bulbY >= 130 && bulbY <= 315;
      if (inBecher1) onMoveThermometer?.('becher1');
      else if (inBecher2) onMoveThermometer?.('becher2');
      else onMoveThermometer?.(null);
    } else if (id === 'stirRod') {
      const tipX = x + 12;
      const tipY = y + 155;
      if (tipX >= 390 && tipX <= 580 && tipY >= 130 && tipY <= 315) {
        onStir?.();
      }
    }

    setDragging(null);
  };

  const activeTemp =
    thermometerLocation === 'becher1'
      ? state.becher1TempC
      : thermometerLocation === 'becher2'
      ? becher2TempC
      : null;

  const becher1Pos =
    dragging?.id === 'becher1'
      ? { x: dragging.x, y: dragging.y, rot: 0 }
      : pouringAnim
      ? { x: 350, y: 78, rot: 40 }
      : { x: 225, y: 175, rot: 0 };

  const solidDishPos =
    dragging?.id === 'solidDish' ? { x: dragging.x, y: dragging.y } : { x: 185, y: 235 };

  const defaultThermPos =
    thermometerLocation === 'becher1'
      ? { x: 288, y: 112 }
      : thermometerLocation === 'becher2'
      ? { x: 510, y: 95 }
      : { x: 675, y: 90 };
  const thermPos =
    dragging?.id === 'thermometer' ? { x: dragging.x, y: dragging.y } : defaultThermPos;

  const defaultStirPos = isStirring ? { x: 472, y: 115 } : { x: 765, y: 95 };
  const stirPos =
    dragging?.id === 'stirRod' ? { x: dragging.x, y: dragging.y } : defaultStirPos;

  const becher2Fill =
    subId === 'tn3' && state.solidAdded && state.hasStirred
      ? 'rgba(14, 165, 233, 0.55)' // Dung dịch CuSO4 xanh lam
      : 'rgba(56, 189, 248, 0.42)';

  const becher2LiquidH =
    subId === 'tn2'
      ? becher2VolumeMl >= 50
        ? 82
        : becher2VolumeMl >= 25
        ? 44
        : 0
      : 68;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 860 380"
      className="exp1-bench-svg"
      role="img"
      aria-label="Bàn thí nghiệm 2D"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ touchAction: 'none', userSelect: 'none' }}
    >
      {/* Nền & Mặt bàn */}
      <rect x="0" y="0" width="860" height="295" fill="#f8fafc" />
      <rect x="0" y="295" width="860" height="85" fill="#cbd5e1" />
      <line x1="0" y1="295" x2="860" y2="295" stroke="#94a3b8" strokeWidth="3" />

      <text x="340" y="24" textAnchor="middle" fill="#64748b" fontSize="12">
        Kéo thả dụng cụ trực tiếp trên bàn thí nghiệm
      </text>

      {/* Bảng nhiệt độ góc trên bên phải */}
      {activeTemp !== null && (
        <g transform="translate(665, 14)">
          <rect x="0" y="0" width="180" height="46" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <text x="12" y="18" fill="#94a3b8" fontSize="10" fontWeight="600">
            {thermometerLocation === 'becher1' ? 'NHIỆT ĐỘ BECHER 1' : 'NHIỆT ĐỘ BECHER 2 (NLK)'}
          </text>
          <text x="12" y="38" fill="#38bdf8" fontSize="18" fontWeight="bold" fontFamily="monospace">
            {activeTemp.toFixed(1)} °C
          </text>
        </g>
      )}

      {/* TN2: Buret trên giá đỡ + Becher 1 */}
      {subId === 'tn2' && (
        <g>
          {/* Giá đỡ & Buret */}
          <rect x="52" y="45" width="6" height="250" fill="#475569" />
          <rect x="35" y="290" width="70" height="8" rx="3" fill="#334155" />
          <rect x="58" y="88" width="44" height="5" fill="#64748b" />
          <rect x="92" y="40" width="16" height="175" rx="3" fill="#ffffff" stroke="#334155" strokeWidth="2" />
          {state.buretteVolumeMl > 0 && (
            <rect
              x="94"
              y={state.buretteVolumeMl > 25 ? 60 : 80}
              width="12"
              height={state.buretteVolumeMl > 25 ? 153 : 133}
              fill="rgba(56, 189, 248, 0.45)"
            />
          )}
          {/* Bọt khí dưới đầu buret nếu chưa xả */}
          {state.buretteVolumeMl > 25 && !state.buretteBubbleCleared && (
            <circle cx="100" cy="208" r="3" fill="#ffffff" stroke="#0284c7" strokeWidth="1" />
          )}
          {/* Đầu vuốt buret */}
          <polygon points="96,215 104,215 100,234" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          <text x="100" y="252" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="600">
            Buret ({state.buretteChemical}: {state.buretteVolumeMl} ml)
          </text>

          {/* Becher 1 */}
          <g
            transform={`translate(${becher1Pos.x}, ${becher1Pos.y}) rotate(${becher1Pos.rot}, 48, 60)`}
            onPointerDown={handlePointerDown('becher1', becher1Pos.x, becher1Pos.y)}
            style={{
              cursor: state.becher1VolumeMl > 0 ? 'grab' : 'pointer',
              transition: dragging?.id === 'becher1' ? 'none' : 'transform 0.35s ease',
            }}
          >
            <path
              d="M 0 6 L 0 112 Q 0 120 8 120 L 88 120 Q 96 120 96 112 L 96 16 L 108 4 L 92 4 L 88 6 Z"
              fill="rgba(255, 255, 255, 0.85)"
              stroke="#475569"
              strokeWidth="2.5"
            />
            {state.becher1VolumeMl > 0 && (
              <rect x="3" y="75" width="90" height="42" rx="3" fill="rgba(56, 189, 248, 0.42)" />
            )}
            <text x="48" y="142" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="600">
              Becher 1 ({state.becher1VolumeMl} ml)
            </text>
          </g>
        </g>
      )}

      {/* TN3 & TN4: Đĩa chứa 4g chất rắn */}
      {subId !== 'tn2' && !state.solidAdded && (
        <g
          transform={`translate(${solidDishPos.x}, ${solidDishPos.y})`}
          onPointerDown={handlePointerDown('solidDish', solidDishPos.x, solidDishPos.y)}
          style={{ cursor: 'grab' }}
        >
          <ellipse cx="45" cy="34" rx="44" ry="12" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
          <polygon
            points="22,32 45,16 68,32"
            fill={subId === 'tn3' ? '#cbd5e1' : '#ffffff'}
            stroke="#64748b"
            strokeWidth="1.5"
          />
          <text x="45" y="64" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
            {subId === 'tn3' ? '4g CuSO₄ khan' : '4g NH₄Cl tinh thể'}
          </text>
        </g>
      )}

      {/* Nhiệt lượng kế • Becher 2 */}
      <g>
        <rect x="405" y="150" width="160" height="145" rx="8" fill="#e2e8f0" stroke="#334155" strokeWidth="3" />
        <rect x="427" y="164" width="116" height="120" rx="5" fill="#ffffff" stroke="#64748b" strokeWidth="2" />

        {becher2LiquidH > 0 && (
          <rect
            x="429"
            y={282 - becher2LiquidH}
            width="112"
            height={becher2LiquidH}
            rx="3"
            fill={becher2Fill}
            style={{ transition: 'all 0.35s ease' }}
          />
        )}

        {/* Hạt rắn chưa tan nếu vừa cho vào chưa khuấy */}
        {subId !== 'tn2' && state.solidAdded && !state.hasStirred && (
          <g fill={subId === 'tn3' ? '#94a3b8' : '#e2e8f0'}>
            <circle cx="465" cy="274" r="4" />
            <circle cx="485" cy="276" r="5" />
            <circle cx="505" cy="274" r="4" />
          </g>
        )}

        <text x="485" y="317" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="600">
          Nhiệt lượng kế • Becher 2 ({becher2VolumeMl} ml)
        </text>
      </g>

      {/* Hiệu ứng rót NaOH vào HCl */}
      {pouringAnim && (
        <g>
          <path
            d="M 442 118 Q 475 155 478 235"
            className="pour-stream"
            stroke="#38bdf8"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="478" cy="236" rx="16" ry="4" className="pour-splash" fill="none" stroke="#38bdf8" strokeWidth="2" />
        </g>
      )}

      {/* Nhiệt kế */}
      <g
        transform={`translate(${thermPos.x}, ${thermPos.y})`}
        onPointerDown={handlePointerDown('thermometer', thermPos.x, thermPos.y)}
        style={{ cursor: 'grab' }}
      >
        <rect x="0" y="0" width="9" height="160" rx="4.5" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
        <circle cx="4.5" cy="162" r="7" fill="#ef4444" />
        <rect x="3" y="42" width="3" height="118" fill="#ef4444" />
        {!thermometerLocation && (
          <text x="4.5" y="185" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600">
            Nhiệt kế
          </text>
        )}
      </g>

      {/* Đũa khuấy */}
      <g
        transform={`translate(${stirPos.x}, ${stirPos.y})`}
        onPointerDown={handlePointerDown('stirRod', stirPos.x, stirPos.y)}
        style={{ cursor: 'grab', transition: dragging?.id === 'stirRod' ? 'none' : 'transform 0.35s ease' }}
      >
        <g className={isStirring ? 'stir-rod-active' : ''}>
          <line x1="12" y1="0" x2="12" y2="155" stroke="#0ea5e9" strokeWidth="5" strokeLinecap="round" />
          <circle cx="12" cy="0" r="5" fill="#0284c7" />
        </g>
        {!isStirring && (
          <text x="12" y="175" textAnchor="middle" fill="#0369a1" fontSize="11" fontWeight="600">
            Đũa khuấy
          </text>
        )}
      </g>
    </svg>
  );
}
