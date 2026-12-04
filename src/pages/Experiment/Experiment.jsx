import { useState } from 'react';
import LabWorkspace from '../../components/LabWorkspace/LabWorkspace';
import Exp1Workspace from '../../components/LabWorkspace/Exp1Workspace';
import ReactionWorkspace from '../../components/LabWorkspace/ReactionWorkspace';
import KineticsWorkspace from '../../components/LabWorkspace/KineticsWorkspace';
import TitrationWorkspace from '../../components/LabWorkspace/TitrationWorkspace';
import ResultPanel from '../../components/ResultPanel/ResultPanel';
import Exp1ResultPanel from '../../components/ResultPanel/Exp1ResultPanel';
import ReactionResultPanel from '../../components/ResultPanel/ReactionResultPanel';
import KineticsResultPanel from '../../components/ResultPanel/KineticsResultPanel';
import TitrationResultPanel from '../../components/ResultPanel/TitrationResultPanel';
import Quiz from '../../components/Quiz/Quiz';
import { calculateM0C0FromMeasurements, createSessionParams } from '../../simulation/calorimetryEngine';
import './Experiment.css';

const TABS = [
  { id: 'detail', label: 'Lý thuyết & Quy trình' },
  { id: 'lab', label: 'Phòng thí nghiệm' },
  { id: 'result', label: 'Kết quả & Tính toán' },
  { id: 'quiz', label: 'Kiểm tra' },
];

export default function Experiment({ experiment, onSaveProgress }) {
  const [activeTab, setActiveTab] = useState(
    experiment.status === 'ready' ? 'lab' : 'detail'
  );
  const [activeSubId, setActiveSubId] = useState(
    experiment.subExperiments?.[0]?.id || null
  );
  const [labDataBySub, setLabDataBySub] = useState({});
  const [runId, setRunId] = useState(0);
  const subKey = activeSubId || 'main';
  const labData = labDataBySub[subKey] || { completed: false };

  // Cùng một nhiệt lượng kế cho cả buổi: m₀c₀ thật & nhiệt độ phòng dùng chung TN1–TN4
  const [lab] = useState(() => {
    const p = createSessionParams();
    const r = (a, b, d = 4) => Number((a + Math.random() * (b - a)).toFixed(d));
    // Bài 4: nhiệt độ phòng ảnh hưởng hằng số tốc độ; Bài 8: cùng một chai HCl/CH₃COOH cho cả buổi
    return { ambient: p.ambient, trueM0c0: p.trueM0c0, kinFactor: r(0.9, 1.1, 3), hcl: r(0.092, 0.112), hclCurve: r(0.099, 0.104), acetic: r(0.085, 0.115) };
  });

  const tn1 = labDataBySub.tn1;
  const m0c0FromTn1 = tn1 ? calculateM0C0FromMeasurements(tn1.t1, tn1.t2, tn1.t3) : null;
  const fromTn1 = m0c0FromTn1 !== null && m0c0FromTn1 > 0;
  const m0c0ForRx = fromTn1 ? m0c0FromTn1 : lab.trueM0c0;

  const handleCompleteLab = (data) => {
    setLabDataBySub((prev) => ({ ...prev, [subKey]: { ...data, completed: true } }));
    if (onSaveProgress) {
      const { samples: _samples, events: _events, ...summary } = data;
      onSaveProgress(experiment.id, { completed: true, [subKey]: summary });
    }
    setActiveTab('result');
  };

  const handleRetry = () => {
    setRunId((n) => n + 1);
    setActiveTab('lab');
  };

  return (
    <main className="container exp-page">
      <header className="xp-head">
        <div className="xp-head-main">
          <span className="xp-code">{experiment.code}</span>
          <h1>{experiment.title}</h1>
        </div>
        <nav className="xp-sections" role="tablist" aria-label="Các phần thí nghiệm">
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'on' : ''}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="xp-num">{i + 1}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {experiment.subExperiments?.length > 0 && (
        <div className="xp-subs" aria-label="Chọn thí nghiệm con">
          {experiment.subExperiments.map((sub) => {
            const done = labDataBySub[sub.id]?.completed;
            return (
              <button
                key={sub.id}
                type="button"
                className={`xp-sub ${activeSubId === sub.id ? 'on' : ''}`}
                onClick={() => setActiveSubId(sub.id)}
              >
                <span className="xp-sub-code">{sub.code}</span>
                <span className="xp-sub-title">{sub.short ?? sub.title}</span>
                <span className={`xp-sub-state ${done ? 'done' : ''}`}>{done ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeTab === 'detail' && (
        <section className="detail-grid">
          <div className="detail-card">
            <h3>1. Mục tiêu thực hành</h3>
            <ul>
              {experiment.objectives.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="detail-card">
            <h3>2. Kiến thức lý thuyết cần nhớ</h3>
            <p>{experiment.theory}</p>
          </div>

          <div className="detail-card">
            <h3>3. Phương trình hóa học</h3>
            <p className="mono equation-box">{experiment.equation}</p>
          </div>

          <div className="detail-card">
            <h3>4. Dụng cụ và hóa chất</h3>
            <ul>
              {experiment.equipment.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="detail-card">
            <h3>5. Quy trình thực hiện</h3>
            <ol>
              {experiment.steps.map((s) => (
                <li key={s.id}>
                  <strong>{s.title}:</strong> {s.instruction}
                </li>
              ))}
            </ol>
          </div>

          <div className="detail-card detail-card--safety">
            <h3>6. Lưu ý an toàn</h3>
            <ul>
              {experiment.safety.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {activeTab === 'lab' &&
        (experiment.id === 'exp-01' ? (
          activeSubId === 'tn1' ? (
            <Exp1Workspace key={runId} lab={lab} onCompleteLab={handleCompleteLab} />
          ) : (
            <ReactionWorkspace
              key={`${activeSubId}-${runId}-${m0c0ForRx}`}
              subId={activeSubId}
              lab={{ ...lab, fromTn1 }}
              m0c0={m0c0ForRx}
              onCompleteLab={handleCompleteLab}
            />
          )
        ) : experiment.id === 'exp-02' ? (
          <KineticsWorkspace key={`${activeSubId}-${runId}`} subId={activeSubId} lab={lab} onCompleteLab={handleCompleteLab} />
        ) : experiment.id === 'exp-03' ? (
          <TitrationWorkspace key={`${activeSubId}-${runId}`} subId={activeSubId} lab={lab} onCompleteLab={handleCompleteLab} />
        ) : (
          <LabWorkspace
            experiment={experiment}
            onCompleteLab={handleCompleteLab}
          />
        ))}

      {activeTab === 'result' &&
        (experiment.id === 'exp-01' ? (
          activeSubId === 'tn1' ? (
            <Exp1ResultPanel key="tn1" labData={labData} onRetry={handleRetry} />
          ) : (
            <ReactionResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
          )
        ) : experiment.id === 'exp-02' ? (
          <KineticsResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
        ) : experiment.id === 'exp-03' ? (
          <TitrationResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
        ) : (
          <ResultPanel
            experimentId={experiment.id}
            labData={labData}
          />
        ))}

      {activeTab === 'quiz' && (
        <Quiz
          questions={experiment.sampleQuiz}
          onCompleteQuiz={(score, total) =>
            onSaveProgress?.(experiment.id, { quizScore: `${score}/${total}` })
          }
        />
      )}
    </main>
  );
}
