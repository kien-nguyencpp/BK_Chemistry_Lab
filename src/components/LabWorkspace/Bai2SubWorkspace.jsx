import { useState } from 'react';
import Bai2SubBenchSvg from '../Equipment/Bai2SubBenchSvg';
import { applySubAction, createInitialSubState } from '../../simulation/bai2SubEngines';
import './Exp1Workspace.css';

export default function Bai2SubWorkspace({ subId, m0c0FromTn1, onCompleteLab }) {
  const [state, setState] = useState(() => createInitialSubState(subId, m0c0FromTn1));
  const [examMode, setExamMode] = useState(false);
  const [feedback, setFeedback] = useState({
    ok: true,
    text:
      subId === 'tn2'
        ? 'Hãy rót dư NaOH 1M vào buret, sau đó xả bọt khí về vạch 25 ml.'
        : 'Hãy cắm nhiệt kế vào Becher 2 (NLK) để đo nhiệt độ nước ban đầu t₁.',
  });

  const dispatch = (action) => {
    const { nextState, valid, message } = applySubAction(state, action);
    setState(nextState);
    setFeedback({ ok: valid, text: message });
  };

  const handleStir = () => {
    const { nextState, valid, message } = applySubAction(state, { type: 'STIR' });
    setState(nextState);
    setFeedback({ ok: valid, text: message });
    if (valid) {
      setTimeout(() => {
        setState((prev) => ({ ...prev, isStirring: false }));
      }, 2000);
    }
  };

  const handleReset = () => {
    setState(createInitialSubState(subId, m0c0FromTn1));
    setFeedback({
      ok: true,
      text:
        subId === 'tn2'
          ? 'Đã đặt lại. Hãy rót dư NaOH 1M vào buret để bắt đầu.'
          : 'Đã đặt lại. Hãy cắm nhiệt kế vào Becher 2 (NLK) để đo t₁.',
    });
  };

  const isDone = subId === 'tn2' ? state.t3 !== null : state.t2 !== null;

  const checklist =
    subId === 'tn2'
      ? [
          { id: 1, label: 'Rót dư NaOH 1M vào buret, ấn xả bọt khí về vạch 25 ml', done: state.becher1VolumeMl > 0 || (state.buretteChemical === 'NaOH 1M' && state.buretteBubbleCleared) },
          { id: 2, label: 'Xả 25 ml NaOH 1M vào Becher 1, cắm nhiệt kế và ghi t₁', done: state.t1 !== null },
          { id: 3, label: 'Rót dư HCl 1M vào buret, xả bọt khí về 25 ml và xả vào Becher 2 (NLK)', done: state.becher2VolumeMl >= 25 },
          { id: 4, label: 'Cắm nhiệt kế vào Becher 2 (NLK) và ghi nhận t₂', done: state.t2 !== null },
          { id: 5, label: 'Kéo Becher 1 đổ nhanh NaOH vào HCl trong Becher 2', done: state.mixed },
          { id: 6, label: 'Kéo đũa khuấy vào khuấy đều và ghi nhiệt độ cực đại t₃', done: state.t3 !== null },
        ]
      : [
          { id: 1, label: 'Cắm nhiệt kế vào Becher 2 (NLK) chứa 50 ml nước và ghi t₁', done: state.t1 !== null },
          {
            id: 2,
            label: subId === 'tn3' ? 'Kéo 4g CuSO₄ khan thả vào Becher 2' : 'Kéo 4g NH₄Cl tinh thể thả vào Becher 2',
            done: state.solidAdded,
          },
          { id: 3, label: 'Kéo đũa khuấy vào khuấy tan hoàn toàn', done: state.hasStirred },
          {
            id: 4,
            label: subId === 'tn3' ? 'Ghi nhận nhiệt độ cực đại t₂' : 'Ghi nhận nhiệt độ cực tiểu t₂',
            done: state.t2 !== null,
          },
        ];

  const firstPendingIdx = checklist.findIndex((i) => !i.done);

  return (
    <div className="exp1-layout">
      <section className="exp1-panel exp1-center">
        {subId === 'tn4' && (
          <div style={{ fontSize: '0.82rem', background: '#fffbeb', color: '#92400e', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fde68a' }}>
            <strong>Lưu ý TODO:</strong> Tài liệu gốc chưa cung cấp đầy đủ thể tích nước và nhiệt độ ban đầu của TN4, mô phỏng đang dùng giá trị DEMO (50 ml nước, 26,5°C).
          </div>
        )}

        <div className={`feedback-banner ${feedback.ok ? 'feedback-banner--ok' : 'feedback-banner--warn'}`}>
          {feedback.text}
        </div>

        <Bai2SubBenchSvg
          state={state}
          onPourNaohToHcl={() => dispatch({ type: 'POUR_NAOH_TO_HCL' })}
          onAddSolid={() => dispatch({ type: 'ADD_SOLID' })}
          onMoveThermometer={(target) => dispatch({ type: 'MOVE_THERMOMETER', target })}
          onStir={handleStir}
        />

        <div className="center-actions">
          {subId === 'tn2' && (
            <>
              <button type="button" className="action-btn" onClick={() => dispatch({ type: 'FILL_BURETTE' })}>
                Rót dư vào Buret
              </button>
              <button type="button" className="action-btn" onClick={() => dispatch({ type: 'BLEED_BURETTE' })}>
                Xả bọt khí về 25 ml
              </button>
              <button type="button" className="action-btn" onClick={() => dispatch({ type: 'DISPENSE_BURETTE' })}>
                Xả 25 ml vào Becher
              </button>
            </>
          )}

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => dispatch({ type: 'RECORD_T1' })}
            disabled={state.t1 !== null}
          >
            Ghi nhận t₁
          </button>

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => dispatch({ type: 'RECORD_T2' })}
            disabled={state.t2 !== null}
          >
            Ghi nhận t₂
          </button>

          {subId === 'tn2' && (
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={() => dispatch({ type: 'RECORD_T3' })}
              disabled={state.t3 !== null}
            >
              Ghi nhận t₃
            </button>
          )}

          {isDone && (
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={() =>
                onCompleteLab?.({
                  subId,
                  t1: state.t1,
                  t2: state.t2,
                  t3: state.t3 ?? null,
                  m0c0: state.m0c0,
                  mistakes: state.mistakes,
                  examMode,
                })
              }
            >
              Chuyển sang Tính toán →
            </button>
          )}
        </div>
      </section>

      <aside className="exp1-panel exp1-right">
        <div className="exam-toggle">
          <span>Chế độ Thi (Ẩn hướng dẫn)</span>
          <input
            type="checkbox"
            checked={examMode}
            onChange={(e) => setExamMode(e.target.checked)}
            aria-label="Bật/tắt Chế độ Thi"
          />
        </div>

        {!examMode ? (
          <div>
            <h3>Quy trình thực hiện</h3>
            <ul className="checklist">
              {checklist.map((item, idx) => (
                <li
                  key={item.id}
                  className={`checklist-item ${
                    item.done ? 'checklist-item--done' : idx === firstPendingIdx ? 'checklist-item--active' : ''
                  }`}
                >
                  <span>{item.done ? '☑' : '☐'}</span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
            <h3>Đang bật Chế độ Thi</h3>
            <p>Số lỗi thao tác: {state.mistakes.length}</p>
          </div>
        )}

        <div>
          <h3>Bảng số liệu trực tiếp</h3>
          <table className="measurements-table">
            <thead>
              <tr>
                <th>Ký hiệu</th>
                <th>Giá trị</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>t₁</td>
                <td>{state.t1 !== null ? `${state.t1} °C` : '—'}</td>
              </tr>
              <tr>
                <td>t₂</td>
                <td>{state.t2 !== null ? `${state.t2} °C` : '—'}</td>
              </tr>
              {subId === 'tn2' && (
                <tr>
                  <td>t₃</td>
                  <td>{state.t3 !== null ? `${state.t3} °C` : '—'}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </aside>

      <section className="exp1-panel exp1-bottom">
        <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
          Sử dụng m₀c₀ = {state.m0c0} cal/°C
        </div>
        <button type="button" className="action-btn" onClick={handleReset}>
          Làm lại
        </button>
      </section>
    </div>
  );
}
