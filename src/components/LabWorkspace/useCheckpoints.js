/**
 * Điểm mốc quy trình: mỗi khi sang bước mới, lưu lại trạng thái đầu bước.
 * Quay lại một mốc chỉ huỷ những gì làm SAU mốc đó – phần trước giữ nguyên
 * (ví dụ: đổ sai erlen thì làm lại erlen, ống nghiệm đã chiết vẫn còn).
 */
import { useState } from 'react';

/** Khoá mọi van / quả bóp để trạng thái khôi phục đứng yên. */
function quiet(s) {
  const shut = (b) => ({ ...b, open: false, autoClosed: false, overshoot: false });
  const n = { ...s };
  if (n.burette) n.burette = shut(n.burette);
  if (n.burettes) n.burettes = Object.fromEntries(Object.entries(n.burettes).map(([k, b]) => [k, shut(b)]));
  if ('open' in n) n.open = null;
  if ('pipetOpen' in n) n.pipetOpen = false;
  if ('waterOpen' in n) n.waterOpen = false;
  if ('autoStop' in n) n.autoStop = false;
  if ('practiceTarget' in n) n.practiceTarget = null;
  return n;
}

const fresh = (s) => ({ last: s.step, at: { [s.step]: s }, count: 0 });

export function useCheckpoints(state) {
  const [book, setBook] = useState(() => fresh(state));

  // cập nhật ngay trong lúc render (mẫu "điều chỉnh state khi dữ liệu đổi" của React)
  if (state.step !== book.last) {
    const at = Object.fromEntries(Object.entries(book.at).filter(([k]) => Number(k) < state.step));
    // quay lại mốc cũ thì giữ nguyên bản đã lưu
    at[state.step] = book.at[state.step] && state.step < book.last ? book.at[state.step] : state;
    setBook({ ...book, last: state.step, at });
  }

  /** Mốc gần nhất không muộn hơn bước `i`. */
  const resolve = (i) => {
    const keys = Object.keys(book.at)
      .map(Number)
      .filter((k) => k <= i);
    return keys.length ? Math.max(...keys) : null;
  };

  return {
    count: book.count,
    canRewind: (i) => book.at[i] !== undefined,
    rewind: (i) => {
      const k = resolve(i);
      if (k === null) return null;
      setBook((b) => ({ ...b, count: b.count + 1 }));
      return quiet(book.at[k]);
    },
    reset: (s) => setBook(fresh(s)),
  };
}
