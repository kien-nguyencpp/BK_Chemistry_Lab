import { useEffect, useRef, useState } from 'react';
import TitrationBenchSvg from '../Equipment/TitrationBenchSvg';
import BuretteLens from '../Equipment/BuretteLens';
import PipetteLens from '../Equipment/PipetteLens';
import PhChart from '../Equipment/PhChart';
import {
  CURVE_POINTS,
  INDICATORS,
  applyTitAction,
  createTitState,
  getTitRecordRows,
  getTitSteps,
  indicatorColor,
  tickTit,
  titColors,
  titPH,
  titSlot,
  titStep,
} from '../../simulation/titrationEngine';
import { Banner, LabLayout, LabToolbar, Notebook, ProcedurePanel } from './LabKit';
import { useCheckpoints } from './useCheckpoints';

const TICK_MS = 50;
const SPEEDS = [1, 2, 5];

function guideTargetFor(s) {
  const base = titStep(s).base;
  switch (base) {
    case 'FILL':
      return 'bottleNaOH';
    case 'ZERO':
      return titSlot(s) === 'waste' ? 'valve' : 'waste';
    case 'PFILL':
    case 'POUT':
      return 'pipette';
    case 'PADJ':
      return 'pipPad';
    case 'WATER':
      return 'cylinder';
    case 'IND':
      return `drop_${s.info.inds[s.trial]}`;
    case 'PLACE':
    case 'WASH':
      return 'vessel';
    case 'PROBE':
      return 'electrode';
    case 'POINTS':
      return 'valve';
    case 'TITR':
      return s.vessel.naohLocal > 0.02 ? 'swirl' : 'valve';
    default:
      return null;
  }
}

