import { useState } from 'react';
import TempChart from '../Equipment/TempChart';
import {
  EXP1_CONSTANTS,
  calculateM0C0FromMeasurements,
  diagnoseMistakeCode,
} from '../../simulation/calorimetryEngine';
import CalcBlock from './CalcBlock';
import './ResultPanel.css';

const dec = (v) => String(v).replace('.', '{,}');

function grade(errPct) {
  if (errPct <= 10) return { label: 'Tốt', cls: 'good' };
  if (errPct <= 25) return { label: 'Chấp nhận được', cls: 'ok' };
  return { label: 'Sai lệch lớn – nên làm lại', cls: 'bad' };
}

export default function Exp1ResultPanel({ labData, onRetry }) {
  const [checked, setChecked] = useState(false);

  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>Hãy hoàn thành mô phỏng trong Phòng thí nghiệm 2D để ghi nhận t₁, t₂, t₃, sau đó quay lại đây để tính m₀c₀.</p>
      </div>
    );
  }

  const { t1, t2, t3, records = {}, trueM0c0, params, mistakes = [], samples = [], events = [], examMode } = labData;
  const ref = calculateM0C0FromMeasurements(t1, t2, t3);

  const hasTruth = typeof trueM0c0 === 'number' && ref !== null;
  const errPct = hasTruth ? (Math.abs(ref - trueM0c0) / trueM0c0) * 100 : null;
  const g = errPct !== null ? grade(errPct) : null;

  const codes = [...new Set(mistakes.map((m) => m.code))];
  const procedureScore = Math.max(0, 10 - codes.length * 2 - Math.max(0, mistakes.length - codes.length) * 0.5);

  const marks = ['t1', 't2', 't3']
    .filter((k) => records[k])
    .map((k) => ({ t: records[k].at, T: records[k].value, label: { t1: 't₁', t2: 't₂', t3: 't₃' }[k] }));

  const barMax = hasTruth ? Math.max(trueM0c0, Math.abs(ref), 1) * 1.25 : 1;

  return (
    <section className="result-grid">
      <div className="detail-card">
        <h3>1. Số liệu đã ghi trong sổ</h3>
        <table className="rp-table">
          <thead>
            <tr>
              <th>Đại lượng</th>
              <th>Giá trị ghi</th>
              <th>Thời điểm</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['t₁', 't1', 'Nước thường'],
              ['t₂', 't2', 'Nước nóng sau chờ'],
              ['t₃', 't3', 'Cân bằng sau khi trộn'],
            ].map(([sym, k, desc]) => (
              <tr key={k}>
                <td>
                  <strong>{sym}</strong> <span className="muted">{desc}</span>
                </td>
                <td className="mono">{labData[k]} °C</td>
                <td className="mono muted">
                  {records[k] && k !== 't1' ? `chờ ${Math.floor(records[k].waited)} s` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 8 }}>
          m_lạnh = m_nóng = {EXP1_CONSTANTS.WATER_VOLUME_ML} g · c = 1 cal/(g·°C)
        </p>
        {samples.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <TempChart samples={samples} marks={marks} events={events} width={420} height={190} />
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>2. Tự tính m₀c₀</h3>
        {ref !== null && (
          <CalcBlock
            exam={examMode}
            formulas={[String.raw`(m\,c + m_0c_0)(t_2 - t_3) = m\,c\,(t_3 - t_1)`, String.raw`m_0c_0 = m\,c\,\dfrac{(t_3 - t_1) - (t_2 - t_3)}{t_2 - t_3}`]}
            finalLabel="m₀c₀"
            finalUnit="cal/°C"
            onChecked={() => setChecked(true)}
            steps={[
              { note: 'Độ tăng nhiệt độ của nước lạnh', tex: String.raw`t_3 - t_1 = ${dec(t3)} - ${dec(t1)}`, ans: t3 - t1, unit: '°C', digits: 1, tol: 0.051 },
              { note: 'Độ giảm nhiệt độ của nước nóng (và nhiệt lượng kế)', tex: String.raw`t_2 - t_3 = ${dec(t2)} - ${dec(t3)}`, ans: t2 - t3, unit: '°C', digits: 1, tol: 0.051 },
              {
                note: String.raw`Thay vào công thức với $m\,c = 50 \cdot 1 = 50$ cal/°C`,
                tex: String.raw`m_0c_0 = 50 \cdot \dfrac{${dec(+(t3 - t1).toFixed(1))} - ${dec(+(t2 - t3).toFixed(1))}}{${dec(+(t2 - t3).toFixed(1))}}`,
                ans: ref,
                unit: 'cal/°C',
                digits: 2,
                tol: Math.max(0.5, Math.abs(ref) * 0.03),
              },
            ]}
          />
        )}

        {checked && hasTruth && (
          <div className="truth">
            <h4>So với nhiệt dung thật của nhiệt lượng kế trong lần làm này</h4>
            <div className="bars">
              <div className="bar-row">
                <span>Của bạn</span>
                <div className="bar">
                  <div className={`fill fill--${g.cls}`} style={{ width: `${(Math.max(0, ref) / barMax) * 100}%` }} />
                </div>
                <span className="mono">{ref}</span>
              </div>
              <div className="bar-row">
                <span>Thật</span>
                <div className="bar">
                  <div className="fill fill--truth" style={{ width: `${(trueM0c0 / barMax) * 100}%` }} />
                </div>
                <span className="mono">{trueM0c0}</span>
              </div>
            </div>
            <div className={`grade grade--${g.cls}`}>
              Sai số {errPct.toFixed(1)}% · {g.label}
            </div>
            <p className="muted" style={{ marginTop: 6 }}>
              Điều kiện lần này: phòng {params.ambient.toFixed(1)}°C · nước nóng ban đầu {params.hotWater.toFixed(1)}°C.
            </p>
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>3. Phân tích sai số {examMode && <span className="exam-pill">Thi thử · Điểm quy trình {procedureScore}/10</span>}</h3>
        {codes.length === 0 ? (
          <div className="feedback-banner feedback-banner--ok">
            Quy trình chuẩn, không có lỗi thao tác. Sai lệch nhỏ còn lại (thường 3–8%, m₀c₀ hơi thấp) là do nhiệt lượng kế không cách nhiệt tuyệt đối:
            hệ vẫn mất nhiệt ra môi trường trong 2 phút chờ, nên t₃ đo được hơi thấp hơn lý tưởng.
          </div>
        ) : (
          <ul className="diag">
            {codes.map((c) => (
              <li key={c}>
                <strong>{mistakes.filter((m) => m.code === c).length}×</strong> {diagnoseMistakeCode(c) ?? c}
                <div className="muted">{mistakes.find((m) => m.code === c)?.msg}</div>
              </li>
            ))}
          </ul>
        )}
        {!examMode && (
          <p className="muted" style={{ marginTop: 8 }}>
            Ở chế độ Luyện tập, hệ thống chặn các thao tác sai. Hãy thử chế độ <strong>Thi thử</strong> để thấy mỗi lỗi làm lệch kết quả ra sao.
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
        <p>
          <strong>m₀c₀</strong> là nhiệt dung của nhiệt lượng kế (becher trong + nhiệt kế + đũa khuấy): lượng nhiệt cần để nhiệt lượng kế tăng 1°C. Giá trị
          này dùng lại cho TN2–TN4.
        </p>
        <ul>
          <li>Chờ ~2 phút trước khi đọc t₂ để thành nhiệt lượng kế cân bằng với nước nóng.</li>
          <li>Đổ nước lạnh nhanh qua phễu, khuấy đều bằng đũa thủy tinh, không khuấy bằng nhiệt kế vì dễ vỡ bầu.</li>
          <li>Đọc nhiệt kế khi cột chất lỏng đã đứng yên, mắt ngang vạch, ước lượng đến 1/2 vạch chia.</li>
        </ul>
      </div>
    </section>
  );
}
