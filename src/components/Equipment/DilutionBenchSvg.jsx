import { useEffect, useRef, useState } from 'react';
import { DIL, dilTotal } from '../../simulation/dilutionEngine';
import { BenchBackdrop, BenchLabel, LabDefs, Pipette, PipetteRack, ReagentBottle, Shadow, VolumetricFlask, WashBottle } from './labParts';
import { HoldButton } from './BenchPads';
import { VFLASK, padPos, vfY } from './labGeom';

const W = 960;
const VB_Y = -24;
const H = 484;
const VB_H = H - VB_Y;
const BENCH_Y = 410;
const PIP_S = 0.8;

const X = { stock: 120, rack: 320, flask: 560, wash: 720 };
const PIP_X = { 5: X.rack - 40, 10: X.rack, 20: X.rack + 40 };
const ACID = 'rgba(254,215,170,0.8)';
const DILUTED = 'rgba(254,237,213,0.6)';

const inZone = (z, p) => p.x >= z.x1 && p.x <= z.x2 && p.y >= z.y1 && p.y <= z.y2;
const fmtC = (c) => String(c).replace('.', ',');

export default function DilutionBenchSvg({ state, onAction, guideTarget, exam, onRedo }) {
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [anim, setAnim] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const total = dilTotal(state);
  const flaskTopY = BENCH_Y + VFLASK.TOP;
  const holding = state.pipet.fill !== null ? state.size : null; // pipet đang chứa dung dịch
  const pipRest = (k) => ({ x: PIP_X[k], y: BENCH_Y - 10 });

  const ZONES = {
    stock: { x1: X.stock - 60, x2: X.stock + 60, y1: BENCH_Y - 230, y2: BENCH_Y },
    flask: { x1: X.flask - 70, x2: X.flask + 70, y1: flaskTopY - 90, y2: BENCH_Y },
  };
  const rulesFor = (id) => {
    if (!id.startsWith('pip')) return [];
    const k = Number(id.slice(3));
    if (holding === k) return state.pipet.fill < -DIL.PIPET_TOL ? [['stock', { type: 'PIPET_FILL', size: k }], ['flask', { type: 'PIPET_OUT' }]] : [['flask', { type: 'PIPET_OUT' }]];
    if (holding !== null || state.flask.acidMl > 0) return [];
    return [['stock', { type: 'PIPET_FILL', size: k }]];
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
    setDrag({ id, x: base.x, y: base.y, ox: p.x - base.x, oy: p.y - base.y });
  };
  const moveDrag = (e) => {
    if (!drag) return;
    const p = toSvg(e);
    setDrag((d) => d && { ...d, x: p.x - d.ox, y: p.y - d.oy });
  };
  // đầu pipet là điểm "chạm" vào chai / bình
  const hover = drag ? (rulesFor(drag.id).find(([z]) => inZone(ZONES[z], { x: drag.x, y: drag.y })) ?? null) : null;

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    const rule = hover;
    setDrag(null);
    if (!rule) return;
    if (!onAction(rule[1])) return;
    const to = rule[1].type === 'PIPET_FILL' ? { x: X.stock, y: BENCH_Y - 20 } : { x: X.flask, y: flaskTopY + 40 };
    setAnim({ id, transform: `translate(${to.x}px, ${to.y}px) scale(${PIP_S})` });
    later(() => setAnim(null), rule[1].type === 'PIPET_FILL' ? 900 : 1400);
  };

  const mix = () => {
    if (!onAction({ type: 'MIX' })) return;
    setAnim({ id: 'flask', cls: 'flip-anim' });
    later(() => setAnim(null), 1100);
  };

  const pipPose = (k) => {
    const id = `pip${k}`;
    if (drag?.id === id) return `translate(${drag.x}px, ${drag.y}px) scale(${PIP_S})`;
    if (anim?.id === id) return anim.transform;
    const r = pipRest(k);
    return `translate(${r.x}px, ${r.y}px) scale(${PIP_S})`;
  };
  const cls = (id, more = '') => `bench-item ${drag?.id === id ? 'is-dragging' : ''} ${guideTarget === id ? 'is-guided' : ''} ${more}`;
  const zoneShown = (z) => drag && rulesFor(drag.id).some(([k]) => k === z);
  const pouring = state.waterOpen || anim?.id === 'drop';
  // vòi bình tia (-34,-136) sau khi nghiêng -38° nằm ngay trên miệng bình định mức
  const washPose = pouring ? `translate(${X.flask + 106}px, ${flaskTopY + 56}px) rotate(-38deg)` : `translate(${X.wash}px, ${BENCH_Y}px)`;
  const flaskColor = state.flask.acidMl > 0 ? (state.flask.mixed >= 3 ? DILUTED : 'rgba(254,226,190,0.6)') : 'rgba(186,230,253,0.55)';

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 ${VB_Y} ${W} ${VB_H}`}
        className="bench-svg"
        role="img"
        aria-label="Bàn pha loãng dung dịch"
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

        {/* Chai HCl gốc */}
        <Shadow x={X.stock} y={BENCH_Y} rx={32} />
        <g transform={`translate(${X.stock}, ${BENCH_Y})`} className={guideTarget === 'stock' ? 'bench-item is-guided is-static' : ''}>
          <ReagentBottle label="HCl" sub={`${fmtC(state.C0)} N`} cap="#ea580c" liquid="rgba(254,215,170,0.6)" />
        </g>

        {/* Giá pipet */}
        <g transform={`translate(${X.rack}, ${BENCH_Y})`}>
          <PipetteRack n={3} gap={40} />
        </g>
        {DIL.PIPETS.map((k) => {
          const used = state.size !== null && state.size !== k && (holding !== null || state.flask.acidMl > 0);
          const canDrag = rulesFor(`pip${k}`).length > 0;
          return (
            <g
              key={k}
              className={cls(`pip${k}`, canDrag ? '' : 'is-static')}
              style={{ transform: pipPose(k), opacity: used ? 0.55 : 1 }}
              onPointerDown={canDrag ? startDrag(`pip${k}`, pipRest(k)) : undefined}
            >
              <Pipette fill={holding === k ? state.pipet.fill : null} color={ACID} size={k} />
            </g>
          );
        })}

        {/* Bình định mức */}
        <Shadow x={X.flask} y={BENCH_Y} rx={54} />
        <g transform={`translate(${X.flask}, ${BENCH_Y})`}>
          <g className={`${anim?.id === 'flask' ? anim.cls : ''} ${guideTarget === 'flask' ? 'bench-item is-guided is-static' : ''}`}>
            <VolumetricFlask ml={total} color={flaskColor} stopper={state.flask.stopper} />
          </g>
        </g>

        {/* Bình tia */}
        <g style={{ transform: washPose, transition: 'transform 0.35s ease' }}>
          <WashBottle squeeze={state.waterOpen} />
        </g>
        {state.waterOpen && (
          <path
            d={`M ${X.flask - 5} ${flaskTopY - 30} Q ${X.flask - 2} ${flaskTopY - 14} ${X.flask} ${flaskTopY} L ${X.flask} ${BENCH_Y + vfY(total)}`}
            fill="none"
            stroke="rgba(125,190,250,0.85)"
            strokeWidth="2.6"
            strokeLinecap="round"
            className="wash-stream"
          />
        )}

        {[
          { x: X.stock, t: `HCl gốc ${fmtC(state.C0)} N` },
          { x: X.rack, t: 'Pipet bầu 5 · 10 · 20 ml' },
          { x: X.flask, t: `Bình định mức 100 ml${exam ? '' : ` · ${total.toFixed(1)} ml`}` },
          { x: X.wash + 34, t: 'Bình tia' },
        ].map((l) => (
          <BenchLabel key={l.t} x={l.x} y={BENCH_Y + 38} text={l.t} />
        ))}
      </svg>

      {/* Quả bóp pipet */}
      {holding !== null && (
        <div className={`valve-pad ${guideTarget === 'pipPad' ? 'is-guided-pad' : ''}`} style={padPos(X.stock - 84, 6, W, VB_Y, VB_H)}>
          <div className="vp-title">
            Pipet {holding} ml <b>{exam ? '' : `${state.pipet.fill >= 0 ? '+' : ''}${state.pipet.fill.toFixed(2)}`}</b>
          </div>
          <HoldButton className="slow" active={state.pipetOpen} onDown={() => onAction({ type: 'PIPET_RELEASE', open: true })} onUp={() => onAction({ type: 'PIPET_RELEASE', open: false })}>
            ▿ Giữ: thả bóp từ từ
          </HoldButton>
          <button type="button" onClick={() => onAction({ type: 'PIPET_DROP' })}>
            • Nhả 1 giọt
          </button>
          <div className="vp-sub">Đáy mặt khum chạm vạch mức thì dừng.</div>
        </div>
      )}

      {/* Bình tia + nắp bình */}
      <div className={`valve-pad ${guideTarget === 'waterPad' ? 'is-guided-pad' : ''}`} style={padPos(X.flask + 136, 6, W, VB_Y, VB_H)}>
        <div className="vp-title">
          Định mức <b>{exam ? '' : `${total.toFixed(2)} ml`}</b>
        </div>
        <HoldButton className="fast" active={state.waterOpen} onDown={() => onAction({ type: 'WATER', open: true })} onUp={() => onAction({ type: 'WATER', open: false })}>
          ▼ Giữ: bóp bình tia
        </HoldButton>
        <button
          type="button"
          onClick={() => {
            if (onAction({ type: 'WATER_DROP' })) {
              setAnim({ id: 'drop' });
              later(() => setAnim(null), 350);
            }
          }}
        >
          • Nhỏ 1 giọt nước
        </button>
        <button type="button" className={`alt ${guideTarget === 'mix' ? 'is-guided-btn' : ''}`} disabled={state.flask.acidMl === 0} onClick={mix}>
          ⟳ Đậy nắp & lắc đảo
        </button>
        {onRedo && (
          <button type="button" className="redo" onClick={onRedo}>
            ↺ Đổ bỏ, pha lại
          </button>
        )}
      </div>
    </>
  );
}
