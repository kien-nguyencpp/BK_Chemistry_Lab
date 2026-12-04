import { useEffect, useRef, useState } from 'react';
import { RX_CONST, rxSlotVessel, rxUndissolved } from '../../simulation/reactionEngine';
import {
  Balance,
  Beaker100,
  BenchBackdrop,
  BenchLabel,
  Burette,
  BuretteStand,
  Calorimeter,
  GraduatedCylinder,
  Jar,
  LabDefs,
  ReagentBottle,
  RodHolder,
  Shadow,
  Spatula,
  StirRod,
  Thermometer,
  ThermoStand,
  WeighBoat,
} from './labParts';
import { CAL_GEOM, STAND_BASE_H } from './labGeom';
import { HoldButton } from './BenchPads';

const W = 960;
const VB_Y = -24;
const H = 484;
const VB_H = H - VB_Y;
const BENCH_Y = 410;
const POUR_MS = 1500;

const CLEAR = 'rgba(191,219,254,0.62)';
const WATER = 'rgba(186,230,253,0.58)';

/* ------------------------------ TN2 ------------------------------ */
const SLOT_X = 250;
const TIP_Y = BENCH_Y - 203;
const SHELF_Y = 172;
const T2 = {
  home: { waste: 82, b1: 450, cal: 660 },
  bottles: { bottleNaOH: { x: 62, y: SHELF_Y }, bottleHCl: { x: 150, y: SHELF_Y } },
  thermoX: 832,
  rodX: 912,
};
const VESSEL = {
  waste: { hw: 38, h: 90 },
  b1: { hw: 52, h: 124 },
  cal: { hw: 105, h: 206 },
};

/* ---------------------------- TN3/TN4 ---------------------------- */
const T3 = { cylX: 74, jarX: 178, balX: 330, calX: 580, thermoX: 800, rodX: 890 };
const BOAT_REST = { x: T3.balX, y: BENCH_Y - 42 };

const inZone = (z, p) => p.x >= z.x1 && p.x <= z.x2 && p.y >= z.y1 && p.y <= z.y2;
const poseT = (p) => `translate(${p.to.x}px, ${p.to.y}px) rotate(${p.angle}deg) translate(${-p.mouth.x}px, ${-p.mouth.y}px)`;

function solutionColor(state) {
  if (state.info.kind === 'neutral') return CLEAR;
  if (state.info.formula !== 'CuSO₄') return WATER;
  const f = Math.min(1, state.cal.dissolvedG / RX_CONST.TARGET_MASS);
  return `rgba(${Math.round(186 - 150 * f)},${Math.round(230 - 100 * f)},${Math.round(253 - 8 * f)},${(0.58 + 0.3 * f).toFixed(2)})`;
}

