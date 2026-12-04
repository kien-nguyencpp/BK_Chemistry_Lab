import './ExperimentCard.css';

export default function ExperimentCard({ experiment, progress, onSelect }) {
  const isReady = experiment.status === 'ready';

  return (
    <article className={`exp-card ${isReady ? 'exp-card--ready' : ''}`}>
      <div className="exp-card-header">
        <span className="exp-code mono">{experiment.code}</span>
        <span
          className={`exp-status ${
            isReady ? 'exp-status--ready' : 'exp-status--soon'
          }`}
        >
          {experiment.statusLabel}
        </span>
      </div>

      <h3 className="exp-title">{experiment.title}</h3>
      <p className="exp-desc">{experiment.shortDesc}</p>

      <div className="exp-card-footer">
        {progress?.completed ? (
          <span className="exp-progress-tag">✓ Đã thử nghiệm</span>
        ) : (
          <span className="exp-demo-tag">Dữ liệu DEMO</span>
        )}

        <button
          type="button"
          className={`btn ${isReady ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onSelect(experiment.id)}
        >
          {isReady ? 'Bắt đầu thực hành' : 'Xem khung nội dung'}
        </button>
      </div>
    </article>
  );
}
