import { useEffect, useRef, useState } from 'react';
import ReactionBenchSvg from '../Equipment/ReactionBenchSvg';
import BuretteLens from '../Equipment/BuretteLens';
import {
  applyRxAction,
  createRxState,
  getRxRecordRows,
  getRxSteps,
  redoTransfer,
  rxSettled,
  rxSlotVessel,
  rxStep,
  tickRx,
} from '../../simulation/reactionEngine';
import { Banner, ChartCard, LabLayout, LabToolbar, Notebook, ProcedurePanel, StopwatchHud, ThermoCard } from './LabKit';
import { useCheckpoints } from './useCheckpoints';

const TICK_MS = 50;
const BURETTE_STEPS = ['FILL_A', 'ZERO_A', 'PLACE_A', 'DISP_A', 'FILL_B', 'ZERO_B', 'PLACE_B', 'DISP_B'];
const LEGEND = [
  { label: 'Becher 1', color: 'var(--ctp-blue)' },
  { label: 'Nhiệt lượng kế', color: 'var(--ctp-red)' },
  { label: 'Không khí', color: 'var(--text-muted)' },
];

function guideTargetFor(s) {
  const k = rxStep(s).key;
  const loc = s.thermometer.location;
  const slot = rxSlotVessel(s);
  switch (k) {
    case 'FILL_A':
      return 'bottleNaOH';
    case 'FILL_B':
      return 'bottleHCl';
    case 'ZERO_A':
    case 'ZERO_B':
      return slot === 'waste' ? 'valve' : 'waste';
    case 'PLACE_A':
      return loc === 'b1' ? 'thermometer' : 'b1';
    case 'PLACE_B':
      return loc === 'cal' ? 'thermometer' : 'cal';
    case 'DISP_A':
    case 'DISP_B':
      return 'valve';
    case 'T1':
      return loc === (s.subId === 'tn2' ? 'b1' : 'cal') ? null : 'thermometer';
    case 'T2':
    case 'T3':
      return loc === 'cal' ? null : 'thermometer';
    case 'MIX':
      return loc === 'b1' ? 'thermometer' : 'b1';
    case 'STIR':
      return 'stirRod';
    case 'WEIGH':
      return 'spatula';
    case 'WATER':
      return 'cylinder';
    case 'ADD':
      return 'boat';
    default:
      return null;
  }
}

