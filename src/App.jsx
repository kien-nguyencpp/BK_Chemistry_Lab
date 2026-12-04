import { useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar/Navbar';
import Home from './pages/Home/Home';
import Experiment from './pages/Experiment/Experiment';
import experimentsData from './data/experiments/experiments.json';
import { withTransition } from './utils/transition';
import { loadProgress, saveExperimentProgress } from './utils/storage/labStorage';

export default function App() {
  const [selectedExpId, setSelectedExpId] = useState(null);
  // chỉ thẻ đang mở/vừa đóng mới mang view-transition-name – thẻ khác không bị chụp thành "bóng" bay qua
  const [vtId, setVtId] = useState(null);
  const [progressMap, setProgressMap] = useState(() => loadProgress());

  const activeExperiment = experimentsData.find((e) => e.id === selectedExpId) || null;

  const handleSaveProgress = (expId, data) => {
    const updated = saveExperimentProgress(expId, data);
    setProgressMap(updated);
  };

  const go = (id) =>
    withTransition(
      () => {
        setSelectedExpId(id);
        window.scrollTo(0, 0);
      },
      id ? 'forward' : 'back',
      () => setVtId(id ?? selectedExpId),
    );

  return (
    <div className="app-shell">
      <Navbar activeExperiment={activeExperiment} onNavigateHome={() => go(null)} />

      <ErrorBoundary key={selectedExpId ?? 'home'} onHome={selectedExpId ? () => setSelectedExpId(null) : null}>
        {activeExperiment ? (
          <Experiment key={activeExperiment.id} experiment={activeExperiment} onSaveProgress={handleSaveProgress} />
        ) : (
          <Home experiments={experimentsData} progressMap={progressMap} morphId={vtId} onSelectExperiment={go} />
        )}
      </ErrorBoundary>
    </div>
  );
}
