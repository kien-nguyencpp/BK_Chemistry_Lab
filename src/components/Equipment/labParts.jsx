/**
 * Các dụng cụ thí nghiệm vẽ bằng SVG dùng chung cho mọi bàn thí nghiệm.
 * Quy ước: mỗi dụng cụ vẽ quanh gốc toạ độ = tâm đáy (đặt bằng translate).
 */
import { useId } from 'react';
import { BURETTE, CAL_GEOM, PIPET, STAND_BASE_H, VFLASK, vfY } from './labGeom';


/* ------------------------------------------------------------------ */
/* Defs + phông nền                                                    */
/* ------------------------------------------------------------------ */

export function LabDefs() {
  return (
    <defs>
      <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--wall-1)' }} />
        <stop offset="1" style={{ stopColor: 'var(--wall-2)' }} />
      </linearGradient>
      <pattern id="pTile" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 48 0 L 0 0 0 48" fill="none" style={{ stroke: 'var(--wall-grid)' }} strokeWidth="1" />
      </pattern>
      <linearGradient id="gBenchTop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--bench-1)' }} />
        <stop offset="1" style={{ stopColor: 'var(--bench-2)' }} />
      </linearGradient>
      <linearGradient id="gBenchFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--bench-2)' }} />
        <stop offset="1" style={{ stopColor: 'var(--bench-3)' }} />
      </linearGradient>
      <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="rgba(255,255,255,0.7)" />
        <stop offset="0.35" stopColor="rgba(226,232,240,0.18)" />
        <stop offset="0.8" stopColor="rgba(226,232,240,0.12)" />
        <stop offset="1" stopColor="rgba(255,255,255,0.55)" />
      </linearGradient>
      <linearGradient id="gGlassV" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#cbd5e1" />
      </linearGradient>
      <linearGradient id="gBase" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e2e8f0" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="gJacket" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#cbd5e1" />
        <stop offset="0.25" stopColor="#f8fafc" />
        <stop offset="0.7" stopColor="#e2e8f0" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="gCut" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="1" stopColor="#cbd5e1" />
      </linearGradient>
      <linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="0.45" stopColor="#e2e8f0" />
        <stop offset="1" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="gShelf" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d6c3a5" />
        <stop offset="1" stopColor="#a8916d" />
      </linearGradient>
      <radialGradient id="gShadow">
        <stop offset="0" stopColor="rgba(0,0,0,0.45)" />
        <stop offset="1" stopColor="rgba(0,0,0,0)" />
      </radialGradient>
    </defs>
  );
}

export function BenchBackdrop({ width, height, benchY }) {
  return (
    <g>
      <rect width={width} height={benchY} fill="url(#gWall)" />
      <rect width={width} height={benchY} fill="url(#pTile)" />
      <rect x="0" y={benchY} width={width} height="14" fill="url(#gBenchTop)" />
      <rect x="0" y={benchY + 14} width={width} height={height - benchY - 14} fill="url(#gBenchFront)" />
      <line x1="0" y1={benchY + 0.5} x2={width} y2={benchY + 0.5} stroke="rgba(255,255,255,0.25)" />
    </g>
  );
}

export function Shadow({ x, y, rx }) {
  return <ellipse cx={x} cy={y + 2} rx={rx} ry={Math.max(4, rx / 10)} fill="url(#gShadow)" />;
}

