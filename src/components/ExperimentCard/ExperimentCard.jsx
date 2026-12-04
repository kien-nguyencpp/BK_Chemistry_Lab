import './ExperimentCard.css';

/* Mỗi bài một màu nhấn Catppuccin + biểu tượng riêng */
const LOOK = {
  'exp-01': {
    acc: 'peach',
    icon: (
      <>
        <path d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" />
        <path d="M12 9v6" />
        <circle cx="12" cy="17" r="1.6" fill="currentColor" stroke="none" />
      </>
    ),
  },
  'exp-02': {
    acc: 'teal',
    icon: (
      <>
        <circle cx="12" cy="13.5" r="7.5" />
        <path d="M12 13.5V9.5M10 2.5h4M18.5 6l1.4-1.4" />
      </>
    ),
  },
  'exp-03': {
    acc: 'pink',
    icon: (
      <>
        <path d="M10 2.5h4M11 2.5v6L6 19a1.6 1.6 0 0 0 1.4 2.4h9.2A1.6 1.6 0 0 0 18 19l-5-10.5v-6" />
        <path d="M8.2 15h7.6" />
      </>
    ),
  },
  'exp-final': {
    acc: 'mauve',
    icon: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 4V2.8h6V4M8.5 12.5l2.4 2.4 4.6-4.8" />
      </>
    ),
  },
};

/* quầng sáng đi theo con trỏ trên thẻ */
function spotlight(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

export default function ExperimentCard({ experiment, progress, onSelect }) {
  const isReady = experiment.status === 'ready';
  const look = LOOK[experiment.id] ?? { acc: 'blue', icon: LOOK['exp-03'].icon };

  return (
    <article
      onPointerMove={spotlight}
      className={`exp-card ${isReady ? 'exp-card--ready' : ''}`} style={{ '--acc': `var(--ctp-${look.acc})` }}>
      <i className="exp-spot" aria-hidden="true" />
      <div className="exp-card-top">
        <span className="exp-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            {look.icon}
          </svg>
        </span>
        <span className={`exp-status ${isReady ? 'exp-status--ready' : 'exp-status--soon'}`}>{experiment.statusLabel}</span>
      </div>

      <span className="exp-code">{experiment.code}</span>
      <h3 className="exp-title">{experiment.title}</h3>
      <p className="exp-desc">{experiment.shortDesc}</p>

      <div className="exp-card-footer">
        {progress?.completed ? <span className="exp-progress-tag">✓ Đã thử nghiệm</span> : <span className="exp-demo-tag">Dữ liệu DEMO</span>}

        <button type="button" className={`btn ${isReady ? 'btn-primary' : 'btn-secondary'}`} onClick={() => onSelect(experiment.id)}>
          {isReady ? 'Bắt đầu thực hành' : 'Xem khung nội dung'}
          <span aria-hidden="true" className="btn-arrow">→</span>
        </button>
      </div>
    </article>
  );
}
