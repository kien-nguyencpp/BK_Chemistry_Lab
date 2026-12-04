/** Hằng số hình học & màu dùng chung cho các dụng cụ SVG. */

export function waterColor(t, alpha = 0.6) {
  const k = Math.max(0, Math.min(1, (t - 24) / 36));
  const r = Math.round(125 + (251 - 125) * k);
  const g = Math.round(211 + (146 - 211) * k);
  const b = Math.round(252 + (140 - 252) * k);
  return `rgba(${r},${g},${b},${alpha})`;
}

export const CAL_GEOM = {
  halfW: 105,
  height: 188,
  innerBottom: -14,
  mlPx: 1.1,
  thermoIn: { x: 44, y: -20 },
  stirIn: { x: -40, y: -16 },
  mouth: { x: 0, y: -205 },
};

export const BURETTE = { pxPerMl: 4.2, zeroY: -150, valveY: -26 };

/* Bài 4 – màu (giả) để phân biệt 3 dung dịch không màu */
export const KIN_COLORS = {
  H: 'rgba(254,240,170,0.75)',
  T: 'rgba(221,214,254,0.75)',
  W: 'rgba(186,230,253,0.65)',
};
export function kinMixColor(v) {
  const tot = v.h + v.t + v.w;
  if (tot <= 0) return KIN_COLORS.W;
  const c = { H: [254, 240, 170], T: [221, 214, 254], W: [186, 230, 253] };
  const mix = [0, 1, 2].map((i) => Math.round((v.h * c.H[i] + v.t * c.T[i] + v.w * c.W[i]) / tot));
  return `rgba(${mix.join(',')},0.7)`;
}

/** Vị trí phần tử HTML nổi trên SVG (tính theo % khung nhìn). */
export const padPos = (x, y, W, VB_Y, VB_H) => ({ left: `${(x / W) * 100}%`, top: `${((y - VB_Y) / VB_H) * 100}%` });

/** Pipet bầu: vạch mức (y) và số px mỗi ml ở thân trên. */
export const PIPET = { MARK: -190, ML_PX: 18 };
