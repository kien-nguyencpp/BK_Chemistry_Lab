import { useState } from 'react';
import { KIN, KIN_INFO, KIN_RUNS, computeOrder, diagnoseKin } from '../../simulation/kineticsEngine';
import { RichText } from '../Math/Tex';
import CalcBlock from './CalcBlock';
import './ResultPanel.css';

const fmt = (v, d = 2) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
const tx = (v, d = 2) => fmt(v, d).replace(',', '{,}');

const NOTES = {
  tn1: [
    'Phản ứng: H₂SO₄ + Na₂S₂O₃ → Na₂SO₄ + SO₂ + S↓ + H₂O. Lưu huỳnh kết tủa làm dung dịch đục.',
    'Δt là thời gian để tạo một lượng S cố định, nên tốc độ v tỉ lệ với 1/Δt.',
    'Giữ [H₂SO₄] không đổi, tăng [Na₂S₂O₃] gấp đôi: Δt giảm khoảng một nửa → bậc theo Na₂S₂O₃ m ≈ 1.',
    'Tổng thể tích mỗi lần luôn bằng 40 ml (bù bằng nước cất) để chỉ một nồng độ thay đổi.',
  ],
  tn2: [
    'Giữ [Na₂S₂O₃] không đổi, tăng [H₂SO₄] gấp đôi: Δt hầu như không đổi → bậc theo H₂SO₄ n ≈ 0.',
    'Bậc tổng quát của phản ứng ≈ m + n ≈ 1: tốc độ chỉ phụ thuộc chủ yếu vào [Na₂S₂O₃].',
    'Bậc phản ứng không suy ra từ hệ số phương trình – phải xác định bằng thực nghiệm.',
    'Vì Δt ba lần rất gần nhau nên sai số bấm giờ ảnh hưởng mạnh đến n; phải bấm giờ và dừng thật nhất quán.',
  ],
};

function grade(dev) {
  if (dev <= 0.12) return { label: 'Tốt', cls: 'good' };
  if (dev <= 0.3) return { label: 'Chấp nhận được', cls: 'ok' };
  return { label: 'Sai lệch lớn – nên làm lại', cls: 'bad' };
}

function OrderChart({ pts, slope, icpt, xLabel, width = 420, height = 220 }) {
  const pad = { l: 46, r: 14, t: 12, b: 36 };
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs) - 0.08;
  const x1 = Math.max(...xs) + 0.08;
  const y0 = Math.min(...ys) - 0.15;
  const y1 = Math.max(...ys) + 0.15;
  const X = (x) => pad.l + ((x - x0) / (x1 - x0)) * (width - pad.l - pad.r);
  const Y = (y) => height - pad.b - ((y - y0) / (y1 - y0)) * (height - pad.t - pad.b);
  const ticks = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Đồ thị lg(1/Δt) theo lg C">
      <rect x={pad.l} y={pad.t} width={width - pad.l - pad.r} height={height - pad.t - pad.b} fill="var(--bg-subtle)" stroke="var(--border-light)" />
      {ticks(x0, x1, 4).map((t) => (
        <g key={`x${t}`}>
          <line x1={X(t)} y1={pad.t} x2={X(t)} y2={height - pad.b} stroke="var(--border-light)" />
          <text x={X(t)} y={height - pad.b + 14} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
            {t.toFixed(2)}
          </text>
        </g>
      ))}
      {ticks(y0, y1, 4).map((t) => (
        <g key={`y${t}`}>
          <line x1={pad.l} y1={Y(t)} x2={width - pad.r} y2={Y(t)} stroke="var(--border-light)" />
          <text x={pad.l - 6} y={Y(t) + 3} textAnchor="end" fontSize="10" fill="var(--text-muted)">
            {t.toFixed(2)}
          </text>
        </g>
      ))}
      <line x1={X(x0)} y1={Y(icpt + slope * x0)} x2={X(x1)} y2={Y(icpt + slope * x1)} stroke="var(--ctp-blue)" strokeWidth="2" strokeDasharray="6 4" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={X(p.x)} cy={Y(p.y)} r="5.5" fill="var(--ctp-red)" stroke="var(--bg-surface)" strokeWidth="1.5" />
          <text x={X(p.x) + (i === pts.length - 1 ? -10 : 8)} y={Y(p.y) + (i === pts.length - 1 ? 18 : -8)} textAnchor={i === pts.length - 1 ? 'end' : 'start'} fontSize="10.5" fontWeight="700" fill="var(--text-primary)">
            Lần {i + 1}
          </text>
        </g>
      ))}
      <text x={(width + pad.l) / 2} y={height - 4} textAnchor="middle" fontSize="11" fill="var(--text-primary)" fontWeight="600">
        {xLabel}
      </text>
      <text x="12" y={(height - pad.b) / 2} textAnchor="middle" fontSize="11" fill="var(--text-primary)" fontWeight="600" transform={`rotate(-90 12 ${(height - pad.b) / 2})`}>
        lg(1/Δt)
      </text>
    </svg>
  );
}

