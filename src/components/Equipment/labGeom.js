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

/** Chiều cao đế giá buret – bình đặt dưới buret phải đứng trên đế. */
export const STAND_BASE_H = 10;

/** Hình học bình định mức 100 ml: bầu chứa ~94 ml, cổ dài có vạch mức ở 100 ml. */
export const VFLASK = { BULB_ML: 94, BULB_TOP: -100, NECK_PX: 12, NECK_W: 14, TOP: -236 };
export const vfY = (ml) => {
  const { BULB_ML, BULB_TOP, NECK_PX } = VFLASK;
  if (ml <= BULB_ML) {
    // bầu gần tròn: mực nước tăng nhanh ở đáy rộng, chậm dần lên vai bình
    const f = ml / BULB_ML;
    return -4 + (BULB_TOP + 4) * (1 - Math.cos((f * Math.PI) / 2)) ** 0.85;
  }
  return BULB_TOP - (ml - BULB_ML) * NECK_PX;
};
export const vfMarkY = () => vfY(100);

