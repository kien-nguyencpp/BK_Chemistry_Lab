import { useEffect, useRef, useState } from 'react';
import DilutionBenchSvg from '../Equipment/DilutionBenchSvg';
import PipetteLens from '../Equipment/PipetteLens';
import { VFLASK } from '../Equipment/labGeom';
import { DIL, DIL_PHASES, DIL_STEPS, applyDilAction, createDilState, dilConc, dilStep, dilTotal, tickDil } from '../../simulation/dilutionEngine';
import { rand } from '../../simulation/labCommon';
import { Banner, LabLayout, LabToolbar, Notebook, ProcedurePanel } from './LabKit';
import { useCheckpoints } from './useCheckpoints';

const TICK_MS = 50;
const ROWS = [{ key: 'v0', label: 'V₀', unit: 'ml', desc: 'Thể tích HCl gốc cần lấy để pha 100 ml HCl 0,1N' }];

function guideTargetFor(s) {
  switch (dilStep(s).key) {
    case 'FILL':
      return `pip${s.records.v0?.value ?? ''}`;
    case 'ADJ':
      return 'pipPad';
    case 'OUT':
      return `pip${s.size}`;
    case 'WATER':
    case 'MARK':
      return 'waterPad';
    case 'MIX':
      return 'mix';
    default:
      return null;
  }
}

