import { useState } from 'react';
import MolLogo from '../Brand/MolLogo';
import './Navbar.css';

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const dark = theme === 'dark';
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('vcl-theme', next);
    } catch {
      /* bỏ qua */
    }
    setTheme(next);
  };
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      title={dark ? 'Giao diện sáng (Latte)' : 'Giao diện tối (Mocha)'}
    >
      <span className={`tt-knob ${dark ? 'is-dark' : ''}`} aria-hidden="true">
        {dark ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
          </svg>
        )}
      </span>
      <span className="tt-label">{dark ? 'Mocha' : 'Latte'}</span>
    </button>
  );
}

const REPO_URL = 'https://github.com/kien-nguyencpp/BK_Chemistry_Lab';

function GithubLink() {
  return (
    <a className="gh-link" href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="Mã nguồn trên GitHub" title="Mã nguồn trên GitHub">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
      </svg>
    </a>
  );
}

export default function Navbar({ onNavigateHome, activeExperiment }) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="navbar-brand" onClick={onNavigateHome} aria-label="Về trang chủ Mol">
          <MolLogo className="navbar-logo" size={40} />
          <span className="navbar-title-group">
            <span className="navbar-title">Mol</span>
            <span className="navbar-subtitle">Phòng lab Hóa đại cương</span>
          </span>
        </button>

        <nav className="navbar-actions">
          <GithubLink />
          <ThemeToggle />
          {activeExperiment ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onNavigateHome}>
              ← Danh sách thí nghiệm
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
