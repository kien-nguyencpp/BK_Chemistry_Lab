import { useState } from 'react';
import TempChart from '../Equipment/TempChart';
import { RX_CONST, RX_INFO, computeRxResult, diagnoseRx, getRxRecordRows } from '../../simulation/reactionEngine';
import './ResultPanel.css';

function grade(errPct) {
  if (errPct <= 10) return { label: 'Tốt', cls: 'good' };
  if (errPct <= 25) return { label: 'Chấp nhận được', cls: 'ok' };
  return { label: 'Sai lệch lớn – nên làm lại', cls: 'bad' };
}

const fmt = (v, d = 2) => (typeof v === 'number' ? v.toFixed(d).replace('.', ',') : '—');
const kJ = (cal) => (cal * 4.184) / 1000;

const NOTES = {
  tn2: [
    'Phản ứng trung hoà axit mạnh – bazơ mạnh luôn tỏa nhiệt, ΔH ≈ −13,7 kcal/mol (≈ −57 kJ/mol) vì thực chất là H⁺ + OH⁻ → H₂O.',
    'Dùng buret để lấy chính xác 25,00 ml: phải xả bọt khí ở đầu vuốt và chỉnh về vạch 0 trước khi lấy.',
    'Đổ nhanh NaOH vào HCl và khuấy ngay; ghi nhiệt độ cao nhất (t₃).',
    't₁ và t₂ có thể chênh nhau một chút nên nhiệt độ đầu của hỗn hợp lấy trung bình (t₁ + t₂)/2.',
  ],
  tn3: [
    'CuSO₄ khan hoà tan tỏa nhiệt mạnh (ΔH ≈ −15,9 kcal/mol ≈ −66,5 kJ/mol); dung dịch chuyển xanh lam do tạo ion [Cu(H₂O)₆]²⁺.',
    'Định luật Hess: ΔH(CuSO₄ khan → dd) = ΔH(CuSO₄ khan → CuSO₄·5H₂O) + ΔH(CuSO₄·5H₂O → dd).',
    'CuSO₄ khan hút ẩm nhanh: cân nhanh, đậy nắp lọ ngay, cho vào NLK nhanh rồi khuấy tan hết.',
  ],
  tn4: [
    'NH₄Cl hoà tan thu nhiệt (ΔH ≈ +3,5 kcal/mol ≈ +14,8 kJ/mol) nên nhiệt độ giảm: t₂ < t₁ và ΔH > 0.',
    'Ghi nhiệt độ thấp nhất (cực tiểu) khi chất rắn đã tan hết.',
    'Công thức giống TN3: Q = (m·c + m₀c₀)(t₂ − t₁), ΔH = −Q/n.',
  ],
};

