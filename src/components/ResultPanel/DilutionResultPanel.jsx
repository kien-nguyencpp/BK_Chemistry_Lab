import { DIL, diagnoseDil, dilV0 } from '../../simulation/dilutionEngine';
import CalcBlock from './CalcBlock';
import './ResultPanel.css';

const dec = (v) => String(v).replace('.', '{,}');
const vn = (v, d = 2) => v.toFixed(d).replace('.', ',');

function grade(errPct) {
  if (errPct <= 1) return { label: 'Rất tốt', cls: 'good' };
  if (errPct <= 3) return { label: 'Chấp nhận được', cls: 'ok' };
  return { label: 'Sai lệch lớn – nên pha lại', cls: 'bad' };
}

export default function DilutionResultPanel({ labData, onRetry, onNext }) {
  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu</h3>
        <p>Hãy hoàn thành phần pha loãng trong Phòng thí nghiệm 2D rồi quay lại đây.</p>
      </div>
    );
  }

  const { C0, records = {}, size, acidMl, total, conc, mixed, mistakes = [], examMode } = labData;
  const V0 = dilV0(C0);
  const n = (C0 * V0) / 1000;
  const errPct = (Math.abs(conc - DIL.TARGET_C) / DIL.TARGET_C) * 100;
  const g = grade(errPct);
  const diag = diagnoseDil(mistakes);
  const score = Math.max(0, 10 - diag.length * 2);
  const barMax = Math.max(conc, DIL.TARGET_C) * 1.25;

  const truthBox = (
        <div className="truth">
          <h4>Nồng độ thật của dung dịch bạn đã pha</h4>
          <div className="bars">
            <div className="bar-row">
              <span>Đã pha</span>
              <div className="bar">
                <div className={`fill fill--${g.cls}`} style={{ width: `${(conc / barMax) * 100}%` }} />
              </div>
              <span className="mono">{vn(conc, 4)}</span>
            </div>
            <div className="bar-row">
              <span>Yêu cầu</span>
              <div className="bar">
                <div className="fill fill--truth" style={{ width: `${(DIL.TARGET_C / barMax) * 100}%` }} />
              </div>
              <span className="mono">0,1000</span>
            </div>
          </div>
          <div className={`grade grade--${g.cls}`}>
            Lệch {vn(errPct, 1)}% so với 0,1N · {g.label}
          </div>
          <p className="muted" style={{ marginTop: 6 }}>
            C = C₀·V<sub>lấy</sub>/V<sub>bình</sub> = {vn(C0, 1)} · {vn(acidMl)} / {vn(total)}. Yêu cầu 2 sẽ kiểm tra lại nồng độ này bằng chuẩn độ.
          </p>
        </div>
  );

  return (
    <section className="result-grid">
      <div className="detail-card">
        <h3>1. Số liệu của lần pha</h3>
        <table className="rp-table">
          <tbody>
            <tr>
              <td>Nồng độ HCl gốc C₀</td>
              <td className="mono">{vn(C0, 1)} N</td>
            </tr>
            <tr>
              <td>V₀ bạn ghi vào sổ</td>
              <td className="mono">{records.v0 ? `${vn(records.v0.value)} ml` : '—'}</td>
            </tr>
            <tr>
              <td>Pipet bầu đã dùng</td>
              <td className="mono">{size ? `${size} ml` : '—'}</td>
            </tr>
            <tr>
              <td>HCl gốc thực tế đã lấy</td>
              <td className="mono">{vn(acidMl)} ml</td>
            </tr>
            <tr>
              <td>Thể tích sau định mức</td>
              <td className="mono">{vn(total)} ml</td>
            </tr>
            <tr>
              <td>Số lần lắc đảo</td>
              <td className="mono">{mixed}</td>
            </tr>
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 8 }}>
          Mục tiêu: 100 ml HCl 0,1N. Dung dịch này được dùng cho <strong>Yêu cầu 2</strong> (chuẩn độ bằng NaOH chuẩn).
        </p>
        {!examMode && truthBox}
      </div>

      <div className="detail-card">
        <h3>2. Tính thể tích HCl gốc cần lấy</h3>
        <CalcBlock
          exam={examMode}
          formulas={[String.raw`C_0V_0 = C\,V \;\Rightarrow\; V_0 = \dfrac{C\,V}{C_0}`]}
          finalLabel="V₀"
          finalUnit="ml"
          steps={[
            { note: 'Định luật pha loãng: số đương lượng HCl trước và sau khi pha bằng nhau', tex: String.raw`V_0 = \dfrac{0{,}1 \cdot 100}{${dec(C0)}}`, ans: V0, unit: 'ml', digits: 2, tol: 0.05, main: true },
            { note: 'Số đương lượng gam HCl có trong V₀ ml axit gốc', tex: String.raw`n = \dfrac{C_0V_0}{1000} = \dfrac{${dec(C0)} \cdot ${dec(V0)}}{1000}`, ans: n, unit: 'đlg', digits: 4, tol: 0.00005 },
            { note: 'Kiểm tra lại nồng độ sau khi định mức đúng 100 ml', tex: String.raw`C = \dfrac{1000\,n}{100} = \dfrac{1000 \cdot ${dec(+n.toFixed(4))}}{100}`, ans: (n * 1000) / 100, unit: 'N', digits: 3, tol: 0.0005 },
          ]}
        />

        {examMode && truthBox}
      </div>

      <div className="detail-card">
        <h3>3. Phân tích thao tác {examMode && <span className="exam-pill">Thi thử · Điểm quy trình {score}/10</span>}</h3>
        {diag.length === 0 ? (
          <div className="feedback-banner feedback-banner--ok">Pha đúng quy trình: đúng pipet, đúng vạch pipet, định mức đúng vạch và lắc đảo đều.</div>
        ) : (
          <ul className="diag">
            {diag.map((d) => (
              <li key={d.code}>
                {d.text}
                <div className="muted">{mistakes.find((m) => m.code === d.code)?.msg}</div>
              </li>
            ))}
          </ul>
        )}
        {!examMode && (
          <p className="muted" style={{ marginTop: 8 }}>
            Ở chế độ Luyện tập, hệ thống chặn thao tác sai. Thử chế độ <strong>Thi thử</strong> để thấy mỗi lỗi làm lệch nồng độ ra sao.
          </p>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {onRetry && (
            <button type="button" className="action-btn" onClick={onRetry}>
              ↺ Pha lại
            </button>
          )}
          {onNext && (
            <button type="button" className="action-btn action-btn--primary" onClick={onNext}>
              Sang Yêu cầu 2: chuẩn độ →
            </button>
          )}
        </div>
      </div>

      <div className="detail-card">
        <h3>4. Lưu ý khi thi</h3>
        <ul>
          <li>Tráng pipet bằng chính dung dịch HCl gốc; tráng bình định mức bằng nước cất.</li>
          <li>Cho axit vào bình trước, sau đó mới thêm nước cất. Gần tới vạch phải nhỏ từng giọt.</li>
          <li>Mắt đặt ngang vạch, đáy mặt khum tiếp xúc vạch mức (cả pipet lẫn bình định mức).</li>
          <li>Quá vạch thì không được hút bớt ra: phải đổ bỏ và pha lại.</li>
          <li>Đậy nắp, đảo ngược bình nhiều lần cho dung dịch đồng nhất trước khi lấy mẫu chuẩn độ.</li>
        </ul>
      </div>
    </section>
  );
}
