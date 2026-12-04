/**
 * Khối "Tự tính" dùng chung cho mọi bài.
 *  - Luyện tập: hiện sẵn từng bước giải đã thay số; sinh viên chỉ bấm máy và điền kết quả từng bước.
 *  - Thi thử:  chỉ có công thức tổng quát + ô nhập kết quả cuối; lời giải hiện sau khi kiểm tra.
 *
 * steps: [{ tex, ans, unit?, digits?, tol?, note? }] – `tex` là vế trái đã thay số (không gồm "= kết quả").
 * Bước có `main: true` (mặc định: bước cuối) là kết quả chính – ở chế độ thi chỉ hỏi bước này.
 */
import { useState } from 'react';
import { RichText, Tex } from '../Math/Tex';

const parse = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
const fmtV = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
const texNum = (v, d) => fmtV(v, d).replace(',', '{,}');
const unitTex = (u) => (u ? `\\ \\text{${u.replace('%', '\\%')}}` : '');
const tolOf = (s) => s.tol ?? Math.max(Math.abs(s.ans) * 0.01, 0.5 * 10 ** -(s.digits ?? 2));

function StepRow({ i, step, value, state, onInput, onCheck, onReveal }) {
  const done = state === 'ok' || state === 'shown';
  return (
    <li className={`cb-step cb-step--${state ?? 'todo'}`}>
      <span className="cb-n">{state === 'ok' ? '✓' : i + 1}</span>
      <div className="cb-body">
        {step.note && <RichText as="div" className="cb-note" text={step.note} />}
        <div className="cb-line">
          <Tex>{`${step.tex} =`}</Tex>
          {done ? (
            <strong className="cb-ans">
              <Tex>{`${texNum(step.ans, step.digits)}${unitTex(step.unit)}`}</Tex>
            </strong>
          ) : (
            <form
              className="cb-input"
              onSubmit={(e) => {
                e.preventDefault();
                onCheck();
              }}
            >
              <input inputMode="decimal" value={value} placeholder="?" onChange={(e) => onInput(e.target.value)} aria-label={`Kết quả bước ${i + 1}`} />
              {step.unit && <span className="cb-unit">{step.unit}</span>}
              <button type="submit" disabled={!String(value).trim()}>
                Kiểm tra
              </button>
            </form>
          )}
        </div>
        {state === 'bad' && (
          <div className="cb-bad">
            Chưa đúng – bấm máy lại.{' '}
            <button type="button" className="link-btn" onClick={onReveal}>
              Xem đáp án
            </button>
          </div>
        )}
        {state === 'shown' && <div className="cb-shown">Đã xem đáp án – thử tự tính lại để nhớ cách làm.</div>}
      </div>
    </li>
  );
}

export default function CalcBlock({ exam, formulas = [], steps, finalLabel, finalUnit, onChecked, intro }) {
  const [inputs, setInputs] = useState({});
  const [states, setStates] = useState({});
  const [finalIn, setFinalIn] = useState('');
  const [finalState, setFinalState] = useState(null);
  const mainIdx = steps.findIndex((s) => s.main);
  const last = mainIdx >= 0 ? mainIdx : steps.length - 1;
  const fin = steps[last];

  const check = (i) => {
    const s = steps[i];
    const ok = Math.abs(parse(inputs[i] ?? '') - s.ans) <= tolOf(s);
    setStates((p) => ({ ...p, [i]: ok ? 'ok' : 'bad' }));
    if (i === last) onChecked?.(ok);
  };
  const reveal = (i) => {
    setStates((p) => ({ ...p, [i]: 'shown' }));
    if (i === last) onChecked?.(false);
  };

  const formulaBox = formulas.length > 0 && (
    <div className="equation-box tex-box">
      {formulas.map((f) => (
        <Tex key={f} block>
          {f}
        </Tex>
      ))}
    </div>
  );

  if (exam) {
    const ok = Math.abs(parse(finalIn) - fin.ans) <= tolOf(fin);
    return (
      <div className="cb">
        {formulaBox}
        {intro && <RichText as="p" className="muted" text={intro} />}
        <form
          className="rp-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            setFinalState(ok ? 'ok' : 'bad');
            onChecked?.(ok);
          }}
        >
          <input
            inputMode="decimal"
            placeholder={`${finalLabel} (${finalUnit})`}
            value={finalIn}
            onChange={(e) => {
              setFinalIn(e.target.value);
              setFinalState(null);
            }}
          />
          <button type="submit" className="action-btn action-btn--primary" disabled={!finalIn.trim()}>
            Kiểm tra
          </button>
        </form>
        {finalState && (
          <div className={`feedback-banner ${finalState === 'ok' ? 'feedback-banner--ok' : 'feedback-banner--warn'}`} style={{ marginTop: 10 }}>
            {finalState === 'ok' ? 'Chính xác! Lời giải:' : 'Chưa đúng – lời giải với số liệu của bạn:'}
            <ol className="worked">
              {steps.map((s, i) => (
                <li key={i}>
                  <Tex>{`${s.tex} = ${texNum(s.ans, s.digits)}${unitTex(s.unit)}`}</Tex>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  const nOk = steps.filter((_, i) => states[i] === 'ok').length;
  return (
    <div className="cb">
      {formulaBox}
      <p className="cb-hint">
        Các bước đã được thay số từ dữ liệu bạn ghi. Bấm máy rồi điền kết quả từng bước <span className="muted">({nOk}/{steps.length} đúng)</span>.
      </p>
      {intro && <RichText as="p" className="muted" text={intro} />}
      <ol className="cb-steps">
        {steps.map((s, i) => (
          <StepRow
            key={i}
            i={i}
            step={s}
            value={inputs[i] ?? ''}
            state={states[i]}
            onInput={(v) => {
              setInputs((p) => ({ ...p, [i]: v }));
              if (states[i] === 'bad') setStates((p) => ({ ...p, [i]: undefined }));
            }}
            onCheck={() => check(i)}
            onReveal={() => reveal(i)}
          />
        ))}
      </ol>
    </div>
  );
}
