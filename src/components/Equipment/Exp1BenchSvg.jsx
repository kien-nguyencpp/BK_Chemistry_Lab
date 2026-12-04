import { useEffect, useRef, useState } from 'react';
import { STEP } from '../../simulation/calorimetryEngine';
import {
  BenchBackdrop,
  BenchLabel,
  Beaker100,
  Calorimeter,
  GraduatedCylinder,
  LabDefs,
  RodHolder,
  Shadow,
  Steam,
  StirRod,
  Thermometer,
  ThermoStand,
} from './labParts';
import { waterColor } from './labGeom';

/* ------------------------------------------------------------------ */
/* Hằng số bố cục (đơn vị viewBox)                                     */
/* ------------------------------------------------------------------ */
const W = 960;
const H = 460;
const VB_Y = 48; // cắt bớt khoảng trống phía trên
const VB_H = H - VB_Y;
const BENCH_Y = 380;

const REST = {
  hotCyl: { x: 70, y: BENCH_Y },
  tapCyl: { x: 160, y: BENCH_Y },
  beaker1: { x: 320, y: BENCH_Y },
  thermometer: { x: 800, y: 330 },
  stirRod: { x: 885, y: 372 },
};

const CAL = { x: 560, top: 192, bottom: BENCH_Y };
const ZONES = {
  beaker1: { x1: 262, x2: 378, y1: 236, y2: BENCH_Y },
  calorimeter: { x1: 462, x2: 658, y1: 120, y2: BENCH_Y },
};

const THERMO_IN = {
  beaker1: { x: 338, y: 368 },
  calorimeter: { x: 604, y: 360 },
};
const STIR_IN = { x: 520, y: 364 };

const POUR_MS = 1500;

const CAL_INNER_BOTTOM = 366;

const inZone = (z, p) => p.x >= z.x1 && p.x <= z.x2 && p.y >= z.y1 && p.y <= z.y2;

/* ------------------------------------------------------------------ */
/* Bàn thí nghiệm                                                      */
/* ------------------------------------------------------------------ */

const DROP_RULES = {
  tapCyl: { beaker1: 'POUR_TAP_TO_B1' },
  hotCyl: { calorimeter: 'POUR_HOT_TO_CAL' },
  beaker1: { calorimeter: 'POUR_B1_TO_CAL' },
  stirRod: { calorimeter: 'STIR' },
};

const POUR_POSE = {
  tapCyl: { mouth: { x: 18, y: -170 }, to: { x: 306, y: 226 }, angle: 104, stream: { x2: 306, target: 'beaker1' } },
  hotCyl: { mouth: { x: 18, y: -170 }, to: { x: 556, y: 150 }, angle: 104, stream: { x2: 556, target: 'calorimeter' } },
  beaker1: { mouth: { x: 56, y: -121 }, to: { x: 560, y: 150 }, angle: 98, stream: { x2: 560, target: 'calorimeter' } },
};

