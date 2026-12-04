import { useEffect, useRef, useState } from 'react';
import { INDICATORS, titColors, titDropColor, titPH, titSlot, titVolume } from '../../simulation/titrationEngine';
import {
  Beaker100,
  BenchBackdrop,
  BenchLabel,
  Burette,
  BuretteStand,
  DropperBottle,
  Erlen,
  GraduatedCylinder,
  LabDefs,
  PhElectrode,
  PhMeter,
  Pipette,
  PipetteStand,
  ReagentBottle,
  Shadow,
  Sink,
  StirPlate,
} from './labParts';
import { HoldButton } from './BenchPads';
import { STAND_BASE_H, padPos } from './labGeom';

const W = 960;
const VB_Y = -24;
const H = 484;
const VB_H = H - VB_Y;
const BENCH_Y = 410;
const SLOT_X = 270;
const TIP_Y = BENCH_Y - 200;
const SHELF_Y = 172;
const POUR_MS = 1400;
const PIP_S = 0.8; // tỉ lệ vẽ pipet
const BS = 1.2; // phóng to buret cho dễ đọc

const NAOH = 'rgba(196,181,253,0.7)';
const ACID = 'rgba(254,215,170,0.8)';

const X = {
  bottleNaOH: 74,
  waste: 92,
  acid: 420,
  vessel: 535,
  pipette: 636,
  cylinder: 716,
  php: 790,
  mo: 838,
  sink: 906,
  electrode: 720,
  meter: 842,
};

const inZone = (z, p) => p.x >= z.x1 && p.x <= z.x2 && p.y >= z.y1 && p.y <= z.y2;
const poseT = (p) => `translate(${p.to.x}px, ${p.to.y}px) rotate(${p.angle}deg) translate(${-p.mouth.x}px, ${-p.mouth.y}px)`;