export default function ReactionWorkspace({ subId, lab, m0c0, onCompleteLab }) {
  const { steps, phases } = getRxSteps(subId);
  const rows = getRxRecordRows(subId);
  const neutral = subId === 'tn2';

  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(() => createRxState(subId, lab, m0c0));
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const [speed, setSpeed] = useState(5);
  const [showValue, setShowValue] = useState(false);
  const [inputs, setInputs] = useState({});
  const [lensPick, setLensPick] = useState(null); // { tab, step } – chọn tay, tự huỷ khi sang bước mới
  const [feedback, setFeedback] = useState({ ok: true, text: 'Bắt đầu: ' + steps[0].text });
  const exam = mode === 'exam';

  useEffect(() => {
    const id = setInterval(() => {
      let next = tickRx(stateRef.current, (TICK_MS / 1000) * speed, TICK_MS / 1000);
      if (next.burette?.autoClosed) {
        // van tự khoá (quá vạch / hết dung dịch) -> báo cho người dùng
        const r = applyRxAction(next, { type: 'VALVE', open: false }, mode);
        next = r.nextState;
        if (r.message) setFeedback({ ok: !next.burette.overshoot, text: r.message });
      }
      stateRef.current = next;
      setState(next);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [speed, mode]);

  const apply = (fn) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
    return next;
  };

  const dispatch = (action) => {
    const { nextState, valid, message } = applyRxAction(stateRef.current, action, mode);
    stateRef.current = nextState;
    setState(nextState);
    if (message) setFeedback({ ok: valid && !nextState.burette?.overshoot, text: message });
    return valid;
  };

  const cp = useCheckpoints(state);
  const rewind = (i) => {
    const s = cp.rewind(i);
    if (!s) return;
    stateRef.current = s;
    setState(s);
    setInputs({});
    setLensPick(null);
    setShowValue(false);
    setFeedback({ ok: true, text: `Đã quay lại đầu bước "${steps[s.step].short}". Những gì làm trước bước này được giữ nguyên.` });
  };

  const reset = (nextMode = mode) => {
    const fresh = createRxState(subId, lab, m0c0);
    stateRef.current = fresh;
    setState(fresh);
    cp.reset(fresh);
    setInputs({});
    setShowValue(false);
    setLensPick(null);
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

  const cur = rxStep(state);
  const done = cur.key === 'DONE';
  const finalKey = neutral ? 't3' : 't2';
  const activeRow = rows.find((r) => r.step === cur.key) ?? (exam && cur.key === 'STIR' ? rows.find((r) => r.key === finalKey) : null);
  const inBurettePhase = neutral && BURETTE_STEPS.includes(cur.key);
  const autoTab = inBurettePhase ? 'burette' : 'thermo';
  const tab = neutral ? (lensPick && lensPick.step === state.step ? lensPick.tab : autoTab) : 'thermo';

  const mixElapsed = state.mixAt === null ? 0 : state.simTime - state.mixAt;
  const thermoWhere = { b1: 'Becher 1', cal: 'Nhiệt lượng kế' }[state.thermometer.location] ?? 'Giá đỡ (không khí)';

  const marks = rows
    .filter((r) => r.unit === '°C' && state.records[r.key])
    .map((r) => ({ t: state.records[r.key].at, T: state.records[r.key].value, label: r.label }));

  const canRedo = !exam && inBurettePhase && state.burette.overshoot;

  const finish = () => {
    onCompleteLab?.({
      subId,
      records: state.records,
      m0c0: state.m0c0Used,
      trueM0c0: state.params.trueM0c0,
      params: state.params,
      delivered: state.delivered ?? null,
      massTrue: state.cal.solidG + state.cal.dissolvedG || null,
      mistakes: state.mistakes,
      samples: state.samples,
      events: state.events,
      examMode: exam,
      redos: cp.count,
    });
  };

  const lensCard = (
    <ThermoCard
      tempC={state.thermometer.tempC}
      settled={rxSettled(state)}
      where={thermoWhere}
      exam={exam}
      showValue={showValue}
      onShowValue={setShowValue}
    />
  );

  const buretteCard = neutral && (
    <div className="card">
      <div className="card-h">
        <h3>Buret</h3>
        <span className={`chip ${state.burette.open ? 'chip--warn' : 'chip--ok'}`}>{state.burette.open ? 'Đang xả…' : 'Van đóng'}</span>
      </div>
      <div className="lens-wrap">
        <BuretteLens reading={state.burette.reading} color={state.burette.reagent === 'HCl' ? 'rgba(254,215,170,0.8)' : 'rgba(196,181,253,0.75)'} />
      </div>
      <div className="kv">
        <span>Dung dịch</span>
        <strong>{state.burette.reagent ? `${state.burette.reagent} 1M` : 'Trống'}</strong>
      </div>
      <div className="kv">
        <span>Vạch chia</span>
        <strong>0,1 ml · đọc đến 0,01 ml</strong>
      </div>
      <div className="kv">
        <span>Dưới buret</span>
        <strong>{{ waste: 'Cốc hứng', b1: 'Becher 1', cal: 'Nhiệt lượng kế' }[rxSlotVessel(state)] ?? 'Không có'}</strong>
      </div>
      {!exam && (
        <label className="hint-toggle">
          <input type="checkbox" checked={showValue} onChange={(e) => setShowValue(e.target.checked)} />
          Hiện số đọc (gợi ý)
          {showValue && state.burette.reading !== null && <b className="mono">{state.burette.reading.toFixed(2)} ml</b>}
        </label>
      )}
    </div>
  );

  return (
    <LabLayout
      toolbar={
        <LabToolbar
          title={done ? 'Hoàn thành – xem kết quả' : `Bước ${state.step + 1}: ${cur.short}`}
          mode={mode}
          onMode={switchMode}
          stepIndex={state.step}
          stepCount={steps.length - 1}
          speed={speed}
          onSpeed={setSpeed}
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
              <span>m₀c₀ dùng để tính</span>
              <strong>{m0c0} cal/°C</strong>
              <small>{lab.fromTn1 ? 'lấy từ kết quả TN1 của bạn' : 'cho sẵn (chưa làm TN1)'}</small>
            </div>
          }
        />
      }
      stage={
        <>
          <div className="stage-card">
            <Banner feedback={feedback} />
            <div className={`bench-wrap ${neutral ? 'bench-wrap--hud-right' : ''}`}>
              <ReactionBenchSvg
                state={state}
                onAction={dispatch}
                guideTarget={exam ? null : guideTargetFor(state)}
                exam={exam}
                onRedo={
                  canRedo
                    ? () => {
                        const s = apply(redoTransfer);
                        setFeedback({ ok: true, text: 'Đã làm lại bước lấy dung dịch: ' + rxStep(s).text });
                      }
                    : null
                }
              />
              {state.mixAt !== null && (
                <StopwatchHud
                  on
                  elapsed={mixElapsed}
                  label={neutral ? 'Sau khi trộn' : 'Sau khi cho chất rắn'}
                  skip={!done ? { label: '+30 s', onClick: () => apply((s) => tickRx(s, 30)) } : null}
                />
              )}
            </div>
          </div>
          <ChartCard samples={state.samples} marks={marks} events={state.events} now={state.simTime} legend={neutral ? LEGEND : LEGEND.slice(1)} />
        </>
      }
      side={
        <>
          {neutral && (
            <div className="lens-tabs" role="tablist" aria-label="Kính lúp">
              <span className="lens-tabs-label">Kính lúp</span>
              <button type="button" className={tab === 'burette' ? 'on' : ''} onClick={() => setLensPick({ tab: 'burette', step: state.step })}>
                Buret
              </button>
              <button type="button" className={tab === 'thermo' ? 'on' : ''} onClick={() => setLensPick({ tab: 'thermo', step: state.step })}>
                Nhiệt kế
              </button>
            </div>
          )}
          {tab === 'burette' ? buretteCard : lensCard}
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
                    Xem kết quả & tính ΔH →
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
