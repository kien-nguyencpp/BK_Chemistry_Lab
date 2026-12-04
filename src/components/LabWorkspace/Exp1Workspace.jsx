import { useEffect, useRef, useState } from 'react';
import Exp1BenchSvg from '../Equipment/Exp1BenchSvg';
import {
  EXP1_CONSTANTS,
  EXP1_STEPS,
  STEP,
  applyExp1Action,
  createInitialExp1State,
  createSessionParams,
  isThermometerSettled,
  stopwatchElapsed,
  tickExp1,
} from '../../simulation/calorimetryEngine';
import { Banner, ChartCard, LabLayout, LabToolbar, Notebook, ProcedurePanel, StopwatchHud, ThermoCard } from './LabKit';
import { useCheckpoints } from './useCheckpoints';

const TICK_MS = 50;

const PHASE_OF = [0, 0, 1, 1, 2, 2, 2, 3];
const STEPS = EXP1_STEPS.map((s, i) => ({ ...s, phase: PHASE_OF[i] }));
const PHASES = ['Đo nhiệt độ nước thường (t₁)', 'Rót nước nóng, chờ 2 phút, đo t₂', 'Đổ nước lạnh, khuấy, chờ 2 phút, đo t₃'];

const RECORD_ROWS = [
  { key: 't1', label: 't₁', unit: '°C', desc: 'Nước thường trong Becher 1', step: STEP.T1 },
  { key: 't2', label: 't₂', unit: '°C', desc: 'Nước nóng trong nhiệt lượng kế sau ~2 phút', step: STEP.T2 },
  { key: 't3', label: 't₃', unit: '°C', desc: 'Hỗn hợp cân bằng sau ~2 phút', step: STEP.T3 },
];

const LEGEND = [
  { label: 'Becher 1', color: 'var(--ctp-blue)' },
  { label: 'Nhiệt lượng kế', color: 'var(--ctp-red)' },
  { label: 'Không khí', color: 'var(--text-muted)' },
];

function guideTargetFor(state) {
  const loc = state.thermometer.location;
  switch (state.step) {
    case STEP.POUR_TAP:
      return 'tapCyl';
    case STEP.T1:
      return loc === 'beaker1' ? null : 'thermometer';
    case STEP.POUR_HOT:
      return 'hotCyl';
    case STEP.T2:
      return loc === 'calorimeter' ? null : 'thermometer';
    case STEP.POUR_COLD:
      return loc === 'beaker1' ? 'thermometer' : 'beaker1';
    case STEP.STIR:
      return 'stirRod';
    case STEP.T3:
      return loc === 'calorimeter' ? null : 'thermometer';
    default:
      return null;
  }
}

/** `lab` = { ambient, trueM0c0 } dùng chung với TN2–TN4 (cùng một nhiệt lượng kế). */
function freshState(lab) {
  const p = createSessionParams();
  if (lab) {
    p.ambient = lab.ambient;
    p.tapWater = Number((lab.ambient - (0.4 + Math.random())).toFixed(2));
    p.trueM0c0 = lab.trueM0c0;
  }
  return createInitialExp1State(p);
}

