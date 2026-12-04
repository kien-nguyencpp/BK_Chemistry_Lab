/**
 * Tour hướng dẫn: làm tối màn hình, tô sáng từng khu vực (theo CSS selector) và hiện thẻ giải thích bên cạnh.
 * steps: [{ sel?, title, text, list?, listTitle?, place? }]
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RichText } from '../Math/Tex';
import './Tour.css';

const PAD = 8;
const GAP = 14;
const CARD_W = 360;

function findRect(sel) {
  if (!sel) return null;
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 };
}

function placeCard(rect, size, prefer) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { w, h } = size;
  const clampX = (x) => Math.min(Math.max(12, x), vw - w - 12);
  const clampY = (y) => Math.min(Math.max(12, y), vh - h - 12);
  if (!rect) return { left: (vw - w) / 2, top: Math.max(12, (vh - h) / 2) };
  const cand = {
    right: { left: rect.x + rect.w + GAP, top: clampY(rect.y), ok: rect.x + rect.w + GAP + w <= vw - 12 },
    left: { left: rect.x - GAP - w, top: clampY(rect.y), ok: rect.x - GAP - w >= 12 },
    bottom: { left: clampX(rect.x), top: rect.y + rect.h + GAP, ok: rect.y + rect.h + GAP + h <= vh - 12 },
    top: { left: clampX(rect.x), top: rect.y - GAP - h, ok: rect.y - GAP - h >= 12 },
  };
  for (const k of [prefer, 'right', 'left', 'bottom', 'top']) {
    if (k && cand[k]?.ok) return cand[k];
  }
  // Vùng quá lớn: đặt thẻ nổi bên trong, sát đáy khung nhìn
  return { left: clampX(rect.x + (rect.w - w) / 2), top: clampY(Math.min(rect.y + rect.h, vh) - h - 24) };
}

export default function Tour({ steps, onClose }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState(null);
  const cardRef = useRef(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  const measure = useCallback(() => setRect(findRect(step.sel)), [step.sel]);

  // Cuộn vùng cần tô sáng vào khung nhìn rồi đo vị trí
  useLayoutEffect(() => {
    const el = step.sel ? document.querySelector(step.sel) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 20) {
        el.scrollIntoView({ block: r.height > window.innerHeight * 0.7 ? 'start' : 'center' });
      }
    }
    // Đo vị trí DOM thật sau khi cuộn – cần setState trong layout effect
    // oxlint-disable-next-line react/set-state-in-effect
    measure();
  }, [step.sel, measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  useLayoutEffect(() => {
    const c = cardRef.current;
    if (!c) return;
    setPos(placeCard(rect, { w: c.offsetWidth, h: c.offsetHeight }, step.place));
  }, [rect, step.place, i]);

  const next = useCallback(() => (last ? onClose() : setI((n) => n + 1)), [last, onClose]);
  const prev = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onClose]);

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Hướng dẫn sử dụng">
      {rect ? (
        <div className="tour-hole" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div ref={cardRef} className={`tour-card ${rect ? '' : 'tour-card--center'} ${pos ? 'tour-card--placed' : ''}`}
        style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden', width: rect ? CARD_W : 440 }}>
        <div className="tour-top">
          <span className="tour-count">
            {i + 1}/{steps.length}
          </span>
          <button type="button" className="tour-x" onClick={onClose} aria-label="Đóng hướng dẫn">
            ✕
          </button>
        </div>
        <h4>
          <RichText text={step.title} />
        </h4>
        {step.text && <RichText as="p" text={step.text} />}
        {step.list?.length > 0 && (
          <>
            {step.listTitle && <div className="tour-list-h">{step.listTitle}</div>}
            <ol className="tour-list">
              {step.list.map((t, k) => (
                <li key={k}>
                  <span>{k + 1}</span>
                  <RichText text={t} />
                </li>
              ))}
            </ol>
          </>
        )}
        <div className="tour-dots" aria-hidden="true">
          {steps.map((_, k) => (
            <i key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />
          ))}
        </div>
        <div className="tour-btns">
          <button type="button" className="tour-skip" onClick={onClose}>
            Bỏ qua
          </button>
          <span />
          {i > 0 && (
            <button type="button" className="tour-prev" onClick={prev}>
              ← Trước
            </button>
          )}
          <button type="button" className="tour-next" onClick={next} autoFocus>
            {last ? 'Bắt đầu làm' : i === 0 ? 'Xem hướng dẫn →' : 'Tiếp →'}
          </button>
        </div>
      </div>
    </div>
  );
}
