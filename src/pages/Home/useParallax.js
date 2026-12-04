import { useEffect } from 'react';

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Độ lệch con trỏ so với tâm phần tử (−1…1) ghi vào --px/--py, dùng cho hiệu ứng thị sai */
export function useParallax(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || calm()) return undefined;
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        const y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, [ref]);
}
