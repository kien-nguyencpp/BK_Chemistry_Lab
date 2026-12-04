import { lookOf } from '../../data/looks';
import LookIcon from './LookIcon';
import './ExperimentCard.css';

/* quầng sáng đi theo con trỏ trên thẻ */
function spotlight(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

export default function ExperimentCard({ experiment, progress, onSelect, morph = false }) {
  const isReady = experiment.status === 'ready';
  const look = lookOf(experiment.id);
  const vt = (part) => (morph ? { viewTransitionName: `${part}-${experiment.id}`, viewTransitionClass: part === 'xp' ? 'xp-box' : 'xp-part' } : undefined);

  return (
    <article onPointerMove={spotlight} className={`exp-card ${isReady ? 'exp-card--ready' : ''}`} style={{ '--acc': `var(--ctp-${look.acc})`, ...vt('xp') }}>
      <i className="exp-spot" aria-hidden="true" />
      <div className="exp-card-top">
        <span className="exp-icon" aria-hidden="true" style={vt('xpi')}>
          <LookIcon look={look} />
        </span>
        <span className={`exp-status ${isReady ? 'exp-status--ready' : 'exp-status--soon'}`}>
          {isReady ? `${experiment.subExperiments?.length ?? 0} ${experiment.id === 'exp-final' ? 'yêu cầu' : 'thí nghiệm'}` : experiment.statusLabel}
        </span>
      </div>

      <span className="exp-code" style={vt('xpc')}>
        {experiment.code}
      </span>
      <h3 className="exp-title" style={vt('xpt')}>
        {experiment.title}
      </h3>
      <p className="exp-desc">{look.hook ?? experiment.shortDesc}</p>

      <div className="exp-card-footer">
        {progress?.completed ? <span className="exp-progress-tag">✓ Đã hoàn thành</span> : <span className="exp-todo-tag">Chưa làm</span>}

        <button type="button" className={`btn ${isReady ? 'btn-primary' : 'btn-secondary'}`} onClick={() => onSelect(experiment.id)}>
          {isReady ? 'Bắt đầu' : 'Xem khung nội dung'}
          <span aria-hidden="true" className="btn-arrow">
            →
          </span>
        </button>
      </div>
    </article>
  );
}
