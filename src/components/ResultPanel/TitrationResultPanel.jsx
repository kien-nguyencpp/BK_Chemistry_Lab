import { useState } from 'react';
import PhChart from '../Equipment/PhChart';
import { INDICATORS, TIT, TIT_INFO, concFromV, curveEquivalence, diagnoseTit } from '../../simulation/titrationEngine';
import { RichText, Tex } from '../Math/Tex';
import CalcBlock from './CalcBlock';
import './ResultPanel.css';

const fmt = (v, d = 2) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
const tx = (v, d = 2) => fmt(v, d).replace(',', '{,}');

const NOTES = {
  tn1: [
    'Trước điểm tương đương pH tăng chậm; quanh điểm tương đương chỉ vài giọt NaOH làm pH tăng vọt từ ≈ 4 lên ≈ 10 (bước nhảy pH).',
    'Điểm tương đương của axit mạnh – bazơ mạnh ở pH = 7 (dung dịch NaCl trung tính).',
    'Chất chỉ thị phù hợp là chất đổi màu trong bước nhảy: cả phenolphtalein (8,2–10) và metyl da cam (3,1–4,4) đều dùng được cho HCl.',
    'Càng gần điểm tương đương càng phải thêm NaOH từng lượng nhỏ (0,2 ml) để xác định chính xác bước nhảy.',
  ],
  tn2: [
    'Phenolphtalein không màu trong axit, chuyển hồng nhạt khi pH > 8,2. Dừng ở hồng nhạt bền ~30 giây; hồng đậm là đã thừa NaOH.',
    'Lắc erlen liên tục: màu hồng cục bộ chỗ giọt rơi biến mất khi lắc thì chưa phải điểm cuối.',
    '$C_{\\ce{HCl}} = \\dfrac{C_{\\ce{NaOH}}V_{\\ce{NaOH}}}{V_{\\ce{HCl}}}$; kết quả ghi dạng $C = \\overline{C} \\pm \\Delta C$.',
  ],
  yc2: [
    'Dung dịch HCl chuẩn độ chính là dung dịch bạn vừa pha ở Yêu cầu 1: nếu pha sai (sai pipet, quá vạch, không lắc đều) thì kết quả chuẩn độ sẽ lệch khỏi 0,1N.',
    'Dùng phenolphtalein, dừng ở hồng nhạt bền ~30 giây. Làm ít nhất 2 lần, hai thể tích NaOH không lệch nhau quá 0,1 ml.',
    '$C_{\\ce{HCl}} = \\dfrac{C_{\\ce{NaOH}}V_{\\ce{NaOH}}}{V_{\\ce{HCl}}}$; so sánh với 0,1N để đánh giá chất lượng dung dịch đã pha.',
  ],
  tn3: [
    'Metyl da cam đỏ trong axit, chuyển cam ở pH ≈ 4 và vàng khi pH > 4,4. Dừng khi dung dịch vừa chuyển sang cam.',
    'Điểm cuối với metyl da cam đến trước điểm tương đương một chút (pH ≈ 4) nhưng với HCl sai số rất nhỏ vì bước nhảy pH dốc.',
    'So sánh với TN2: hai chỉ thị cho kết quả gần như nhau khi chuẩn độ axit mạnh.',
  ],
  tn4: [
    'CH₃COOH là axit yếu: tại điểm tương đương dung dịch CH₃COONa có pH ≈ 8,7 (môi trường bazơ yếu).',
    'Phenolphtalein (8,2–10) đổi màu đúng điểm tương đương → kết quả đúng.',
    'Metyl da cam đổi màu ở pH ≈ 4, khi mới trung hoà một phần nhỏ CH₃COOH → V NaOH rất nhỏ, nồng độ tính ra sai hoàn toàn.',
    'Kết luận: chuẩn độ axit yếu bằng bazơ mạnh phải dùng phenolphtalein.',
  ],
};

function grade(errPct) {
  if (errPct <= 1.5) return { label: 'Tốt', cls: 'good' };
  if (errPct <= 4) return { label: 'Chấp nhận được', cls: 'ok' };
  return { label: 'Sai lệch lớn', cls: 'bad' };
}

