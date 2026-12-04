import { Component, Suspense, lazy, useRef } from 'react';
import ExperimentCard from '../../components/ExperimentCard/ExperimentCard';
import LookIcon from '../../components/ExperimentCard/LookIcon';
import { lookOf } from '../../data/looks';
import { Backdrop, CountUp, RotatingWord } from './HomeFx';
import { useParallax } from './useParallax';
import './Home.css';

// tải riêng three.js – trang chủ hiện hình SVG trước, có 3D thì thay vào
const Erlen3D = lazy(() => import('../../components/Erlen3D/Erlen3D'));

/** Máy không có WebGL -> giữ hình SVG */
class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const WORDS = ['chuẩn độ', 'pha loãng', 'đo nhiệt', 'bấm giờ'];

/* Công thức "bay" quanh bình – mỗi thẻ là lối tắt vào bài tương ứng */
const CHIPS = [
  {
    id: 'exp-01',
    label: 'Nhiệt phản ứng',
    pos: 1,
    f: (
      <>
        Q = m·c·Δ<i>t</i>
      </>
    ),
  },
  {
    id: 'exp-02',
    label: 'Bậc phản ứng',
    pos: 2,
    f: (
      <>
        v = k[A]<sup>m</sup>[B]<sup>n</sup>
      </>
    ),
  },
  {
    id: 'exp-03',
    label: 'Chuẩn độ',
    pos: 3,
    f: (
      <>
        N<sub>A</sub>V<sub>A</sub> = N<sub>B</sub>V<sub>B</sub>
      </>
    ),
  },
  {
    id: 'exp-final',
    label: 'Pha loãng',
    pos: 4,
    f: (
      <>
        C<sub>0</sub>V<sub>0</sub> = C·V
      </>
    ),
  },
];

const PATH = [
  { acc: 'blue', title: 'Xem nhanh lý thuyết', text: 'Công thức và các bước, gói gọn trong một trang.' },
  { acc: 'green', title: 'Luyện tập', text: 'Có gợi ý. Sai bước nào, làm lại bước đó.' },
  { acc: 'mauve', title: 'Thi thử', text: 'Tự làm từ đầu đến cuối, hệ thống chấm điểm.' },
  { acc: 'peach', title: 'Tự tính kết quả', text: 'Tính từ chính số liệu bạn vừa đo.' },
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

export default function Home({ experiments, progressMap, onSelectExperiment, morphId }) {
  const totalSubs = experiments.reduce((n, e) => n + (e.subExperiments?.length ?? 0), 0);
  const final = experiments.find((e) => e.id === 'exp-final');
  const stage = useRef(null);
  useParallax(stage);
  const toList = () => document.getElementById('exp-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <main className="container home-page">
      <Backdrop />

      <section className="hero">
        <div className="hero-content">
          <span className="hero-eyebrow">
            <i /> Thực hành Hóa đại cương
          </span>
          <h1 className="hero-title">
            <span className="hero-line">
              Thử <RotatingWord words={WORDS} />
            </span>
            <span className="hero-line">trước khi vào phòng thi.</span>
          </h1>
          <p className="hero-subtitle">Kéo, rót, đọc vạch như ở phòng lab thật. Làm sai thì làm lại, không tốn giọt hoá chất nào.</p>
          <div className="hero-cta">
            <button type="button" className="cta cta--main" onClick={toList}>
              Vào phòng lab <span aria-hidden="true">↓</span>
            </button>
            {final && (
              <button type="button" className="cta" onClick={() => onSelectExperiment(final.id)}>
                Thử đề cuối kì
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
              <dt>thí nghiệm</dt>
              <dd>
                <CountUp to={totalSubs} />
              </dd>
            </div>
            <div>
              <dt>chế độ luyện & thi</dt>
              <dd>
                <CountUp to={2} />
              </dd>
            </div>
          </dl>
        </div>

        <div className="hero-stage" ref={stage}>
          <div className="stage-deco" aria-hidden="true">
            <i className="stage-glow" />
            <i className="stage-ring stage-ring--1" />
            <i className="stage-ring stage-ring--2" />
          </div>
          <Fallback fallback={<HeroArt />}>
            <Suspense fallback={<HeroArt />}>
              <Erlen3D />
            </Suspense>
          </Fallback>
          {CHIPS.map((c) => {
            const look = lookOf(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={`fchip fchip--${c.pos}`}
                style={{ '--acc': `var(--ctp-${look.acc})` }}
                onClick={() => onSelectExperiment(c.id)}
                title={`Mở bài: ${c.label}`}
              >
                <span className="fchip-ic" aria-hidden="true">
                  <LookIcon look={look} size={18} />
                </span>
                <span className="fchip-txt">
                  <small>{c.label}</small>
                  <b>{c.f}</b>
                </span>
              </button>
            );
          })}
          <span className="stage-hint" aria-hidden="true">
            <b>↔</b>
            Kéo để lắc bình
          </span>
        </div>
      </section>

      <section id="exp-list" className="experiments-section" aria-labelledby="exp-list-heading">
        <div className="section-header">
          <h2 id="exp-list-heading" className="section-title">
            Chọn bài để bắt đầu
          </h2>
        </div>

        <div className="experiments-grid">
          {experiments.map((exp) => (
            <ExperimentCard key={exp.id} experiment={exp} progress={progressMap[exp.id]} morph={morphId === exp.id} onSelect={onSelectExperiment} />
          ))}
        </div>
      </section>

      <section aria-labelledby="path-heading">
        <div className="section-header">
          <h2 id="path-heading" className="section-title">
            Ôn một bài trong 4 bước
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

      <p className="hero-notice">Mol · Phòng lab Hóa đại cương</p>
    </main>
  );
}