export default function KineticsResultPanel({ labData, onRetry }) {
  const [checked, setChecked] = useState(false);

  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>Hãy hoàn thành 3 lần đo trong Phòng thí nghiệm, sau đó quay lại đây để tính bậc phản ứng.</p>
      </div>
    );
  }

  const { subId, records, mistakes = [], examMode } = labData;
  const info = KIN_INFO[subId];
  const cfg = KIN_RUNS[subId];
  const dts = [0, 1, 2].map((r) => records[`dt${r}`]?.value);
  const res = computeOrder(dts);
  const sym = info.orderKey;
  const varName = subId === 'tn1' ? 'Na₂S₂O₃' : 'H₂SO₄';

  const conc = cfg.map((v) => {
    const tot = v.h + v.t + v.w;
    return subId === 'tn1' ? (v.t * KIN.C_THIO) / tot : (v.h * KIN.C_H2SO4) / tot;
  });
  const pts = res ? conc.map((c, i) => ({ x: Math.log10(c), y: Math.log10(1 / dts[i]) })) : [];
  let slope = 0;
  let icpt = 0;
  if (pts.length === 3) {
    const mx = pts.reduce((a, p) => a + p.x, 0) / 3;
    const my = pts.reduce((a, p) => a + p.y, 0) / 3;
    slope = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
    icpt = my - slope * mx;
  }

  const dev = res ? Math.abs(res.mean - info.trueOrder) : null;
  const g = dev !== null ? grade(dev) : null;

  const codes = [...new Set(mistakes.map((m) => m.code))];
  const procedureScore = Math.max(0, 10 - codes.length * 2 - Math.max(0, mistakes.length - codes.length) * 0.5);

  return (
    <section className="result-grid">
      <div className="detail-card">
        <h3>1. Số liệu đã ghi</h3>
        <table className="rp-table">
          <thead>
            <tr>
              <th>Lần</th>
              <th>V H₂SO₄ / Na₂S₂O₃ / H₂O</th>
              <th>[{varName}]</th>
              <th>Δt</th>
            </tr>
          </thead>
          <tbody>
            {cfg.map((v, i) => (
              <tr key={i}>
                <td>
                  <strong>{i + 1}</strong>
                </td>
                <td className="mono">
                  {v.h} / {v.t} / {v.w} ml
                </td>
                <td className="mono">{fmt(conc[i], subId === 'tn1' ? 3 : 2)} M</td>
                <td className="mono">{fmt(dts[i], 1)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 8 }}>
          Mỗi lần {varName} tăng gấp đôi, nồng độ chất còn lại giữ nguyên, tổng thể tích 40 ml.
        </p>
        {pts.length === 3 && (
          <div style={{ marginTop: 10 }}>
            <OrderChart pts={pts} slope={slope} icpt={icpt} xLabel={`lg[${varName}]`} />
            <p className="muted" style={{ marginTop: 4 }}>
              Độ dốc đường thẳng = bậc phản ứng {sym} ≈ <strong>{fmt(slope, 2)}</strong>
            </p>
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>2. Tự tính bậc phản ứng {sym}</h3>
        {res && (
          <CalcBlock
            exam={examMode}
            formulas={[
              String.raw`v = k\,[\ce{Na2S2O3}]^{m}[\ce{H2SO4}]^{n}, \qquad v \sim \dfrac{1}{\Delta t}`,
              String.raw`${sym}_1 = \dfrac{\lg(\Delta t_1/\Delta t_2)}{\lg 2}, \quad ${sym}_2 = \dfrac{\lg(\Delta t_2/\Delta t_3)}{\lg 2}, \quad ${sym} = \dfrac{${sym}_1 + ${sym}_2}{2}`,
            ]}
            finalLabel={`Bậc ${sym}`}
            finalUnit="không thứ nguyên"
            onChecked={() => setChecked(true)}
            steps={[
              { note: 'Nồng độ gấp đôi giữa lần 1 và lần 2 – tỉ số thời gian', tex: String.raw`\dfrac{\Delta t_1}{\Delta t_2} = \dfrac{${tx(dts[0], 1)}}{${tx(dts[1], 1)}}`, ans: dts[0] / dts[1], digits: 3, tol: 0.01 },
              { tex: String.raw`${sym}_1 = \dfrac{\lg ${tx(dts[0] / dts[1], 3)}}{\lg 2}`, ans: res.o1, digits: 3, tol: 0.015 },
              { note: 'Tương tự giữa lần 2 và lần 3', tex: String.raw`\dfrac{\Delta t_2}{\Delta t_3} = \dfrac{${tx(dts[1], 1)}}{${tx(dts[2], 1)}}`, ans: dts[1] / dts[2], digits: 3, tol: 0.01 },
              { tex: String.raw`${sym}_2 = \dfrac{\lg ${tx(dts[1] / dts[2], 3)}}{\lg 2}`, ans: res.o2, digits: 3, tol: 0.015 },
              { note: 'Bậc phản ứng là trung bình hai giá trị', tex: String.raw`${sym} = \dfrac{${tx(res.o1, 3)} + ${tx(res.o2, 3)}}{2}`, ans: res.mean, digits: 3, tol: 0.03 },
            ]}
          />
        )}

        {checked && res && (
          <div className="truth">
            <h4>So với giá trị tham khảo</h4>
            <div className="bars">
              <div className="bar-row">
                <span>Của bạn</span>
                <div className="bar">
                  <div className={`fill fill--${g.cls}`} style={{ width: `${Math.min(100, (Math.max(0, res.mean) / 1.3) * 100)}%` }} />
                </div>
                <span className="mono">{fmt(res.mean, 2)}</span>
              </div>
              <div className="bar-row">
                <span>Lý thuyết</span>
                <div className="bar">
                  <div className="fill fill--truth" style={{ width: `${(info.trueOrder / 1.3) * 100}%` }} />
                </div>
                <span className="mono">{subId === 'tn1' ? '≈ 1' : '≈ 0'}</span>
              </div>
            </div>
            <div className={`grade grade--${g.cls}`}>
              Lệch {fmt(dev, 2)} · {g.label}
            </div>
            <p className="muted" style={{ marginTop: 6 }}>
              {subId === 'tn1'
                ? `Bậc theo Na₂S₂O₃ m ≈ ${fmt(res.mean, 2)} → làm tròn m = 1 (bậc nhất).`
                : `Bậc theo H₂SO₄ n ≈ ${fmt(res.mean, 2)} → rất nhỏ, xem n ≈ 0: tốc độ gần như không phụ thuộc [H₂SO₄].`}
            </p>
          </div>
        )}
      </div>

      <div className="detail-card">
        <h3>3. Phân tích sai số {examMode && <span className="exam-pill">Thi thử · Điểm quy trình {procedureScore}/10</span>}</h3>
        {codes.length === 0 ? (
          <div className="feedback-banner feedback-banner--ok">
            Quy trình chuẩn, không có lỗi thao tác. Sai lệch nhỏ còn lại đến từ việc đánh giá thời điểm “vừa đục” bằng mắt và dao động nhiệt độ phòng.
          </div>
        ) : (
          <ul className="diag">
            {codes.map((c) => (
              <li key={c}>
                <strong>{mistakes.filter((m) => m.code === c).length}×</strong> {diagnoseKin(c) ?? c}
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
        <ul>
          {NOTES[subId].map((n) => (
            <RichText key={n} as="li" text={n} />
          ))}
        </ul>
      </div>
    </section>
  );
}