export default function Exp1BenchSvg({ state, onAction, guideTarget }) {
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null); // { id, x, y, ox, oy, px, py }
  const [pour, setPour] = useState(null); // { id }
  const [stirVisual, setStirVisual] = useState(false);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const toSvg = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: VB_Y + ((e.clientY - r.top) * VB_H) / r.height };
  };

  const startDrag = (id, base) => (e) => {
    if (pour) return;
    e.stopPropagation();
    svgRef.current.setPointerCapture?.(e.pointerId);
    const p = toSvg(e);
    setDrag({ id, x: base.x, y: base.y, ox: p.x - base.x, oy: p.y - base.y, px: p.x, py: p.y });
  };

  const moveDrag = (e) => {
    if (!drag) return;
    const p = toSvg(e);
    setDrag((d) => d && { ...d, x: p.x - d.ox, y: p.y - d.oy, px: p.x, py: p.y });
  };

  // Điểm dùng để xét thả: bầu nhiệt kế / đầu đũa = gốc toạ độ; vật chứa = con trỏ
  const probePoint = (d) => (d.id === 'thermometer' || d.id === 'stirRod' ? { x: d.x, y: d.y } : { x: d.px, y: d.py });

  const hoverZone = (() => {
    if (!drag) return null;
    const p = probePoint(drag);
    if (drag.id === 'thermometer') {
      if (inZone(ZONES.beaker1, p)) return 'beaker1';
      if (inZone(ZONES.calorimeter, p)) return 'calorimeter';
      return null;
    }
    const rules = DROP_RULES[drag.id] || {};
    return Object.keys(rules).find((z) => inZone(ZONES[z], p)) || null;
  })();

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    const zone = hoverZone;
    setDrag(null);

    if (id === 'thermometer') {
      onAction({ type: 'MOVE_THERMOMETER', target: zone });
      return;
    }
    const actionType = zone && DROP_RULES[id]?.[zone];
    if (!actionType) return;
    const ok = onAction({ type: actionType });
    if (!ok) return;
    if (id === 'stirRod') {
      setStirVisual(true);
      later(() => setStirVisual(false), 2600);
    } else if (POUR_POSE[id]) {
      setPour({ id });
      later(() => setPour(null), POUR_MS);
    }
  };

  /* --------------------------- Trạng thái hiển thị ------------------ */
  const { beaker1, cal, thermometer, step, params } = state;
  const tapCylMl = step > STEP.POUR_TAP ? 0 : 50;
  const hotCylMl = cal.volumeMl > 0 ? 0 : 50;

  const poseOf = (id) => {
    if (drag?.id === id) return { transform: `translate(${drag.x}px, ${drag.y}px)`, dragging: true };
    if (pour?.id === id) {
      const p = POUR_POSE[id];
      return {
        transform: `translate(${p.to.x}px, ${p.to.y}px) rotate(${p.angle}deg) translate(${-p.mouth.x}px, ${-p.mouth.y}px)`,
        pouring: true,
      };
    }
    const r = REST[id];
    return { transform: `translate(${r.x}px, ${r.y}px)` };
  };

  const thermoPose = (() => {
    if (drag?.id === 'thermometer') return { x: drag.x, y: drag.y, dragging: true };
    const loc = thermometer.location;
    return loc ? THERMO_IN[loc] : REST.thermometer;
  })();

  const rodPose = drag?.id === 'stirRod' ? { x: drag.x, y: drag.y } : stirVisual ? STIR_IN : REST.stirRod;

    const calSteam = cal.volumeMl > 0 ? (cal.waterC - 42) / 18 : 0;

  const pourStream = pour && POUR_POSE[pour.id]?.stream;
  const streamColor =
    pour?.id === 'hotCyl' ? waterColor(params.hotWater, 0.85) : waterColor(params.tapWater, 0.85);
  const streamBottom = pourStream?.target === 'beaker1' ? BENCH_Y - 30 : CAL_INNER_BOTTOM - 40;

  const zoneValid = (z) => {
    if (!drag) return false;
    if (drag.id === 'thermometer') return true;
    return Boolean(DROP_RULES[drag.id]?.[z]);
  };

  const draggable = (id, extra = '') =>
    `bench-item ${drag?.id === id ? 'is-dragging' : ''} ${guideTarget === id ? 'is-guided' : ''} ${extra}`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 ${VB_Y} ${W} ${VB_H}`}
      className="bench-svg"
      role="img"
      aria-label="Bàn thí nghiệm xác định nhiệt dung nhiệt lượng kế"
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={() => setDrag(null)}
    >
      <LabDefs />
      <BenchBackdrop width={W} height={H} benchY={BENCH_Y} />

      <Shadow x={REST.hotCyl.x} y={BENCH_Y} rx={34} />
      <Shadow x={REST.tapCyl.x} y={BENCH_Y} rx={34} />
      <Shadow x={REST.beaker1.x} y={BENCH_Y} rx={60} />
      <Shadow x={CAL.x} y={BENCH_Y + 1} rx={115} />

      {/* Vùng thả */}
      {Object.entries(ZONES).map(([z, r]) =>
        zoneValid(z) ? (
          <rect
            key={z}
            x={r.x1}
            y={r.y1}
            width={r.x2 - r.x1}
            height={r.y2 - r.y1 - 4}
            rx="14"
            className={`drop-zone ${hoverZone === z ? 'drop-zone--hot' : ''}`}
          />
        ) : null
      )}

      <g transform={`translate(800, ${BENCH_Y})`}>
        <ThermoStand height={BENCH_Y - 52} />
      </g>
      <g transform={`translate(885, ${BENCH_Y + 2})`}>
        <RodHolder />
      </g>

      <g transform={`translate(${CAL.x}, ${BENCH_Y})`}>
        <Calorimeter volumeMl={cal.volumeMl} color={waterColor(cal.waterC, 0.85)} />
      </g>
      <Steam x={CAL.x} y={CAL.top - 22} intensity={calSteam} />

      {/* ---- Becher 1 ---- */}
      <g
        className={draggable('beaker1', beaker1.volumeMl > 0 ? '' : 'is-static')}
        style={{ transform: poseOf('beaker1').transform }}
        onPointerDown={beaker1.volumeMl > 0 ? startDrag('beaker1', REST.beaker1) : undefined}
      >
        <Beaker100 volumeMl={beaker1.volumeMl} color={waterColor(beaker1.tempC)} />
      </g>

      {/* ---- Ống đong ---- */}
      <g
        className={draggable('hotCyl', hotCylMl ? '' : 'is-empty')}
        style={{ transform: poseOf('hotCyl').transform }}
        onPointerDown={hotCylMl ? startDrag('hotCyl', REST.hotCyl) : undefined}
      >
        <GraduatedCylinder volumeMl={hotCylMl} color={waterColor(params.hotWater)} label="~60°C" accent="#dc2626" />
      </g>
      {hotCylMl > 0 && !pour && drag?.id !== 'hotCyl' && <Steam x={REST.hotCyl.x + 2} y={BENCH_Y - 182} intensity={0.45} />}
      <g
        className={draggable('tapCyl', tapCylMl ? '' : 'is-empty')}
        style={{ transform: poseOf('tapCyl').transform }}
        onPointerDown={tapCylMl ? startDrag('tapCyl', REST.tapCyl) : undefined}
      >
        <GraduatedCylinder volumeMl={tapCylMl} color={waterColor(params.tapWater)} label="Thường" accent="#0284c7" />
      </g>

      {/* Dòng chảy khi rót */}
      {pourStream && (
        <g key={pour.id}>
          <path
            className="pour-stream"
            d={`M ${POUR_POSE[pour.id].to.x} ${POUR_POSE[pour.id].to.y} C ${pourStream.x2 + 4} ${POUR_POSE[pour.id].to.y + 40}, ${pourStream.x2 + 2} ${streamBottom - 40}, ${pourStream.x2 + 2} ${streamBottom}`}
            stroke={streamColor}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse className="pour-splash" cx={pourStream.x2 + 2} cy={streamBottom} rx="16" ry="4" fill="none" stroke={streamColor} strokeWidth="2" />
        </g>
      )}

      {/* ---- Nhiệt kế ---- */}
      <g
        className={draggable('thermometer')}
        style={{ transform: `translate(${thermoPose.x}px, ${thermoPose.y}px)` }}
        onPointerDown={startDrag('thermometer', thermoPose)}
      >
        <Thermometer tempC={thermometer.tempC} />
      </g>

      {/* ---- Đũa khuấy ---- */}
      <g
        className={draggable('stirRod')}
        style={{ transform: `translate(${rodPose.x}px, ${rodPose.y}px)` }}
        onPointerDown={startDrag('stirRod', rodPose)}
      >
        <StirRod active={stirVisual} />
      </g>

      {/* Nhãn trên mép bàn */}
      {[
        { x: REST.hotCyl.x, t: 'Nước nóng' },
        { x: REST.tapCyl.x + 6, t: 'Nước thường' },
        { x: REST.beaker1.x, t: `Becher 1 · ${beaker1.volumeMl} ml` },
        { x: CAL.x, t: `Nhiệt lượng kế · ${cal.volumeMl} ml` },
        { x: 800, t: 'Nhiệt kế' },
        { x: 885, t: 'Đũa khuấy' },
      ].map((l) => (
        <BenchLabel key={l.t} x={l.x} y={BENCH_Y + 36} text={l.t} />
      ))}
    </svg>
  );
}
