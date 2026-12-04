import { useEffect, useState } from 'react';
import Exp1BenchSvg from '../Equipment/Exp1BenchSvg';
import {
  EXP1_PHASES,
  applyExp1Action,
  createInitialExp1State,
  stepTemperature,
} from '../../simulation/calorimetryEngine';
import './Exp1Workspace.css';

export default function Exp1Workspace({ onCompleteLab }) {
  const [state, setState] = useState(() => createInitialExp1State());
  const [examMode, setExamMode] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(10);
  const [feedback, setFeedback] = useState({
    ok: true,
    text: 'Bàn thí nghiệm đã sẵn sàng. Kéo bình nước thường vào Becher 1 để bắt đầu.',
  });

  const dispatch = (action) => {
    const { nextState, valid, message } = applyExp1Action(state, action);
    setState(nextState);
    setFeedback({ ok: valid, text: message });
  };

  useEffect(() => {
    if (!state.timerRunning) return;
    const intervalMs = 200;
    const id = setInterval(() => {
      setState((prev) => {
        if (!prev.timerRunning) return prev;
        const dt = (intervalMs / 1000) * speedMultiplier;
        const nextSeconds = Math.min(
          prev.timerTargetSeconds,
          Number((prev.timerSeconds + dt).toFixed(1))
        );
        const nextCalTemp = stepTemperature(
          prev.calorimeterTempC,
          prev.calorimeterTargetTempC,
          dt,
          prev.isStirring
        );
        return {
          ...prev,
          timerSeconds: nextSeconds,
          calorimeterTempC: nextCalTemp,
          timerRunning: nextSeconds < prev.timerTargetSeconds,
        };
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [state.timerRunning, speedMultiplier]);

  const handleFastForwardWait = () => {
    setState((prev) => ({
      ...prev,
      timerSeconds: prev.timerTargetSeconds,
      calorimeterTempC: prev.calorimeterTargetTempC,
      timerRunning: false,
    }));
    setFeedback({ ok: true, text: 'Đã tua nhanh 2 phút chờ cân bằng nhiệt.' });
  };

  const handleReset = () => {
    setState(createInitialExp1State());
    setFeedback({
      ok: true,
      text: 'Đã đặt lại bàn thí nghiệm. Kéo bình nước thường vào Becher 1 để bắt đầu.',
    });
  };

  const handleStirCalorimeter = () => {
    const { nextState, valid, message } = applyExp1Action(state, {
      type: 'TOGGLE_STIR',
      force: true,
    });
    setState(nextState);
    setFeedback({ ok: valid, text: message });
    if (valid) {
      setTimeout(() => {
        setState((prev) => ({ ...prev, isStirring: false }));
      }, 2000);
    }
  };

  const handleFinishExperiment = () => {
    if (onCompleteLab) {
      onCompleteLab({
        t1: state.t1,
        t2: state.t2,
        t3: state.t3,
        mistakes: state.mistakes,
        actionHistory: state.actionHistory,
        examMode,
      });
    }
  };

  const showTimer =
    state.timerRunning ||
    state.phase === EXP1_PHASES.WAIT_2MIN_T2 ||
    state.phase === EXP1_PHASES.STIR_AND_WAIT_T3;

  const checklist = [
    {
      id: 1,
      label: 'Kéo bình nước thường (50 ml) rót vào Becher 1',
      done: state.outerBeakerVolumeMl > 0 || state.t1 !== null,
    },
    {
      id: 2,
      label: 'Cắm nhiệt kế vào Becher 1 và ghi nhận t₁',
      done: state.t1 !== null,
    },
    {
      id: 3,
      label: 'Kéo bình nước nóng (~60°C) rót vào Becher 2 (NLK)',
      done: state.calorimeterVolumeMl >= 50,
    },
    {
      id: 4,
      label: 'Chờ ~2 phút, cắm nhiệt kế vào Becher 2 (NLK) và ghi t₂',
      done: state.t2 !== null,
    },
    {
      id: 5,
      label: 'Kéo Becher 1 đổ thẳng 50 ml nước lạnh vào Becher 2 (NLK)',
      done: state.calorimeterVolumeMl >= 100,
    },
    {
      id: 6,
      label: 'Kéo đũa khuấy vào nhiệt lượng kế để khuấy đều',
      done: state.hasStirred && state.phase === EXP1_PHASES.STIR_AND_WAIT_T3 || state.t3 !== null,
    },
    {
      id: 7,
      label: 'Chờ ~2 phút và ghi nhận nhiệt độ cân bằng t₃',
      done: state.t3 !== null,
    },
  ];

  const firstPendingIdx = checklist.findIndex((item) => !item.done);

  return (
    <div className="exp1-layout">
      {/* Giữa: Bàn thí nghiệm 2D trải dài */}
      <section className="exp1-panel exp1-center">
        <div
          className={`feedback-banner ${
            feedback.ok ? 'feedback-banner--ok' : 'feedback-banner--warn'
          }`}
        >
          {feedback.text}
        </div>

        <Exp1BenchSvg
          state={state}
          onPourRoomWater={() => dispatch({ type: 'ADD_ROOM_TEMP_WATER' })}
          onPourHotWater={() => dispatch({ type: 'ADD_HOT_WATER_TO_CALORIMETER' })}
          onPourColdWater={() => dispatch({ type: 'POUR_COLD_WATER_TO_CALORIMETER' })}
          onMoveThermometer={(target) => dispatch({ type: 'MOVE_THERMOMETER', target })}
          onStirCalorimeter={handleStirCalorimeter}
        />

        <div className="center-actions">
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

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => dispatch({ type: 'RECORD_T3' })}
            disabled={state.t3 !== null}
          >
            Ghi nhận t₃
          </button>

          {state.phase === EXP1_PHASES.CALCULATION && (
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={handleFinishExperiment}
            >
              Chuyển sang Tính toán →
            </button>
          )}
        </div>
      </section>

      {/* Cột phải: Checklist quy trình & Bảng số liệu */}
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
              {checklist.map((item, idx) => {
                const isActive = idx === firstPendingIdx;
                return (
                  <li
                    key={item.id}
                    className={`checklist-item ${
                      item.done
                        ? 'checklist-item--done'
                        : isActive
                        ? 'checklist-item--active'
                        : ''
                    }`}
                  >
                    <span>{item.done ? '☑' : '☐'}</span>
                    <span>{item.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
            <h3>Đang bật Chế độ Thi</h3>
            <p>
              Hướng dẫn từng bước đã được ẩn. Hãy tự thực hiện đúng trình tự. Số lỗi
              thao tác: {state.mistakes.length}
            </p>
          </div>
        )}

        <div>
          <h3>Bảng số liệu trực tiếp</h3>
          <table className="measurements-table">
            <thead>
              <tr>
                <th>Ký hiệu</th>
                <th>Mô tả</th>
                <th>Giá trị</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>t₁</td>
                <td>Nước nhiệt độ phòng</td>
                <td>{state.t1 !== null ? `${state.t1} °C` : '—'}</td>
              </tr>
              <tr>
                <td>t₂</td>
                <td>Nước nóng (~2 phút)</td>
                <td>{state.t2 !== null ? `${state.t2} °C` : '—'}</td>
              </tr>
              <tr>
                <td>t₃</td>
                <td>Cân bằng (~2 phút)</td>
                <td>{state.t3 !== null ? `${state.t3} °C` : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </aside>

      {/* Dưới: Đồng hồ (chỉ hiện khi cần) & Làm lại */}
      <section className="exp1-panel exp1-bottom">
        {showTimer ? (
          <div className="timer-box">
            <div className="timer-display">
              Đồng hồ: {Math.floor(state.timerSeconds)}s / {state.timerTargetSeconds}s
            </div>
            <div className="timer-controls">
              <button
                type="button"
                className="action-btn"
                onClick={() =>
                  setState((prev) => ({ ...prev, timerRunning: !prev.timerRunning }))
                }
              >
                {state.timerRunning ? 'Tạm dừng' : 'Tiếp tục'}
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() =>
                  setState((prev) => ({ ...prev, timerSeconds: 0, timerRunning: false }))
                }
              >
                Đặt lại giờ
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => setSpeedMultiplier(1)}
                disabled={speedMultiplier === 1}
              >
                1x
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => setSpeedMultiplier(10)}
                disabled={speedMultiplier === 10}
              >
                10x
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={handleFastForwardWait}
                disabled={!state.timerRunning}
              >
                Tua nhanh 2 phút
              </button>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
            Đồng hồ bấm giờ sẽ tự động xuất hiện khi vào bước chờ 2 phút.
          </div>
        )}

        <div>
          <button type="button" className="action-btn" onClick={handleReset}>
            Làm lại
          </button>
        </div>
      </section>
    </div>
  );
}