export default function DilutionWorkspace({ lab, onCompleteLab }) {
  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(() => createDilState(lab));
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const [inputs, setInputs] = useState({});
  const [lensPick, setLensPick] = useState(null);
  const [redo, setRedo] = useState(false);
  const [feedback, setFeedback] = useState({ ok: true, text: 'Bắt đầu: ' + DIL_STEPS[0].text });
  const exam = mode === 'exam';

  useEffect(() => {
    const id = setInterval(() => {
      let next = tickDil(stateRef.current, TICK_MS / 1000, TICK_MS / 1000);
      if (next.autoStop) {
        const r = applyDilAction(next, { type: 'WATER', open: false }, mode);
        next = r.nextState;
        if (r.message) setFeedback({ ok: true, text: r.message });
      }
      if (next !== stateRef.current) {
        stateRef.current = next;
        setState(next);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [mode]);

  const dispatch = (action) => {
    const r = applyDilAction(stateRef.current, action, mode);
    stateRef.current = r.nextState;
    setState(r.nextState);
    if (r.message) setFeedback({ ok: r.valid && !r.redo, text: r.message });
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
    setFeedback({ ok: true, text: `Đã quay lại đầu bước "${DIL_STEPS[s.step].short}". Những gì làm trước bước này được giữ nguyên.` });
  };

  const reset = (nextMode = mode) => {
    const fresh = createDilState(lab);
    stateRef.current = fresh;
    setState(fresh);
    cp.reset(fresh);
    setInputs({});
    setLensPick(null);
    setRedo(false);
    setFeedback({
      ok: true,
      text: nextMode === 'exam' ? 'Chế độ thi: tự tính và pha theo đúng quy trình. Sai sót sẽ làm nồng độ lệch và được chấm ở cuối.' : 'Bắt đầu: ' + DIL_STEPS[0].text,
    });
  };

  const cur = dilStep(state);
  const done = cur.key === 'DONE';
  const total = dilTotal(state);
  const guide = exam ? null : guideTargetFor(state);
  const autoTab = ['FILL', 'ADJ', 'OUT'].includes(cur.key) ? 'pipet' : 'neck';
  const tab = lensPick && lensPick.step === state.step ? lensPick.tab : autoTab;
  const canSubmit = exam ? state.flask.acidMl > 0 && !state.waterOpen : done;

  const finish = () => {
    let s = stateRef.current;
    if (exam) s = applyDilAction(s, { type: 'FINISH' }, mode).nextState;
    const conc = dilConc(s);
    // Không lắc đều: mẫu lấy đi chuẩn độ không đại diện cho cả bình
    const mixF = s.flask.mixed >= 3 ? 1 : s.flask.mixed > 0 ? rand(0.95, 1.05) : rand(0.85, 1.15);
    onCompleteLab?.({
      subId: 'yc1',
      C0: s.C0,
      records: s.records,
      size: s.size,
      acidMl: s.flask.acidMl,
      total: dilTotal(s),
      conc,
      titrC: Number((conc * mixF).toFixed(5)),
      mixed: s.flask.mixed,
      mistakes: s.mistakes,
      events: s.events,
      examMode: exam,
      redos: cp.count,
    });
  };

  const neckOff = total > VFLASK.BULB_ML ? total - DIL.FLASK : null;
  const lens =
    tab === 'pipet' ? (
      <div className="card">
        <div className="card-h">
          <h3>Pipet bầu {state.size ?? '—'} ml</h3>
          <span className={`chip ${state.pipet.fill !== null && Math.abs(state.pipet.fill) <= DIL.PIPET_TOL ? 'chip--ok' : 'chip--warn'}`}>
            {state.pipet.fill === null ? 'Rỗng' : Math.abs(state.pipet.fill) <= DIL.PIPET_TOL ? 'Đúng vạch' : 'Chưa đúng vạch'}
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
          <h3>Cổ bình định mức</h3>
          <span className={`chip ${neckOff !== null && Math.abs(neckOff) <= DIL.MARK_TOL ? 'chip--ok' : 'chip--warn'}`}>
            {neckOff === null ? 'Mực nước còn thấp' : Math.abs(neckOff) <= DIL.MARK_TOL ? 'Đúng vạch' : neckOff > 0 ? 'Quá vạch!' : 'Chưa tới vạch'}
          </span>
        </div>
        <div className="lens-wrap">
          <PipetteLens fill={neckOff} pxPerMl={36} tubeW={40} color="rgba(254,237,213,0.85)" emptyText="Chưa tới cổ bình" label="Kính lúp vạch mức bình định mức" />
        </div>
        <div className="kv">
          <span>Nắp bình</span>
          <strong>{state.flask.stopper ? `Đã đậy · lắc đảo ${state.flask.mixed} lần` : 'Chưa đậy'}</strong>
        </div>
        {!exam && (
          <div className="kv">
            <span>Thể tích (gợi ý)</span>
            <strong className="mono">{total.toFixed(2)} ml</strong>
          </div>
        )}
      </div>
    );

  return (
    <LabLayout
      toolbar={
        <LabToolbar
          title={done ? 'Hoàn thành – xem kết quả' : cur.short}
          mode={mode}
          onMode={(m) => {
            if (m === mode) return;
            setMode(m);
            reset(m);
          }}
          stepIndex={state.step}
          stepCount={DIL_STEPS.length - 1}
          speed={1}
          onSpeed={() => {}}
          speeds={[]}
          onReset={() => reset()}
        />
      }
      procedure={
        <ProcedurePanel
          onRewind={rewind}
          canRewind={cp.canRewind}
          redoCount={cp.count}
          phases={DIL_PHASES}
          steps={DIL_STEPS}
          stepIndex={state.step}
          exam={exam}
          footer={
            <div className="proc-foot">
              <span>Đề bài</span>
              <strong>100 ml HCl 0,1N</strong>
              <small>
                Từ HCl gốc {String(state.C0).replace('.', ',')}N · C₀V₀ = CV
              </small>
            </div>
          }
        />
      }
      stage={
        <div className="stage-card">
          <Banner feedback={feedback} />
          <div className="bench-wrap">
            <DilutionBenchSvg
              state={state}
              onAction={dispatch}
              guideTarget={guide}
              exam={exam}
              onRedo={
                !exam && redo
                  ? () => {
                      dispatch({ type: 'REDO' });
                      setRedo(false);
                    }
                  : null
              }
            />
          </div>
        </div>
      }
      side={
        <>
          <div className="lens-tabs" role="tablist" aria-label="Kính lúp">
            <span className="lens-tabs-label">Kính lúp</span>
            <button type="button" className={tab === 'pipet' ? 'on' : ''} onClick={() => setLensPick({ tab: 'pipet', step: state.step })}>
              Pipet
            </button>
            <button type="button" className={tab === 'neck' ? 'on' : ''} onClick={() => setLensPick({ tab: 'neck', step: state.step })}>
              Cổ bình
            </button>
          </div>
          {lens}
          <Notebook
            rows={ROWS}
            records={state.records}
            activeKey={!state.records.v0 ? 'v0' : null}
            inputs={inputs}
            digits={{ v0: 2 }}
            onInput={(k, val) => setInputs((p) => ({ ...p, [k]: val }))}
            onSubmit={(k) => dispatch({ type: 'RECORD', key: k, value: (inputs[k] ?? '').replace(',', '.') })}
            footer={
              <>
                {exam && state.mistakes.length > 0 && <p className="muted nb-foot">Đã ghi nhận {state.mistakes.length} lỗi thao tác.</p>}
                {canSubmit && (
                  <button type="button" className="primary-btn" onClick={finish}>
                    {exam ? 'Nộp bài pha loãng →' : 'Xem kết quả Yêu cầu 1 →'}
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
