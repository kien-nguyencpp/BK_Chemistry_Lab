import { useState } from 'react';
import Navbar from './components/Navbar/Navbar';
import Home from './pages/Home/Home';
import Experiment from './pages/Experiment/Experiment';
import experimentsData from './data/experiments/experiments.json';
import { loadProgress, saveExperimentProgress } from './utils/storage/labStorage';

export default function App() {
  const [selectedExpId, setSelectedExpId] = useState(null);
  const [progressMap, setProgressMap] = useState(() => loadProgress());

  const activeExperiment = experimentsData.find((e) => e.id === selectedExpId) || null;

  const handleSaveProgress = (expId, data) => {
    const updated = saveExperimentProgress(expId, data);
    setProgressMap(updated);
  };

  return (
    <div className="app-shell">
      <Navbar
        activeExperiment={activeExperiment}
        onNavigateHome={() => setSelectedExpId(null)}
      />

      {activeExperiment ? (
        <Experiment
          key={activeExperiment.id}
          experiment={activeExperiment}
          onSaveProgress={handleSaveProgress}
        />
      ) : (
        <Home
          experiments={experimentsData}
          progressMap={progressMap}
          onSelectExperiment={(id) => setSelectedExpId(id)}
        />
      )}
    </div>
  );
}
