import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { lookOf } from '../../data/looks';
import LookIcon from '../../components/ExperimentCard/LookIcon';
import LabWorkspace from '../../components/LabWorkspace/LabWorkspace';
import Exp1Workspace from '../../components/LabWorkspace/Exp1Workspace';
import ReactionWorkspace from '../../components/LabWorkspace/ReactionWorkspace';
import KineticsWorkspace from '../../components/LabWorkspace/KineticsWorkspace';
import TitrationWorkspace from '../../components/LabWorkspace/TitrationWorkspace';
import DilutionWorkspace from '../../components/LabWorkspace/DilutionWorkspace';
import ResultPanel from '../../components/ResultPanel/ResultPanel';
import Exp1ResultPanel from '../../components/ResultPanel/Exp1ResultPanel';
import ReactionResultPanel from '../../components/ResultPanel/ReactionResultPanel';
import KineticsResultPanel from '../../components/ResultPanel/KineticsResultPanel';
import TitrationResultPanel from '../../components/ResultPanel/TitrationResultPanel';
import DilutionResultPanel from '../../components/ResultPanel/DilutionResultPanel';
import Quiz from '../../components/Quiz/Quiz';
import Tour from '../../components/Tour/Tour';
import DetailView from './DetailView';
import { buildTour } from '../../data/guides';
import { calculateM0C0FromMeasurements, createSessionParams } from '../../simulation/calorimetryEngine';
import './Experiment.css';

const TABS = [
  { id: 'detail', label: 'Lý thuyết & Quy trình' },
  { id: 'lab', label: 'Phòng thí nghiệm' },
  { id: 'result', label: 'Kết quả & Tính toán' },
  { id: 'quiz', label: 'Kiểm tra' },
];

