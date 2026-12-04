import './Navbar.css';

export default function Navbar({ onNavigateHome, activeExperiment }) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="navbar-brand"
          onClick={onNavigateHome}
          aria-label="Về trang chủ Virtual Chemistry Lab"
        >
          <span className="navbar-logo" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 3h6M10 3v5.4L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.4V3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M7.5 14.5h9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="navbar-title-group">
            <span className="navbar-title">Virtual Chemistry Lab</span>
            <span className="navbar-subtitle">HCMUT • Hóa đại cương</span>
          </span>
        </button>

        <nav className="navbar-actions">
          {activeExperiment ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onNavigateHome}
            >
              ← Danh sách thí nghiệm
            </button>
          ) : (
            <span className="demo-badge">MVP Prototype • Giai đoạn 1</span>
          )}
        </nav>
      </div>
    </header>
  );
}
