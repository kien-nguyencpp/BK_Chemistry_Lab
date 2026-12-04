import { useState } from 'react';
import {
  computeSolidDissolutionResult,
  computeTn2Result,
} from '../../simulation/bai2SubEngines';

export default function Bai2SubResultPanel({ labData }) {
  const [studentDeltaH, setStudentDeltaH] = useState('');
  const [checked, setChecked] = useState(false);

  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>Hãy hoàn thành mô phỏng 2D để ghi nhận số liệu trước khi tính toán.</p>
      </div>
    );
  }

  const { subId, t1, t2, t3, m0c0 } = labData;
  const ref =
    subId === 'tn2'
      ? computeTn2Result(t1, t2, t3, m0c0)
      : computeSolidDissolutionResult(subId, t1, t2, m0c0);

  const parsed = parseFloat(studentDeltaH);
  const isCorrect =
    !Number.isNaN(parsed) && ref && Math.abs(parsed - ref.deltaH) <= 500;

  return (
    <section className="detail-grid">
      <div className="detail-card">
        <h3>1. Số liệu thực nghiệm</h3>
        <ul>
          <li><strong>t₁:</strong> {t1} °C</li>
          <li><strong>t₂:</strong> {t2} °C</li>
          {subId === 'tn2' && <li><strong>t₃:</strong> {t3} °C</li>}
          <li><strong>m₀c₀:</strong> {m0c0} cal/°C</li>
          {ref && <li><strong>m_dd:</strong> {ref.mDd} g</li>}
          {ref && <li><strong>Nhiệt lượng Q:</strong> {ref.qCal} cal</li>}
        </ul>
      </div>

      <div className="detail-card">
        <h3>2. Kiểm tra kết quả ΔH (cal/mol)</h3>
        <p className="mono equation-box">
          {subId === 'tn2'
            ? 'Q = (m_dd · c + m₀c₀) · (t₃ - (t₁ + t₂)/2) ; ΔH = -Q / n'
            : 'Q = (m_dd · c + m₀c₀) · |t₂ - t₁| ; ΔH = ±Q / n'}
        </p>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '12px' }}>
          <input
            type="number"
            placeholder="Nhập ΔH (cal/mol)"
            value={studentDeltaH}
            onChange={(e) => {
              setStudentDeltaH(e.target.value);
              setChecked(false);
            }}
            style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', width: '180px' }}
          />
          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => setChecked(true)}
          >
            Kiểm tra
          </button>
        </div>

        {checked && ref && (
          <div
            className={`feedback-banner ${isCorrect ? 'feedback-banner--ok' : 'feedback-banner--warn'}`}
            style={{ marginTop: '10px' }}
          >
            {isCorrect
              ? `Chính xác! ΔH tham chiếu là ${ref.deltaH} cal/mol.`
              : `Chưa khớp. Giá trị ΔH tham chiếu từ số liệu đo của bạn là ${ref.deltaH} cal/mol.`}
          </div>
        )}
      </div>
    </section>
  );
}