/** Thang màu chỉ thị theo pH (0–14). */
function IndicatorScale({ active }) {
  const grad = (ind) => {
    const stops = [];
    for (let p = 0; p <= 14; p += 0.5) {
      const c = indicatorColor(ind, p);
      stops.push(`rgba(${c[0]},${c[1]},${c[2]},${Math.min(1, c[3] + 0.25)}) ${((p / 14) * 100).toFixed(1)}%`);
    }
    return `linear-gradient(90deg, ${stops.join(', ')})`;
  };
  return (
    <div className="runs-card">
      <h3>Khoảng đổi màu của chất chỉ thị</h3>
      <div className="ind-scale">
        {['php', 'mo'].map((k) => (
          <div key={k} className={`ind-row ${active === k ? 'on' : ''}`}>
            <strong>
              {INDICATORS[k].name}
              <div className="muted" style={{ fontWeight: 500, fontSize: '0.72rem' }}>
                {INDICATORS[k].range}
              </div>
            </strong>
            <div className="ind-bar" style={{ background: grad(k), border: '1px solid var(--border-light)' }} />
          </div>
        ))}
        <div className="ind-axis">
          <span />
          <div>
            {[0, 2, 4, 6, 8, 10, 12, 14].map((p) => (
              <span key={p}>{p}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TitrationWorkspace({ subId, lab, onCompleteLab }) {
  const { steps, phases } = getTitSteps(subId);
  const rows = getTitRecordRows(subId);
  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(() => createTitState(subId, lab));
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const [speed, setSpeed] = useState(1);
  const [inputs, setInputs] = useState({});
  const [lensPick, setLensPick] = useState(null);
  const [redo, setRedo] = useState(false);
  const [feedback, setFeedback] = useState({ ok: true, text: 'Bắt đầu: ' + steps[0].text });
  const exam = mode === 'exam';
  const curve = state.info.curve;

  useEffect(() => {
    const id = setInterval(() => {
      let next = tickTit(stateRef.current, (TICK_MS / 1000) * speed, TICK_MS / 1000);
      if (next.burette.autoClosed) {
        const r = applyTitAction(next, { type: 'VALVE', open: false }, mode);
        next = r.nextState;
        if (r.message) setFeedback({ ok: r.valid, text: r.message });
        if (r.redo) setRedo(true);
      }
      stateRef.current = next;
      setState(next);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [speed, mode]);

  const dispatch = (action) => {
    const r = applyTitAction(stateRef.current, action, mode);
    stateRef.current = r.nextState;
    setState(r.nextState);
    if (r.message) setFeedback({ ok: r.valid, text: r.message });
    if (r.redo && !exam) setRedo(true);
    return r.valid;
  };

  const cp = useCheckpoints(state);
  const rewind = (i) => {
    const s = cp.rewind(i);
    if (!s) return;
    stateRef.current = s;
    setState(s);
    setInputs({});
    setLensPick(null);
    setRedo(false);
    setFeedback({ ok: true, text: `Đã quay lại đầu bước "${steps[s.step].short}". Những gì làm trước bước này được giữ nguyên.` });
  };

  const reset = (nextMode = mode) => {
    const fresh = createTitState(subId, lab);
    stateRef.current = fresh;
    setState(fresh);
    cp.reset(fresh);
    setInputs({});
    setLensPick(null);
    setRedo(false);
    setFeedback({
      ok: true,
      text: nextMode === 'exam' ? 'Chế độ thi: tự thực hiện đúng quy trình. Mọi sai sót ảnh hưởng đến số liệu và được chấm ở cuối.' : 'Bắt đầu: ' + steps[0].text,
    });
  };

  const switchMode = (m) => {
    if (m === mode) return;
    setMode(m);
    reset(m);
  };

  const doRedo = () => {
    const r = applyTitAction(stateRef.current, { type: 'REDO_TRIAL' }, mode);
    stateRef.current = r.nextState;
    setState(r.nextState);
    setRedo(false);
    setFeedback({ ok: true, text: r.message });
  };

  const cur = titStep(state);
  const done = cur.key === 'DONE';
  const b = state.burette;
  const v = state.vessel;
  const guide = exam ? null : guideTargetFor(state);
  const autoTab = ['PFILL', 'PADJ', 'POUT'].includes(cur.base) ? 'pipet' : 'burette';
  const tab = lensPick && lensPick.step === state.step ? lensPick.tab : autoTab;
  const colors = titColors(state);
  const slotName = { waste: 'Cốc hứng', vessel: curve ? 'Becher (trên máy khuấy)' : 'Erlen' }[titSlot(state)] ?? 'Không có';
  const activeKey = !curve && (cur.base === 'TITR' || (exam && b.started && v.acidMl > 0)) ? `v${state.trial}` : null;
  const nextPoint = CURVE_POINTS[state.points.length];

  const finish = () => {
    onCompleteLab?.({
      subId,
      records: state.records,
      trials: state.trials,
      points: state.points,
      params: state.params,
      mistakes: state.mistakes,
      events: state.events,
      examMode: exam,
      redos: cp.count,
    });
  };

  const colorText = () => {
    if (!v.ind || v.indDrops === 0) return v.acidMl > 0 ? 'Không màu (chưa có chỉ thị)' : 'Trống';
    const pH = titPH(state);
    if (v.ind === 'php') return pH < 8.2 ? 'Không màu' : pH < 10.6 ? 'Hồng nhạt' : 'Hồng đậm';
    return pH < 3.7 ? 'Đỏ' : pH < 4.4 ? 'Cam' : 'Vàng';
  };

  const lens =
    tab === 'pipet' ? (
      <div className="card">
        <div className="card-h">
          <h3>Pipet bầu 10 ml</h3>
          <span className={`chip ${state.pipet.fill !== null && Math.abs(state.pipet.fill) <= 0.03 ? 'chip--ok' : 'chip--warn'}`}>
            {state.pipet.fill === null ? 'Rỗng' : Math.abs(state.pipet.fill) <= 0.03 ? 'Đúng vạch' : 'Chưa đúng vạch'}
          </span>
        </div>
        <div className="lens-wrap">
          <PipetteLens fill={state.pipet.fill} />
        </div>
        <div className="kv">
          <span>Cách chỉnh</span>
          <strong>Đáy mặt khum chạm vạch mức</strong>
        </div>
        {!exam && state.pipet.fill !== null && (
          <div className="kv">
            <span>Lệch vạch (gợi ý)</span>
            <strong className="mono">
              {state.pipet.fill >= 0 ? '+' : ''}
              {state.pipet.fill.toFixed(2)} ml
            </strong>
          </div>
        )}
      </div>
    ) : (
      <div className="card">
        <div className="card-h">
          <h3>Buret NaOH 0,1N</h3>
          <span className={`chip ${b.open ? 'chip--warn' : 'chip--ok'}`}>{b.open ? 'Đang xả…' : 'Van đóng'}</span>
        </div>
        <div className="lens-wrap">
          <BuretteLens reading={b.reading} color="rgba(196,181,253,0.75)" />
        </div>
        <div className="kv">
          <span>Dưới buret</span>
          <strong>{slotName}</strong>
        </div>
        {!exam && b.reading !== null && (
          <div className="kv">
            <span>Số đọc (gợi ý)</span>
            <strong className="mono">{b.reading.toFixed(2)} ml</strong>
          </div>
        )}
        {!curve && (
          <div className="color-swatch">
            <i style={{ background: colors.bulk }} />
            <span>
              Erlen: <strong>{colorText()}</strong>
              {colors.local && <span className="muted"> · có vệt màu chỗ giọt rơi – hãy lắc</span>}
            </span>
          </div>
        )}
      </div>
    );

  return (
    <LabLayout
      toolbar={
        <LabToolbar
          title={done ? 'Hoàn thành – xem kết quả' : `${curve ? '' : `Lần ${state.trial + 1} · `}${cur.short}`}
          mode={mode}
          onMode={switchMode}
          stepIndex={state.step}
          stepCount={steps.length - 1}
          speed={speed}
          onSpeed={setSpeed}
          speeds={SPEEDS}
          onReset={() => reset()}
        />
      }
      procedure={
        <ProcedurePanel
          onRewind={rewind}
          canRewind={cp.canRewind}
          redoCount={cp.count}
          phases={phases}
          steps={steps}
          stepIndex={state.step}
          exam={exam}
          footer={
            <div className="proc-foot">
              <span>Dung dịch chuẩn</span>
              <strong>NaOH 0,1N</strong>
              <small>
                Cần xác định: C<sub>{state.info.acid}</sub> = 0,1·V<sub>NaOH</sub>/10
              </small>
            </div>
          }
        />
      }
      stage={
        <>
          <div className="stage-card">
            <Banner feedback={feedback} />
            <div className="bench-wrap">
              <TitrationBenchSvg state={state} onAction={dispatch} guideTarget={guide} exam={exam} onRedo={!exam && redo ? doRedo : null} />
            </div>
          </div>
          {curve ? (
            <div className="chart-card">
              <div className="chart-h">
                <h3>Đường cong chuẩn độ: pH theo V NaOH</h3>
                <div className="legend">
                  <span>
                    <i style={{ background: 'var(--ctp-red)' }} /> Điểm đã ghi
                  </span>
                  <span>
                    <i style={{ background: 'var(--ctp-yellow)' }} /> V hiện tại
                  </span>
                </div>
              </div>
              <PhChart points={state.points} now={b.reading !== null && b.reading >= 0 ? b.reading : null} height={190} />
            </div>
          ) : (
            <IndicatorScale active={state.info.inds[state.trial]} />
          )}
        </>
      }
      side={
        <>
          <div className="lens-tabs" role="tablist" aria-label="Kính lúp">
            <span className="lens-tabs-label">Kính lúp</span>
            <button type="button" className={tab === 'burette' ? 'on' : ''} onClick={() => setLensPick({ tab: 'burette', step: state.step })}>
              Buret
            </button>
            <button type="button" className={tab === 'pipet' ? 'on' : ''} onClick={() => setLensPick({ tab: 'pipet', step: state.step })}>
              Pipet
            </button>
          </div>
          {lens}
          {curve ? (
            <div className="card">
              <div className="card-h">
                <h3>Số liệu pH</h3>
                <span className={`chip ${state.probeIn ? 'chip--ok' : 'chip--warn'}`}>{state.probeIn ? `pH ${titPH(state).toFixed(2)}` : 'Chưa nhúng điện cực'}</span>
              </div>
              <div className="pt-scroll">
                <table className="pt-table">
                  <thead>
                    <tr>
                      <th>V cần (ml)</th>
                      <th>V đọc</th>
                      <th>pH</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CURVE_POINTS.map((t, i) => {
                      const p = state.points[i];
                      const isCur = i === state.points.length;
                      return (
                        <tr key={t} className={p ? 'done' : isCur ? 'cur' : ''}>
                          <td>{String(t).replace('.', ',')}</td>
                          <td className="mono">{p ? p.V.toFixed(2) : '—'}</td>
                          <td className="mono">
                            {p ? (
                              p.pH.toFixed(2)
                            ) : isCur ? (
                              <button type="button" className="action-btn action-btn--primary" style={{ padding: '3px 10px' }} disabled={!state.probeIn || Boolean(b.open)} onClick={() => dispatch({ type: 'POINT' })}>
                                Ghi
                              </button>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {done && (
                <button type="button" className="primary-btn" onClick={finish}>
                  Xem kết quả & xác định điểm tương đương →
                </button>
              )}
              {!done && nextPoint !== undefined && (
                <p className="muted nb-foot" style={{ fontSize: '0.78rem' }}>
                  Điểm tiếp theo: xả NaOH đến {String(nextPoint).replace('.', ',')} ml rồi bấm “Ghi”.
                </p>
              )}
            </div>
          ) : (
            <Notebook
              rows={rows}
              records={state.records}
              activeKey={activeKey}
              inputs={inputs}
              digits={Object.fromEntries(rows.map((r) => [r.key, 2]))}
              onInput={(k, val) => setInputs((p) => ({ ...p, [k]: val }))}
              onSubmit={(k) => dispatch({ type: 'RECORD', key: k, value: (inputs[k] ?? '').replace(',', '.') })}
              footer={
                <>
                  {exam && state.mistakes.length > 0 && <p className="muted nb-foot">Đã ghi nhận {state.mistakes.length} lỗi thao tác.</p>}
                  {done && (
                    <button type="button" className="primary-btn" onClick={finish}>
                      Xem kết quả & tính nồng độ →
                    </button>
                  )}
                </>
              }
            />
          )}
        </>
      }
    />
  );
}

