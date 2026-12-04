import { useState } from 'react';
import LabWorkspace from '../../components/LabWorkspace/LabWorkspace';
import Exp1Workspace from '../../components/LabWorkspace/Exp1Workspace';
import Bai2SubWorkspace from '../../components/LabWorkspace/Bai2SubWorkspace';
import ResultPanel from '../../components/ResultPanel/ResultPanel';
import Exp1ResultPanel from '../../components/ResultPanel/Exp1ResultPanel';
import Bai2SubResultPanel from '../../components/ResultPanel/Bai2SubResultPanel';
import Quiz from '../../components/Quiz/Quiz';
import './Experiment.css';

const TABS = [
  { id: 'detail', label: '1. Lý thuyết & Quy trình' },
  { id: 'lab', label: '2. Phòng thí nghiệm 2D' },
  { id: 'result', label: '3. Kết quả & Tính toán' },
  { id: 'quiz', label: '4. Kiểm tra kiến thức' },
];

export default function Experiment({ experiment, onSaveProgress }) {
  const [activeTab, setActiveTab] = useState(
    experiment.status === 'ready' ? 'lab' : 'detail'
  );
  const [activeSubId, setActiveSubId] = useState(
    experiment.subExperiments?.[0]?.id || null
  );
  const [labData, setLabData] = useState({
    completed: false,
  });

  const handleCompleteLab = (data) => {
    setLabData({ ...data, completed: true });
    if (onSaveProgress) {
      onSaveProgress(experiment.id, { completed: true, ...data });
    }
    setActiveTab('result');
  };

  return (
    <main className="container exp-page">
      <header className="exp-page-header">
        <div className="exp-page-meta">
          <span className="exp-code mono">{experiment.code}</span>
          <span className="demo-badge">Dữ liệu DEMO</span>
        </div>
        <h1 className="exp-page-title">{experiment.title}</h1>
        <p className="exp-page-note">{experiment.demoNote}</p>
      </header>

      {experiment.subExperiments?.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
          aria-label="Chọn thí nghiệm con"
        >
          {experiment.subExperiments.map((sub) => (
            <button
              key={sub.id}
              type="button"
              className={`exp-tab ${activeSubId === sub.id ? 'exp-tab--active' : ''}`}
              onClick={() => setActiveSubId(sub.id)}
            >
              {sub.code}: {sub.title}
            </button>
          ))}
        </div>
      )}

      <div className="exp-tabs" role="tablist" aria-label="Các phần thí nghiệm">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`exp-tab ${activeTab === tab.id ? 'exp-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
            <Exp1Workspace
              experiment={experiment}
              onCompleteLab={handleCompleteLab}
            />
          ) : (
            <Bai2SubWorkspace
              key={activeSubId}
              subId={activeSubId}
              onCompleteLab={handleCompleteLab}
            />
          )
        ) : (
          <LabWorkspace
            experiment={experiment}
            onCompleteLab={handleCompleteLab}
          />
        ))}

      {activeTab === 'result' &&
        (experiment.id === 'exp-01' ? (
          activeSubId === 'tn1' ? (
            <Exp1ResultPanel labData={labData} />
          ) : (
            <Bai2SubResultPanel labData={labData} />
          )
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
