/**
 * Hiệu ứng trang chủ – lấy ý tưởng từ React Bits (dot grid, aurora, rotating text,
 * count up, spotlight card), tự viết bằng CSS + React, không thêm thư viện.
 */
import { useEffect, useRef, useState } from 'react';

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Nền cực quang + lưới chấm; vùng quanh con trỏ sáng lên. */
export function Backdrop() {
  const ref = useRef(null);
  useEffect(() => {
    if (calm()) return undefined;
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        ref.current?.style.setProperty('--mx', `${e.clientX}px`);
        ref.current?.style.setProperty('--my', `${e.clientY}px`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return (
    <div ref={ref} className="fx-bg" aria-hidden="true">
      <i className="fx-aurora fx-aurora--1" />
      <i className="fx-aurora fx-aurora--2" />
      <i className="fx-aurora fx-aurora--3" />
      <i className="fx-dots" />
      <i className="fx-dots fx-dots--lit" />
    </div>
  );
}

export function RotatingWord({ words, every = 2600 }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (calm()) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % words.length), every);
    return () => clearInterval(id);
  }, [words.length, every]);
  return (
    <span className="rot">
      {/* các từ xếp chồng để khung luôn rộng bằng từ dài nhất */}
      {words.map((w, k) => (
        <span key={w} className={`rot-word ${k === i ? 'on' : k === (i - 1 + words.length) % words.length ? 'out' : ''}`} aria-hidden={k !== i}>
          {w}
        </span>
      ))}
    </span>
  );
}

export function CountUp({ to, ms = 900 }) {
  const [v, setV] = useState(() => (calm() ? to : 0));
  useEffect(() => {
    if (calm()) return undefined;
    let raf = 0;
    let t0 = null;
    const step = (t) => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v}</>;
}
