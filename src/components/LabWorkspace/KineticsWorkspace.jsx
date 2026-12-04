import { useEffect, useRef, useState } from 'react';
import KineticsBenchSvg from '../Equipment/KineticsBenchSvg';
import BuretteLens from '../Equipment/BuretteLens';
import ObservationLens from '../Equipment/ObservationLens';
import { KIN_COLORS, kinMixColor } from '../Equipment/labGeom';
import {
  BURETTE_NAMES,
  KIN,
  KIN_RUNS,
  applyKinAction,
  createKinState,
  getKinRecordRows,
  getKinSteps,
  kinOpacity,
  kinStep,
  kinStopwatch,
  tickKin,
} from '../../simulation/kineticsEngine';
import { Banner, LabLayout, LabToolbar, Notebook, ProcedurePanel } from './LabKit';
import { useCheckpoints } from './useCheckpoints';

const TICK_MS = 50;
const SPEEDS = [1, 2, 5];

function guideTargetFor(s) {
  const base = kinStep(s).base;
  switch (base) {
    case 'H':
      return s.tube.pos === 'H' ? 'valve' : 'tube';
    case 'T':
    case 'W':
      return s.flask.pos === base ? 'valve' : 'flask';
    case 'BACK':
      return 'flask';
    case 'POUR':
      return s.pourAt === null ? 'tube' : 'start';
    case 'SHAKE':
      return 'shake';
    case 'STOP':
      return 'stop';
    case 'WASH':
      return s.flask.empty ? 'rinse' : 'flask';
    default:
      return null;
  }
}

const fmtS = (v) => v.toFixed(1).padStart(5, '0');