/** Nhãn dạng viên thuốc trên mép bàn – chữ đủ lớn để đọc. */
export function BenchLabel({ x, y, text, tone = 'dark' }) {
  const w = text.length * 7.6 + 22;
  return (
    <g className={`bench-pill bench-pill--${tone}`} transform={`translate(${x}, ${y})`}>
      <rect x={-w / 2} y="-12" width={w} height="24" rx="12" />
      <text x="0" y="5" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Dụng cụ                                                             */
/* ------------------------------------------------------------------ */

const CYL_ML_PX = 1.5;

export function GraduatedCylinder({ volumeMl, color, label, accent }) {
  const liquidH = 100 * CYL_ML_PX;
  const level = Math.max(0, Math.min(1, volumeMl / 100));
  return (
    <g>
      <rect x="-28" y="-9" width="56" height="9" rx="3" fill="url(#gBase)" stroke="#475569" strokeWidth="1.2" />
      <g className="liquid" style={{ transform: `scaleY(${level})` }}>
        <rect x="-14" y={-8 - liquidH} width="28" height={liquidH} fill={color} />
        <rect x="-14" y={-8 - liquidH} width="28" height="3" fill="rgba(255,255,255,0.55)" />
      </g>
      <path
        d="M -16 -8 L -16 -168 Q -16 -172 -12 -172 L 14 -172 L 22 -178 L 18 -168 L 16 -164 L 16 -8 Z"
        fill="url(#gGlass)"
        stroke="#64748b"
        strokeWidth="1.6"
      />
      <line x1="-11" y1="-160" x2="-11" y2="-16" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
      {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((ml) => {
        const y = -8 - ml * CYL_ML_PX;
        const major = ml % 50 === 0;
        return (
          <g key={ml}>
            <line x1={major ? 2 : 7} y1={y} x2="15" y2={y} stroke="#475569" strokeWidth="0.9" />
            {major && (
              <text x="-2" y={y + 3} textAnchor="end" fontSize="8" fill="#334155" fontWeight="600">
                {ml}
              </text>
            )}
          </g>
        );
      })}
      {label && (
        <>
          <rect x="-22" y="-202" width="44" height="17" rx="8.5" fill="#fff" stroke={accent} strokeWidth="1.3" />
          <text x="0" y="-190" textAnchor="middle" fontSize="9" fontWeight="700" fill={accent}>
            {label}
          </text>
        </>
      )}
    </g>
  );
}

/** Becher 100 ml, rộng 100. `scale` để vẽ cốc nhỏ hơn. */
export function Beaker100({ volumeMl, color, label = 'B1', scale = 1, fast = false }) {
  const liquidH = 100;
  const level = Math.max(0, Math.min(1, volumeMl / 100));
  return (
    <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
      <g className={`liquid ${fast ? 'liquid--fast' : ''}`} style={{ transform: `scaleY(${level})` }}>
        <rect x="-46" y={-4 - liquidH} width="92" height={liquidH} rx="2" fill={color} />
        <rect x="-46" y={-4 - liquidH} width="92" height="3" fill="rgba(255,255,255,0.55)" />
      </g>
      <path
        d="M -50 -118 L -50 -6 Q -50 0 -44 0 L 44 0 Q 50 0 50 -6 L 50 -112 L 58 -122 L 46 -122 L 44 -118 Z"
        fill="url(#gGlass)"
        stroke="#64748b"
        strokeWidth="1.8"
      />
      <line x1="-43" y1="-108" x2="-43" y2="-12" stroke="rgba(255,255,255,0.9)" strokeWidth="3" strokeLinecap="round" />
      {[20, 40, 60, 80, 100].map((ml) => (
        <g key={ml}>
          <line x1="22" y1={-4 - ml} x2="40" y2={-4 - ml} stroke="#475569" strokeWidth="1" />
          <text x="18" y={-1 - ml} textAnchor="end" fontSize="8" fill="#334155">
            {ml}
          </text>
        </g>
      ))}
      {label && (
        <>
          <rect x="-44" y="-36" width="40" height="18" rx="3" fill="rgba(255,255,255,0.92)" stroke="#cbd5e1" />
          <text x="-24" y="-23" textAnchor="middle" fontSize={label.length > 4 ? 8.5 : 10} fontWeight="700" fill="#0f172a">
            {label}
          </text>
        </>
      )}
    </g>
  );
}

/** Nhiệt kế – gốc toạ độ ở bầu. */
export function Thermometer({ tempC }) {
  const yOf = (t) => -20 - t * 2.2;
  const colTop = yOf(Math.max(-5, Math.min(102, tempC)));
  return (
    <g>
      <rect x="-6" y="-256" width="12" height="252" rx="6" fill="url(#gGlassV)" stroke="#64748b" strokeWidth="1.3" />
      <rect x="-1.6" y={colTop} width="3.2" height={-colTop} fill="#dc2626" />
      <circle cx="0" cy="0" r="7.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
      <circle cx="-2.5" cy="-2.5" r="2" fill="rgba(255,255,255,0.7)" />
      {Array.from({ length: 11 }, (_, i) => i * 10).map((t) => (
        <g key={t}>
          <line x1="2.5" y1={yOf(t)} x2="6" y2={yOf(t)} stroke="#334155" strokeWidth="0.8" />
          {t % 20 === 0 && (
            <text x="8" y={yOf(t) + 2.5} fontSize="6" fill="#334155">
              {t}
            </text>
          )}
        </g>
      ))}
      <rect x="-4" y="-264" width="8" height="10" rx="2" fill="#94a3b8" />
    </g>
  );
}

export function StirRod({ active }) {
  return (
    <g className={active ? 'stir-anim' : ''}>
      <rect x="-3" y="-232" width="6" height="232" rx="3" fill="url(#gGlassV)" stroke="#64748b" strokeWidth="1.1" />
      <line x1="-1" y1="-226" x2="-1" y2="-6" stroke="rgba(255,255,255,0.9)" strokeWidth="1.2" />
      <ellipse cx="0" cy="-2" rx="5" ry="3" fill="rgba(203,213,225,0.9)" stroke="#64748b" strokeWidth="1" />
    </g>
  );
}

/** Cốc đựng đũa khuấy. */
export function RodHolder() {
  return <path d="M -19 0 L -17 -64 L 17 -64 L 19 0 Z" fill="url(#gGlass)" stroke="#94a3b8" strokeWidth="1.4" />;
}

/** Giá đỡ nhiệt kế – gốc ở tâm đế. */
export function ThermoStand({ height = 322 }) {
  return (
    <g>
      <rect x="-30" y="-8" width="70" height="8" rx="2" fill="#475569" />
      <rect x="26" y={-height} width="6" height={height - 6} fill="#64748b" />
      <rect x="-4" y={-height + 18} width="34" height="8" rx="2" fill="#475569" />
      <circle cx="0" cy={-height + 22} r="7" fill="none" stroke="#475569" strokeWidth="3" />
    </g>
  );
}

export function Steam({ x, y, intensity }) {
  if (intensity <= 0) return null;
  return (
    <g className="steam" opacity={Math.min(0.75, intensity)} stroke="#cbd5e1" strokeWidth="3" fill="none" strokeLinecap="round">
      <path d={`M ${x - 18} ${y} q -8 -14 0 -28 q 8 -14 0 -28`} style={{ animationDelay: '0s' }} />
      <path d={`M ${x} ${y - 4} q 8 -14 0 -28 q -8 -14 0 -28`} style={{ animationDelay: '0.7s' }} />
      <path d={`M ${x + 18} ${y} q -8 -14 0 -28 q 8 -14 0 -28`} style={{ animationDelay: '1.4s' }} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Nhiệt lượng kế – gốc ở tâm đáy                                       */
/* ------------------------------------------------------------------ */


/**
 * `solidFrac`: lượng chất rắn chưa tan (0..1) – vẽ thành đống tinh thể ở đáy.
 */
export function Calorimeter({ volumeMl, color, solidFrac = 0, solidColor = '#f8fafc', fast = false }) {
  const { innerBottom, mlPx } = CAL_GEOM;
  const level = Math.min(1, volumeMl / 150);
  const liquidH = 150 * mlPx;
  return (
    <g>
      <rect x="-105" y="-188" width="210" height="188" rx="12" fill="url(#gJacket)" stroke="#64748b" strokeWidth="2" />
      <rect x="-72" y="-172" width="144" height="162" rx="8" fill="url(#gCut)" />
      <g className={`liquid ${fast ? 'liquid--fast' : ''}`} style={{ transform: `scaleY(${level})` }}>
        <rect x="-58" y={innerBottom - liquidH} width="116" height={liquidH} fill={color} />
        <rect x="-58" y={innerBottom - liquidH} width="116" height="3" fill="rgba(255,255,255,0.6)" />
      </g>
      {solidFrac > 0.005 && (
        <g opacity={Math.min(1, 0.25 + solidFrac)}>
          <path
            d={`M -40 ${innerBottom} Q -20 ${innerBottom - 6 - 10 * solidFrac} 0 ${innerBottom - 8 - 12 * solidFrac} Q 20 ${innerBottom - 6 - 10 * solidFrac} 40 ${innerBottom} Z`}
            fill={solidColor}
            stroke="rgba(100,116,139,0.6)"
            strokeWidth="1"
          />
          {[-26, -12, 4, 18, 30].map((dx, i) => (
            <rect key={dx} x={dx} y={innerBottom - 5 - (i % 2) * 4 * solidFrac} width="4" height="4" fill="#fff" stroke="#94a3b8" strokeWidth="0.6" transform={`rotate(${i * 23} ${dx + 2} ${innerBottom - 3})`} />
          ))}
        </g>
      )}
      <path
        d={`M -60 -174 L -60 ${innerBottom} Q -60 -10 -56 -10 L 56 -10 Q 60 -10 60 ${innerBottom} L 60 -174`}
        fill="rgba(255,255,255,0.06)"
        stroke="#64748b"
        strokeWidth="1.6"
      />
      <line x1="-53" y1="-166" x2="-53" y2="-18" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" />
      {[50, 100].map((ml) => (
        <g key={ml}>
          <line x1="36" y1={innerBottom - ml * mlPx} x2="54" y2={innerBottom - ml * mlPx} stroke="#334155" strokeWidth="1" />
          <text x="32" y={innerBottom - ml * mlPx + 3} textAnchor="end" fontSize="8" fill="#334155">
            {ml}
          </text>
        </g>
      ))}
      <rect x="-95" y="-204" width="190" height="18" rx="5" fill="#334155" stroke="#1e293b" strokeWidth="1.5" />
      <ellipse cx="-40" cy="-195" rx="7" ry="3.5" fill="#0f172a" />
      <ellipse cx="0" cy="-195" rx="16" ry="4.5" fill="#0f172a" />
      <ellipse cx="44" cy="-195" rx="7" ry="3.5" fill="#0f172a" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Chai hoá chất, buret, cân, lọ, thìa                                  */
/* ------------------------------------------------------------------ */

export function ReagentBottle({ label, sub, cap = '#1e3a8a', liquid = 'rgba(186,230,253,0.65)' }) {
  return (
    <g>
      <path d="M -26 0 L -26 -78 Q -26 -92 -12 -98 L -10 -112 L 10 -112 L 12 -98 Q 26 -92 26 -78 L 26 0 Z" fill="url(#gGlass)" stroke="#64748b" strokeWidth="1.6" />
      <path d="M -23 -3 L -23 -66 L 23 -66 L 23 -3 Z" fill={liquid} />
      <rect x="-12" y="-124" width="24" height="14" rx="3" fill={cap} />
      <rect x="-21" y="-58" width="42" height="34" rx="3" fill="#fff" stroke="#cbd5e1" />
      <text x="0" y="-43" textAnchor="middle" fontSize={label.length > 5 ? 7.5 : 10.5} fontWeight="800" fill="#0f172a">
        {label}
      </text>
      <text x="0" y="-31" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">
        {sub}
      </text>
    </g>
  );
}

/**
 * Buret 25 ml – gốc ở đầu vuốt nhọn. Vạch 0 ở trên, 25 ở dưới.
 * `reading` = vạch mặt khum (ml, có thể âm khi rót dư trên vạch 0). `null` = rỗng.
 */

export function Burette({ reading, color, bubble, open, capacity = 25 }) {
  const { zeroY, valveY } = BURETTE;
  const pxPerMl = (BURETTE.pxPerMl * 25) / capacity;
  const yOf = (ml) => zeroY + ml * pxPerMl;
  const bottomY = yOf(capacity) + 10;
  const top = zeroY - 22;
  const surface = reading == null ? null : Math.max(top + 4, yOf(reading));
  const minor = capacity > 25 ? 2 : 1;
  const major = capacity > 25 ? 10 : 5;
  return (
    <g>
      {/* ống */}
      <rect x="-6" y={top} width="12" height={bottomY - top} rx="3" fill="url(#gGlassV)" stroke="#64748b" strokeWidth="1.2" />
      {surface !== null && surface < bottomY && (
        <>
          <rect x="-4.5" y={surface} width="9" height={bottomY - surface} fill={color} />
          <path d={`M -4.5 ${surface - 1.5} Q 0 ${surface + 2} 4.5 ${surface - 1.5}`} stroke="#334155" strokeWidth="0.8" fill="none" />
        </>
      )}
      {Array.from({ length: capacity / minor + 1 }, (_, i) => i * minor).map((ml) => (
        <g key={ml}>
          <line x1="-6" y1={yOf(ml)} x2={ml % major === 0 ? 1 : -2} y2={yOf(ml)} stroke="#334155" strokeWidth="0.7" />
          {ml % major === 0 && (
            <text x="-9" y={yOf(ml) + 2.5} textAnchor="end" fontSize="7" fill="#334155" fontWeight="600">
              {ml}
            </text>
          )}
        </g>
      ))}
      {/* phễu nhỏ trên miệng */}
      <path d={`M -14 ${top - 14} L 14 ${top - 14} L 4 ${top + 2} L -4 ${top + 2} Z`} fill="url(#gGlass)" stroke="#94a3b8" strokeWidth="1.2" />
      {/* đoạn dưới + khoá */}
      <path d={`M -3 ${bottomY} L -3 ${valveY - 6} L 3 ${valveY - 6} L 3 ${bottomY} Z`} fill={reading == null ? 'url(#gGlassV)' : color} stroke="#64748b" strokeWidth="1" />
      <g className={`stopcock ${open ? 'stopcock--open' : ''}`}>
        <rect x="-8" y={valveY - 6} width="16" height="12" rx="3" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
        <rect x="-15" y={valveY - 2} width="30" height="4" rx="2" fill="#1d4ed8" transform={open ? `rotate(90 0 ${valveY})` : undefined} />
      </g>
      <path d={`M -3 ${valveY + 6} L -3 -8 L 0 0 L 3 -8 L 3 ${valveY + 6} Z`} fill={bubble ? '#f8fafc' : reading == null ? 'url(#gGlassV)' : color} stroke="#64748b" strokeWidth="1" />
      {bubble && <circle cx="0" cy="-12" r="2" fill="#fff" stroke="#64748b" strokeWidth="0.6" />}
    </g>
  );
}

/** Giá buret: đế + trụ + kẹp. Gốc ở tâm đế; kẹp ở toạ độ (clampX, clampY). */
export function BuretteStand({ rodX = 70, height = 380, clampY, baseLeft = 64 }) {
  return (
    <g>
      <rect x={-baseLeft} y={-STAND_BASE_H} width={rodX + 20 + baseLeft} height={STAND_BASE_H} rx="3" fill="#334155" />
      <rect x={-baseLeft + 4} y={-STAND_BASE_H} width={rodX + 12 + baseLeft} height="2" rx="1" fill="rgba(255,255,255,0.18)" />
      <rect x={rodX - 4} y={-height} width="8" height={height - 8} fill="url(#gMetal)" />
      <rect x="0" y={clampY - 5} width={rodX} height="10" rx="2" fill="#475569" />
      <rect x="-9" y={clampY - 9} width="18" height="18" rx="3" fill="none" stroke="#475569" strokeWidth="3" />
    </g>
  );
}

export function Balance({ mass, tared }) {
  return (
    <g>
      <rect x="-62" y="-30" width="124" height="30" rx="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      <rect x="-56" y="-24" width="70" height="18" rx="3" fill="#0f172a" />
      <text x="10" y="-10.5" textAnchor="end" fontSize="12" fontWeight="700" fill={tared ? '#4ade80' : '#94a3b8'} fontFamily="var(--font-mono)">
        {mass.toFixed(2)}
      </text>
      <text x="22" y="-11" fontSize="8.5" fill="#334155" fontWeight="700">
        g
      </text>
      <circle cx="44" cy="-15" r="5" fill="#cbd5e1" stroke="#64748b" />
      <rect x="-40" y="-38" width="80" height="8" rx="2" fill="#94a3b8" />
      <rect x="-46" y="-42" width="92" height="5" rx="2" fill="url(#gMetal)" />
    </g>
  );
}

/** Đĩa cân (thuyền cân) – gốc ở đáy. */
export function WeighBoat({ grams, solidColor }) {
  const h = Math.min(10, grams * 2.2);
  return (
    <g>
      {grams > 0.005 && <path d={`M -20 -3 Q 0 ${-3 - h * 1.6} 20 -3 Z`} fill={solidColor} stroke="#94a3b8" strokeWidth="0.8" />}
      <path d="M -28 -8 L -22 0 L 22 0 L 28 -8" fill="rgba(255,255,255,0.75)" stroke="#64748b" strokeWidth="1.4" />
    </g>
  );
}

export function Jar({ label, solidColor }) {
  return (
    <g>
      <rect x="-30" y="-74" width="60" height="74" rx="8" fill="url(#gGlass)" stroke="#64748b" strokeWidth="1.6" />
      <rect x="-27" y="-40" width="54" height="37" rx="5" fill={solidColor} />
      <rect x="-32" y="-86" width="64" height="14" rx="4" fill="#334155" />
      <rect x="-24" y="-66" width="48" height="20" rx="3" fill="#fff" stroke="#cbd5e1" />
      <text x="0" y="-52" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0f172a">
        {label}
      </text>
    </g>
  );
}

/** Thìa xúc hoá chất – gốc ở đầu muỗng. */
export function Spatula({ loaded, solidColor }) {
  return (
    <g>
      <rect x="-2" y="-118" width="4" height="110" rx="2" fill="url(#gMetal)" stroke="#64748b" strokeWidth="0.6" />
      <ellipse cx="0" cy="-4" rx="8" ry="6" fill="url(#gMetal)" stroke="#64748b" strokeWidth="0.8" />
      {loaded && <ellipse cx="0" cy="-7" rx="6" ry="4" fill={solidColor} stroke="#94a3b8" strokeWidth="0.5" />}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Bài 4 & Bài 8: erlen, ống nghiệm, pipet, lọ chỉ thị, máy đo pH…      */
/* ------------------------------------------------------------------ */

/**
 * Bình tam giác (erlen) – gốc ở tâm đáy. `fill` 0..1 = mức chất lỏng theo chiều cao thân.
 * `local` = màu vệt cục bộ (giọt NaOH chưa trộn), `haze` 0..1 = độ đục (kết tủa S).
 */
export function Erlen({ fill = 0, color = 'rgba(186,230,253,0.5)', local = null, haze = 0, label, scale = 1, swirl = false, dropKey = null, dropColor = null }) {
  const id = useId().replace(/:/g, '');
  const body = 'M -50 -4 Q -52 0 -46 0 L 46 0 Q 52 0 50 -4 L 15 -84 L 15 -110 L -15 -110 L -15 -84 Z';
  const h = Math.min(1, fill) * 84;
  return (
    <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
      <g className={swirl ? 'swirl-anim' : ''}>
        <defs>
          <clipPath id={`ec${id}`}>
            <path d={body} />
          </clipPath>
          <filter id={`eb${id}`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        <g clipPath={`url(#ec${id})`}>
          {h > 0 && (
            <>
              <rect x="-60" y={-2 - h} width="120" height={h + 4} fill={color} style={{ transition: 'fill 0.6s' }} />
              {haze > 0 && <rect x="-60" y={-2 - h} width="120" height={h + 4} fill={`rgba(250,246,224,${Math.min(0.95, haze)})`} />}
              {local && (
                // Vệt màu chưa tan: mây màu mờ, loang và trôi chậm; lắc bình thì tan hết
                <g filter={`url(#eb${id})`} className="plume">
                  <ellipse cx="0" cy={-2 - h + 9} rx="17" ry="8" fill={local} />
                  <ellipse cx="-9" cy={-2 - h + 20} rx="10" ry="7" fill={local} opacity="0.6" />
                  <ellipse cx="10" cy={-2 - h + 27} rx="8" ry="6" fill={local} opacity="0.4" />
                </g>
              )}
              {dropKey !== null && dropColor && (
                // Giọt vừa rơi: bung màu đậm rồi lan rộng, chìm xuống và nhạt dần
                <g key={dropKey} filter={`url(#eb${id})`}>
                  <circle className="bloom" cx="0" cy={-2 - h + 5} r="5" fill={dropColor} />
                  <circle className="bloom bloom--b" cx="-3" cy={-2 - h + 8} r="3.5" fill={dropColor} />
                </g>
              )}
              <rect x="-60" y={-2 - h} width="120" height="2.5" fill="rgba(255,255,255,0.55)" />
            </>
          )}
        </g>
        <path d={body} fill="url(#gGlass)" stroke="#64748b" strokeWidth="1.8" />
        <path d="M -17 -110 L 17 -110 L 17 -114 L -17 -114 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
        <line x1="-36" y1="-10" x2="-12" y2="-70" stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeLinecap="round" />
        {label && (
          <>
            <rect x="-2" y="-36" width="36" height="16" rx="3" fill="rgba(255,255,255,0.9)" stroke="#cbd5e1" />
            <text x="16" y="-24.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
              {label}
            </text>
          </>
        )}
      </g>
    </g>
  );
}

/** Ống nghiệm – gốc ở đáy, cao 150. `ml` (0..20) để vẽ mức chất lỏng. */
export function TestTube({ ml = 0, color = 'rgba(254,240,138,0.55)' }) {
  const id = useId().replace(/:/g, '');
  const path = 'M -11 -150 L -11 -11 A 11 11 0 0 0 11 -11 L 11 -150';
  const h = Math.min(1, ml / 22) * 140;
  return (
    <g>
      <defs>
        <clipPath id={`tc${id}`}>
          <path d={path + ' Z'} />
        </clipPath>
      </defs>
      <g clipPath={`url(#tc${id})`}>{h > 0 && <rect x="-12" y={-h} width="24" height={h} fill={color} />}</g>
      <path d={path} fill="url(#gGlass)" stroke="#64748b" strokeWidth="1.6" />
      <ellipse cx="0" cy="-150" rx="12" ry="2.5" fill="none" stroke="#64748b" strokeWidth="1.4" />
      <line x1="-6" y1="-140" x2="-6" y2="-14" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** Giá ống nghiệm – gốc ở tâm đáy, rộng 110. */
export function TubeRack() {
  return (
    <g>
      <rect x="-58" y="-6" width="116" height="6" rx="2" fill="url(#gShelf)" />
      <rect x="-58" y="-62" width="116" height="9" rx="2" fill="url(#gShelf)" />
      <rect x="-56" y="-62" width="5" height="58" fill="#a8916d" />
      <rect x="51" y="-62" width="5" height="58" fill="#a8916d" />
      {[-30, 0, 30].map((x) => (
        <ellipse key={x} cx={x} cy="-58" rx="12" ry="3" fill="#7c6a4d" />
      ))}
    </g>
  );
}

/**
 * Pipet bầu 10 ml – gốc ở đầu nhọn. Vạch mức ở y = MARK.
 * `fill` = ml trên (+) / dưới (−) vạch mức; null = rỗng. Quả bóp cao su gắn ở đầu trên.
 */
export function Pipette({ fill, color = 'rgba(254,215,170,0.8)', size = 10 }) {
  const bulbRx = 8 + size * 0.38;
  const { MARK, ML_PX } = PIPET;
  const top = -262;
  const level = fill == null ? null : MARK - fill * ML_PX;
  return (
    <g>
      {/* thân dưới, bầu, thân trên */}
      <path d="M -2.5 -1 L -1 0 L 1 0 L 2.5 -1 L 3 -70 L -3 -70 Z" fill={fill == null ? 'url(#gGlassV)' : color} stroke="#64748b" strokeWidth="1" />
      <ellipse cx="0" cy="-100" rx={bulbRx} ry="32" fill={fill == null ? 'url(#gGlassV)' : color} stroke="#64748b" strokeWidth="1.3" />
      <rect x="-3" y={top} width="6" height={top * -1 - 130} fill="url(#gGlassV)" stroke="#64748b" strokeWidth="1" />
      {level !== null && level < -130 && <rect x="-2" y={Math.max(top, level)} width="4" height={-130 - Math.max(top, level)} fill={color} />}
      <line x1="-5" y1={MARK} x2="5" y2={MARK} stroke="#0f172a" strokeWidth="1.4" />
      <line x1="-6" y1="-92" x2="-6" y2="-120" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
      <text x="0" y="-96" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#334155">
        {size} ml
      </text>
      {/* quả bóp */}
      <rect x="-4" y={top - 8} width="8" height="10" rx="2" fill="#7f1d1d" />
      <ellipse cx="0" cy={top - 22} rx="11" ry="16" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" />
      <ellipse cx="-4" cy={top - 27} rx="3" ry="5" fill="rgba(255,255,255,0.35)" />
    </g>
  );
}

/** Giá đỡ pipet – gốc ở tâm đế. */
export function PipetteStand() {
  return (
    <g>
      <rect x="-26" y="-8" width="52" height="8" rx="2" fill="#475569" />
      <rect x="-3" y="-232" width="6" height="226" fill="url(#gMetal)" />
      <rect x="-3" y="-230" width="22" height="6" rx="2" fill="#475569" />
      <rect x="-3" y="-60" width="22" height="6" rx="2" fill="#475569" />
    </g>
  );
}

/** Lọ nhỏ giọt chỉ thị – gốc ở tâm đáy. */
export function DropperBottle({ label, liquid = 'rgba(241,245,249,0.8)', cap = '#334155' }) {
  return (
    <g>
      <path d="M -17 0 L -17 -46 Q -17 -54 -9 -56 L -7 -62 L 7 -62 L 9 -56 Q 17 -54 17 -46 L 17 0 Z" fill="#92400e" fillOpacity="0.85" stroke="#451a03" strokeWidth="1.2" />
      <rect x="-14" y="-30" width="28" height="27" fill={liquid} opacity="0.4" />
      <rect x="-5" y="-74" width="10" height="13" rx="2" fill={cap} />
      <ellipse cx="0" cy="-80" rx="6" ry="7" fill="#1e293b" />
      <rect x="-14" y="-44" width="28" height="18" rx="2" fill="#fff" />
      <text x="0" y="-31" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">
        {label}
      </text>
    </g>
  );
}

/** Bồn rửa – gốc ở tâm mép trên mặt bàn. */
export function Sink({ width = 130 }) {
  const w = width / 2;
  return (
    <g>
      <rect x={-w} y="-4" width={width} height="18" rx="4" fill="#94a3b8" />
      <rect x={-w + 8} y="-1" width={width - 16} height="12" rx="4" fill="#334155" />
      <path d={`M ${w - 26} -4 L ${w - 26} -58 Q ${w - 26} -70 ${w - 40} -70 L ${w - 56} -70`} fill="none" stroke="url(#gMetal)" strokeWidth="7" strokeLinecap="round" />
      <rect x={w - 34} y="-16" width="16" height="12" rx="2" fill="#64748b" />
    </g>
  );
}

/** Tờ giấy trắng có dấu X (quan sát độ đục) – gốc ở tâm đáy. */
export function XCard({ width = 120, height = 150 }) {
  const cy = -height / 2 - 4;
  return (
    <g>
      <rect x={-width / 2} y={-height} width={width} height={height} rx="3" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d={`M -20 ${cy - 20} L 20 ${cy + 20} M 20 ${cy - 20} L -20 ${cy + 20}`} stroke="#0f172a" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
}

/** Máy khuấy từ – gốc ở tâm đáy. */
export function StirPlate({ on }) {
  return (
    <g>
      <rect x="-62" y="-26" width="124" height="26" rx="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      <rect x="-56" y="-30" width="112" height="5" rx="2" fill="#cbd5e1" stroke="#94a3b8" />
      <circle cx="-38" cy="-12" r="6" fill="#475569" />
      <circle cx="40" cy="-12" r="3.5" fill={on ? '#22c55e' : '#94a3b8'} />
    </g>
  );
}

/** Máy đo pH để bàn – gốc ở tâm đáy. */
export function PhMeter({ pH, active }) {
  return (
    <g>
      <path d="M -54 0 L -48 -70 L 48 -70 L 54 0 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="1.6" />
      <rect x="-40" y="-62" width="80" height="32" rx="4" fill="#0f172a" />
      <text x="34" y="-38" textAnchor="end" fontSize="20" fontWeight="700" fill={active ? '#4ade80' : '#334155'} fontFamily="var(--font-mono)">
        {active ? pH.toFixed(2) : '--.--'}
      </text>
      <text x="-34" y="-52" fontSize="7" fontWeight="700" fill="#64748b">
        pH
      </text>
      <circle cx="-26" cy="-16" r="5" fill="#64748b" />
      <circle cx="-8" cy="-16" r="5" fill="#64748b" />
      <rect x="10" y="-21" width="30" height="10" rx="2" fill="#2563eb" />
    </g>
  );
}

/** Điện cực pH – gốc ở đầu bầu thuỷ tinh. */
export function PhElectrode() {
  return (
    <g>
      <rect x="-5" y="-170" width="10" height="160" rx="3" fill="#1e293b" />
      <rect x="-4" y="-12" width="8" height="8" fill="url(#gGlassV)" stroke="#64748b" strokeWidth="0.8" />
      <circle cx="0" cy="-3" r="5" fill="rgba(226,232,240,0.9)" stroke="#64748b" strokeWidth="0.8" />
      <path d="M 0 -170 Q 0 -200 30 -205" stroke="#0f172a" strokeWidth="2.5" fill="none" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Kiểm tra cuối kì: bình định mức, bình tia, giá pipet                */
/* ------------------------------------------------------------------ */

/** Bình định mức 100 ml – gốc ở tâm đáy. `ml` tổng thể tích, `stopper` có nắp. */
export function VolumetricFlask({ ml = 0, color = 'rgba(186,230,253,0.55)', stopper = false, label = '100 ml' }) {
  const id = useId().replace(/:/g, '');
  const { NECK_W, TOP, BULB_TOP } = VFLASK;
  const hw = NECK_W / 2;
  const body = `M ${-hw} ${TOP} L ${-hw} ${BULB_TOP + 6} C ${-hw} ${BULB_TOP + 22} -52 -70 -52 -40 C -52 -12 -36 0 -20 0 L 20 0 C 36 0 52 -12 52 -40 C 52 -70 ${hw} ${BULB_TOP + 22} ${hw} ${BULB_TOP + 6} L ${hw} ${TOP} Z`;
  const level = ml > 0 ? vfY(Math.min(ml, 108)) : null;
  const mark = vfY(100);
  return (
    <g>
      <defs>
        <clipPath id={`vf${id}`}>
          <path d={body} />
        </clipPath>
      </defs>
      <g clipPath={`url(#vf${id})`}>
        {level !== null && (
          <>
            <rect x="-60" y={level} width="120" height={-level + 2} fill={color} style={{ transition: 'y 0.15s, height 0.15s' }} />
            <rect x="-60" y={level} width="120" height="1.5" fill="rgba(255,255,255,0.6)" />
          </>
        )}
      </g>
      <path d={body} fill="url(#gGlass)" stroke="#64748b" strokeWidth="1.6" />
      <path d={`M ${-hw - 3} ${TOP} L ${hw + 3} ${TOP} L ${hw + 3} ${TOP - 5} L ${-hw - 3} ${TOP - 5} Z`} fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
      <ellipse cx="0" cy={mark} rx={hw + 1.5} ry="2.2" fill="none" stroke="#0f172a" strokeWidth="1.4" />
      <line x1="-38" y1="-20" x2="-30" y2="-62" stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeLinecap="round" />
      <rect x="-22" y="-34" width="44" height="16" rx="3" fill="rgba(255,255,255,0.92)" stroke="#cbd5e1" />
      <text x="0" y="-22.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
        {label}
      </text>
      {stopper && <path d={`M ${-hw - 2} ${TOP - 4} L ${hw + 2} ${TOP - 4} L ${hw + 4} ${TOP - 20} L ${-hw - 4} ${TOP - 20} Z`} fill="#1e3a8a" />}
    </g>
  );
}

/** Bình tia nước cất – gốc ở tâm đáy, vòi cong hướng sang trái. */
export function WashBottle({ squeeze = false }) {
  return (
    <g>
      <path
        d={`M -24 0 L -24 -86 Q -24 -100 -12 -104 L 12 -104 Q 24 -100 24 -86 L 24 0 Z`}
        fill="rgba(241,245,249,0.85)"
        stroke="#64748b"
        strokeWidth="1.6"
        transform={squeeze ? 'scale(0.92 1)' : undefined}
      />
      <rect x="-21" y="-60" width="42" height="57" fill="rgba(186,230,253,0.55)" />
      <rect x="-10" y="-116" width="20" height="12" rx="2" fill="#0ea5e9" />
      <path d="M 0 -116 L 0 -132 Q 0 -140 -10 -140 L -34 -136" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="-18" y="-50" width="36" height="22" rx="3" fill="#fff" stroke="#cbd5e1" />
      <text x="0" y="-35" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0369a1">
        H₂O cất
      </text>
    </g>
  );
}

/** Giá gỗ dựng nhiều pipet – gốc ở tâm đáy, các lỗ cách nhau `gap`. */
export function PipetteRack({ n = 3, gap = 40 }) {
  const w = (n - 1) * gap + 40;
  return (
    <g>
      <rect x={-w / 2} y="-8" width={w} height="8" rx="2" fill="url(#gShelf)" />
      <rect x={-w / 2} y="-118" width={w} height="8" rx="2" fill="url(#gShelf)" />
      <rect x={-w / 2} y="-118" width="5" height="112" fill="#a8916d" />
      <rect x={w / 2 - 5} y="-118" width="5" height="112" fill="#a8916d" />
      {Array.from({ length: n }, (_, i) => (
        <ellipse key={i} cx={-((n - 1) * gap) / 2 + i * gap} cy="-114" rx="7" ry="2.5" fill="#7c6a4d" />
      ))}
    </g>
  );
}
