import ExperimentCard from '../../components/ExperimentCard/ExperimentCard';
import { Backdrop, CountUp, RotatingWord } from './HomeFx';
import './Home.css';

const WORDS = ['pha loãng', 'chuẩn độ', 'nhiệt phản ứng', 'bậc phản ứng'];

const PATH = [
  { acc: 'blue', title: 'Đọc lý thuyết', text: 'Công thức, phản ứng và quy trình tóm tắt trên một trang.' },
  { acc: 'green', title: 'Luyện tập', text: 'Có gợi ý từng bước; làm sai thì làm lại đúng bước đó.' },
  { acc: 'mauve', title: 'Thi thử', text: 'Tự thao tác, mọi sai sót làm lệch số liệu và được chấm.' },
  { acc: 'peach', title: 'Tính & kiểm tra', text: 'Xử lý chính số liệu bạn vừa đo, rồi làm câu hỏi ôn.' },
];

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
  const totalSubs = experiments.reduce((n, e) => n + (e.subExperiments?.length ?? 0), 0);
  const final = experiments.find((e) => e.id === 'exp-final');
  const toList = () => document.getElementById('exp-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <main className="container home-page">
      <Backdrop />

      <section className="hero">
        <div className="hero-content">
          <span className="hero-eyebrow">
            <i /> Hóa đại cương · ĐH Bách khoa – ĐHQG TP.HCM
          </span>
          <h1 className="hero-title">
            <span className="hero-line">Phòng thí nghiệm ảo</span>
            <span className="hero-line">
              ôn thi <RotatingWord words={WORDS} />
            </span>
          </h1>
          <p className="hero-subtitle">Tập thao tác trên bàn thí nghiệm 2D, đọc số liệu qua kính lúp và tự tính kết quả trước khi bước vào phòng thi thực hành.</p>
          <div className="hero-cta">
            <button type="button" className="cta cta--main" onClick={toList}>
              Chọn bài thực hành <span aria-hidden="true">↓</span>
            </button>
            {final && (
              <button type="button" className="cta" onClick={() => onSelectExperiment(final.id)}>
                Làm thử đề cuối kì
              </button>
            )}
          </div>
          <dl className="hero-stats">
            <div>
              <dt>bài thực hành</dt>
              <dd>
                <CountUp to={experiments.length} />
              </dd>
            </div>
            <div>
              <dt>thí nghiệm & yêu cầu</dt>
              <dd>
                <CountUp to={totalSubs} />
              </dd>
            </div>
            <div>
              <dt>chế độ: luyện và thi</dt>
              <dd>
                <CountUp to={2} />
              </dd>
            </div>
          </dl>
        </div>

        <div className="hero-stage">
          <HeroArt />
          <span className="float-chip float-chip--1">C₀V₀ = C·V</span>
          <span className="float-chip float-chip--2">Q = m·c·Δt</span>
          <span className="float-chip float-chip--3">v = k[A]ᵐ[B]ⁿ</span>
        </div>
      </section>

      <section id="exp-list" className="experiments-section" aria-labelledby="exp-list-heading">
        <div className="section-header">
          <h2 id="exp-list-heading" className="section-title">
            Danh sách thí nghiệm
          </h2>
          <span className="section-count">{experiments.length} bài thí nghiệm</span>
        </div>

        <div className="experiments-grid">
          {experiments.map((exp) => (
            <ExperimentCard key={exp.id} experiment={exp} progress={progressMap[exp.id]} onSelect={onSelectExperiment} />
          ))}
        </div>
      </section>

      <section aria-labelledby="path-heading">
        <div className="section-header">
          <h2 id="path-heading" className="section-title">
            Lộ trình ôn một bài
          </h2>
        </div>
        <ol className="path">
          {PATH.map((p, i) => (
            <li key={p.title} style={{ '--acc': `var(--ctp-${p.acc})` }}>
              <b>{i + 1}</b>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="hero-notice">
        <strong>Bản thử nghiệm:</strong> giao diện đang dùng dữ liệu minh họa <strong>DEMO</strong>. Quy trình và số liệu chính thức sẽ được cập nhật theo tài liệu hướng dẫn thực hành HCMUT.
      </p>
    </main>
  );
}
