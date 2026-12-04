import ExperimentCard from '../../components/ExperimentCard/ExperimentCard';
import './Home.css';

export default function Home({ experiments, progressMap, onSelectExperiment }) {
  return (
    <main className="container home-page">
      <section className="hero">
        <div className="hero-content">
          <span className="hero-eyebrow">
            Trường Đại học Bách khoa – ĐHQG TP.HCM (HCMUT)
          </span>
          <h1 className="hero-title">Virtual Chemistry Lab</h1>
          <p className="hero-subtitle">
            Nền tảng mô phỏng phòng thí nghiệm Hóa đại cương 2D giúp sinh viên ôn
            tập quy trình thực hành, làm quen dụng cụ, quan sát hiện tượng và
            luyện tập xử lý số liệu trước kỳ thi.
          </p>
        </div>
        <div className="hero-notice">
          <strong>Lưu ý Giai đoạn 1 (Prototype):</strong> Giao diện đang sử dụng
          dữ liệu minh họa <strong>DEMO</strong> để kiểm thử trải nghiệm. Quy
          trình và số liệu chính thức sẽ được cập nhật theo tài liệu hướng dẫn
          thực hành HCMUT.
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