function Diagnosis({ mistakes, examMode, onRetry, cleanText }) {
  const codes = [...new Set(mistakes.map((m) => m.code))];
  const score = Math.max(0, 10 - codes.length * 2 - Math.max(0, mistakes.length - codes.length) * 0.5);
  return (
    <div className="detail-card">
      <h3>3. Phân tích sai số {examMode && <span className="exam-pill">Thi thử · Điểm quy trình {score}/10</span>}</h3>
      {codes.length === 0 ? (
        <div className="feedback-banner feedback-banner--ok">{cleanText}</div>
      ) : (
        <ul className="diag">
          {codes.map((c) => (
            <li key={c}>
              <strong>{mistakes.filter((m) => m.code === c).length}×</strong> {diagnoseTit(c) ?? c}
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
  );
}

function Notes({ subId }) {
  return (
    <div className="detail-card">
      <h3>4. Ý nghĩa & lưu ý khi thi</h3>
      <ul>
        {NOTES[subId].map((n) => (
          <RichText key={n} as="li" text={n} />
        ))}
      </ul>
    </div>
  );
}

function CheckInput({ placeholder, onCheck, input, setInput }) {
  return (
    <div className="rp-input-row">
      <input inputMode="decimal" placeholder={placeholder} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onCheck()} />
      <button type="button" className="action-btn action-btn--primary" onClick={onCheck}>
        Kiểm tra
      </button>
    </div>
  );
}

function CurveResult({ labData, onRetry }) {
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState(false);
  const { points = [], params, mistakes = [], examMode } = labData;
  const eq = curveEquivalence(points);
  const veq = eq?.V ?? null;
  const C = veq !== null ? concFromV(veq) : null;
  const parsed = parseFloat(String(input).replace(',', '.'));
  const ok = veq !== null && Math.abs(parsed - veq) <= 0.15;
  const err = C !== null ? (Math.abs(C - params.Ca) / params.Ca) * 100 : null;
  const g = err !== null ? grade(err) : null;
  return (
    <section className="result-grid">
      <div className="detail-card" style={{ gridColumn: '1 / -1' }}>
        <h3>1. Đường cong chuẩn độ HCl bằng NaOH 0,1N</h3>
        <PhChart points={points} veq={checked ? veq : null} height={260} />
        <p className="muted" style={{ marginTop: 6 }}>
          Dải màu hồng: khoảng đổi màu phenolphtalein · dải cam: metyl da cam. Cả hai nằm trong bước nhảy pH.
        </p>
      </div>
      <div className="detail-card">
        <h3>2. Xác định điểm tương đương</h3>
        <p>Điểm tương đương nằm giữa bước nhảy pH – nơi đường cong dốc nhất. Đọc V tại đó trên đồ thị.</p>
        <CheckInput
          placeholder="V tương đương (ml)"
          input={input}
          setInput={(x) => {
            setInput(x);
            setChecked(false);
          }}
          onCheck={() => setChecked(true)}
        />
        {checked && eq && (
          <div className={`feedback-banner ${ok ? 'feedback-banner--ok' : 'feedback-banner--warn'}`} style={{ marginTop: 10 }}>
            {ok ? 'Chính xác! ' : 'Chưa đúng – xem cách xác định: '}
            <ol className="worked">
              <li>
                Bước nhảy pH lớn nhất giữa V = {fmt(eq.from.V)} ml (pH {fmt(eq.from.pH)}) và V = {fmt(eq.to.V)} ml (pH {fmt(eq.to.pH)}).
              </li>
              <li>
                <Tex>{`V_{\\text{tđ}} \\approx \\dfrac{${tx(eq.from.V)} + ${tx(eq.to.V)}}{2} = ${tx(veq)}\\ \\text{ml}`}</Tex>
              </li>
              <li>
                <Tex>{`C_{\\ce{HCl}} = \\dfrac{0{,}1 \\cdot ${tx(veq)}}{10} = ${tx(C, 4)}\\ \\text{N}`}</Tex>
              </li>
            </ol>
          </div>
        )}
        {checked && eq && (
          <div className="truth">
            <h4>So với nồng độ thật của chai HCl</h4>
            <p className="mono">
              Của bạn {fmt(C, 4)} N · Thật {fmt(params.Ca, 4)} N
            </p>
            <div className={`grade grade--${g.cls}`}>
              Sai số {fmt(err, 1)}% · {g.label}
            </div>
            <p className="muted" style={{ marginTop: 6 }}>
              Sai số của phương pháp đường cong phụ thuộc bước thêm NaOH quanh điểm tương đương (0,2 ml).
            </p>
          </div>
        )}
      </div>
      <Diagnosis mistakes={mistakes} examMode={examMode} onRetry={onRetry} cleanText="Quy trình chuẩn, không có lỗi thao tác." />
      <Notes subId="tn1" />
    </section>
  );
}

function TitrResult({ labData, onRetry }) {
  const [checked, setChecked] = useState(false);
  const { subId, trials = [], params, mistakes = [], examMode } = labData;
  const info = TIT_INFO[subId];
  const acid = info.acid;
  const mixed = subId === 'tn4';
  const Vs = trials.map((t) => t.V);
  const Vtb = Vs.length ? Vs.reduce((a, x) => a + x, 0) / Vs.length : null;
  const dV = Vs.length ? Vs.reduce((a, x) => a + Math.abs(x - Vtb), 0) / Vs.length : null;
  const C = Vtb !== null ? concFromV(Vtb) : null;
  const dC = C !== null && Vtb > 0 ? (C * dV) / Vtb : null;
  const target = mixed ? (trials[0] ? concFromV(trials[0].V) : null) : C;
  const err = target !== null ? (Math.abs(target - params.Ca) / params.Ca) * 100 : null;
  const g = err !== null ? grade(err) : null;
  const truthBox = (
    <>
        {!checked && target !== null && (
          <div className="truth truth--locked">
            <h4>{info.fromDilution ? 'So với nồng độ thật của dung dịch bạn đã pha' : `So với nồng độ thật của chai ${acid}`}</h4>
            <p className="muted">Mở sau khi bạn kiểm tra kết quả nồng độ ở mục 2 – khi đó sẽ thấy sai số so với giá trị thật và đánh giá tay nghề.</p>
          </div>
        )}
        {checked && target !== null && (
          <div className="truth">
            <h4>{info.fromDilution ? 'So với nồng độ thật của dung dịch bạn đã pha' : `So với nồng độ thật của chai ${acid}`}</h4>
            <p className="mono">
              Của bạn {fmt(target, 4)} N · Thật {fmt(params.Ca, 4)} N
            </p>
            <div className={`grade grade--${g.cls}`}>
              Sai số {fmt(err, 1)}% · {g.label}
            </div>
            {info.fromDilution && (
              <p className="muted" style={{ marginTop: 6 }}>
                So với yêu cầu pha 0,1000 N: dung dịch bạn pha lệch {fmt((Math.abs(params.Ca - 0.1) / 0.1) * 100, 1)}%, kết quả chuẩn độ lệch{' '}
                {fmt((Math.abs(target - 0.1) / 0.1) * 100, 1)}%.
              </p>
            )}
            {mixed && trials[1] && (
              <div className="feedback-banner feedback-banner--warn" style={{ marginTop: 8 }}>
                Lần 2 (metyl da cam): V = {fmt(trials[1].V)} ml → C = {fmt(concFromV(trials[1].V), 4)} N, sai{' '}
                {fmt((Math.abs(concFromV(trials[1].V) - params.Ca) / params.Ca) * 100, 0)}%. Metyl da cam đổi màu ở pH ≈ 4 khi CH₃COOH mới bị trung hoà rất ít – không dùng được cho axit yếu.
              </div>
            )}
          </div>
        )}
    </>
  );
  return (
    <section className="result-grid">
      <div className="detail-card">
        <h3>1. Số liệu chuẩn độ</h3>
        <table className="rp-table">
          <thead>
            <tr>
              <th>Lần</th>
              <th>Chỉ thị</th>
              <th>V NaOH</th>
              <th>
                C<sub>{acid}</sub>
              </th>
            </tr>
          </thead>
          <tbody>
            {trials.map((t, i) => (
              <tr key={i}>
                <td>
                  <strong>{i + 1}</strong>
                </td>
                <td>{INDICATORS[t.ind]?.name ?? '—'}</td>
                <td className="mono">{fmt(t.V)} ml</td>
                <td className="mono">{checked ? `${fmt(concFromV(t.V), 4)} N` : <span className="muted rp-pending">tự tính ↗</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 8 }}>
          V<sub>{acid}</sub> = {TIT.V_PIPET},00 ml · C<sub>NaOH</sub> = {TIT.C_NAOH} N
        </p>
        {!examMode && truthBox}
      </div>

      <div className="detail-card">
        <h3>2. Tự tính nồng độ {acid}</h3>
        {target !== null && (
          <CalcBlock
            exam={examMode}
            formulas={[String.raw`C_{\text{axit}}V_{\text{axit}} = C_{\ce{NaOH}}V_{\ce{NaOH}} \;\Rightarrow\; C_{\text{axit}} = \dfrac{0{,}1 \cdot V_{\ce{NaOH}}}{10{,}00}`]}
            intro={mixed ? 'Nồng độ đúng tính từ lần chuẩn độ với **phenolphtalein** (lần 1).' : String.raw`Nồng độ tính từ thể tích trung bình $\overline{V}$ của 2 lần.`}
            finalLabel={`C ${acid}`}
            finalUnit="N"
            onChecked={() => setChecked(true)}
            steps={
              mixed
                ? [
                    { note: 'Lần 1 – phenolphtalein', tex: String.raw`C_{PP} = \dfrac{0{,}1 \cdot ${tx(trials[0].V)}}{10}`, ans: target, unit: 'N', digits: 4, tol: 0.0006, main: true },
                    ...(trials[1]
                      ? [
                          { note: 'Lần 2 – metyl da cam', tex: String.raw`C_{MO} = \dfrac{0{,}1 \cdot ${tx(trials[1].V)}}{10}`, ans: concFromV(trials[1].V), unit: 'N', digits: 4, tol: 0.0006 },
                          {
                            note: 'Metyl da cam lệch bao nhiêu % so với phenolphtalein?',
                            tex: String.raw`\dfrac{|C_{MO} - C_{PP}|}{C_{PP}} \cdot 100`,
                            ans: (Math.abs(concFromV(trials[1].V) - target) / target) * 100,
                            unit: '%',
                            digits: 1,
                            tol: 1,
                          },
                        ]
                      : []),
                  ]
                : [
                    { note: 'Thể tích NaOH trung bình', tex: String.raw`\overline{V} = \dfrac{${Vs.map((x) => tx(x)).join(' + ')}}{${Vs.length}}`, ans: Vtb, unit: 'ml', digits: 2, tol: 0.006 },
                    { note: 'Nồng độ axit', tex: String.raw`C = \dfrac{0{,}1 \cdot ${tx(Vtb)}}{10}`, ans: C, unit: 'N', digits: 4, tol: 0.0006, main: true },
                    { note: 'Sai số tuyệt đối trung bình của thể tích', tex: String.raw`\Delta V = \dfrac{${Vs.map((x) => `|${tx(x)} - ${tx(Vtb)}|`).join(' + ')}}{${Vs.length}}`, ans: dV, unit: 'ml', digits: 3, tol: 0.0015 },
                    { note: String.raw`Sai số của nồng độ – kết quả ghi $C = \overline{C} \pm \Delta C$`, tex: String.raw`\Delta C = C \cdot \dfrac{\Delta V}{\overline{V}} = ${tx(C, 4)} \cdot \dfrac{${tx(dV, 3)}}{${tx(Vtb)}}`, ans: dC, unit: 'N', digits: 4, tol: 0.00006 },
                  ]
            }
          />
        )}
        {examMode && truthBox}
      </div>
      <Diagnosis
        mistakes={mistakes}
        examMode={examMode}
        onRetry={onRetry}
        cleanText="Quy trình chuẩn, không có lỗi thao tác. Sai lệch nhỏ còn lại đến từ việc nhận biết điểm cuối bằng mắt (±1 giọt ≈ 0,05 ml)."
      />
      <Notes subId={subId} />
    </section>
  );
}

export default function TitrationResultPanel({ labData, onRetry }) {
  if (!labData || !labData.completed) {
    return (
      <div className="detail-card">
        <h3>Chưa có dữ liệu thí nghiệm</h3>
        <p>Hãy hoàn thành mô phỏng trong Phòng thí nghiệm, sau đó quay lại đây để tính kết quả.</p>
      </div>
    );
  }
  return TIT_INFO[labData.subId].curve ? <CurveResult labData={labData} onRetry={onRetry} /> : <TitrResult labData={labData} onRetry={onRetry} />;
}
