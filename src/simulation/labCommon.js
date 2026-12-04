/** Tiện ích dùng chung cho các engine mô phỏng. */

export const rand = (a, b) => a + Math.random() * (b - a);
export const round = (v, d = 2) => Number(v.toFixed(d));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const FLOW = {
  FAST: 2.5, // ml/s (thời gian thực) khi mở hết van
  SLOW: 0.3, // ml/s khi mở hé
  DROP: 0.05, // ml mỗi giọt
  BUBBLE: 0.3, // ml thể tích bọt khí ở đầu buret
};

export function emptyBurette(capacity = 25) {
  return { reagent: null, reading: null, bubble: false, bubbleLeft: 0, open: false, overshoot: false, autoClosed: false, capacity };
}

/** Rót dư dung dịch vào buret: mặt khum trên vạch 0, có bọt khí nếu đầu buret còn khô. */
export function filledBurette(b, reagent) {
  const dryTip = b.reading === null || b.reagent !== reagent;
  return {
    ...b,
    reagent,
    reading: round(-rand(1.2, 2.4), 2),
    bubble: dryTip,
    bubbleLeft: dryTip ? FLOW.BUBBLE : 0,
    open: false,
    overshoot: false,
    autoClosed: false,
  };
}

/** Buret đã được nạp & chỉnh vạch 0 sẵn. */
export function zeroedBurette(capacity, reagent) {
  return { ...emptyBurette(capacity), reagent, reading: 0 };
}

/**
 * Xả `dv` ml khỏi buret (đối tượng `b` được sửa trực tiếp – truyền bản sao).
 * Trả về thể tích dung dịch thật sự chảy ra (trừ bọt khí).
 */
export function drainBurette(b, dv) {
  if (b.reading === null || dv <= 0) return 0;
  const max = b.capacity + 0.6;
  const real = Math.min(dv, max - b.reading);
  if (real <= 0) {
    b.open = false;
    b.autoClosed = true;
    return 0;
  }
  b.reading += real;
  let liquid = real;
  if (b.bubble) {
    b.bubbleLeft -= real;
    liquid = Math.max(0, -b.bubbleLeft);
    if (b.bubbleLeft <= 0) b.bubble = false;
  }
  return liquid;
}

/** Tốc độ dòng theo trạng thái van. */
export const flowRate = (open) => (open === 'slow' ? FLOW.SLOW : open ? FLOW.FAST : 0);

export function addMistake(state, code, msg) {
  return [...state.mistakes, { code, msg, step: state.step, at: state.simTime }];
}
