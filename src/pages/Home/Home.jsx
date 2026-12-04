import ExperimentCard from '../../components/ExperimentCard/ExperimentCard';
import './Home.css';

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 260 220" aria-hidden="true">
      <defs>
        <linearGradient id="haLiq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ctp-pink)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ctp-mauve)' }} />
        </linearGradient>
        <linearGradient id="haLiq2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ctp-sky)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ctp-blue)' }} />
        </linearGradient>
        <clipPath id="haFlask">
          <path d="M104 40h32v52l42 78a12 12 0 0 1-10.6 17.6H72.6A12 12 0 0 1 62 170l42-78z" />
        </clipPath>
        <clipPath id="haTube">
          <rect x="190" y="70" width="26" height="118" rx="13" />
        </clipPath>
      </defs>
      <circle cx="130" cy="118" r="96" className="ha-halo" />
      {/* bình tam giác */}
      <g clipPath="url(#haFlask)">
        <rect x="50" y="120" width="140" height="80" fill="url(#haLiq)" opacity="0.85" />
        <path className="ha-wave" d="M40 122 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 v20 h-180z" fill="url(#haLiq)" />
      </g>
      <path d="M104 40h32v52l42 78a12 12 0 0 1-10.6 17.6H72.6A12 12 0 0 1 62 170l42-78z" className="ha-glass" />
      <rect x="98" y="32" width="44" height="10" rx="5" className="ha-rim" />
      <g className="ha-bubbles">
        <circle cx="112" cy="160" r="5" />
        <circle cx="132" cy="172" r="3.5" />
        <circle cx="122" cy="150" r="2.5" />
        <circle cx="140" cy="155" r="4" />
      </g>
      {/* ống nghiệm */}
      <g clipPath="url(#haTube)">
        <rect x="190" y="120" width="26" height="70" fill="url(#haLiq2)" opacity="0.9" />
      </g>
      <rect x="190" y="70" width="26" height="118" rx="13" className="ha-glass" />
      <rect x="186" y="64" width="34" height="8" rx="4" className="ha-rim" />
      {/* giọt rơi */}
      <path className="ha-drop" d="M44 58c0 6-4 10-9 10s-9-4-9-10c0-7 9-16 9-16s9 9 9 16z" />
      <circle cx="226" cy="40" r="6" className="ha-dot ha-dot--1" />
      <circle cx="36" cy="128" r="4" className="ha-dot ha-dot--2" />
    </svg>
  );
}

export default function Home({ experiments, progressMap, onSelectExperiment }) {
  return (
    <main className="container home-page">
      <section className="hero">
        <div className="hero-content">
          <span className="hero-eyebrow">Trường Đại học Bách khoa – ĐHQG TP.HCM (HCMUT)</span>
          <h1 className="hero-title">
            Virtual <span className="hero-grad">Chemistry</span> Lab
          </h1>
          <p className="hero-subtitle">
            Nền tảng mô phỏng phòng thí nghiệm Hóa đại cương 2D giúp sinh viên ôn tập quy trình thực hành, làm quen dụng cụ, quan sát hiện tượng và luyện tập xử
            lý số liệu trước kỳ thi.
          </p>
          <ul className="hero-feats">
            <li style={{ '--acc': 'var(--ctp-blue)' }}>
              <b>{experiments.length}</b> bài thí nghiệm
            </li>
            <li style={{ '--acc': 'var(--ctp-green)' }}>Luyện tập có gợi ý</li>
            <li style={{ '--acc': 'var(--ctp-mauve)' }}>Thi thử chấm điểm</li>
            <li style={{ '--acc': 'var(--ctp-peach)' }}>Tính toán từng bước</li>
          </ul>
        </div>
        <HeroArt />
        <div className="hero-notice">
          <strong>Lưu ý Giai đoạn 1 (Prototype):</strong> Giao diện đang sử dụng dữ liệu minh họa <strong>DEMO</strong> để kiểm thử trải nghiệm. Quy trình và số
          liệu chính thức sẽ được cập nhật theo tài liệu hướng dẫn thực hành HCMUT.
        </div>
      </section>

      <section className="experiments-section" aria-labelledby="exp-list-heading">
        <div className="section-header">
          <h2 id="exp-list-heading" className="section-title">
            Danh sách thí nghiệm (MVP)
          </h2>
          <span className="section-count">{experiments.length} bài thí nghiệm</span>
        </div>

        <div className="experiments-grid">
          {experiments.map((exp) => (
            <ExperimentCard
              key={exp.id}
              experiment={exp}
              progress={progressMap[exp.id]}
              onSelect={onSelectExperiment}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
