import { useEffect, useRef, useState } from 'react';
import { BURETTE_NAMES, kinOpacity } from '../../simulation/kineticsEngine';
import { BenchBackdrop, BenchLabel, Burette, Erlen, LabDefs, Shadow, Sink, TestTube, TubeRack } from './labParts';
import { HoldButton } from './BenchPads';
import { KIN_COLORS, kinMixColor as mixColor, padPos } from './labGeom';

const W = 960;
const VB_Y = -24;
const H = 484;
const VB_H = H - VB_Y;
const BENCH_Y = 410;
const TIP_Y = 250;
const BS = 1.2; // phóng to buret cho dễ nhìn
const CLAMP_Y = TIP_Y - 120 * BS;
const POUR_MS = 1400;

const BX = { H: 96, T: 218, W: 340 };
const RACK_X = 488;
const FLASK_X = 640;
const SINK_X = 860;
const BASE_H = 10; // đế giá buret – bình đặt dưới buret đứng trên đế

const inZone = (z, p) => p.x >= z.x1 && p.x <= z.x2 && p.y >= z.y1 && p.y <= z.y2;

export default function KineticsBenchSvg({ state, onAction, guideTarget, exam, sel, onSel, onRedo, onRinse }) {
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [anim, setAnim] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tubeAt = (pos) => (pos === 'home' ? { x: RACK_X, y: BENCH_Y - 4 } : { x: BX[pos], y: BENCH_Y - BASE_H });
  const flaskAt = (pos) => (pos === 'home' ? { x: FLASK_X, y: BENCH_Y } : { x: BX[pos], y: BENCH_Y - BASE_H });
  const tubeRest = tubeAt(state.tube.pos);
  const flaskRest = flaskAt(state.flask.pos);

  const ZONES = {
    ...Object.fromEntries(Object.entries(BX).map(([k, x]) => [k, { x1: x - 58, x2: x + 58, y1: TIP_Y - 40, y2: BENCH_Y }])),
    obs: { x1: FLASK_X - 80, x2: FLASK_X + 80, y1: BENCH_Y - 200, y2: BENCH_Y },
    sink: { x1: SINK_X - 90, x2: SINK_X + 90, y1: BENCH_Y - 190, y2: BENCH_Y + 20 },
  };

  const rulesFor = (id) => {
    if (id === 'tube') {
      const r = [];
      if (state.flask.pos === 'home' && !state.flask.empty) r.push(['obs', { type: 'POUR' }]);
      ['H', 'T', 'W'].forEach((k) => state.flask.pos !== k && r.push([k, { type: 'MOVE', vessel: 'tube', to: k }]));
      return r;
    }
    if (id === 'flask') {
      const r = [['obs', { type: 'MOVE', vessel: 'flask', to: 'home' }], ['sink', { type: 'DUMP' }]];
      ['H', 'T', 'W'].forEach((k) => state.tube.pos !== k && r.push([k, { type: 'MOVE', vessel: 'flask', to: k }]));
      return r;
    }
    return [];
  };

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
  const hover = drag ? (rulesFor(drag.id).find(([z]) => inZone(ZONES[z], { x: drag.px, y: drag.py })) ?? null) : null;

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    const rule = hover;
    setDrag(null);
    if (!rule) {
      if (state[id].pos !== 'home') onAction({ type: 'MOVE', vessel: id, to: 'home' });
      return;
    }
    const ok = onAction(rule[1]);
    if (!ok) return;
    if (rule[1].type === 'POUR') {
      setAnim({ id: 'tube', transform: `translate(${FLASK_X + 4}px, ${BENCH_Y - 128}px) rotate(118deg) translate(0px, 150px)` });
      timers.current.push(setTimeout(() => setAnim(null), POUR_MS));
    } else if (rule[1].type === 'DUMP') {
      setAnim({ id: 'flask', transform: `translate(${SINK_X - 20}px, ${BENCH_Y - 60}px) rotate(115deg)` });
      timers.current.push(setTimeout(() => setAnim(null), 1100));
    }
  };

  const poseOf = (id, rest) => {
    if (drag?.id === id) return `translate(${drag.x}px, ${drag.y}px)`;
    if (anim?.id === id) return anim.transform;
    return `translate(${rest.x}px, ${rest.y}px)`;
  };
  const cls = (id, extra = '') => `bench-item ${drag?.id === id ? 'is-dragging' : ''} ${guideTarget === id ? 'is-guided' : ''} ${extra}`;
  const zoneShown = (z) => drag && rulesFor(drag.id).some(([k]) => k === z);

  const tubeMl = state.tube.h + state.tube.t + state.tube.w;
  const flaskMl = state.flask.h + state.flask.t + state.flask.w;
  const haze = state.pourAt !== null ? Math.min(1, kinOpacity(state) * 2.2) : 0;
  const shaking = state.shakenAt !== null && state.simTime - state.shakenAt < 1.2;

  const open = state.open;
  const b = state.burettes[sel];
  const flowTarget = (k) =>
    state.tube.pos === k ? BENCH_Y - BASE_H - Math.max(8, Math.min(1, tubeMl / 22) * 140) : state.flask.pos === k ? BENCH_Y - BASE_H - 2 - Math.max(4, Math.min(1, flaskMl / 72) * 84) : BENCH_Y - BASE_H - 2;

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 ${VB_Y} ${W} ${VB_H}`}
        className="bench-svg"
        role="img"
        aria-label="Bàn thí nghiệm động hoá học"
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

        {/* Giá 3 buret */}
        <g>
          <rect x="22" y={BENCH_Y - 10} width="370" height="10" rx="3" fill="#334155" />
          <rect x="30" y={CLAMP_Y - 70} width="8" height={BENCH_Y - CLAMP_Y + 62} fill="url(#gMetal)" />
          <rect x="30" y={CLAMP_Y - 5} width={BX.W - 22} height="10" rx="2" fill="#475569" />
          {Object.values(BX).map((x) => (
            <rect key={x} x={x - 9} y={CLAMP_Y - 9} width="18" height="18" rx="3" fill="none" stroke="#475569" strokeWidth="3" />
          ))}
        </g>
        {Object.entries(BX).map(([k, x]) => {
          const bu = state.burettes[k];
          return (
            <g key={k}>
              <g transform={`translate(${x}, ${TIP_Y}) scale(${BS})`}>
                <Burette reading={bu.reading} color={KIN_COLORS[k]} bubble={bu.bubble} open={Boolean(bu.open)} capacity={bu.capacity} />
              </g>
              <rect x={x - 44} y={TIP_Y - 214 * BS - 2} width="88" height="20" rx="10" fill={sel === k ? '#0f172a' : 'rgba(255,255,255,0.85)'} stroke="#94a3b8" style={{ cursor: 'pointer' }} onClick={() => onSel(k)} />
              <text x={x} y={TIP_Y - 214 * BS + 12} textAnchor="middle" className="bench-tag" style={{ fill: sel === k ? '#fff' : '#334155', pointerEvents: 'none' }}>
                {BURETTE_NAMES[k]}
              </text>
              {bu.open && (
                <line
                  x1={x}
                  y1={TIP_Y}
                  x2={x}
                  y2={flowTarget(k)}
                  stroke={KIN_COLORS[k]}
                  strokeWidth={bu.open === 'slow' ? 2 : 3.5}
                  strokeDasharray={bu.open === 'slow' ? '3 7' : undefined}
                  className={bu.open === 'slow' ? 'drip' : ''}
                />
              )}
            </g>
          );
        })}

        {/* Giá ống nghiệm, vị trí quan sát, bồn rửa */}
        <g transform={`translate(${RACK_X}, ${BENCH_Y})`}>
          <TubeRack />
        </g>
        {/* Vị trí quan sát: đế trắng để nhìn rõ độ đục */}
        <g transform={`translate(${FLASK_X}, ${BENCH_Y})`}>
          <rect x="-72" y="-5" width="144" height="5" rx="2" fill="#f8fafc" stroke="#cbd5e1" />
        </g>
        <g transform={`translate(${SINK_X}, ${BENCH_Y})`}>
          <Sink width={160} />
        </g>
        <Shadow x={flaskRest.x} y={flaskRest.y} rx={52} />

        {/* Bình tam giác */}
        <g
          className={cls('flask', state.pourAt !== null && state.sw.stop === null ? 'is-static' : '')}
          style={{ transform: poseOf('flask', flaskRest) }}
          onPointerDown={state.pourAt !== null && state.sw.stop === null ? undefined : startDrag('flask', flaskRest)}
        >
          <Erlen fill={flaskMl / 72} color={mixColor(state.flask)} haze={haze} label="Bình" swirl={shaking} />
          {state.flask.dirty && state.flask.empty && <ellipse cx="0" cy="-6" rx="34" ry="4" fill="rgba(234,179,8,0.55)" />}
        </g>

        {/* Ống nghiệm */}
        <g className={cls('tube')} style={{ transform: poseOf('tube', tubeRest) }} onPointerDown={startDrag('tube', tubeRest)}>
          <TestTube ml={tubeMl} color={mixColor(state.tube)} />
        </g>

        {anim?.id === 'tube' && (
          <path key="pour" className="pour-stream" d={`M ${FLASK_X + 4} ${BENCH_Y - 132} Q ${FLASK_X + 2} ${BENCH_Y - 110} ${FLASK_X} ${BENCH_Y - 60}`} stroke="rgba(254,240,170,0.95)" strokeWidth="6" strokeLinecap="round" fill="none" />
        )}

        {[
          ...(state.tube.pos === 'home' && state.flask.pos === 'home' ? [{ x: 218, t: 'Giá 3 buret (đã nạp sẵn)' }] : []),
          { x: tubeRest.x, t: state.tube.pos === 'home' ? `Ống nghiệm · ${tubeMl.toFixed(1)} ml` : 'Ống nghiệm' },
          { x: flaskRest.x, t: state.flask.pos === 'home' ? `Bình · ${flaskMl.toFixed(1)} ml` : 'Bình' },
          { x: SINK_X, t: 'Bồn rửa' },
        ].map((l) => (
          <BenchLabel key={l.t} x={l.x} y={BENCH_Y + 38} text={l.t} />
        ))}
      </svg>

      {/* Bảng van */}
      <div className={`valve-pad ${guideTarget === 'valve' ? 'is-guided-pad' : ''}`} style={padPos(388, 4, W, VB_Y, VB_H)}>
        <div className="vp-title">
          Buret <b>{b.reading === null ? '—' : exam ? '' : `${b.reading.toFixed(2)} ml`}</b>
        </div>
        <div className="vp-sel">
          {['H', 'T', 'W'].map((k) => (
            <button key={k} type="button" className={sel === k ? 'on' : ''} onClick={() => onSel(k)}>
              {{ H: 'H₂SO₄', T: 'Na₂S₂O₃', W: 'H₂O' }[k]}
            </button>
          ))}
        </div>
        <HoldButton className="fast" active={open === sel && b.open === 'fast'} onDown={() => onAction({ type: 'VALVE', buret: sel, open: true, rate: 'fast' })} onUp={() => onAction({ type: 'VALVE', buret: sel, open: false })}>
          ▼ Giữ: mở van
        </HoldButton>
        <HoldButton className="slow" active={open === sel && b.open === 'slow'} onDown={() => onAction({ type: 'VALVE', buret: sel, open: true, rate: 'slow' })} onUp={() => onAction({ type: 'VALVE', buret: sel, open: false })}>
          ▿ Giữ: mở hé
        </HoldButton>
        <button type="button" onClick={() => onAction({ type: 'DROP', buret: sel })}>
          • Nhỏ 1 giọt
        </button>
        {onRedo && (
          <button type="button" className="redo" onClick={onRedo}>
            ↺ Làm lại lần này
          </button>
        )}
      </div>

      {onRinse && (
        <div className={`valve-pad ${guideTarget === 'rinse' ? 'is-guided-pad' : ''}`} style={padPos(SINK_X - 72, BENCH_Y - 250, W, VB_Y, VB_H)}>
          <div className="vp-title">Bồn rửa</div>
          <button type="button" className="alt" onClick={onRinse}>
            💧 Tráng nước cất
          </button>
        </div>
      )}
    </>
  );
}
