/**
 * Bộ khung giao diện dùng chung cho mọi phòng thí nghiệm:
 *   [ Thanh công cụ                                              ]
 *   [ Quy trình ] [ Thông báo / Bàn thí nghiệm / Đồ thị ] [ Đo đọc ]
 */
import { useState } from 'react';
import ThermometerLens from '../Equipment/ThermometerLens';
import TempChart from '../Equipment/TempChart';
import './LabKit.css';

const SPEEDS = [1, 5, 20];

const fmtClock = (s) => {
  const v = Math.max(0, Math.floor(s));
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

export function LabLayout({ toolbar, procedure, stage, side }) {
  return (
    <div className="lab">
      {toolbar}
      <div className="lab-grid">
        <aside className="lab-proc">{procedure}</aside>
        <section className="lab-stage">{stage}</section>
        <aside className="lab-side">{side}</aside>
      </div>
    </div>
  );
}

export function LabToolbar({ title, mode, onMode, stepIndex, stepCount, speed, onSpeed, onReset, speeds = SPEEDS, speedLocked = false }) {
  const exam = mode === 'exam';
  const pct = Math.round((Math.min(stepIndex, stepCount) / stepCount) * 100);
  return (
    <div className="lab-toolbar">
      <div className="tb-cell tb-cell--mode">
      <div className="seg" role="radiogroup" aria-label="Chế độ">
        <button type="button" role="radio" aria-checked={!exam} className={!exam ? 'on' : ''} onClick={() => onMode('practice')}>
          Luyện tập
        </button>
        <button type="button" role="radio" aria-checked={exam} className={exam ? 'on exam' : ''} onClick={() => onMode('exam')}>
          Thi thử
        </button>
      </div>
      </div>
      <div className="tb-cell tb-progress">
        <div className="tb-title">
          <strong>{title}</strong>
          <span>
            Đã xong {Math.min(stepIndex, stepCount)}/{stepCount} bước
          </span>
        </div>
        <div className="tb-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="tb-cell tb-cell--ctl">
      {speeds.length > 0 && (
        <div className="tb-speed" role="group" aria-label="Tốc độ thời gian">
          <span>Tốc độ</span>
          {speeds.map((v) => (
            <button key={v} type="button" className={speed === v ? 'on' : ''} disabled={speedLocked} onClick={() => onSpeed(v)}>
              {v}×
            </button>
          ))}
        </div>
      )}
      <button type="button" className="ghost-btn" onClick={onReset}>
        ↺ Làm lại
      </button>
      </div>
    </div>
  );
}

/**
 * Danh sách quy trình theo giai đoạn. Giai đoạn đang làm mở rộng thành các bước con.
 * Các giai đoạn cùng một "Lần" được gom thành một phần. Mỗi bước / giai đoạn / lần đã
 * đi qua đều có nút làm lại (quay về điểm mốc). Chế độ thi: ẩn các giai đoạn chưa làm.
 */
export function ProcedurePanel({ phases, steps, stepIndex, exam, footer, onRewind, canRewind, redoCount = 0 }) {
  const doneAll = stepIndex >= steps.length - 1;
  const curPhase = doneAll ? phases.length : steps[stepIndex].phase;
  const [ask, setAsk] = useState(null); // { id, step } – chờ bấm lần hai để xác nhận

  const firstStep = (p) => steps.findIndex((s) => s.phase === p);

  /** `lossy`: quay lại phần đã hoàn thành -> phải bấm xác nhận. */
  const redoBtn = (id, target, lossy, label, title) => {
    if (!onRewind || target < 0 || target > stepIndex) return null;
    const asking = ask?.id === id && ask.step === stepIndex;
    return (
      <button
        type="button"
        className={`redo-btn ${asking ? 'redo-btn--ask' : ''}`}
        title={title}
        aria-label={title}
        onClick={() => {
          if (lossy && !asking) {
            setAsk({ id, step: stepIndex });
            return;
          }
          setAsk(null);
          onRewind(target);
        }}
        onBlur={() => setAsk(null)}
      >
        {asking ? 'Xác nhận xoá?' : `↺${label ? ` ${label}` : ''}`}
      </button>
    );
  };

  // gom các giai đoạn có tiền tố "Lần N:" thành một phần
  const groups = [];
  phases.forEach((title, p) => {
    const m = /^(Lần \d+)\s*[:·–-]\s*(.+)$/.exec(title);
    const name = m && phases.filter((t) => t.startsWith(`${m[1]}:`)).length > 1 ? m[1] : null;
    const short = name ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : title;
    const last = groups[groups.length - 1];
    if (name && last?.name === name) last.items.push({ p, title: short });
    else groups.push({ name, items: [{ p, title: short }] });
  });

  const renderPhase = ({ p, title }) => {
    const state = p < curPhase ? 'done' : p === curPhase ? 'active' : 'todo';
    const hidden = exam && state === 'todo';
    const sub = steps.map((s, i) => ({ ...s, i })).filter((s) => s.phase === p);
    return (
      <li key={p} className={`ph ph--${state}`}>
        <div className="ph-head">
          <span className="ph-dot">{state === 'done' ? '✓' : p + 1}</span>
          <span className="ph-title">{hidden ? 'Bước tiếp theo…' : title}</span>
          {state !== 'todo' && redoBtn(`p${p}`, firstStep(p), state === 'done', '', `Làm lại phần "${title}"`)}
        </div>
        {state === 'active' && !exam && (
          <ul className="ph-steps">
            {sub.map((s) => (
              <li key={s.key} className={s.i < stepIndex ? 'done' : s.i === stepIndex ? 'cur' : ''}>
                <span className="ph-check">{s.i < stepIndex ? '✓' : ''}</span>
                <div>
                  <div className="ph-short">{s.short}</div>
                  {s.i === stepIndex && <div className="ph-text">{s.text}</div>}
                  {s.i === stepIndex && canRewind?.(s.i) && redoBtn(`s${s.i}`, s.i, false, 'Làm lại bước này', 'Đưa dụng cụ về như lúc bắt đầu bước này')}
                </div>
                {s.i < stepIndex && canRewind?.(s.i) && redoBtn(`s${s.i}`, s.i, false, '', `Làm lại từ bước "${s.short}"`)}
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="card proc">
      <div className="card-h">
        <h3>Quy trình</h3>
        {exam && <span className="chip chip--exam">Thi thử</span>}
      </div>
      {groups.map((g, gi) => {
        const from = g.items[0].p;
        const to = g.items[g.items.length - 1].p;
        const gState = to < curPhase ? 'done' : from <= curPhase ? 'active' : 'todo';
        return (
          <section key={gi} className={g.name ? `proc-part proc-part--${gState}` : 'proc-plain'}>
            {g.name && (
              <div className="part-head">
                <span>{g.name}</span>
                {gState !== 'todo' && redoBtn(`g${gi}`, firstStep(from), true, `Làm lại ${g.name.toLowerCase()}`, `Làm lại toàn bộ ${g.name.toLowerCase()}`)}
              </div>
            )}
            <ol className="proc-list">{g.items.map(renderPhase)}</ol>
          </section>
        );
      })}
      {redoCount > 0 && <p className="proc-note">Đã làm lại {redoCount} lần.</p>}
      {exam && <p className="proc-note">Chế độ thi: tự thực hiện theo trình tự đã học. Mọi sai sót được ghi nhận và chấm ở phần Kết quả.</p>}
      {footer}
    </div>
  );
}

export function Banner({ feedback }) {
  return (
    <div className={`banner banner--${feedback.ok ? 'ok' : 'warn'}`} role="status" aria-live="polite">
      <span className="banner-ico">{feedback.ok ? 'i' : '!'}</span>
      <span>{feedback.text}</span>
    </div>
  );
}

export function StopwatchHud({ on, elapsed, target, label = 'Đồng hồ', skip, children }) {
  const done = target ? elapsed >= target : false;
  const frac = target ? Math.min(1, elapsed / target) : on ? (elapsed % 60) / 60 : 0;
  return (
    <div className="hud">
      <div className={`stopwatch ${on ? (done ? 'ok' : 'run') : ''}`}>
        <svg viewBox="0 0 36 36" className="ring" aria-hidden="true">
          <circle cx="18" cy="18" r="15" className="ring-bg" />
          <circle cx="18" cy="18" r="15" className="ring-fg" strokeDasharray={`${frac * 94.2} 94.2`} />
        </svg>
        <div>
          <div className="sw-label">{label}</div>
          <div className="sw-time mono">{on ? fmtClock(elapsed) : '--:--'}</div>
        </div>
      </div>
      {skip && (
        <button type="button" className="skip" onClick={skip.onClick}>
          ⏩ {skip.label}
        </button>
      )}
      {children}
    </div>
  );
}

export function ThermoCard({ tempC, settled, where, exam, showValue, onShowValue, extra }) {
  return (
    <div className="card">
      <div className="card-h">
        <h3>Nhiệt kế</h3>
        <span className={`chip ${settled ? 'chip--ok' : 'chip--warn'}`}>{settled ? 'Ổn định' : 'Đang thay đổi…'}</span>
      </div>
      <div className="lens-wrap">
        <ThermometerLens tempC={tempC} size={168} />
      </div>
      <div className="kv">
        <span>Vị trí</span>
        <strong>{where}</strong>
      </div>
      <div className="kv">
        <span>Vạch chia</span>
        <strong>0,2°C · đọc đến 0,1°C</strong>
      </div>
      {!exam && (
        <label className="hint-toggle">
          <input type="checkbox" checked={showValue} onChange={(e) => onShowValue(e.target.checked)} />
          Hiện số đọc (gợi ý)
          {showValue && <b className="mono">{tempC.toFixed(2)} °C</b>}
        </label>
      )}
      {extra}
    </div>
  );
}

/**
 * Sổ thí nghiệm. rows: [{key,label,desc,unit}], records: {key: {value}}.
 */
export function Notebook({ rows, records, activeKey, inputs, onInput, onSubmit, footer, digits = {} }) {
  return (
    <div className="card">
      <div className="card-h">
        <h3>Sổ thí nghiệm</h3>
      </div>
      <div className="notebook">
        {rows.map((r) => {
          const rec = records[r.key];
          const active = activeKey === r.key && !rec;
          return (
            <form
              key={r.key}
              className={`nb-row ${rec ? 'nb-row--done' : active ? 'nb-row--active' : ''}`}
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit(r.key);
              }}
            >
              <div className="nb-sym">{r.label}</div>
              <div className="nb-body">
                <div className="nb-desc">{r.desc}</div>
                {rec ? (
                  <div className="nb-val mono">
                    {rec.value.toFixed(digits[r.key] ?? 1)} {r.unit}
                  </div>
                ) : (
                  <div className="nb-input">
                    <input
                      inputMode="decimal"
                      placeholder={active ? 'Nhập số đọc' : '—'}
                      disabled={!active}
                      value={inputs[r.key] ?? ''}
                      onChange={(e) => onInput(r.key, e.target.value)}
                      aria-label={`Giá trị ${r.label}`}
                    />
                    <span className="nb-unit">{r.unit}</span>
                    <button type="submit" disabled={!active || !(inputs[r.key] ?? '').trim()}>
                      Ghi
                    </button>
                  </div>
                )}
              </div>
            </form>
          );
        })}
      </div>
      {footer}
    </div>
  );
}

export function ChartCard({ samples, marks, events, now, legend }) {
  return (
    <div className="chart-card">
      <div className="chart-h">
        <h3>Nhiệt độ – thời gian</h3>
        <div className="legend">
          {legend.map((l) => (
            <span key={l.label}>
              <i style={{ background: l.color }} /> {l.label}
            </span>
          ))}
        </div>
      </div>
      <TempChart samples={samples} marks={marks} events={events} now={now} width={760} height={170} />
    </div>
  );
}