export default function ReactionBenchSvg({ state, onAction, guideTarget, exam, onRedo }) {
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [anim, setAnim] = useState(null); // { id, pose }
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const neutral = state.info.kind === 'neutral';
  const stirring = state.simTime < state.stirUntil;

  /* ----------------------- vị trí động ----------------------- */
  const vx = (v) => (state[v].pos === 'slot' ? SLOT_X : T2.home[v]);
  const calX = neutral ? vx('cal') : T3.calX;
  // Dụng cụ đặt dưới buret thì đứng trên đế giá
  const vy = (v) => (neutral && state[v]?.pos === 'slot' ? BENCH_Y - STAND_BASE_H : BENCH_Y);
  const calY = vy('cal');

  const thermoIn = {
    b1: neutral ? { x: vx('b1') + 18, y: vy('b1') - 12 } : null,
    cal: { x: calX + CAL_GEOM.thermoIn.x, y: calY + CAL_GEOM.thermoIn.y },
  };
  const thermoRest = { x: neutral ? T2.thermoX : T3.thermoX, y: BENCH_Y - 50 };
  const rodRest = { x: neutral ? T2.rodX : T3.rodX, y: BENCH_Y - 8 };
  const rodIn = { x: calX + CAL_GEOM.stirIn.x, y: calY + CAL_GEOM.stirIn.y };

  const vesselZone = (v) => {
    const x = v === 'cal' ? calX : vx(v);
    const g = VESSEL[v];
    return { x1: x - g.hw - 14, x2: x + g.hw + 14, y1: BENCH_Y - g.h - 80, y2: BENCH_Y };
  };
  const ZONES = neutral
    ? {
        burette: { x1: SLOT_X - 80, x2: SLOT_X + 80, y1: VB_Y, y2: TIP_Y - 70 },
        slot: { x1: SLOT_X - 90, x2: SLOT_X + 90, y1: TIP_Y - 30, y2: BENCH_Y },
        b1: vesselZone('b1'),
        cal: vesselZone('cal'),
      }
    : {
        cal: vesselZone('cal'),
        balance: { x1: T3.balX - 80, x2: T3.balX + 80, y1: BENCH_Y - 170, y2: BENCH_Y },
      };

  /** Luật thả: id vật -> [ [vùng, hành động] ] theo thứ tự ưu tiên. */
  const rulesFor = (id) => {
    switch (id) {
      case 'bottleNaOH':
        return [['burette', { type: 'FILL_BURETTE', reagent: 'NaOH' }]];
      case 'bottleHCl':
        return [['burette', { type: 'FILL_BURETTE', reagent: 'HCl' }]];
      case 'waste':
        return [['slot', { type: 'MOVE_TO_SLOT', vessel: 'waste' }]];
      case 'b1': {
        const r = [];
        if (state.cal.ml > 0) r.push(['cal', { type: 'POUR_B1_TO_CAL' }]);
        if (state.cal.pos !== 'slot') r.push(['slot', { type: 'MOVE_TO_SLOT', vessel: 'b1' }]);
        return r;
      }
      case 'cal':
        return [['slot', { type: 'MOVE_TO_SLOT', vessel: 'cal' }]];
      case 'stirRod':
        return [['cal', { type: 'STIR' }]];
      case 'cylinder':
        return [['cal', { type: 'POUR_WATER' }]];
      case 'boat':
        return [['cal', { type: 'ADD_SOLID' }]];
      case 'spatula':
        return [['balance', { type: 'SCOOP' }]];
      case 'thermometer':
        return neutral
          ? [
              ['b1', { type: 'MOVE_THERMOMETER', target: 'b1' }],
              ['cal', { type: 'MOVE_THERMOMETER', target: 'cal' }],
            ]
          : [['cal', { type: 'MOVE_THERMOMETER', target: 'cal' }]];
      default:
        return [];
    }
  };

  /* ------------------------- kéo thả ------------------------- */
  const toSvg = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: VB_Y + ((e.clientY - r.top) * VB_H) / r.height };
  };
  const startDrag = (id, base) => (e) => {
    if (anim) return;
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
  const tipProbe = (d) => (['thermometer', 'stirRod', 'spatula'].includes(d.id) ? { x: d.x, y: d.y } : { x: d.px, y: d.py });
  const hover = (() => {
    if (!drag) return null;
    const p = tipProbe(drag);
    return rulesFor(drag.id).find(([z]) => inZone(ZONES[z], p)) ?? null;
  })();

  const POUR = {
    bottleNaOH: { mouth: { x: 11, y: -112 }, to: { x: SLOT_X - 4, y: TIP_Y - 192 }, angle: 100 },
    bottleHCl: { mouth: { x: 11, y: -112 }, to: { x: SLOT_X - 4, y: TIP_Y - 192 }, angle: 100 },
    b1: { mouth: { x: 56, y: -121 }, to: { x: calX - 4, y: BENCH_Y - 236 }, angle: 98 },
    cylinder: { mouth: { x: 18, y: -170 }, to: { x: calX - 4, y: BENCH_Y - 236 }, angle: 104 },
    boat: { mouth: { x: 28, y: -8 }, to: { x: calX + 2, y: BENCH_Y - 228 }, angle: 62 },
  };

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    const rule = hover;
    setDrag(null);
    if (id === 'thermometer') {
      onAction(rule ? rule[1] : { type: 'MOVE_THERMOMETER', target: null });
      return;
    }
    if (!rule) {
      if (['waste', 'b1', 'cal'].includes(id) && state[id].pos === 'slot') onAction({ type: 'MOVE_HOME', vessel: id });
      return;
    }
    const pour = POUR[id] && rule[1].type !== 'MOVE_TO_SLOT' ? POUR[id] : null;
    const ok = onAction(rule[1]);
    if (!ok) return;
    if (pour) {
      setAnim({ id, transform: poseT(pour), stream: { x: pour.to.x, y: pour.to.y, id } });
      later(() => setAnim(null), POUR_MS);
    } else if (id === 'spatula') {
      setAnim({ id, transform: `translate(${T3.balX - 6}px, ${BENCH_Y - 62}px) rotate(-38deg)` });
      later(() => setAnim(null), 450);
    }
  };

  const poseOf = (id, rest, restRotate = 0) => {
    if (drag?.id === id) return `translate(${drag.x}px, ${drag.y}px)`;
    if (anim?.id === id) return anim.transform;
    return `translate(${rest.x}px, ${rest.y}px)${restRotate ? ` rotate(${restRotate}deg)` : ''}`;
  };
  const cls = (id, extra = '') => `bench-item ${drag?.id === id ? 'is-dragging' : ''} ${guideTarget === id ? 'is-guided' : ''} ${extra}`;
  const zoneShown = (z) => drag && rulesFor(drag.id).some(([k]) => k === z);

  const thermoPose = drag?.id === 'thermometer' ? { x: drag.x, y: drag.y } : (state.thermometer.location && thermoIn[state.thermometer.location]) || thermoRest;
  const rodPose = drag?.id === 'stirRod' ? { x: drag.x, y: drag.y } : stirring ? rodIn : rodRest;

  /* ------------------------- dòng chảy ------------------------- */
  const b = state.burette;
  const slot = neutral ? rxSlotVessel(state) : null;
  const surfaceY = (v) => {
    if (v === 'cal') return calY + CAL_GEOM.innerBottom - Math.min(150, state.cal.ml) * CAL_GEOM.mlPx;
    if (v === 'b1') return vy('b1') - 4 - Math.min(100, state.b1.ml);
    if (v === 'waste') return vy('waste') - (4 + Math.min(100, state.waste.ml)) * 0.72;
    return BENCH_Y - STAND_BASE_H - 2;
  };
  const burColor = b?.reagent === 'HCl' ? 'rgba(254,215,170,0.75)' : 'rgba(196,181,253,0.7)';
  const flowEnd = surfaceY(slot);

  const solFrac = neutral ? 0 : rxUndissolved(state);
  const solidColor = state.info.solidColor ?? '#fff';

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 ${VB_Y} ${W} ${VB_H}`}
        className="bench-svg"
        role="img"
        aria-label={`Bàn thí nghiệm ${state.info.title}`}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={() => setDrag(null)}
      >
        <LabDefs />
        <rect x="0" y={VB_Y} width={W} height={-VB_Y} style={{ fill: 'var(--wall-1)' }} />
        <BenchBackdrop width={W} height={H} benchY={BENCH_Y} />

        {/* vùng thả */}
        {Object.entries(ZONES).map(([z, r]) =>
          zoneShown(z) ? (
            <rect key={z} x={r.x1} y={r.y1} width={r.x2 - r.x1} height={r.y2 - r.y1 - 4} rx="14" className={`drop-zone ${hover?.[0] === z ? 'drop-zone--hot' : ''}`} />
          ) : null
        )}

        {neutral ? (
          <>
            {/* Kệ hoá chất */}
            <g>
              <rect x="14" y={SHELF_Y} width="196" height="10" rx="2" fill="url(#gShelf)" />
              <path d={`M 30 ${SHELF_Y + 10} l 0 18 l 14 -18 Z M 194 ${SHELF_Y + 10} l 0 18 l -14 -18 Z`} fill="#a8916d" />
            </g>
            {['bottleNaOH', 'bottleHCl'].map((id) => {
              const isN = id === 'bottleNaOH';
              const rest = T2.bottles[id];
              return (
                <g key={id} className={cls(id)} style={{ transform: poseOf(id, rest) }} onPointerDown={startDrag(id, rest)}>
                  <ReagentBottle label={isN ? 'NaOH' : 'HCl'} sub="1 M" cap={isN ? '#7c3aed' : '#ea580c'} liquid={isN ? 'rgba(196,181,253,0.55)' : 'rgba(254,215,170,0.6)'} />
                </g>
              );
            })}

            {/* Giá + buret */}
            <g transform={`translate(${SLOT_X}, ${BENCH_Y})`}>
              <BuretteStand rodX={78} height={BENCH_Y + 10} clampY={TIP_Y - BENCH_Y - 92} baseLeft={112} />
            </g>
            <Shadow x={vx('waste')} y={vy('waste')} rx={40} />
            <Shadow x={vx('b1')} y={vy('b1')} rx={60} />
            <Shadow x={calX} y={calY + 1} rx={115} />

            {/* Cốc hứng */}
            <g className={cls('waste')} style={{ transform: poseOf('waste', { x: vx('waste'), y: vy('waste') }) }} onPointerDown={startDrag('waste', { x: vx('waste'), y: vy('waste') })}>
              <Beaker100 volumeMl={state.waste.ml} color="rgba(203,213,225,0.7)" label="Hứng" scale={0.72} fast />
            </g>
            {/* Nhiệt lượng kế */}
            <g
              className={cls('cal', state.thermometer.location === 'cal' ? 'is-static' : '')}
              style={{ transform: poseOf('cal', { x: calX, y: calY }) }}
              onPointerDown={state.thermometer.location === 'cal' ? undefined : startDrag('cal', { x: calX, y: calY })}
            >
              <Calorimeter volumeMl={state.cal.ml} color={CLEAR} fast={Boolean(b.open)} />
            </g>
            {/* Becher 1 */}
            <g
              className={cls('b1', state.thermometer.location === 'b1' ? 'is-static' : '')}
              style={{ transform: poseOf('b1', { x: vx('b1'), y: vy('b1') }) }}
              onPointerDown={state.thermometer.location === 'b1' ? undefined : startDrag('b1', { x: vx('b1'), y: vy('b1') })}
            >
              <Beaker100 volumeMl={state.b1.ml} color={CLEAR} fast={Boolean(b.open)} />
            </g>

            <g
              transform={`translate(${SLOT_X}, ${TIP_Y})`}
              className={guideTarget === 'valve' ? 'bench-item is-guided is-static' : ''}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                onAction({ type: 'VALVE', open: true, rate: 'fast' });
              }}
              onPointerUp={() => onAction({ type: 'VALVE', open: false })}
            >
              <Burette reading={b.reading} color={burColor} bubble={b.bubble} open={Boolean(b.open)} />
            </g>
            {b.open && (
              <line
                x1={SLOT_X}
                y1={TIP_Y}
                x2={SLOT_X}
                y2={flowEnd}
                stroke={burColor}
                strokeWidth={b.open === 'slow' ? 2 : 3.5}
                strokeDasharray={b.open === 'slow' ? '3 7' : undefined}
                className={b.open === 'slow' ? 'drip' : ''}
              />
            )}
            {!b.open && b.reading !== null && b.reading > -0.5 && (
              <circle key={`d${b.reading}`} cx={SLOT_X} cy={TIP_Y + 4} r="2.6" fill={burColor} className="drip" style={{ animationIterationCount: 1, animationFillMode: 'forwards' }} />
            )}
            <text x={SLOT_X - 22} y={TIP_Y - 160} textAnchor="end" className="bench-tag">
              Buret 25 ml
            </text>
          </>
        ) : (
          <>
            <Shadow x={T3.cylX} y={BENCH_Y} rx={34} />
            <Shadow x={T3.jarX} y={BENCH_Y} rx={40} />
            <Shadow x={T3.balX} y={BENCH_Y} rx={70} />
            <Shadow x={calX} y={BENCH_Y + 1} rx={115} />
            <g transform={`translate(${calX}, ${BENCH_Y})`}>
              <Calorimeter volumeMl={state.cal.ml} color={solutionColor(state)} solidFrac={solFrac} solidColor={solidColor} />
            </g>
            <g transform={`translate(${T3.balX}, ${BENCH_Y})`}>
              <Balance mass={state.dish.added || drag?.id === 'boat' || anim?.id === 'boat' ? 0 : state.dish.g} tared />
            </g>
            <g transform={`translate(${T3.jarX}, ${BENCH_Y})`}>
              <Jar label={state.info.formula} solidColor={solidColor === '#ffffff' ? '#f1f5f9' : solidColor} />
            </g>
            <g
              className={cls('boat', state.dish.g > 0 && !state.dish.added ? '' : 'is-static')}
              style={{ transform: poseOf('boat', BOAT_REST) }}
              onPointerDown={state.dish.g > 0 && !state.dish.added ? startDrag('boat', BOAT_REST) : undefined}
            >
              <WeighBoat grams={state.dish.added ? 0 : state.dish.g} solidColor={solidColor === '#ffffff' ? '#f8fafc' : solidColor} />
            </g>
            <g
              className={cls('cylinder', state.cylinderMl ? '' : 'is-empty')}
              style={{ transform: poseOf('cylinder', { x: T3.cylX, y: BENCH_Y }) }}
              onPointerDown={state.cylinderMl ? startDrag('cylinder', { x: T3.cylX, y: BENCH_Y }) : undefined}
            >
              <GraduatedCylinder volumeMl={state.cylinderMl} color={WATER} label="Nước" accent="#0284c7" />
            </g>
            {!state.dish.added && (
              <g
                className={cls('spatula')}
                style={{ transform: poseOf('spatula', { x: T3.jarX + 10, y: BENCH_Y - 32 }, 14) }}
                onPointerDown={startDrag('spatula', { x: T3.jarX + 10, y: BENCH_Y - 32 })}
              >
                <Spatula loaded={drag?.id === 'spatula'} solidColor={solidColor === '#ffffff' ? '#f1f5f9' : solidColor} />
              </g>
            )}
          </>
        )}

        {/* Giá nhiệt kế + cốc đũa */}
        <g transform={`translate(${thermoRest.x}, ${BENCH_Y})`}>
          <ThermoStand height={328} />
        </g>
        <g transform={`translate(${rodRest.x}, ${BENCH_Y + 2})`}>
          <RodHolder />
        </g>

        {/* Dòng đổ */}
        {anim?.stream && (
          <path
            key={anim.id}
            className="pour-stream"
            d={
              anim.id.startsWith('bottle')
                ? `M ${anim.stream.x} ${anim.stream.y} L ${SLOT_X} ${TIP_Y - 180}`
                : `M ${anim.stream.x} ${anim.stream.y} C ${calX + 4} ${anim.stream.y + 30}, ${calX + 2} ${BENCH_Y - 160}, ${calX + 2} ${BENCH_Y - 120}`
            }
            stroke={anim.id === 'boat' ? solidColor : anim.id === 'bottleHCl' ? 'rgba(254,215,170,0.9)' : anim.id === 'bottleNaOH' ? 'rgba(196,181,253,0.9)' : 'rgba(147,197,253,0.85)'}
            strokeWidth={anim.id === 'boat' ? 5 : 6}
            strokeDasharray={anim.id === 'boat' ? '2 4' : undefined}
            strokeLinecap="round"
            fill="none"
          />
        )}

        <g className={cls('thermometer')} style={{ transform: `translate(${thermoPose.x}px, ${thermoPose.y}px)` }} onPointerDown={startDrag('thermometer', thermoPose)}>
          <Thermometer tempC={state.thermometer.tempC} />
        </g>
        <g className={cls('stirRod')} style={{ transform: `translate(${rodPose.x}px, ${rodPose.y}px)` }} onPointerDown={startDrag('stirRod', rodPose)}>
          <StirRod active={stirring && drag?.id !== 'stirRod'} />
        </g>

        {/* Nhãn */}
        {(neutral
          ? [
              { x: vx('waste'), t: `Cốc hứng` },
              { x: vx('b1'), t: `Becher 1 · ${state.b1.ml.toFixed(1)} ml` },
              { x: calX + (state.cal.pos === 'slot' ? 30 : 0), t: `Nhiệt lượng kế · ${state.cal.ml.toFixed(1)} ml` },
              { x: T2.thermoX, t: 'Nhiệt kế' },
              { x: T2.rodX - 6, t: 'Đũa' },
            ]
          : [
              { x: T3.cylX, t: '50 ml nước' },
              { x: T3.jarX, t: `Lọ ${state.info.formula}` },
              { x: T3.balX, t: 'Cân điện tử' },
              { x: calX, t: `Nhiệt lượng kế · ${state.cal.ml} ml` },
              { x: T3.thermoX, t: 'Nhiệt kế' },
              { x: T3.rodX, t: 'Đũa khuấy' },
            ]
        ).map((l) => (
          <BenchLabel key={l.t} x={l.x} y={BENCH_Y + 38} text={l.t} />
        ))}
      </svg>

      {/* Bảng điều khiển nổi */}
      {neutral && (
        <div className={`valve-pad ${guideTarget === 'valve' ? 'is-guided-pad' : ''}`} style={{ left: `${((SLOT_X + 96) / W) * 100}%`, top: `${((6 - VB_Y) / VB_H) * 100}%` }}>
          <div className="vp-title">
            Van buret <b>{b.reading === null ? '—' : exam ? '' : `${b.reading.toFixed(2)} ml`}</b>
          </div>
          <HoldButton className="fast" active={b.open === 'fast'} onDown={() => onAction({ type: 'VALVE', open: true, rate: 'fast' })} onUp={() => onAction({ type: 'VALVE', open: false })}>
            ▼ Giữ: mở van
          </HoldButton>
          <HoldButton className="slow" active={b.open === 'slow'} onDown={() => onAction({ type: 'VALVE', open: true, rate: 'slow' })} onUp={() => onAction({ type: 'VALVE', open: false })}>
            ▿ Giữ: mở hé
          </HoldButton>
          <button type="button" onClick={() => onAction({ type: 'DROP' })}>
            • Nhỏ 1 giọt
          </button>
          {onRedo && (
            <button type="button" className="redo" onClick={onRedo}>
              ↺ Lấy lại dung dịch
            </button>
          )}
        </div>
      )}
      {!neutral && !state.dish.added && (
        <div className="valve-pad weigh-pad" style={{ left: `${((T3.balX - 66) / W) * 100}%`, top: `${((BENCH_Y - 250 - VB_Y) / VB_H) * 100}%` }}>
          <div className="vp-title">Cân điện tử</div>
          <div className="weigh-read mono">{state.dish.g.toFixed(2)} g</div>
          {!state.records.m && state.dish.g > 0 && (
            <button type="button" onClick={() => onAction({ type: 'UNSCOOP' })}>
              − Gạt bớt một ít
            </button>
          )}
        </div>
      )}
    </>
  );
}