export default function KineticsWorkspace({ subId, lab, onCompleteLab }) {
  const { steps, phases } = getKinSteps(subId);
  const rows = getKinRecordRows();
  const runsCfg = KIN_RUNS[subId];

  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(() => createKinState(subId, lab));
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const [speed, setSpeed] = useState(2);
  const [inputs, setInputs] = useState({});
  const [pick, setPick] = useState(null); // { b, step }
  const [lensPick, setLensPick] = useState(null);
  const [redo, setRedo] = useState(false);
  const [feedback, setFeedback] = useState({ ok: true, text: 'Bắt đầu: ' + steps[0].text });
  const exam = mode === 'exam';

  // giữa lúc đổ và lúc bấm giờ: thời gian chạy thật (1×) để bấm giờ công bằng
  const locked = state.pourAt !== null && state.sw.start === null;
  const eff = locked ? 1 : speed;

  useEffect(() => {
    const id = setInterval(() => {
      let next = tickKin(stateRef.current, (TICK_MS / 1000) * eff, TICK_MS / 1000);
      if (Object.values(next.burettes).some((b) => b.autoClosed)) {
        const r = applyKinAction(next, { type: 'VALVE', open: false }, mode);
        next = r.nextState;
        if (r.message) setFeedback({ ok: r.valid, text: r.message });
        if (r.redo) setRedo(true);
      }
      stateRef.current = next;
      setState(next);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [eff, mode]);

  const dispatch = (action) => {
    const r = applyKinAction(stateRef.current, action, mode);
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
    setPick(null);
    setRedo(false);
    setFeedback({ ok: true, text: `Đã quay lại đầu bước "${steps[s.step].short}". Những gì làm trước bước này được giữ nguyên.` });
  };

  const reset = (nextMode = mode) => {
    const fresh = createKinState(subId, lab);
    stateRef.current = fresh;
    setState(fresh);
    cp.reset(fresh);
    setInputs({});
    setPick(null);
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

  const cur = kinStep(state);
  const done = cur.key === 'DONE';
  const guide = exam ? null : guideTargetFor(state);
  const underBuret = state.tube.pos !== 'home' ? state.tube.pos : state.flask.pos !== 'home' ? state.flask.pos : null;
  const autoSel = state.open ?? (!exam && ['H', 'T', 'W'].includes(cur.base) ? cur.base : (underBuret ?? 'H'));
  const sel = pick && pick.step === state.step ? pick.b : autoSel;
  const autoTab = state.pourAt !== null ? 'obs' : exam ? (underBuret ? 'burette' : 'obs') : ['H', 'T', 'W'].includes(cur.base) ? 'burette' : 'obs';
  const tab = lensPick && lensPick.step === state.step ? lensPick.tab : autoTab;

  const elapsed = kinStopwatch(state);
  const swRun = state.sw.start !== null && state.sw.stop === null;
  const swStop = state.sw.stop !== null;
  const haze = state.pourAt !== null ? Math.min(1, kinOpacity(state) * 2.2) : 0;
  const flaskOnCard = state.flask.pos === 'home' && !state.flask.empty;
  const activeRow = rows.find((r) => r.step === cur.key) ?? (exam && swStop ? rows[state.run] : null);
  const bu = state.burettes[sel];

  const doRedo = () => {
    const r = applyKinAction(stateRef.current, { type: 'REDO_RUN' }, mode);
    stateRef.current = r.nextState;
    setState(r.nextState);
    setRedo(false);
    setFeedback({ ok: true, text: r.message });
  };

  const finish = () => {
    onCompleteLab?.({
      subId,
      records: state.records,
      runs: state.runs,
      params: state.params,
      mistakes: state.mistakes,
      events: state.events,
      examMode: exam,
      redos: cp.count,
    });
  };

  const C = (v) => ({ t: (v.t * KIN.C_THIO) / (v.h + v.t + v.w), h: (v.h * KIN.C_H2SO4) / (v.h + v.t + v.w) });

  return (
    <LabLayout
      toolbar={
        <LabToolbar
          title={done ? 'Hoàn thành – xem kết quả' : `Lần ${state.run + 1} · ${cur.short}`}
          mode={mode}
          onMode={switchMode}
          stepIndex={state.step}
          stepCount={steps.length - 1}
          speed={eff}
          onSpeed={setSpeed}
          speeds={SPEEDS}
          speedLocked={locked}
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
              <span>Dung dịch gốc</span>
              <strong>H₂SO₄ 0,4M</strong>
              <small>Na₂S₂O₃ 0,1M · tổng thể tích mỗi lần 40 ml</small>
            </div>
          }
        />
      }
      stage={
        <>
          <div className="stage-card">
            <Banner feedback={feedback} />
            <div className="bench-wrap">
              <KineticsBenchSvg
                state={state}
                onAction={dispatch}
                guideTarget={guide}
                exam={exam}
                sel={sel}
                onSel={(b) => setPick({ b, step: state.step })}
                onRedo={!exam && (redo || state.burettes[sel]?.overshoot) && state.pourAt === null ? doRedo : null}
                onRinse={
                  state.flask.empty && state.flask.dirty
                    ? () => {
                        dispatch({ type: 'RINSE' });
                      }
                    : null
                }
              />
            </div>
          </div>
          <div className="runs-card">
            <h3>Bảng pha dung dịch {subId === 'tn1' ? '(thay đổi [Na₂S₂O₃], giữ [H₂SO₄])' : '(thay đổi [H₂SO₄], giữ [Na₂S₂O₃])'}</h3>
            <table className="runs-table">
              <thead>
                <tr>
                  <th>Lần</th>
                  <th>Ống nghiệm: V H₂SO₄</th>
                  <th>Bình: V Na₂S₂O₃</th>
                  <th>Bình: V H₂O</th>
                  <th>{subId === 'tn1' ? '[Na₂S₂O₃] sau trộn' : '[H₂SO₄] sau trộn'}</th>
                  <th>Δt (s)</th>
                </tr>
              </thead>
              <tbody>
                {runsCfg.map((v, r) => {
                  const rec = state.records[`dt${r}`];
                  const c = C(v);
                  return (
                    <tr key={r} className={r === state.run && !done ? 'cur' : rec ? 'done' : ''}>
                      <td>Lần {r + 1}</td>
                      <td className="mono">{v.h} ml</td>
                      <td className="mono">{v.t} ml</td>
                      <td className="mono">{v.w} ml</td>
                      <td className="mono">{(subId === 'tn1' ? c.t : c.h).toFixed(subId === 'tn1' ? 3 : 2).replace('.', ',')} M</td>
                      <td className="mono">{rec ? rec.value.toFixed(1) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      }
      side={
        <>
          <div className="lens-tabs" role="tablist" aria-label="Kính lúp">
            <span className="lens-tabs-label">Kính lúp</span>
            <button type="button" className={tab === 'burette' ? 'on' : ''} onClick={() => setLensPick({ tab: 'burette', step: state.step })}>
              Buret
            </button>
            <button type="button" className={tab === 'obs' ? 'on' : ''} onClick={() => setLensPick({ tab: 'obs', step: state.step })}>
              Thành bình
            </button>
          </div>
          {tab === 'burette' ? (
            <div className="card">
              <div className="card-h">
                <h3>Buret {BURETTE_NAMES[sel]}</h3>
                <span className={`chip ${bu.open ? 'chip--warn' : 'chip--ok'}`}>{bu.open ? 'Đang xả…' : 'Van đóng'}</span>
              </div>
              <div className="lens-wrap">
                <BuretteLens reading={bu.reading} color={KIN_COLORS[sel]} capacity={bu.capacity} />
              </div>
              <div className="kv">
                <span>Cần lấy (lần {state.run + 1})</span>
                <strong>{runsCfg[state.run][sel.toLowerCase()]},00 ml</strong>
              </div>
              <div className="kv">
                <span>Vạch chia</span>
                <strong>0,1 ml · đọc đến 0,01 ml</strong>
              </div>
              {!exam && bu.reading !== null && (
                <div className="kv">
                  <span>Số đọc (gợi ý)</span>
                  <strong className="mono">{bu.reading.toFixed(2)} ml</strong>
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <div className="card-h">
                <h3>Phóng to thành bình</h3>
                <span className={`chip ${haze > 0.25 ? 'chip--warn' : 'chip--ok'}`}>{!flaskOnCard ? 'Chưa đặt bình' : haze > 0.25 ? 'Đã đục' : 'Còn trong'}</span>
              </div>
              <div className="lens-wrap">
                <ObservationLens haze={haze} present={flaskOnCard} tint={kinMixColor(state.flask)} />
              </div>
              <p className="muted" style={{ fontSize: '0.78rem', lineHeight: 1.4 }}>
                Bấm “Dừng” ngay khi dung dịch <strong>vừa chớm đục</strong> – dùng cùng một mức đục cho cả 3 lần đo.
              </p>
            </div>
          )}

          <div className="card watch">
            <div className="card-h">
              <h3>Đồng hồ bấm giây</h3>
              {locked && <span className="chip chip--warn">Bấm ngay!</span>}
            </div>
            <div className={`watch-face ${swRun ? 'run' : swStop ? 'stop' : ''}`}>
              <small>{swRun ? 'Đang chạy' : swStop ? 'Đã dừng' : 'Sẵn sàng'}</small>
              <span className="mono">{fmtS(elapsed)} s</span>
            </div>
            <div className="watch-btns">
              <button type="button" className={guide === 'start' ? 'is-guided-btn' : ''} disabled={swRun || swStop} onClick={() => dispatch({ type: 'SW_START' })}>
                ▶ Bắt đầu
              </button>
              <button type="button" className={`stop ${guide === 'stop' ? 'is-guided-btn' : ''}`} disabled={!swRun} onClick={() => dispatch({ type: 'SW_STOP' })}>
                ■ Dừng
              </button>
              <button type="button" className="reset" disabled={swRun || !swStop} onClick={() => dispatch({ type: 'SW_RESET' })}>
                ↺ 0
              </button>
            </div>
            <div className="watch-btns" style={{ gridTemplateColumns: '1fr' }}>
              <button type="button" className={`reset ${guide === 'shake' ? 'is-guided-btn' : ''}`} style={{ background: 'var(--ctp-teal)' }} disabled={state.flask.empty} onClick={() => dispatch({ type: 'SHAKE' })}>
                ↻ Lắc nhẹ bình
              </button>
            </div>
          </div>

          <Notebook
            rows={rows}
            records={state.records}
            activeKey={activeRow?.key}
            inputs={inputs}
            digits={Object.fromEntries(rows.map((r) => [r.key, r.digits]))}
            onInput={(k, v) => setInputs((p) => ({ ...p, [k]: v }))}
            onSubmit={(k) => dispatch({ type: 'RECORD', key: k, value: (inputs[k] ?? '').replace(',', '.') })}
            footer={
              <>
                {exam && state.mistakes.length > 0 && <p className="muted nb-foot">Đã ghi nhận {state.mistakes.length} lỗi thao tác.</p>}
                {done && (
                  <button type="button" className="primary-btn" onClick={finish}>
                    Xem kết quả & tính bậc phản ứng →
                  </button>
                )}
              </>
            }
          />
        </>
      }
    />
  );
}