export default function TitrationBenchSvg({ state, onAction, guideTarget, exam, onRedo }) {
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [anim, setAnim] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const curve = state.info.curve;
  const b = state.burette;
  const v = state.vessel;
  const slot = titSlot(state);
  const vol = titVolume(state);
  const colors = titColors(state);
  const swirling = state.simTime < state.swirlUntil;
  const acidName = state.info.acid;

  /* ----------------------- vị trí ----------------------- */
  // Bình đặt dưới buret đứng trên đế giá (và trên máy khuấy từ ở TN đường cong)
  const vesselBase = STAND_BASE_H + (curve ? 30 : 0);
  const vesselRest = v.pos === 'slot' ? { x: SLOT_X, y: BENCH_Y - vesselBase } : { x: X.vessel, y: BENCH_Y };
  const wasteRest = state.waste.pos === 'slot' ? { x: SLOT_X, y: BENCH_Y - STAND_BASE_H } : { x: X.waste, y: BENCH_Y };
  const pipRest = { x: X.pipette, y: BENCH_Y - 8 };
  const electrodeRest = { x: X.electrode, y: BENCH_Y - 14 };
  const electrodeIn = { x: SLOT_X + 22, y: BENCH_Y - vesselBase - 8 };
  const vesselX = v.pos === 'slot' ? SLOT_X : X.vessel;
  const vesselTopY = BENCH_Y - (v.pos === 'slot' ? vesselBase : 0) - (curve ? 105 : 112);

  const ZONES = {
    burette: { x1: SLOT_X - 80, x2: SLOT_X + 80, y1: VB_Y, y2: TIP_Y - 100 },
    slot: { x1: SLOT_X - 80, x2: SLOT_X + 80, y1: TIP_Y - 20, y2: BENCH_Y },
    acid: { x1: X.acid - 50, x2: X.acid + 50, y1: BENCH_Y - 200, y2: BENCH_Y },
    vessel: { x1: vesselX - 66, x2: vesselX + 66, y1: BENCH_Y - 230, y2: BENCH_Y },
    sink: { x1: X.sink - 56, x2: W, y1: BENCH_Y - 200, y2: BENCH_Y + 20 },
  };

  const rulesFor = (id) => {
    switch (id) {
      case 'bottleNaOH':
        return [['burette', { type: 'FILL_BURETTE', reagent: 'NaOH' }]];
      case 'waste':
        return [['slot', { type: 'MOVE', item: 'waste', to: 'slot' }]];
      case 'vessel': {
        const r = [];
        if (v.pos !== 'slot') r.push(['slot', { type: 'MOVE', item: 'vessel', to: 'slot' }]);
        if (!curve) r.push(['sink', { type: 'WASH' }]);
        return r;
      }
      case 'pipette':
        return state.pipet.fill === null ? [['acid', { type: 'PIPET_FILL' }]] : [['vessel', { type: 'PIPET_OUT' }]];
      case 'cylinder':
        return [['vessel', { type: 'ADD_WATER' }]];
      case 'php':
      case 'mo':
        return [['vessel', { type: 'ADD_IND', ind: id }]];
      case 'electrode':
        return [['vessel', { type: 'PROBE', into: true }]];
      default:
        return [];
    }
  };

  /* ----------------------- kéo thả ----------------------- */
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
  const probe = (d) => (['pipette', 'electrode'].includes(d.id) ? { x: d.x, y: d.y } : { x: d.px, y: d.py });
  const hover = drag ? (rulesFor(drag.id).find(([z]) => inZone(ZONES[z], probe(drag))) ?? null) : null;

  const POUR = {
    bottleNaOH: { mouth: { x: 11, y: -112 }, to: { x: SLOT_X - 4, y: TIP_Y - 192 * BS }, angle: 100 },
    cylinder: { mouth: { x: 18, y: -170 }, to: { x: vesselX - 6, y: vesselTopY - 10 }, angle: 108 },
    php: { mouth: { x: 0, y: -86 }, to: { x: vesselX, y: vesselTopY - 14 }, angle: 180 },
    mo: { mouth: { x: 0, y: -86 }, to: { x: vesselX, y: vesselTopY - 14 }, angle: 180 },
  };

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    const rule = hover;
    setDrag(null);
    if (id === 'electrode') {
      if (rule) onAction(rule[1]);
      else if (state.probeIn) onAction({ type: 'PROBE', into: false });
      return;
    }
    if (!rule) {
      if (id === 'vessel' && v.pos === 'slot') onAction({ type: 'MOVE', item: 'vessel', to: 'home' });
      if (id === 'waste' && state.waste.pos === 'slot') onAction({ type: 'MOVE', item: 'waste', to: 'home' });
      return;
    }
    const ok = onAction(rule[1]);
    if (!ok) return;
    const t = rule[1].type;
    if (POUR[id] && t !== 'MOVE') {
      setAnim({ id, transform: poseT(POUR[id]), stream: id === 'bottleNaOH' || id === 'cylinder' ? id : null });
      later(() => setAnim(null), POUR_MS);
    } else if (id === 'pipette') {
      const to = t === 'PIPET_FILL' ? { x: X.acid, y: BENCH_Y - 30 } : { x: vesselX, y: vesselTopY + 40 };
      setAnim({ id, transform: `translate(${to.x}px, ${to.y}px)` });
      later(() => setAnim(null), t === 'PIPET_FILL' ? 900 : 1300);
    } else if (t === 'WASH') {
      setAnim({ id: 'vessel', transform: `translate(${X.sink - 10}px, ${BENCH_Y - 60}px) rotate(120deg)` });
      later(() => setAnim(null), 1000);
    }
  };

  const poseOf = (id, rest, extra = '') => {
    if (drag?.id === id) return `translate(${drag.x}px, ${drag.y}px)${extra}`;
    if (anim?.id === id) return `${anim.transform}${extra}`;
    return `translate(${rest.x}px, ${rest.y}px)${extra}`;
  };
  const cls = (id, more = '') => `bench-item ${drag?.id === id ? 'is-dragging' : ''} ${guideTarget === id ? 'is-guided' : ''} ${more}`;
  const zoneShown = (z) => drag && rulesFor(drag.id).some(([k]) => k === z);

  /* ----------------------- dòng chảy ----------------------- */
  const flowEnd = slot === 'waste' ? wasteRest.y - (4 + Math.min(100, state.waste.ml)) * 0.72 : slot === 'vessel' ? vesselTopY + 60 : BENCH_Y - STAND_BASE_H - 2;
  const dropColor = titDropColor(state);
  const dropKey = v.pos === 'slot' && b.reading !== null && b.reading > 0 ? Math.round(b.reading * 20) : null;
  const pH = titPH(state);
  const electrodePose = drag?.id === 'electrode' ? { x: drag.x, y: drag.y } : state.probeIn ? electrodeIn : electrodeRest;

  const labels = curve
    ? [
        { x: wasteRest.x, t: 'Cốc hứng' },
        { x: X.acid, t: `Chai ${acidName}` },
        { x: vesselRest.x, t: 'Becher' },
        { x: X.pipette, t: 'Pipet' },
        { x: X.meter - 30, t: 'Máy đo pH' },
      ]
    : [
        { x: wasteRest.x, t: 'Cốc hứng' },
        { x: X.acid, t: `Chai ${acidName}` },
        { x: vesselRest.x, t: 'Erlen' },
        { x: X.pipette, t: 'Pipet' },
        { x: X.cylinder, t: 'Ống đong' },
        { x: (X.php + X.mo) / 2, t: 'Chỉ thị' },
        { x: X.sink, t: 'Bồn rửa' },
      ];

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

        {Object.entries(ZONES).map(([z, r]) =>
          zoneShown(z) ? <rect key={z} x={r.x1} y={r.y1} width={r.x2 - r.x1} height={r.y2 - r.y1 - 4} rx="14" className={`drop-zone ${hover?.[0] === z ? 'drop-zone--hot' : ''}`} /> : null
        )}

        {/* Kệ + chai NaOH */}
        <g>
          <rect x="18" y={SHELF_Y} width="120" height="10" rx="2" fill="url(#gShelf)" />
          <path d={`M 30 ${SHELF_Y + 10} l 0 18 l 14 -18 Z M 126 ${SHELF_Y + 10} l 0 18 l -14 -18 Z`} fill="#a8916d" />
        </g>
        <g className={cls('bottleNaOH')} style={{ transform: poseOf('bottleNaOH', { x: X.bottleNaOH, y: SHELF_Y }) }} onPointerDown={startDrag('bottleNaOH', { x: X.bottleNaOH, y: SHELF_Y })}>
          <ReagentBottle label="NaOH" sub="0,1 N" cap="#7c3aed" liquid="rgba(196,181,253,0.55)" />
        </g>

        {/* Giá buret + giấy trắng / máy khuấy */}
        <g transform={`translate(${SLOT_X}, ${BENCH_Y})`}>
          <BuretteStand rodX={78} height={BENCH_Y + 10} clampY={TIP_Y - BENCH_Y - 92 * BS} baseLeft={66} />
          {curve ? (
            <g transform={`translate(0, ${-STAND_BASE_H})`}>
              <StirPlate on={v.pos === 'slot' && v.acidMl > 0} />
            </g>
          ) : (
            <rect x="-52" y={-STAND_BASE_H - 3} width="104" height="3" rx="1" fill="#fff" stroke="#e2e8f0" />
          )}
        </g>

        {/* Chai axit trên bàn */}
        <Shadow x={X.acid} y={BENCH_Y} rx={32} />
        <g transform={`translate(${X.acid}, ${BENCH_Y})`}>
          <ReagentBottle label={acidName} sub="? N" cap="#ea580c" liquid="rgba(254,215,170,0.6)" />
        </g>

        {/* Cốc hứng */}
        <g className={cls('waste')} style={{ transform: poseOf('waste', wasteRest) }} onPointerDown={startDrag('waste', wasteRest)}>
          <Beaker100 volumeMl={state.waste.ml} color="rgba(203,213,225,0.7)" label="Hứng" scale={0.72} fast />
        </g>

        {curve ? (
          <>
            {/* Máy đo pH + cốc ngâm điện cực */}
            <g transform={`translate(${X.meter}, ${BENCH_Y})`}>
              <PhMeter pH={pH} active={state.probeIn} />
            </g>
            <g transform={`translate(${X.electrode}, ${BENCH_Y})`}>
              <Beaker100 volumeMl={60} color="rgba(186,230,253,0.5)" label="" scale={0.5} />
            </g>
          </>
        ) : (
          <>
            <Shadow x={X.cylinder} y={BENCH_Y} rx={30} />
            <g
              className={cls('cylinder', v.waterMl > 0 ? 'is-empty' : '')}
              style={{ transform: poseOf('cylinder', { x: X.cylinder, y: BENCH_Y }) }}
              onPointerDown={v.waterMl > 0 ? undefined : startDrag('cylinder', { x: X.cylinder, y: BENCH_Y })}
            >
              <GraduatedCylinder volumeMl={v.waterMl > 0 ? 0 : 10} color="rgba(186,230,253,0.7)" label="H₂O" accent="#0284c7" />
            </g>
            {['php', 'mo'].map((id) => (
              <g key={id} className={cls(`drop_${id}`)} style={{ transform: poseOf(id, { x: X[id], y: BENCH_Y }) }} onPointerDown={startDrag(id, { x: X[id], y: BENCH_Y })}>
                <DropperBottle label={INDICATORS[id].short} cap={id === 'php' ? '#db2777' : '#ea580c'} />
              </g>
            ))}
            <g transform={`translate(${X.sink}, ${BENCH_Y})`}>
              <Sink width={100} />
            </g>
          </>
        )}

        {/* Bình chuẩn độ */}
        <Shadow x={vesselRest.x} y={vesselRest.y} rx={54} />
        <g
          className={cls('vessel', state.probeIn ? 'is-static' : '')}
          style={{ transform: poseOf('vessel', vesselRest) }}
          onPointerDown={state.probeIn ? undefined : startDrag('vessel', vesselRest)}
        >
          {curve ? (
            <Beaker100 volumeMl={vol * 2.2} color={colors.bulk} label="" scale={0.9} fast={Boolean(b.open)} />
          ) : (
            <Erlen fill={vol / 46} color={colors.bulk} local={colors.local} swirl={swirling && drag?.id !== 'vessel'} dropKey={dropKey} dropColor={dropColor} />
          )}
        </g>
        {curve && v.pos === 'slot' && v.acidMl > 0 && <rect x={SLOT_X - 10} y={BENCH_Y - vesselBase - 9} width="20" height="5" rx="2.5" fill="#f8fafc" stroke="#94a3b8" className="stir-bar" />}

        {/* Buret */}
        <g transform={`translate(${SLOT_X}, ${TIP_Y}) scale(${BS})`}>
          <Burette reading={b.reading} color={NAOH} bubble={b.bubble} open={Boolean(b.open)} />
        </g>
        {b.open && (
          <line
            x1={SLOT_X}
            y1={TIP_Y}
            x2={SLOT_X}
            y2={flowEnd}
            stroke={NAOH}
            strokeWidth={b.open === 'slow' ? 2 : 3.5}
            strokeDasharray={b.open === 'slow' ? '3 7' : undefined}
            className={b.open === 'slow' ? 'drip' : ''}
          />
        )}
        {!b.open && b.reading !== null && b.reading > -0.5 && (
          <circle key={`d${b.reading}`} cx={SLOT_X} cy={TIP_Y + 4} r="2.6" fill={NAOH} className="drip" style={{ animationIterationCount: 1, animationFillMode: 'forwards' }} />
        )}
        <text x={SLOT_X - 26} y={TIP_Y - 196} textAnchor="end" className="bench-tag">
          Buret 25 ml
        </text>

        {/* Giá pipet + pipet */}
        <g transform={`translate(${X.pipette + 22}, ${BENCH_Y})`}>
          <PipetteStand />
        </g>
        <g className={cls('pipette')} style={{ transform: poseOf('pipette', pipRest, ` scale(${PIP_S})`) }} onPointerDown={startDrag('pipette', pipRest)}>
          <Pipette fill={state.pipet.fill} color={ACID} />
        </g>

        {/* Điện cực pH */}
        {curve && (
          <>
            <path
              d={`M ${electrodePose.x} ${electrodePose.y - 170} Q ${(electrodePose.x + X.meter) / 2} ${electrodePose.y - 190} ${X.meter - 40} ${BENCH_Y - 60}`}
              stroke="#0f172a"
              strokeWidth="2.5"
              fill="none"
            />
            <g className={cls('electrode')} style={{ transform: `translate(${electrodePose.x}px, ${electrodePose.y}px)` }} onPointerDown={startDrag('electrode', electrodePose)}>
              <PhElectrode />
            </g>
          </>
        )}

        {/* Dòng đổ */}
        {anim?.stream && (
          <path
            key={anim.id}
            className="pour-stream"
            d={
              anim.stream === 'bottleNaOH'
                ? `M ${SLOT_X - 4} ${TIP_Y - 192 * BS} L ${SLOT_X} ${TIP_Y - 178 * BS}`
                : `M ${vesselX - 6} ${vesselTopY - 10} Q ${vesselX - 2} ${vesselTopY + 20} ${vesselX} ${vesselTopY + 60}`
            }
            stroke={anim.stream === 'bottleNaOH' ? 'rgba(196,181,253,0.95)' : 'rgba(147,197,253,0.9)'}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        )}
        {(anim?.id === 'php' || anim?.id === 'mo') && (
          <circle cx={vesselX} cy={vesselTopY + 6} r="3" fill={anim.id === 'php' ? '#f1f5f9' : '#f97316'} className="drip" />
        )}

        {labels.map((l) => (
          <BenchLabel key={l.t} x={l.x} y={BENCH_Y + 38} text={l.t} />
        ))}
      </svg>

      {/* Bảng van buret */}
      <div className={`valve-pad ${guideTarget === 'valve' ? 'is-guided-pad' : ''}`} style={padPos(SLOT_X + 100, 6, W, VB_Y, VB_H)}>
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
        {!curve && (
          <button type="button" className={`alt ${guideTarget === 'swirl' ? 'is-guided-btn' : ''}`} disabled={vol === 0} onClick={() => onAction({ type: 'SWIRL' })}>
            ↻ Lắc erlen
          </button>
        )}
        {onRedo && (
          <button type="button" className="redo" onClick={onRedo}>
            ↺ Làm lại lần này
          </button>
        )}
      </div>

      {/* Bảng quả bóp pipet */}
      {state.pipet.fill !== null && (
        <div className={`valve-pad ${guideTarget === 'pipPad' ? 'is-guided-pad' : ''}`} style={padPos(X.pipette + 42, 6, W, VB_Y, VB_H)}>
          <div className="vp-title">
            Quả bóp pipet <b>{exam ? '' : `${state.pipet.fill >= 0 ? '+' : ''}${state.pipet.fill.toFixed(2)}`}</b>
          </div>
          <HoldButton className="slow" active={state.pipetOpen} onDown={() => onAction({ type: 'PIPET_RELEASE', open: true })} onUp={() => onAction({ type: 'PIPET_RELEASE', open: false })}>
            ▿ Giữ: thả bóp từ từ
          </HoldButton>
          <button type="button" onClick={() => onAction({ type: 'PIPET_DROP' })}>
            • Nhả 1 giọt
          </button>
          <div className="vp-sub">Đáy mặt khum chạm vạch mức thì dừng – xem kính lúp Pipet.</div>
        </div>
      )}
    </>
  );
}