export default function Exp1Workspace({ lab, onCompleteLab }) {
  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(() => freshState(lab));
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const [speed, setSpeed] = useState(5);
  const [showValue, setShowValue] = useState(false);
  const [inputs, setInputs] = useState({});
  const [feedback, setFeedback] = useState({ ok: true, text: 'Bắt đầu: ' + EXP1_STEPS[0].text });

  const exam = mode === 'exam';

  useEffect(() => {
    const id = setInterval(() => setState((s) => tickExp1(s, (TICK_MS / 1000) * speed)), TICK_MS);
    return () => clearInterval(id);
  }, [speed]);

  const dispatch = (action) => {
    const { nextState, valid, message } = applyExp1Action(stateRef.current, action, mode);
    stateRef.current = nextState;
    setState(nextState);
    if (message) setFeedback({ ok: valid, text: message });
    return valid;
  };

  const cp = useCheckpoints(state);
  const rewind = (i) => {
    const s = cp.rewind(i);
    if (!s) return;
    stateRef.current = s;
    setState(s);
    setInputs({});
    setShowValue(false);
    setFeedback({ ok: true, text: `Đã quay lại đầu bước "${EXP1_STEPS[s.step].short}". Những gì làm trước bước này được giữ nguyên.` });
  };

  const reset = (nextMode = mode) => {
    const fresh = freshState(lab);
    stateRef.current = fresh;
    setState(fresh);
    cp.reset(fresh);
    setInputs({});
    setShowValue(false);
    setFeedback({
      ok: true,
      text: nextMode === 'exam' ? 'Chế độ thi: tự thực hiện đúng quy trình. Mọi sai sót ảnh hưởng đến số liệu và được chấm ở cuối.' : 'Bắt đầu: ' + EXP1_STEPS[0].text,
    });
  };

  const switchMode = (m) => {
    if (m === mode) return;
    setMode(m);
    reset(m);
  };

  const elapsed = stopwatchElapsed(state);
  const stopwatchOn = state.stopwatchStart !== null;
  const waitTarget = EXP1_CONSTANTS.WAIT_DURATION_SEC;
  const waitDone = elapsed >= waitTarget;
  const waiting = stopwatchOn && !waitDone && [STEP.T2, STEP.STIR, STEP.T3].includes(state.step);

  const finish = () => {
    const r = state.records;
    onCompleteLab?.({
      t1: r.t1.value,
      t2: r.t2.value,
      t3: r.t3.value,
      records: r,
      trueM0c0: state.params.trueM0c0,
      params: state.params,
      mistakes: state.mistakes,
      samples: state.samples,
      events: state.events,
      examMode: exam,
      redos: cp.count,
    });
  };

  const marks = RECORD_ROWS.filter((r) => state.records[r.key]).map((r) => ({
    t: state.records[r.key].at,
    T: state.records[r.key].value,
    label: r.label,
  }));

  const activeRow = RECORD_ROWS.find((r) => r.step === state.step || (exam && r.key === 't3' && state.step === STEP.STIR));
  const thermoWhere = { beaker1: 'Becher 1', calorimeter: 'Nhiệt lượng kế' }[state.thermometer.location] ?? 'Giá đỡ (không khí)';

  return (
    <LabLayout
      toolbar={
        <LabToolbar
          title={state.step >= STEP.DONE ? 'Hoàn thành – xem kết quả' : `Bước ${state.step + 1}: ${EXP1_STEPS[state.step].short}`}
          mode={mode}
          onMode={switchMode}
          stepIndex={state.step}
          stepCount={EXP1_STEPS.length - 1}
          speed={speed}
          onSpeed={setSpeed}
          onReset={() => reset()}
        />
      }
      procedure={<ProcedurePanel onRewind={rewind} canRewind={cp.canRewind} redoCount={cp.count} phases={PHASES} steps={STEPS} stepIndex={state.step} exam={exam} />}
      stage={
        <>
          <div className="stage-card">
            <Banner feedback={feedback} />
            <div className="bench-wrap">
              <Exp1BenchSvg state={state} onAction={dispatch} guideTarget={exam ? null : guideTargetFor(state)} />
              <StopwatchHud
                on={stopwatchOn}
                elapsed={elapsed}
                target={waitTarget}
                skip={waiting ? { label: 'Tua đến 2:00', onClick: () => setState((s) => tickExp1(s, waitTarget - stopwatchElapsed(s) + 1)) } : null}
              />
            </div>
          </div>
          <ChartCard samples={state.samples} marks={marks} events={state.events} now={state.simTime} legend={LEGEND} />
        </>
      }
      side={
        <>
          <ThermoCard
            tempC={state.thermometer.tempC}
            settled={isThermometerSettled(state)}
            where={thermoWhere}
            exam={exam}
            showValue={showValue}
            onShowValue={setShowValue}
          />
          <Notebook
            rows={RECORD_ROWS}
            records={state.records}
            activeKey={activeRow?.key}
            inputs={inputs}
            onInput={(k, v) => setInputs((p) => ({ ...p, [k]: v }))}
            onSubmit={(k) => dispatch({ type: 'RECORD', key: k, value: (inputs[k] ?? '').replace(',', '.') })}
            footer={
              <>
                {exam && state.mistakes.length > 0 && <p className="muted nb-foot">Đã ghi nhận {state.mistakes.length} lỗi thao tác.</p>}
                {state.step === STEP.DONE && (
                  <button type="button" className="primary-btn" onClick={finish}>
                    Xem kết quả & tính m₀c₀ →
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
