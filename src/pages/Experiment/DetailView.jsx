/**
 * Trang "Lý thuyết & Quy trình" dạng đọc nhanh:
 *   [Tổng quan + mục tiêu] [Phương trình phản ứng]
 *   [Lý thuyết cốt lõi + công thức] [Quy trình của TN đang chọn]
 *   [Dụng cụ & hóa chất] [An toàn]
 */
import { RichText, Tex } from '../../components/Math/Tex';
import { GUIDES } from '../../data/guides';

export default function DetailView({ experiment, sub, onStartLab }) {
  const g = GUIDES[experiment.id];
  const proc = g?.procedure?.[sub?.id] ?? experiment.steps.map((s) => ({ t: s.title, d: s.instruction }));

  return (
    <section className="dv">
      <div className="dv-card dv-overview">
        <h3>
          <span className="dv-ico">🎯</span> Tổng quan
        </h3>
        {g && <RichText as="p" className="dv-brief" text={g.brief} />}
        <ul className="dv-goals">
          {experiment.objectives.map((o, k) => (
            <li key={k}>{o}</li>
          ))}
        </ul>
      </div>

      <div className="dv-card">
        <h3>
          <span className="dv-ico">⚗️</span> Phương trình phản ứng
        </h3>
        <div className="dv-reactions">
          {(g?.reactions ?? [experiment.equation]).map((r, k) => (
            <div key={k} className="dv-eq">
              <Tex block>{g ? r : `\\text{${r}}`}</Tex>
            </div>
          ))}
        </div>
        {g?.tables?.[sub?.id] && (
          <div className={`dv-table ${g.tables[sub.id].text ? 'dv-table--text' : ''}`}>
            <RichText as="div" className="dv-table-h" text={g.tables[sub.id].title} />
            <table>
              <thead>
                <tr>
                  {g.tables[sub.id].head.map((h) => (
                    <RichText key={h} as="th" text={h} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.tables[sub.id].rows.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, k) => (
                      <td key={k}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {g.tables[sub.id].note && <RichText as="p" className="dv-note" text={g.tables[sub.id].note} />}
          </div>
        )}
        {g?.indicators && (
          <div className="dv-inds">
            {g.indicators.map((ind) => (
              <div key={ind.name} className="dv-ind">
                <div className="dv-ind-name">
                  <strong>{ind.name}</strong>
                  <span>{ind.range}</span>
                </div>
                <div className="dv-ind-bar" style={{ background: `linear-gradient(90deg, ${ind.fromColor}, ${ind.toColor})` }} />
                <div className="dv-ind-lbl">
                  <span>{ind.from}</span>
                  <span>{ind.to}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="dv-card">
        <h3>
          <span className="dv-ico">📘</span> Lý thuyết cốt lõi
        </h3>
        {g ? (
          <>
            <ul className="dv-points">
              {g.keyPoints.map((p, k) => (
                <RichText key={k} as="li" text={p} />
              ))}
            </ul>
            <div className="dv-formulas">
              {g.formulas.map((f) => (
                <div key={f.label} className="dv-formula">
                  <span>{f.label}</span>
                  <Tex block>{f.tex}</Tex>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p>{experiment.theory}</p>
        )}
      </div>

      <div className="dv-card dv-proc">
        <h3>
          <span className="dv-ico">🧪</span> Quy trình {sub ? <span className="dv-tag">{sub.code}</span> : null}
          {sub && <small>{sub.short ?? sub.title}</small>}
        </h3>
        <ol className="dv-steps">
          {proc.map((s, k) => (
            <li key={k}>
              <span className="dv-step-n">{k + 1}</span>
              <div>
                <RichText as="div" className="dv-step-t" text={s.t} />
                <RichText as="div" className="dv-step-d" text={s.d} />
              </div>
            </li>
          ))}
        </ol>
        {onStartLab && (
          <button type="button" className="dv-cta" onClick={onStartLab}>
            Vào phòng thí nghiệm {sub?.code} →
          </button>
        )}
      </div>

      <div className="dv-card">
        <h3>
          <span className="dv-ico">🧰</span> Dụng cụ & hóa chất
        </h3>
        <ul className="dv-list">
          {experiment.equipment.map((e, k) => (
            <li key={k}>{e}</li>
          ))}
        </ul>
      </div>

      <div className="dv-card dv-safety">
        <h3>
          <span className="dv-ico">⚠️</span> An toàn
        </h3>
        <ul className="dv-list">
          {experiment.safety.map((e, k) => (
            <li key={k}>{e}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