export default function Experiment({ experiment, onSaveProgress }) {
  const [activeTab, setActiveTab] = useState(experiment.status === 'ready' ? 'lab' : 'detail');
  // chuyển tab: trượt theo hướng tab mới nằm bên trái/phải tab cũ
  const [tabDir, setTabDir] = useState('none');
  const goTab = (id) => {
    if (id === activeTab) return;
    setTabDir(TABS.findIndex((t) => t.id === id) > TABS.findIndex((t) => t.id === activeTab) ? 'next' : 'prev');
    setActiveTab(id);
  };
  // thanh chỉ báo tab trượt theo nút đang chọn
  const tabRefs = useRef({});
  const [ind, setInd] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[activeTab];
      if (el) setInd({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeTab]);
  const look = lookOf(experiment.id);
  const vt = (part) => ({ viewTransitionName: `${part}-${experiment.id}`, viewTransitionClass: part === 'xp' ? 'xp-box' : 'xp-part' });

  const [activeSubId, setActiveSubId] = useState(experiment.subExperiments?.[0]?.id || null);
  const [labDataBySub, setLabDataBySub] = useState({});
  const [runId, setRunId] = useState(0);
  const subKey = activeSubId || 'main';
  const activeSub = experiment.subExperiments?.find((x) => x.id === activeSubId) ?? null;

  // Tour hướng dẫn: tự mở lần đầu vào mỗi TN (bản đầy đủ cho TN đầu tiên của bài, rút gọn cho các TN sau)
  const [tour, setTour] = useState(null);
  const tourKey = `vcl-tour:${experiment.id}:${subKey}`;
  const openTour = useCallback((full) => setTour(buildTour(experiment, activeSub, full)), [experiment, activeSub]);
  useEffect(() => {
    if (activeTab !== 'lab' || experiment.status !== 'ready') return undefined;
    let seen = true;
    let anySeen = false;
    try {
      seen = localStorage.getItem(tourKey) === '1';
      anySeen = Object.keys(localStorage).some((k) => k.startsWith(`vcl-tour:${experiment.id}:`));
    } catch {
      /* localStorage bị chặn: bỏ qua tour tự động */
    }
    if (seen) return undefined;
    const t = setTimeout(() => {
      openTour(!anySeen);
      try {
        localStorage.setItem(tourKey, '1');
      } catch {
        /* bỏ qua */
      }
    }, 350);
    return () => clearTimeout(t);
  }, [activeTab, tourKey, experiment.id, experiment.status, openTour]);
  const labData = labDataBySub[subKey] || { completed: false };

  // Cùng một nhiệt lượng kế cho cả buổi: m₀c₀ thật & nhiệt độ phòng dùng chung TN1–TN4
  const [lab] = useState(() => {
    const p = createSessionParams();
    const r = (a, b, d = 4) => Number((a + Math.random() * (b - a)).toFixed(d));
    // Bài 4: nhiệt độ phòng ảnh hưởng hằng số tốc độ; Bài 8: cùng một chai HCl/CH₃COOH cho cả buổi
    return {
      ambient: p.ambient,
      trueM0c0: p.trueM0c0,
      kinFactor: r(0.9, 1.1, 3),
      hcl: r(0.092, 0.112),
      hclCurve: r(0.099, 0.104),
      acetic: r(0.085, 0.115),
      stockC: [0.5, 1, 2][Math.floor(Math.random() * 3)],
      finalFallback: r(0.097, 0.103),
    };
  });

  const tn1 = labDataBySub.tn1;
  const m0c0FromTn1 = tn1 ? calculateM0C0FromMeasurements(tn1.t1, tn1.t2, tn1.t3) : null;
  const fromTn1 = m0c0FromTn1 !== null && m0c0FromTn1 > 0;
  const m0c0ForRx = fromTn1 ? m0c0FromTn1 : lab.trueM0c0;
  // Kiểm tra cuối kì: Yêu cầu 2 chuẩn độ chính dung dịch đã pha ở Yêu cầu 1
  const finalAcid = labDataBySub.yc1?.titrC ?? lab.finalFallback;

  const handleCompleteLab = (data) => {
    setLabDataBySub((prev) => ({ ...prev, [subKey]: { ...data, completed: true } }));
    if (onSaveProgress) {
      const { samples: _samples, events: _events, ...summary } = data;
      onSaveProgress(experiment.id, { completed: true, [subKey]: summary });
    }
    setTabDir('next');
    setActiveTab('result');
  };

  const handleRetry = () => {
    setRunId((n) => n + 1);
    setTabDir('prev');
    setActiveTab('lab');
  };

  return (
    <main className="container exp-page" data-dir={tabDir}>
      <header className="xp-head" style={{ '--acc': `var(--ctp-${look.acc})`, ...vt('xp') }}>
        <span className="xp-icon" aria-hidden="true" style={vt('xpi')}>
          <LookIcon look={look} />
        </span>
        <div className="xp-head-main">
          <span className="xp-code" style={vt('xpc')}>
            {experiment.code}
          </span>
          <h1 style={vt('xpt')}>{experiment.title}</h1>
        </div>
        <div className="xp-head-right">
          {activeTab === 'lab' && experiment.status === 'ready' && (
            <button type="button" className="help-btn" onClick={() => openTour(true)}>
              <b>?</b> Hướng dẫn
            </button>
          )}
          <nav className="xp-sections" role="tablist" aria-label="Các phần thí nghiệm">
            {ind && <span className="xp-ind" aria-hidden="true" style={{ transform: `translate(${ind.left}px, ${ind.top}px)`, width: ind.width, height: ind.height }} />}
            {TABS.map((tab, i) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={activeTab === tab.id ? 'on' : ''}
                onClick={() => goTab(tab.id)}
                ref={(el) => (tabRefs.current[tab.id] = el)}
              >
                <span className="xp-num">{i + 1}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {tour && <Tour key={tour[0].title} steps={tour} onClose={() => setTour(null)} />}

      {experiment.subExperiments?.length > 0 && (
        <div className="xp-subs" aria-label="Chọn thí nghiệm con">
          {experiment.subExperiments.map((sub) => {
            const done = labDataBySub[sub.id]?.completed;
            return (
              <button key={sub.id} type="button" className={`xp-sub ${activeSubId === sub.id ? 'on' : ''}`} onClick={() => setActiveSubId(sub.id)}>
                <span className="xp-sub-code">{sub.code}</span>
                <span className="xp-sub-title">{sub.short ?? sub.title}</span>
                <span className={`xp-sub-state ${done ? 'done' : ''}`}>{done ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeTab === 'detail' && (
        <div className="tab-pane">
          <DetailView experiment={experiment} sub={activeSub} onStartLab={experiment.status === 'ready' ? () => goTab('lab') : null} />
        </div>
      )}

      {/* Phòng thí nghiệm luôn được giữ lại (chỉ ẩn) để xem tab khác rồi quay về vẫn làm tiếp / làm lại từng phần */}
      <div className="tab-pane" hidden={activeTab !== 'lab'}>
        {experiment.id === 'exp-01' ? (
          activeSubId === 'tn1' ? (
            <Exp1Workspace key={runId} lab={lab} onCompleteLab={handleCompleteLab} />
          ) : (
            <ReactionWorkspace key={`${activeSubId}-${runId}-${m0c0ForRx}`} subId={activeSubId} lab={{ ...lab, fromTn1 }} m0c0={m0c0ForRx} onCompleteLab={handleCompleteLab} />
          )
        ) : experiment.id === 'exp-02' ? (
          <KineticsWorkspace key={`${activeSubId}-${runId}`} subId={activeSubId} lab={lab} onCompleteLab={handleCompleteLab} />
        ) : experiment.id === 'exp-03' ? (
          <TitrationWorkspace key={`${activeSubId}-${runId}`} subId={activeSubId} lab={lab} onCompleteLab={handleCompleteLab} />
        ) : experiment.id === 'exp-final' ? (
          activeSubId === 'yc1' ? (
            <DilutionWorkspace key={`yc1-${runId}`} lab={lab} onCompleteLab={handleCompleteLab} />
          ) : (
            <TitrationWorkspace key={`yc2-${runId}-${finalAcid}`} subId="yc2" lab={{ ...lab, finalAcid }} onCompleteLab={handleCompleteLab} />
          )
        ) : (
          <LabWorkspace experiment={experiment} onCompleteLab={handleCompleteLab} />
        )}
      </div>

      {activeTab === 'result' && (
        <div className="tab-pane">
          {labData.completed && labData.redos > 0 && (
            <p className="redo-note">↺ Lần thực hành này có {labData.redos} lần làm lại. Khi thi thật, mỗi lần làm lại đều tốn thời gian và hoá chất.</p>
          )}

          {experiment.id === 'exp-01' ? (
            activeSubId === 'tn1' ? (
              <Exp1ResultPanel key="tn1" labData={labData} onRetry={handleRetry} />
            ) : (
              <ReactionResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
            )
          ) : experiment.id === 'exp-02' ? (
            <KineticsResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
          ) : experiment.id === 'exp-03' || (experiment.id === 'exp-final' && activeSubId === 'yc2') ? (
            <TitrationResultPanel key={subKey} labData={labData} onRetry={handleRetry} />
          ) : experiment.id === 'exp-final' ? (
            <DilutionResultPanel
              key={subKey}
              labData={labData}
              onRetry={handleRetry}
              onNext={() => {
                setActiveSubId('yc2');
                goTab('lab');
                window.scrollTo({ top: 0 });
              }}
            />
          ) : (
            <ResultPanel experimentId={experiment.id} labData={labData} />
          )}
        </div>
      )}

      {activeTab === 'quiz' && (
        <div className="tab-pane">
          <Quiz questions={experiment.sampleQuiz} onCompleteQuiz={(score, total) => onSaveProgress?.(experiment.id, { quizScore: `${score}/${total}` })} />
        </div>
      )}
    </main>
  );
}
