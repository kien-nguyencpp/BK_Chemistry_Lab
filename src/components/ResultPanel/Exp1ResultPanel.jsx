import { useState } from 'react';
import {
  EXP1_CONSTANTS,
  calculateM0C0FromMeasurements,
} from '../../simulation/calorimetryEngine';

export default function Exp1ResultPanel({ labData }) {
  const [studentInput, setStudentInput] = useState('');
  const [checked, setChecked] = useState(false);

  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>
          Hãy hoàn thành mô phỏng trong Phòng thí nghiệm 2D để ghi nhận t₁, t₂, t₃,
          sau đó quay lại đây để tính toán m₀c₀.
        </p>
      </div>
    );
  }

  const { t1, t2, t3, mistakes = [], examMode } = labData;
  const referenceM0C0 = calculateM0C0FromMeasurements(t1, t2, t3);
  const parsedStudent = parseFloat(studentInput);
  const isCorrect =
    !Number.isNaN(parsedStudent) &&
    referenceM0C0 !== null &&
    Math.abs(parsedStudent - referenceM0C0) <= 1.0;

  return (
    <section className="detail-grid">
      <div className="detail-card">
        <h3>1. Số liệu thực nghiệm đã ghi nhận</h3>
        <ul>
          <li><strong>t₁ (nước nhiệt độ phòng, 50 ml):</strong> {t1} °C</li>
          <li><strong>t₂ (nước nóng, 50 ml sau ~2 phút):</strong> {t2} °C</li>
          <li><strong>t₃ (nhiệt độ cân bằng sau ~2 phút):</strong> {t3} °C</li>
          <li><strong>m_lạnh = m_nóng:</strong> {EXP1_CONSTANTS.WATER_VOLUME_ML} g (DEMO d = 1,0 g/ml)</li>
          <li><strong>c_nước:</strong> {EXP1_CONSTANTS.WATER_SPECIFIC_HEAT_CAL_PER_G_C} cal/(g·°C)</li>
        </ul>
        {examMode && (
          <p style={{ marginTop: '8px', color: mistakes.length === 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
            Đánh giá Chế độ Thi: {mistakes.length === 0 ? 'Trình tự thao tác hoàn hảo!' : `Có ${mistakes.length} lỗi thao tác được ghi nhận.`}
          </p>
        )}
      </div>

      <div className="detail-card">
        <h3>2. Tính toán cân bằng nhiệt</h3>
        <p className="mono equation-box">
          m₀c₀ = [m_lạnh · c · (t₃ - t₁) - m_nóng · c · (t₂ - t₃)] / (t₂ - t₃)
        </p>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '12px' }}>
          <input
            type="number"
            step="0.1"
            placeholder="Nhập m₀c₀ (cal/°C)"
            value={studentInput}
            onChange={(e) => {
              setStudentInput(e.target.value);
              setChecked(false);
            }}
            style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', width: '180px' }}
          />
          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => setChecked(true)}
          >
            Kiểm tra kết quả
          </button>
        </div>

        {checked && (
          <div
            className={`feedback-banner ${isCorrect ? 'feedback-banner--ok' : 'feedback-banner--warn'}`}
            style={{ marginTop: '10px' }}
          >
            {isCorrect
              ? `Chính xác! Giá trị của bạn (${parsedStudent} cal/°C) khớp với đáp án tham chiếu (${referenceM0C0} cal/°C).`
              : `Chưa chính xác. Giá trị m₀c₀ tham chiếu từ số liệu đo của bạn là ${referenceM0C0} cal/°C.`}
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>3. Ý nghĩa vật lý & Lỗi thường gặp</h3>
        <p>
          <strong>Ý nghĩa vật lý:</strong> m₀c₀ là nhiệt dung của nhiệt lượng kế
          (beaker trong + nhiệt kế + đũa khuấy), tức là lượng nhiệt (cal) cần thiết
          để làm nhiệt lượng kế tăng lên 1°C.
        </p>
        <ul>
          <li><strong>Bỏ qua bước chờ 2 phút khi đo t₂:</strong> Nhiệt lượng kế chưa kịp cân bằng nhiệt với nước nóng, làm sai lệch t₂.</li>
          <li><strong>Không khuấy trước khi đo t₃:</strong> Nhiệt độ không đồng đều khiến t₃ đo được thấp hơn thực tế, làm m₀c₀ bị tính thấp đi.</li>
          <li><strong>Dùng nhiệt kế để khuấy:</strong> Dễ làm vỡ bầu thủy ngân.</li>
        </ul>
      </div>
    </section>
  );
}