export default function ReactionResultPanel({ labData, onRetry }) {
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState(false);

  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>Hãy hoàn thành mô phỏng trong Phòng thí nghiệm 2D để ghi nhận số liệu, sau đó quay lại đây để tính ΔH.</p>
      </div>
    );
  }

  const { subId, records, m0c0, trueM0c0, mistakes = [], samples = [], events = [], examMode } = labData;
  const info = RX_INFO[subId];
  const rows = getRxRecordRows(subId);
  const res = computeRxResult(subId, records, m0c0);
  const resTrueM0 = computeRxResult(subId, records, trueM0c0);
  const v = (k) => records[k]?.value;

  const parsed = parseFloat(String(input).replace(',', '.'));
  const tol = Math.max(60, Math.abs(res?.dH ?? 0) * 0.03);
  const isCorrect = res && !Number.isNaN(parsed) && Math.abs(parsed - res.dH) <= tol;
  const errPct = res ? (Math.abs(res.dH - info.dH) / Math.abs(info.dH)) * 100 : null;
  const g = errPct !== null ? grade(errPct) : null;
  const barMax = res ? Math.max(Math.abs(info.dH), Math.abs(res.dH), 1) * 1.2 : 1;

  const codes = [...new Set(mistakes.map((m) => m.code))];
  const procedureScore = Math.max(0, 10 - codes.length * 2 - Math.max(0, mistakes.length - codes.length) * 0.5);

  const marks = rows
    .filter((r) => r.unit === '°C' && records[r.key])
    .map((r) => ({ t: records[r.key].at, T: records[r.key].value, label: r.label }));

  const m0c0Effect = res && resTrueM0 ? Math.abs(res.dH - resTrueM0.dH) / Math.abs(info.dH) * 100 : 0;

  const workedSolution =
    res &&
    (subId === 'tn2'
      ? [
          `m_dd = (V₁ + V₂)·d = (${fmt(v('vA'))} + ${fmt(v('vB'))})·1,02 = ${fmt(res.mDd)} g`,
          `Δt = t₃ − (t₁ + t₂)/2 = ${fmt(v('t3'), 1)} − (${fmt(v('t1'), 1)} + ${fmt(v('t2'), 1)})/2 = ${fmt(res.dT)} °C`,
          `Q = (m_dd·c + m₀c₀)·Δt = (${fmt(res.mDd)}·1 + ${fmt(m0c0)})·${fmt(res.dT)} = ${fmt(res.Q, 1)} cal`,
          `n = C·V = 1·${fmt(Math.min(v('vA'), v('vB')))}/1000 = ${fmt(res.n, 5)} mol`,
          `ΔH = −Q/n = ${res.dH.toLocaleString('vi-VN')} cal/mol`,
        ]
      : [
          `m_dd = m_nước + m = 50 + ${fmt(v('m'))} = ${fmt(res.mDd)} g`,
          `Δt = t₂ − t₁ = ${fmt(v('t2'), 1)} − ${fmt(v('t1'), 1)} = ${fmt(res.dT)} °C`,
          `Q = (m_dd·c + m₀c₀)·Δt = (${fmt(res.mDd)}·1 + ${fmt(m0c0)})·${fmt(res.dT)} = ${fmt(res.Q, 1)} cal`,
          `n = m/M = ${fmt(v('m'))}/${fmt(info.M)} = ${fmt(res.n, 5)} mol`,
          `ΔH = −Q/n = ${res.dH.toLocaleString('vi-VN')} cal/mol`,
        ]);

  return (
    <section className="result-grid">
      <div className="detail-card">
        <h3>1. Số liệu đã ghi trong sổ</h3>
        <table className="rp-table">
          <thead>
            <tr>
              <th>Đại lượng</th>
              <th>Giá trị ghi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  <strong>{r.label}</strong> <span className="muted">{r.desc}</span>
                </td>
                <td className="mono">
                  {fmt(v(r.key), r.digits)} {r.unit}
                </td>
              </tr>
            ))}
            <tr>
              <td>
                <strong>m₀c₀</strong> <span className="muted">Nhiệt dung NLK dùng để tính</span>
              </td>
              <td className="mono">{fmt(m0c0)} cal/°C</td>
            </tr>
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 8 }}>
          {subId === 'tn2' ? `C = ${RX_CONST.CONC} M · d = ${RX_CONST.SOLN_DENSITY} g/ml · c = 1 cal/(g·°C)` : `m_nước = 50 g · M(${info.formula}) = ${info.M} g/mol · c ≈ 1 cal/(g·°C)`}
        </p>
        {samples.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <TempChart samples={samples} marks={marks} events={events} width={420} height={190} />
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>2. Tự tính ΔH</h3>
        <p className="mono equation-box">
          {subId === 'tn2' ? 'Q = (m_dd·c + m₀c₀)·[t₃ − (t₁+t₂)/2] ;  ΔH = −Q/n' : 'Q = (m_dd·c + m₀c₀)·(t₂ − t₁) ;  ΔH = −Q/n'}
        </p>
        <div className="rp-input-row">
          <input
            inputMode="decimal"
            placeholder="ΔH (cal/mol)"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setChecked(false);
            }}
            onKeyDown={(e) => e.key === 'Enter' && setChecked(true)}
          />
          <button type="button" className="action-btn action-btn--primary" onClick={() => setChecked(true)}>
            Kiểm tra
          </button>
        </div>
        {checked && res && (
          <div className={`feedback-banner ${isCorrect ? 'feedback-banner--ok' : 'feedback-banner--warn'}`} style={{ marginTop: 10 }}>
            {isCorrect ? 'Chính xác! ' : 'Chưa đúng – xem lời giải với số liệu của bạn: '}
            <ol className="worked">
              {workedSolution.map((l) => (
                <li key={l} className="mono">
                  {l}
                </li>
              ))}
            </ol>
          </div>
        )}

        {checked && res && (
          <div className="truth">
            <h4>So với giá trị tham khảo</h4>
            <div className="bars">
              <div className="bar-row">
                <span>Của bạn</span>
                <div className="bar">
                  <div className={`fill fill--${g.cls}`} style={{ width: `${(Math.abs(res.dH) / barMax) * 100}%` }} />
                </div>
                <span className="mono">{(res.dH / 1000).toFixed(2)}k</span>
              </div>
              <div className="bar-row">
                <span>Lý thuyết</span>
                <div className="bar">
                  <div className="fill fill--truth" style={{ width: `${(Math.abs(info.dH) / barMax) * 100}%` }} />
                </div>
                <span className="mono">{(info.dH / 1000).toFixed(2)}k</span>
              </div>
            </div>
            <div className={`grade grade--${g.cls}`}>
              Sai số {errPct.toFixed(1)}% · {g.label}
            </div>
            <p className="muted" style={{ marginTop: 6 }}>
              ΔH của bạn ≈ {kJ(res.dH).toFixed(1)} kJ/mol (lý thuyết ≈ {kJ(info.dH).toFixed(1)} kJ/mol).
              {m0c0Effect >= 1 && ` Riêng việc dùng m₀c₀ = ${fmt(m0c0)} thay cho giá trị thật ${fmt(trueM0c0, 1)} đã làm lệch ~${m0c0Effect.toFixed(1)}%.`}
            </p>
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>3. Phân tích sai số {examMode && <span className="exam-pill">Thi thử · Điểm quy trình {procedureScore}/10</span>}</h3>
        {codes.length === 0 ? (
          <div className="feedback-banner feedback-banner--ok">
            Quy trình chuẩn, không có lỗi thao tác. Sai lệch nhỏ còn lại đến từ việc NLK không cách nhiệt tuyệt đối và từ giá trị m₀c₀ đo ở TN1.
          </div>
        ) : (
          <ul className="diag">
            {codes.map((c) => (
              <li key={c}>
                <strong>{mistakes.filter((m) => m.code === c).length}×</strong> {diagnoseRx(c) ?? c}
                <div className="muted">{mistakes.find((m) => m.code === c)?.msg}</div>
              </li>
            ))}
          </ul>
        )}
        {!examMode && (
          <p className="muted" style={{ marginTop: 8 }}>
            Ở chế độ Luyện tập, hệ thống chặn thao tác sai. Thử chế độ <strong>Thi thử</strong> để thấy mỗi lỗi làm lệch kết quả ra sao.
          </p>
        )}
        {onRetry && (
          <button type="button" className="action-btn" style={{ marginTop: 10 }} onClick={onRetry}>
            ↺ Làm lại thí nghiệm
          </button>
        )}
      </div>

      <div className="detail-card">
        <h3>4. Ý nghĩa & lưu ý khi thi</h3>
        <p className="mono equation-box" style={{ marginBottom: 8 }}>
          {info.equation}
        </p>
        <ul>
          {NOTES[subId].map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
