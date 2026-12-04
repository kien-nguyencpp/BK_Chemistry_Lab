import React, { useRef, useState } from 'react';

function getWaterColor(tempC) {
  if (tempC >= 50) return 'rgba(239, 68, 68, 0.48)';
  if (tempC >= 35) return 'rgba(245, 158, 11, 0.42)';
  return 'rgba(56, 189, 248, 0.48)';
}

export default function Exp1BenchSvg({
  state,
  onPourRoomWater,
  onPourHotWater,
  onPourColdWater,
  onMoveThermometer,
  onStirCalorimeter,
}) {
  const {
    thermometerLocation,
    isStirring,
    outerBeakerVolumeMl,
    outerBeakerTempC,
    calorimeterVolumeMl,
    calorimeterTempC,
  } = state;

  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [pouringAnim, setPouringAnim] = useState(null); // null | 'toBecher1' | 'hotToBecher2' | 'coldToBecher2'

  const triggerPourAnim = (kind, callback) => {
    setPouringAnim(kind);
    callback?.();
    setTimeout(() => setPouringAnim(null), 950);
  };

  const getSvgPoint = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = 860 / rect.width;
    const scaleY = 380 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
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

    // Tâm Becher ngoài ~ (253, 235), Tâm Nhiệt lượng kế ~ (485, 225)
    const nearOuter = Math.hypot(x - 253, y - 235) < 95;
    const nearCal = Math.hypot(x - 485, y - 225) < 110;

    if (id === 'roomBottle' && nearOuter) {
      triggerPourAnim('toBecher1', onPourRoomWater);
    } else if (id === 'hotBottle' && nearCal) {
      triggerPourAnim('hotToBecher2', onPourHotWater);
    } else if (id === 'outerBeaker' && nearCal) {
      triggerPourAnim('coldToBecher2', onPourColdWater);
    } else if (id === 'thermometer') {
      // Kiểm tra theo vị trí bầu thủy ngân (x + 4.5, y + 162)
      const bulbX = x + 4.5;
      const bulbY = y + 162;
      const bulbInOuter = bulbX >= 185 && bulbX <= 325 && bulbY >= 150 && bulbY <= 315;
      const bulbInCal = bulbX >= 390 && bulbX <= 580 && bulbY >= 130 && bulbY <= 315;
      if (bulbInOuter) onMoveThermometer?.('outerBeaker');
      else if (bulbInCal) onMoveThermometer?.('calorimeter');
      else onMoveThermometer?.(null);
    } else if (id === 'stirRod') {
      const tipX = x + 12;
      const tipY = y + 155;
      const tipInCal = tipX >= 390 && tipX <= 580 && tipY >= 130 && tipY <= 315;
      if (tipInCal) onStirCalorimeter?.();
    }

    setDragging(null);
  };

  const outerLiquidHeight = outerBeakerVolumeMl > 0 ? 58 : 0;
  const calLiquidHeight =
    calorimeterVolumeMl >= 100 ? 86 : calorimeterVolumeMl >= 50 ? 46 : 0;

  const hotBottlePos =
    dragging?.id === 'hotBottle'
      ? { x: dragging.x, y: dragging.y, rot: 0 }
      : pouringAnim === 'hotToBecher2'
      ? { x: 405, y: 72, rot: 42 }
      : { x: 42, y: 75, rot: 0 };
  const roomBottlePos =
    dragging?.id === 'roomBottle'
      ? { x: dragging.x, y: dragging.y, rot: 0 }
      : pouringAnim === 'toBecher1'
      ? { x: 175, y: 92, rot: 42 }
      : { x: 42, y: 195, rot: 0 };
  const outerBeakerPos =
    dragging?.id === 'outerBeaker'
      ? { x: dragging.x, y: dragging.y, rot: 0 }
      : pouringAnim === 'coldToBecher2'
      ? { x: 350, y: 78, rot: 40 }
      : { x: 205, y: 175, rot: 0 };

  const defaultThermPos =
    thermometerLocation === 'outerBeaker'
      ? { x: 268, y: 112 }
      : thermometerLocation === 'calorimeter'
      ? { x: 510, y: 95 }
      : { x: 675, y: 90 };
  const thermPos =
    dragging?.id === 'thermometer' ? { x: dragging.x, y: dragging.y } : defaultThermPos;

  const defaultStirPos = isStirring ? { x: 472, y: 115 } : { x: 765, y: 95 };
  const stirPos =
    dragging?.id === 'stirRod' ? { x: dragging.x, y: dragging.y } : defaultStirPos;

  const activeTemp =
    thermometerLocation === 'outerBeaker'
      ? outerBeakerTempC
      : thermometerLocation === 'calorimeter'
      ? calorimeterTempC
      : null;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 860 380"
      className="exp1-bench-svg"
      role="img"
      aria-label="Bàn thí nghiệm đo nhiệt lượng 2D"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ touchAction: 'none', userSelect: 'none' }}
    >
      {/* Nền & Mặt bàn thí nghiệm trải dài */}
      <rect x="0" y="0" width="860" height="295" fill="#f8fafc" />
      <rect x="0" y="295" width="860" height="85" fill="#cbd5e1" />
      <line x1="0" y1="295" x2="860" y2="295" stroke="#94a3b8" strokeWidth="3" />

      <text x="340" y="24" textAnchor="middle" fill="#64748b" fontSize="12">
        Giữ chuột kéo thả bình nước, becher, nhiệt kế và đũa khuấy trực tiếp trên bàn
      </text>

      {/* Bảng hiển thị nhiệt độ ở góc trên bên phải khi dùng nhiệt kế */}
      {activeTemp !== null && (
        <g transform="translate(665, 14)">
          <rect x="0" y="0" width="180" height="46" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <text x="12" y="18" fill="#94a3b8" fontSize="10" fontWeight="600">
            {thermometerLocation === 'outerBeaker' ? 'NHIỆT ĐỘ BECHER 1' : 'NHIỆT ĐỘ BECHER 2 (NLK)'}
          </text>
          <text x="12" y="38" fill="#38bdf8" fontSize="18" fontWeight="bold" fontFamily="monospace">
            {activeTemp.toFixed(1)} °C
          </text>
        </g>
      )}

      {/* 1. Bình nước nóng (~60°C) */}
      <g
        transform={`translate(${hotBottlePos.x}, ${hotBottlePos.y}) rotate(${hotBottlePos.rot}, 27, 40)`}
        onPointerDown={handlePointerDown('hotBottle', hotBottlePos.x, hotBottlePos.y)}
        style={{ cursor: 'grab', transition: dragging?.id === 'hotBottle' ? 'none' : 'transform 0.35s ease' }}
      >
        <rect x="0" y="14" width="54" height="66" rx="8" fill="#fee2e2" stroke="#dc2626" strokeWidth="2" />
        <rect x="17" y="4" width="20" height="12" rx="2" fill="#fca5a5" stroke="#dc2626" strokeWidth="1.5" />
        <rect x="4" y="34" width="46" height="42" rx="4" fill="rgba(239, 68, 68, 0.45)" />
        <text x="27" y="56" textAnchor="middle" fill="#7f1d1d" fontSize="10" fontWeight="bold">~60°C</text>
        <text x="27" y="94" textAnchor="middle" fill="#991b1b" fontSize="10" fontWeight="600">Nước nóng</text>
      </g>

      {/* 2. Bình nước thường (50 ml) */}
      <g
        transform={`translate(${roomBottlePos.x}, ${roomBottlePos.y}) rotate(${roomBottlePos.rot}, 27, 40)`}
        onPointerDown={handlePointerDown('roomBottle', roomBottlePos.x, roomBottlePos.y)}
        style={{ cursor: 'grab', transition: dragging?.id === 'roomBottle' ? 'none' : 'transform 0.35s ease' }}
      >
        <rect x="0" y="14" width="54" height="66" rx="8" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
        <rect x="17" y="4" width="20" height="12" rx="2" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.5" />
        <rect x="4" y="34" width="46" height="42" rx="4" fill="rgba(56, 189, 248, 0.45)" />
        <text x="27" y="56" textAnchor="middle" fill="#0c4a6e" fontSize="10" fontWeight="bold">50 ml</text>
        <text x="27" y="94" textAnchor="middle" fill="#0369a1" fontSize="10" fontWeight="600">Nước thường</text>
      </g>

      {/* 3. Becher ngoài (dạng hơi chữ nhật + có mũi rót) */}
      <g
        transform={`translate(${outerBeakerPos.x}, ${outerBeakerPos.y}) rotate(${outerBeakerPos.rot}, 48, 60)`}
        onPointerDown={handlePointerDown('outerBeaker', outerBeakerPos.x, outerBeakerPos.y)}
        style={{
          cursor: outerBeakerVolumeMl > 0 ? 'grab' : 'pointer',
          transition: dragging?.id === 'outerBeaker' ? 'none' : 'transform 0.35s ease',
        }}
      >
        <path
          d="M 0 6 L 0 112 Q 0 120 8 120 L 88 120 Q 96 120 96 112 L 96 16 L 108 4 L 92 4 L 88 6 Z"
          fill="rgba(255, 255, 255, 0.85)"
          stroke="#475569"
          strokeWidth="2.5"
        />
        <line x1="6" y1="62" x2="22" y2="62" stroke="#64748b" strokeWidth="1.5" />
        <text x="26" y="66" fontSize="10" fill="#475569">50 ml</text>
        <line x1="6" y1="22" x2="22" y2="22" stroke="#64748b" strokeWidth="1.5" />
        <text x="26" y="26" fontSize="10" fill="#475569">100 ml</text>

        {outerLiquidHeight > 0 && (
          <rect
            x="3"
            y={117 - outerLiquidHeight}
            width="90"
            height={outerLiquidHeight}
            rx="3"
            fill={getWaterColor(outerBeakerTempC)}
            style={{ transition: 'all 0.35s ease' }}
          />
        )}

        <text x="48" y="142" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="600">
          Becher 1 ({outerBeakerVolumeMl} ml)
        </text>
      </g>

      {/* 4. Nhiệt lượng kế (dạng hơi chữ nhật) */}
      <g>
        <rect
          x="405"
          y="150"
          width="160"
          height="145"
          rx="8"
          fill="#e2e8f0"
          stroke="#334155"
          strokeWidth="3"
        />
        <rect
          x="427"
          y="164"
          width="116"
          height="120"
          rx="5"
          fill="#ffffff"
          stroke="#64748b"
          strokeWidth="2"
        />

        {calLiquidHeight > 0 && (
          <rect
            x="429"
            y={282 - calLiquidHeight}
            width="112"
            height={calLiquidHeight}
            rx="3"
            fill={getWaterColor(calorimeterTempC)}
            style={{ transition: 'all 0.35s ease' }}
          />
        )}

        {calorimeterVolumeMl > 0 && calorimeterTempC >= 45 && (
          <g stroke="#94a3b8" strokeWidth="2" fill="none" opacity="0.6">
            <path d="M460 144 Q455 129 463 116" />
            <path d="M485 142 Q491 126 483 112" />
            <path d="M510 144 Q505 129 513 116" />
          </g>
        )}

        <text x="485" y="317" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="600">
          Nhiệt lượng kế • Becher 2 ({calorimeterVolumeMl} ml)
        </text>
      </g>

      {/* Hiệu ứng tia nước chảy khớp từ miệng bình vào lòng bình đích */}
      {pouringAnim === 'toBecher1' && (
        <g>
          <path
            d="M 226 112 Q 248 150 248 245"
            className="pour-stream"
            stroke="#38bdf8"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="248" cy="246" rx="14" ry="4" className="pour-splash" fill="none" stroke="#38bdf8" strokeWidth="2" />
        </g>
      )}
      {pouringAnim === 'hotToBecher2' && (
        <g>
          <path
            d="M 456 92 Q 482 135 482 240"
            className="pour-stream"
            stroke="#ef4444"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="482" cy="242" rx="14" ry="4" className="pour-splash" fill="none" stroke="#ef4444" strokeWidth="2" />
        </g>
      )}
      {pouringAnim === 'coldToBecher2' && (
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

      {/* 5. Nhiệt kế (tách riêng, đặt vào bình nào thì nằm yên ở đó) */}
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

      {/* 6. Đũa khuấy (tạm thời: kéo vào NLK xoay 2s rồi tự về chỗ) */}
      <g
        transform={`translate(${stirPos.x}, ${stirPos.y})`}
        onPointerDown={handlePointerDown('stirRod', stirPos.x, stirPos.y)}
        style={{ cursor: 'grab', transition: dragging?.id === 'stirRod' ? 'none' : 'transform 0.35s ease' }}
      >
        <g className={isStirring ? 'stir-rod-active' : ''}>
          <line
            x1="12"
            y1="0"
            x2="12"
            y2="155"
            stroke="#0ea5e9"
            strokeWidth="5"
            strokeLinecap="round"
          />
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
