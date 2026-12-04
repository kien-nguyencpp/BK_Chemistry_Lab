import { useState } from 'react';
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
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} title={dark ? 'Giao diện sáng (Latte)' : 'Giao diện tối (Mocha)'}>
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
          <ThemeToggle />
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
