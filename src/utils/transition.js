import { flushSync } from 'react-dom';

/**
 * Đổi giao diện trong một View Transition (Chrome/Edge/Safari mới). Phần tử cùng
 * `view-transition-name` ở trang cũ và trang mới sẽ "bay" sang nhau (thẻ bài -> đầu trang bài).
 * Trình duyệt không hỗ trợ hoặc người dùng giảm chuyển động: đổi ngay, không hiệu ứng.
 */
export function withTransition(update, dir = 'forward', prepare) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce) {
    update();
    return;
  }
  // gắn tên chuyển cảnh trước khi trình duyệt chụp trang cũ (chỉ phần tử đang được bấm)
  if (prepare) flushSync(prepare);
  const root = document.documentElement;
  root.dataset.vt = dir;
  const t = document.startViewTransition(() => flushSync(update));
  t.finished.finally(() => delete root.dataset.vt);
}
