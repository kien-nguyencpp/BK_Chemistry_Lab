import { useState } from 'react';

export default function ResultPanel({ experimentId, labData }) {
  const [inputA, setInputA] = useState('');
  const [inputB, setInputB] = useState('');
  const [feedback, setFeedback] = useState(null);

  if (!labData?.completed) {
    return (
      <section className="result-panel">
        <div className="result-header">
          <h3>Kết quả & Xử lý số liệu</h3>
        </div>
        <p className="result-empty">
          Hãy hoàn thành các bước thao tác trong phòng thí nghiệm 2D để ghi nhận
          số liệu thực nghiệm.
        </p>
      </section>
    );
  }

  // --- Experiment 01: Calorimetry ---
  if (experimentId === 'exp-01') {
    const t1 = labData.t1 ?? 25.0;
    const t2 = labData.t2 ?? 31.5;
    const massSolution = 51; // 50 ml * 1.02 g/ml
    const expectedDeltaT = Number((t2 - t1).toFixed(1));
    const expectedQ = Number((massSolution * 1.0 * expectedDeltaT).toFixed(1));

    const handleCheck = (e) => {
      e.preventDefault();
      const dt = parseFloat(inputA);
      const q = parseFloat(inputB);
      if (Number.isNaN(dt) || Number.isNaN(q)) {
        setFeedback({ ok: false, message: 'Vui lòng nhập đầy đủ giá trị số hợp lệ.' });
        return;
      }
      const ok = Math.abs(dt - expectedDeltaT) <= 0.2 && Math.abs(q - expectedQ) <= 15;
      setFeedback({
        ok,
        message: ok
          ? `Chính xác! Δt = ${expectedDeltaT} °C, Q = ${expectedQ} cal.`
          : `Chưa khớp. Gợi ý: Δt = ${expectedDeltaT} °C và Q = 51 × 1 × Δt = ${expectedQ} cal.`,
      });
    };

    return (
      <section className="result-panel">
        <div className="result-header">
          <h3>Kết quả & Xử lý số liệu (Bài 2 – HCMUT)</h3>
          <span className="exp-status exp-status--ready">Công thức HCMUT</span>
        </div>
        <div className="result-body">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Đại lượng</th><th>Giá trị</th></tr>
              </thead>
              <tbody>
                <tr><td>Nhiệt độ ban đầu (t₁ = t₂)</td><td className="mono">{t1.toFixed(1)} °C</td></tr>
                <tr><td>Nhiệt độ cao nhất (t₃)</td><td className="mono">{t2.toFixed(1)} °C</td></tr>
                <tr><td>Khối lượng dung dịch NaCl 0,5M (m = 50 × 1,02)</td><td className="mono">{massSolution} g</td></tr>
              </tbody>
            </table>
          </div>
          <div className="formula-box">
            <strong>Công thức:</strong> <span className="mono">Δt = t₃ − t_bđ</span> và <span className="mono">Q = m · c · Δt</span> (cal)
          </div>
          <form className="calc-form" onSubmit={handleCheck}>
            <div className="calc-fields">
              <label className="calc-field">
                <span>Δt (°C)</span>
                <input type="number" step="0.1" value={inputA} onChange={(e) => setInputA(e.target.value)} placeholder="6.5" />
              </label>
              <label className="calc-field">
                <span>Nhiệt lượng Q (cal)</span>
                <input type="number" step="0.1" value={inputB} onChange={(e) => setInputB(e.target.value)} placeholder="331.5" />
              </label>
            </div>
            <button type="submit" className="btn btn-primary">Kiểm tra kết quả</button>
          </form>
          {feedback && (
            <div className={`calc-feedback ${feedback.ok ? 'calc-feedback--ok' : 'calc-feedback--err'}`}>
              {feedback.message}
            </div>
          )}
        </div>
      </section>
    );
  }

  // --- Experiment 02: Reaction Order ---
  if (experimentId === 'exp-02') {
    const times = labData.trialTimes || [40, 20, 10];
    const ratio = times[0] && times[1] ? Number((times[0] / times[1]).toFixed(2)) : 2;
    const expectedM = Number((Math.log10(ratio) / Math.log10(2)).toFixed(2));

    const handleCheck = (e) => {
      e.preventDefault();
      const m = parseFloat(inputA);
      if (Number.isNaN(m)) {
        setFeedback({ ok: false, message: 'Vui lòng nhập giá trị bậc phản ứng m.' });
        return;
      }
      const ok = Math.abs(m - expectedM) <= 0.2;
      setFeedback({
        ok,
        message: ok
          ? `Chính xác! Bậc phản ứng theo Na₂S₂O₃ là m ≈ ${expectedM}.`
          : `Chưa khớp. Gợi ý: m = lg(t₁/t₂) / lg 2 = lg(${times[0]}/${times[1]}) / lg 2 ≈ ${expectedM}.`,
      });
    };

    return (
      <section className="result-panel">
        <div className="result-header">
          <h3>Kết quả & Xử lý số liệu (Bài 4 – HCMUT)</h3>
          <span className="exp-status exp-status--ready">Công thức HCMUT</span>
        </div>
        <div className="result-body">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Thí nghiệm</th><th>V Na₂S₂O₃ 0,1M (ml)</th><th>Thời gian Δt (s)</th></tr>
              </thead>
              <tbody>
                <tr><td>TN 1</td><td className="mono">4</td><td className="mono">{times[0]?.toFixed(1)} s</td></tr>
                <tr><td>TN 2</td><td className="mono">8</td><td className="mono">{times[1]?.toFixed(1)} s</td></tr>
                <tr><td>TN 3</td><td className="mono">16</td><td className="mono">{times[2]?.toFixed(1)} s</td></tr>
              </tbody>
            </table>
          </div>
          <div className="formula-box">
            <strong>Công thức:</strong> <span className="mono">m = lg(t₁ / t₂) / lg 2</span>
          </div>
          <form className="calc-form" onSubmit={handleCheck}>
            <div className="calc-fields">
              <label className="calc-field">
                <span>Bậc phản ứng m</span>
                <input type="number" step="0.01" value={inputA} onChange={(e) => setInputA(e.target.value)} placeholder="1" />
              </label>
            </div>
            <button type="submit" className="btn btn-primary">Kiểm tra kết quả</button>
          </form>
          {feedback && (
            <div className={`calc-feedback ${feedback.ok ? 'calc-feedback--ok' : 'calc-feedback--err'}`}>
              {feedback.message}
            </div>
          )}
        </div>
      </section>
    );
  }

  // --- Experiment 03: Titration ---
  const vNaOH = labData.vNaOH ?? 10.0;
  const expectedC = Number(((0.1 * vNaOH) / 10).toFixed(3));

  const handleCheck03 = (e) => {
    e.preventDefault();
    const c = parseFloat(inputA);
    if (Number.isNaN(c)) {
      setFeedback({ ok: false, message: 'Vui lòng nhập nồng độ C_M của HCl.' });
      return;
    }
    const ok = Math.abs(c - expectedC) <= 0.01;
    setFeedback({
      ok,
      message: ok
        ? `Chính xác! C_HCl = (0,1 × ${vNaOH}) / 10 = ${expectedC} M.`
        : `Chưa khớp. Gợi ý: C₁·V₁ = C₂·V₂ ⇒ C_HCl = (0,1 × ${vNaOH}) / 10 = ${expectedC} M.`,
    });
  };

  return (
    <section className="result-panel">
      <div className="result-header">
        <h3>Kết quả & Xử lý số liệu (Bài 3 – HCMUT)</h3>
        <span className="exp-status exp-status--ready">Công thức HCMUT</span>
      </div>
      <div className="result-body">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Đại lượng</th><th>Giá trị</th></tr>
            </thead>
            <tbody>
              <tr><td>Thể tích HCl đã lấy (V₁)</td><td className="mono">10,0 ml</td></tr>
              <tr><td>Nồng độ NaOH chuẩn (C₂)</td><td className="mono">0,1 M</td></tr>
              <tr><td>Thể tích NaOH tại điểm kết thúc (V₂)</td><td className="mono">{vNaOH.toFixed(1)} ml</td></tr>
            </tbody>
          </table>
        </div>
        <div className="formula-box">
          <strong>Công thức:</strong> <span className="mono">C₁ · V₁ = C₂ · V₂</span>
        </div>
        <form className="calc-form" onSubmit={handleCheck03}>
          <div className="calc-fields">
            <label className="calc-field">
              <span>Nồng độ HCl (M)</span>
              <input type="number" step="0.001" value={inputA} onChange={(e) => setInputA(e.target.value)} placeholder="0.1" />
            </label>
          </div>
          <button type="submit" className="btn btn-primary">Kiểm tra kết quả</button>
        </form>
        {feedback && (
          <div className={`calc-feedback ${feedback.ok ? 'calc-feedback--ok' : 'calc-feedback--err'}`}>
            {feedback.message}
          </div>
        )}
      </div>
    </section>
  );
}
