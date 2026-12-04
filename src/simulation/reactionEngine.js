/**
 * Engine mô phỏng Bài 2 – TN2 (trung hoà HCl + NaOH), TN3 (hoà tan CuSO₄ khan), TN4 (hoà tan NH₄Cl).
 *
 * Dùng chung mô hình nhiệt với TN1: dung dịch ↔ thành nhiệt lượng kế (m₀c₀ thật) ↔ môi trường,
 * nhiệt kế có quán tính, dung dịch chưa khuấy bị phân lớp. Nhiệt phản ứng / hoà tan được
 * giải phóng dần: nhanh khi khuấy, rất chậm khi để yên.
 *
 * Thao tác có hệ quả thật: lấy sai thể tích ở buret, không xả bọt khí, cân lệch khối lượng,
 * không khuấy, ghi nhiệt độ khi chưa đạt cực trị… đều làm lệch ΔH tính ra.
 */

const rand = (a, b) => a + Math.random() * (b - a);
const round = (v, d = 2) => Number(v.toFixed(d));

export const RX_CONST = {
  SOLN_DENSITY: 1.02, // g/ml (dd muối 0,5M)
  C: 1.0, // cal/(g·°C)
  CONC: 1.0, // mol/l
  TARGET_VOL: 25, // ml
  WATER_ML: 50,
  TARGET_MASS: 4.0, // g
  VOL_TOL: 0.06, // ml
  MASS_TOL: 0.05, // g
  READ_TOL: 0.15, // °C
  SETTLED_TOL: 0.15, // °C
  BURETTE_READ_TOL: 0.03, // ml
};

const PHYS = {
  G_WATER_WALL: 0.8,
  STIR_FACTOR: 3,
  G_LOSS_WALL: 0.004,
  G_LOSS_SURFACE: 0.0015,
  K_OPEN_BEAKER: 1 / 1500,
  TAU_THERMOMETER: 5,
  TAU_STRAT_STILL: 80,
  TAU_STRAT_STIR: 2.5,
  STIR_DURATION: 15,
  // tốc độ giải phóng nhiệt còn lại (1/s)
  K_RX_STIR: 0.6,
  K_RX_STILL: 0.04,
  K_DISSOLVE_STIR: 0.22,
  K_DISSOLVE_STILL: 0.005,
  FLOW_ML_S: 2.2, // van mở hết (theo thời gian thực)
  FLOW_SLOW_ML_S: 0.25, // mở hé
  DROP_ML: 0.05,
  BUBBLE_ML: 0.3,
  SAMPLE_EVERY: 1,
  MAX_SAMPLES: 1200,
};

export const RX_INFO = {
  tn2: {
    kind: 'neutral',
    title: 'Nhiệt trung hoà HCl + NaOH',
    dH: -13600, // cal/mol
    equation: 'HCl + NaOH → NaCl + H₂O',
  },
  tn3: {
    kind: 'solid',
    title: 'Nhiệt hoà tan CuSO₄ khan',
    solid: 'CuSO₄ khan',
    formula: 'CuSO₄',
    M: 159.6,
    dH: -15900,
    exo: true,
    solidColor: '#e5e7eb',
    equation: 'CuSO₄ (r) → Cu²⁺ (dd) + SO₄²⁻ (dd)',
  },
  tn4: {
    kind: 'solid',
    title: 'Nhiệt hoà tan NH₄Cl',
    solid: 'NH₄Cl',
    formula: 'NH₄Cl',
    M: 53.49,
    dH: 3540,
    exo: false,
    solidColor: '#ffffff',
    equation: 'NH₄Cl (r) → NH₄⁺ (dd) + Cl⁻ (dd)',
  },
};

/* ------------------------------------------------------------------ */
/* Các bước (gom theo giai đoạn)                                       */
/* ------------------------------------------------------------------ */

const TN2_STEPS = [
  { key: 'FILL_A', phase: 0, short: 'Rót NaOH vào buret', text: 'Kéo chai NaOH 1M lên miệng buret để rót dư (trên vạch 0).' },
  { key: 'ZERO_A', phase: 0, short: 'Xả bọt khí, chỉnh vạch 0', text: 'Cốc hứng đang ở dưới buret. Giữ nút "Mở van" để xả bọt khí, gần vạch 0 thì "Nhỏ giọt" đến đúng 0,00 ml.' },
  { key: 'PLACE_A', phase: 0, short: 'Đặt Becher 1 dưới buret', text: 'Kéo Becher 1 vào vị trí dưới buret.' },
  { key: 'DISP_A', phase: 0, short: 'Xả đến vạch 25,00', text: 'Mở van xả NaOH vào Becher 1, gần vạch thì nhỏ giọt đến đúng 25,00 ml. Đọc vạch buret và ghi V NaOH.' },
  { key: 'T1', phase: 1, short: 'Đo t₁', text: 'Cắm nhiệt kế vào Becher 1, chờ cột chất lỏng đứng yên rồi đọc và ghi t₁.' },
  { key: 'FILL_B', phase: 2, short: 'Rót HCl vào buret', text: 'Kéo chai HCl 1M lên miệng buret để rót dư.' },
  { key: 'ZERO_B', phase: 2, short: 'Xả bọt khí, chỉnh vạch 0', text: 'Kéo cốc hứng vào dưới buret, xả bọt khí và chỉnh về đúng 0,00 ml.' },
  { key: 'PLACE_B', phase: 2, short: 'Đặt nhiệt lượng kế dưới buret', text: 'Kéo nhiệt lượng kế vào vị trí dưới buret.' },
  { key: 'DISP_B', phase: 2, short: 'Xả đến vạch 25,00', text: 'Xả HCl vào nhiệt lượng kế đến đúng vạch 25,00 ml. Đọc vạch buret và ghi V HCl.' },
  { key: 'T2', phase: 3, short: 'Đo t₂', text: 'Cắm nhiệt kế vào nhiệt lượng kế, chờ ổn định rồi đọc và ghi t₂.' },
  { key: 'MIX', phase: 4, short: 'Đổ nhanh NaOH vào nhiệt lượng kế', text: 'Rút nhiệt kế khỏi Becher 1 (nếu còn), kéo Becher 1 đổ nhanh NaOH vào nhiệt lượng kế.' },
  { key: 'STIR', phase: 4, short: 'Khuấy đều', text: 'Kéo đũa thủy tinh vào nhiệt lượng kế để khuấy đều.' },
  { key: 'T3', phase: 5, short: 'Ghi t₃ cực đại', text: 'Theo dõi nhiệt kế (và đồ thị). Khi nhiệt độ đạt cao nhất và ngừng tăng, ghi t₃.' },
  { key: 'DONE', phase: 6, short: 'Tính ΔH', text: 'Đã đủ số liệu. Chuyển sang phần Tính toán.' },
];

const TN2_PHASES = ['Lấy 25 ml NaOH 1M vào Becher 1', 'Đo nhiệt độ NaOH (t₁)', 'Lấy 25 ml HCl 1M vào nhiệt lượng kế', 'Đo nhiệt độ HCl (t₂)', 'Trộn nhanh & khuấy đều', 'Ghi nhiệt độ cực đại (t₃)'];

function solidSteps(info) {
  const ext = info.exo ? 'cực đại' : 'cực tiểu';
  return [
    { key: 'WEIGH', phase: 0, short: `Cân 4,00 g ${info.formula}`, text: `Kéo thìa từ lọ ${info.solid} sang đĩa cân (mỗi lần kéo xúc thêm một ít; quá tay thì bấm "Gạt bớt"). Khi cân chỉ 4,00 ± 0,05 g, đọc và ghi m.` },
    { key: 'WATER', phase: 1, short: 'Rót 50 ml nước vào nhiệt lượng kế', text: 'Kéo ống đong (50 ml nước cất) rót vào nhiệt lượng kế.' },
    { key: 'T1', phase: 2, short: 'Đo t₁', text: 'Cắm nhiệt kế vào nhiệt lượng kế, chờ ổn định rồi đọc và ghi t₁.' },
    { key: 'ADD', phase: 3, short: `Cho nhanh ${info.formula} vào nhiệt lượng kế`, text: `Kéo đĩa cân đổ nhanh ${info.solid} vào nhiệt lượng kế.` },
    { key: 'STIR', phase: 3, short: 'Khuấy tan hoàn toàn', text: 'Kéo đũa thủy tinh vào khuấy đến khi chất rắn tan hết (có thể khuấy nhiều lần).' },
    { key: 'T2', phase: 4, short: `Ghi t₂ ${ext}`, text: `Theo dõi nhiệt kế. Khi chất rắn tan hết và nhiệt độ đạt ${ext} (ngừng ${info.exo ? 'tăng' : 'giảm'}), ghi t₂.` },
    { key: 'DONE', phase: 5, short: 'Tính ΔH', text: 'Đã đủ số liệu. Chuyển sang phần Tính toán.' },
  ];
}

function solidPhases(info) {
  return [`Cân 4 g ${info.formula}`, 'Lấy 50 ml nước vào nhiệt lượng kế', 'Đo nhiệt độ nước (t₁)', `Cho ${info.formula} vào & khuấy tan`, `Ghi nhiệt độ ${info.exo ? 'cực đại' : 'cực tiểu'} (t₂)`];
}

export function getRxSteps(subId) {
  const info = RX_INFO[subId];
  return info.kind === 'neutral' ? { steps: TN2_STEPS, phases: TN2_PHASES } : { steps: solidSteps(info), phases: solidPhases(info) };
}

export function rxStepIndex(subId, key) {
  return getRxSteps(subId).steps.findIndex((s) => s.key === key);
}

/** Các dòng sổ thí nghiệm. */
export function getRxRecordRows(subId) {
  if (subId === 'tn2') {
    return [
      { key: 'vA', label: 'V₁', unit: 'ml', desc: 'Thể tích NaOH đã lấy (đọc buret)', step: 'DISP_A', digits: 2 },
      { key: 't1', label: 't₁', unit: '°C', desc: 'Nhiệt độ NaOH trong Becher 1', step: 'T1', digits: 1 },
      { key: 'vB', label: 'V₂', unit: 'ml', desc: 'Thể tích HCl đã lấy (đọc buret)', step: 'DISP_B', digits: 2 },
      { key: 't2', label: 't₂', unit: '°C', desc: 'Nhiệt độ HCl trong nhiệt lượng kế', step: 'T2', digits: 1 },
      { key: 't3', label: 't₃', unit: '°C', desc: 'Nhiệt độ cực đại sau khi trộn', step: 'T3', digits: 1 },
    ];
  }
  const info = RX_INFO[subId];
  return [
    { key: 'm', label: 'm', unit: 'g', desc: `Khối lượng ${info.formula} (đọc trên cân)`, step: 'WEIGH', digits: 2 },
    { key: 't1', label: 't₁', unit: '°C', desc: 'Nhiệt độ nước ban đầu trong nhiệt lượng kế', step: 'T1', digits: 1 },
    { key: 't2', label: 't₂', unit: '°C', desc: `Nhiệt độ ${info.exo ? 'cực đại' : 'cực tiểu'} sau khi hoà tan`, step: 'T2', digits: 1 },
  ];
}

/* ------------------------------------------------------------------ */
/* Khởi tạo                                                            */
/* ------------------------------------------------------------------ */

/**
 * `lab` = { ambient, trueM0c0 } dùng chung cả buổi (cùng một nhiệt lượng kế như TN1).
 * `m0c0Used` = giá trị m₀c₀ sinh viên dùng để tính (từ TN1 hoặc cho sẵn).
 */
export function createRxState(subId, lab, m0c0Used) {
  const info = RX_INFO[subId];
  const ambient = lab.ambient;
  const base = {
    subId,
    info,
    params: {
      ambient,
      trueM0c0: lab.trueM0c0,
      naohT: round(ambient - rand(0.2, 0.9), 2),
      hclT: round(ambient - rand(0.1, 0.8), 2),
      waterT: round(ambient - rand(0.3, 1.2), 2),
    },
    m0c0Used,
    simTime: 0,
    step: 0,
    cal: { ml: 0, mass: 0, waterC: ambient, wallC: ambient, strat: 0, pendingQ: 0, solidG: 0, dissolvedG: 0, pos: 'home' },
    thermometer: { location: null, tempC: ambient },
    stirUntil: -1,
    hasStirredAfterMix: false,
    mixAt: null,
    extreme: null, // {T, at} cực trị đọc được sau khi trộn
    records: {},
    mistakes: [],
    samples: [],
    lastSampleAt: -Infinity,
    events: [],
  };
  if (info.kind === 'neutral') {
    return {
      ...base,
      b1: { ml: 0, T: ambient, pos: 'home' },
      waste: { ml: 0, pos: 'slot' },
      burette: { reagent: null, reading: null, bubble: false, open: false, overshoot: false },
      // lượng thực sự đã vào từng bình
      delivered: { b1: 0, cal: 0 },
      bottlesUsed: { NaOH: false, HCl: false },
    };
  }
  return {
    ...base,
    cylinderMl: RX_CONST.WATER_ML,
    dish: { g: 0, added: false },
    spatulaLoaded: false,
  };
}

/* ------------------------------------------------------------------ */
/* Đọc trạng thái                                                     */
/* ------------------------------------------------------------------ */

export function rxLocalTemp(s, loc) {
  if (loc === 'b1' && s.b1?.ml > 0) return s.b1.T;
  if (loc === 'cal' && s.cal.ml > 0) return s.cal.waterC + s.cal.strat;
  if (loc === 'cal') return s.cal.wallC;
  return s.params.ambient;
}

export function rxSettled(s) {
  return Math.abs(s.thermometer.tempC - rxLocalTemp(s, s.thermometer.location)) <= RX_CONST.SETTLED_TOL;
}

export function rxSlotVessel(s) {
  if (s.info.kind !== 'neutral') return null;
  if (s.waste.pos === 'slot') return 'waste';
  if (s.b1.pos === 'slot') return 'b1';
  if (s.cal.pos === 'slot') return 'cal';
  return null;
}

export const rxStep = (s) => getRxSteps(s.subId).steps[s.step];

/** Phần chất rắn chưa tan (0..1). */
export const rxUndissolved = (s) => (s.cal.solidG + s.cal.dissolvedG > 0 ? s.cal.solidG / (s.cal.solidG + s.cal.dissolvedG) : 0);

/* ------------------------------------------------------------------ */
/* Bước thời gian                                                      */
/* ------------------------------------------------------------------ */

function integrate(s, dt) {
  const { ambient, trueM0c0: C0 } = s.params;
  const stirring = s.simTime < s.stirUntil;

  if (s.b1 && s.b1.ml > 0) s.b1.T += (ambient - s.b1.T) * (1 - Math.exp(-PHYS.K_OPEN_BEAKER * dt));

  const cal = s.cal;
  if (cal.ml > 0) {
    const Cw = cal.mass * RX_CONST.C;
    // giải phóng nhiệt phản ứng còn lại
    if (cal.pendingQ !== 0) {
      const k = stirring ? PHYS.K_RX_STIR : PHYS.K_RX_STILL;
      const q = cal.pendingQ * (1 - Math.exp(-k * dt));
      cal.pendingQ -= q;
      cal.waterC += q / Cw;
      if (Math.abs(cal.pendingQ) < 1e-4) cal.pendingQ = 0;
    }
    // hoà tan chất rắn
    if (cal.solidG > 0) {
      const k = stirring ? PHYS.K_DISSOLVE_STIR : PHYS.K_DISSOLVE_STILL;
      const dm = cal.solidG * (1 - Math.exp(-k * dt));
      cal.solidG -= dm;
      cal.dissolvedG += dm;
      const q = (dm / s.info.M) * -s.info.dH;
      cal.waterC += q / Cw;
      // dung dịch đặc/khác nhiệt độ quanh đáy -> phân lớp khi không khuấy
      if (!stirring) cal.strat += (q / Cw) * 0.35;
      if (cal.solidG < 1e-4) cal.solidG = 0;
    }
    const G = PHYS.G_WATER_WALL * (stirring ? PHYS.STIR_FACTOR : 1);
    const qw = G * (cal.waterC - cal.wallC) * dt;
    cal.waterC -= qw / Cw;
    cal.wallC += qw / C0;
    cal.wallC -= (PHYS.G_LOSS_WALL * (cal.wallC - ambient) * dt) / C0;
    cal.waterC -= (PHYS.G_LOSS_SURFACE * (cal.waterC - ambient) * dt) / Cw;
    cal.strat *= Math.exp(-dt / (stirring ? PHYS.TAU_STRAT_STIR : PHYS.TAU_STRAT_STILL));
  } else {
    cal.wallC += (ambient - cal.wallC) * (1 - Math.exp(-dt / 600));
  }

  const local = rxLocalTemp(s, s.thermometer.location);
  s.thermometer.tempC += (local - s.thermometer.tempC) * (1 - Math.exp(-dt / PHYS.TAU_THERMOMETER));

  // theo dõi cực trị đọc được sau khi trộn
  if (s.mixAt !== null && s.thermometer.location === 'cal') {
    const T = s.thermometer.tempC;
    const higher = s.info.kind === 'neutral' || s.info.exo;
    if (!s.extreme || (higher ? T > s.extreme.T : T < s.extreme.T)) s.extreme = { T, at: s.simTime };
  }

  s.simTime += dt;
}

/** Dòng chảy ở buret (theo thời gian thực, không phụ thuộc tốc độ mô phỏng). */
function flowBurette(s, dv) {
  const b = s.burette;
  if (b.reading === null || dv <= 0) return null;
  const maxReading = 25.6;
  const realDv = Math.min(dv, maxReading - b.reading);
  if (realDv <= 0) {
    b.open = false;
    return 'empty';
  }
  b.reading += realDv;
  let liquid = realDv;
  if (b.bubble) {
    b.bubbleLeft = (b.bubbleLeft ?? PHYS.BUBBLE_ML) - realDv;
    liquid = Math.max(0, -b.bubbleLeft);
    if (b.bubbleLeft <= 0) b.bubble = false;
  }
  const slot = rxSlotVessel(s);
  if (slot === 'waste') s.waste.ml += liquid;
  else if (slot === 'b1') {
    const T = b.reagent === 'NaOH' ? s.params.naohT : s.params.hclT;
    s.b1.T = (s.b1.ml * s.b1.T + liquid * T) / Math.max(1e-6, s.b1.ml + liquid);
    s.b1.ml += liquid;
    s.b1.reagent = s.b1.reagent && s.b1.reagent !== b.reagent ? 'mix' : b.reagent;
    s.delivered.b1 += liquid;
  } else if (slot === 'cal') {
    const T = b.reagent === 'HCl' ? s.params.hclT : s.params.naohT;
    const c = s.cal;
    const m = liquid * RX_CONST.SOLN_DENSITY;
    c.waterC = c.ml > 0 ? (c.mass * c.waterC + m * T) / (c.mass + m) : T;
    c.ml += liquid;
    c.mass += m;
    c.reagent = c.reagent && c.reagent !== b.reagent ? 'mix' : b.reagent;
    s.delivered.cal += liquid;
  } else {
    s.spilled = (s.spilled ?? 0) + liquid;
  }
  return slot;
}

/** Tiến mô phỏng `dt` giây mô phỏng; `realDt` giây thực (cho van buret). */
export function tickRx(state, dt, realDt = 0) {
  if (dt <= 0 && realDt <= 0) return state;
  const s = {
    ...state,
    cal: { ...state.cal },
    thermometer: { ...state.thermometer },
  };
  if (state.b1) {
    s.b1 = { ...state.b1 };
    s.waste = { ...state.waste };
    s.burette = { ...state.burette };
    s.delivered = { ...state.delivered };
    if (s.burette.open && realDt > 0) {
      const rate = s.burette.open === 'slow' ? PHYS.FLOW_SLOW_ML_S : PHYS.FLOW_ML_S;
      const res = flowBurette(s, rate * realDt);
      if (res === 'empty') {
        s.burette.open = false;
        s.burette.autoClosed = true;
      }
      // Luyện tập: tự khoá khi vượt vạch đích
      const target = s.practiceTarget;
      if (target != null && s.burette.reading > target + RX_CONST.VOL_TOL) {
        s.burette.open = false;
        s.burette.overshoot = true;
        s.burette.autoClosed = true;
      }
    }
  }
  let samples = state.samples;
  let lastSampleAt = state.lastSampleAt;
  let remaining = dt;
  while (remaining > 1e-9) {
    const h = Math.min(0.25, remaining);
    integrate(s, h);
    remaining -= h;
    if (s.simTime - lastSampleAt >= PHYS.SAMPLE_EVERY) {
      if (samples === state.samples) samples = [...samples];
      samples.push({ t: round(s.simTime, 1), T: round(s.thermometer.tempC, 3), loc: s.thermometer.location });
      if (samples.length > PHYS.MAX_SAMPLES) samples.shift();
      lastSampleAt = s.simTime;
    }
  }
  s.samples = samples;
  s.lastSampleAt = lastSampleAt;
  return s;
}

/* ------------------------------------------------------------------ */
/* Thao tác                                                            */
/* ------------------------------------------------------------------ */

const LOC_NAME = { b1: 'Becher 1', cal: 'nhiệt lượng kế', waste: 'cốc hứng', null: 'giá đỡ' };

function stepIdx(s, key) {
  return rxStepIndex(s.subId, key);
}

/** Mục tiêu vạch buret cho bước hiện tại (để tự khoá van ở chế độ luyện tập). */
function burettePracticeTarget(s) {
  const k = rxStep(s).key;
  if (k === 'ZERO_A' || k === 'ZERO_B') return 0;
  if (k === 'DISP_A' || k === 'DISP_B') return 25;
  return null;
}

/**
 * mode = 'practice' | 'exam'. Trả về { nextState, valid, message, tone? }.
 */
export function applyRxAction(state, action, mode = 'practice') {
  const exam = mode === 'exam';
  const cur = rxStep(state).key;
  const at = (key) => stepIdx(state, key);
  const addMistake = (list, code, msg) => [...list, { code, msg, step: state.step, at: state.simTime }];
  const event = (label) => [...state.events, { t: state.simTime, label }];
  const reject = (message, code) => ({
    nextState: code ? { ...state, mistakes: addMistake(state.mistakes, code, message) } : state,
    valid: false,
    message,
  });
  const ok = (nextState, message) => ({ nextState, valid: true, message });
  const neutral = state.info.kind === 'neutral';

  switch (action.type) {
    /* ---------------------------- Buret ---------------------------- */
    case 'FILL_BURETTE': {
      const reagent = action.reagent; // 'NaOH' | 'HCl'
      const want = state.step <= at('ZERO_A') ? 'NaOH' : 'HCl';
      if (state.step !== at('FILL_A') && state.step !== at('FILL_B')) {
        if (state.burette.reading !== null && state.burette.reading < 25) return reject('Buret vẫn còn dung dịch – chưa cần rót thêm.');
        return reject('Chưa đến lúc rót dung dịch vào buret.', exam ? 'ORDER' : undefined);
      }
      if (reagent !== want) {
        return reject(`Sai hoá chất: bước này cần ${want} 1M${want === 'NaOH' ? ' (lấy vào Becher 1 trước)' : ''}.`, 'WRONG_REAGENT');
      }
      const reading = round(-rand(1.2, 2.4), 2);
      return ok(
        {
          ...state,
          burette: { reagent, reading, bubble: true, bubbleLeft: PHYS.BUBBLE_ML, open: false, overshoot: false },
          step: state.step + 1,
          events: event(`Rót ${reagent}`),
        },
        `Đã rót dư ${reagent} 1M vào buret (mặt khum ở trên vạch 0, còn bọt khí ở đầu vuốt).`
      );
    }

    case 'VALVE': {
      const b = state.burette;
      if (!action.open) {
        if (!b.open && !b.autoClosed) return { nextState: state, valid: true, message: '' };
        return finishValve({ ...state, burette: { ...b, open: false }, practiceTarget: null }, mode);
      }
      if (b.reading === null) return reject('Buret đang trống – hãy rót dung dịch vào trước.');
      const slot = rxSlotVessel(state);
      const check = valveCheck(state, slot, exam);
      if (check) return check;
      return {
        nextState: {
          ...state,
          burette: { ...b, open: action.rate === 'slow' ? 'slow' : 'fast', overshoot: false, autoClosed: false },
          practiceTarget: exam ? null : burettePracticeTarget(state),
          mistakes: valveMistakes(state, slot, exam),
          step: examJump(state, slot, exam),
        },
        valid: true,
        message: '',
      };
    }

    case 'DROP': {
      const b = state.burette;
      if (b.reading === null) return reject('Buret đang trống – hãy rót dung dịch vào trước.');
      const slot = rxSlotVessel(state);
      const check = valveCheck(state, slot, exam);
      if (check) return check;
      const s = {
        ...state,
        b1: { ...state.b1 },
        waste: { ...state.waste },
        cal: { ...state.cal },
        burette: { ...b },
        delivered: { ...state.delivered },
        mistakes: valveMistakes(state, slot, exam),
        step: examJump(state, slot, exam),
      };
      flowBurette(s, PHYS.DROP_ML);
      const target = exam ? null : burettePracticeTarget(s);
      if (target != null && s.burette.reading > target + RX_CONST.VOL_TOL) s.burette.overshoot = true;
      return finishValve(s, mode);
    }

    case 'MOVE_TO_SLOT': {
      if (!neutral) return reject('Thao tác không hợp lệ.');
      const v = action.vessel; // 'waste' | 'b1' | 'cal'
      if (state.burette.open) return reject('Hãy khoá van buret trước khi di chuyển bình.');
      if (v === 'cal' && state.thermometer.location === 'cal') return reject('Hãy rút nhiệt kế khỏi nhiệt lượng kế trước khi di chuyển.');
      if (v === 'b1' && state.thermometer.location === 'b1') return reject('Hãy rút nhiệt kế khỏi Becher 1 trước khi di chuyển.');
      const next = {
        ...state,
        waste: { ...state.waste, pos: v === 'waste' ? 'slot' : 'home' },
        b1: { ...state.b1, pos: v === 'b1' ? 'slot' : 'home' },
        cal: { ...state.cal, pos: v === 'cal' ? 'slot' : 'home' },
      };
      let step = state.step;
      if ((cur === 'PLACE_A' && v === 'b1') || (cur === 'PLACE_B' && v === 'cal')) step += 1;
      return ok({ ...next, step }, `Đã đặt ${LOC_NAME[v]} dưới buret.`);
    }

    case 'MOVE_HOME': {
      if (!neutral) return { nextState: state, valid: true, message: '' };
      const v = action.vessel;
      if (state.burette.open) return reject('Hãy khoá van buret trước khi di chuyển bình.');
      if (state[v].pos === 'home') return { nextState: state, valid: true, message: '' };
      if (v !== 'waste' && state.thermometer.location === v) return reject('Hãy rút nhiệt kế ra trước khi di chuyển bình.');
      return ok({ ...state, [v]: { ...state[v], pos: 'home' } }, `Đã đưa ${LOC_NAME[v]} về chỗ.`);
    }

    /* ------------------------- Chất rắn / cân ----------------------- */
    case 'SCOOP': {
      if (neutral) return reject('Thao tác không hợp lệ.');
      if (state.dish.added) return reject('Đã cho chất rắn vào nhiệt lượng kế rồi.');
      if (state.records.m || (cur !== 'WEIGH' && !exam)) return reject('Đã cân và ghi m – không thay đổi lượng cân nữa.');
      const remain = RX_CONST.TARGET_MASS - state.dish.g;
      const add = remain > 1.4 ? rand(0.7, 1.2) : remain > 0.35 ? rand(0.18, 0.4) : rand(0.02, 0.07);
      const g = round(state.dish.g + add, 2);
      const msg =
        g > RX_CONST.TARGET_MASS + RX_CONST.MASS_TOL
          ? `Cân chỉ ${g.toFixed(2)} g – quá 4,00 g. Kéo thìa từ đĩa cân về lọ để bớt.`
          : Math.abs(g - RX_CONST.TARGET_MASS) <= RX_CONST.MASS_TOL
            ? `Cân chỉ ${g.toFixed(2)} g – đạt. Đọc số trên cân và ghi m vào sổ.`
            : `Cân chỉ ${g.toFixed(2)} g.`;
      return ok({ ...state, dish: { ...state.dish, g } }, msg);
    }

    case 'UNSCOOP': {
      if (neutral || state.dish.added) return reject('Thao tác không hợp lệ.');
      if (state.records.m) return reject('Đã ghi m – không thay đổi lượng cân nữa.');
      const over = state.dish.g - RX_CONST.TARGET_MASS;
      const take = Math.min(state.dish.g, over > 0.3 ? rand(0.2, 0.4) : rand(0.02, 0.06));
      const g = round(state.dish.g - take, 2);
      return ok({ ...state, dish: { ...state.dish, g } }, `Đã bớt một ít. Cân chỉ ${g.toFixed(2)} g.`);
    }

    case 'POUR_WATER': {
      if (neutral) return reject('Thao tác không hợp lệ.');
      if (state.cal.ml > 0) return reject('Nhiệt lượng kế đã có nước.');
      if (state.step < at('WATER')) return reject('Hãy cân chất rắn và ghi m trước (làm đúng trình tự).', exam ? 'ORDER' : undefined);
      const ml = RX_CONST.WATER_ML;
      return ok(
        {
          ...state,
          cylinderMl: 0,
          cal: { ...state.cal, ml, mass: ml, waterC: state.params.waterT, strat: 0 },
          step: Math.max(state.step, at('T1')),
          events: event('Rót nước'),
        },
        'Đã rót 50 ml nước vào nhiệt lượng kế. Cắm nhiệt kế để đo t₁.'
      );
    }

    case 'ADD_SOLID': {
      if (neutral) return reject('Thao tác không hợp lệ.');
      if (state.dish.added) return reject('Đã cho chất rắn vào rồi.');
      if (state.dish.g <= 0) return reject('Đĩa cân đang trống.');
      if (state.cal.ml === 0) return reject('Nhiệt lượng kế chưa có nước.', exam ? 'ORDER' : undefined);
      if (state.step < at('ADD')) {
        return reject('Chưa đến bước này: phải đo và ghi t₁ của nước trước khi cho chất rắn.', 'ORDER_SOLID_BEFORE_T1');
      }
      const g = state.dish.g;
      return ok(
        {
          ...state,
          dish: { ...state.dish, added: true },
          cal: { ...state.cal, solidG: g, mass: state.cal.mass + g, ml: state.cal.ml },
          mixAt: state.simTime,
          extreme: null,
          hasStirredAfterMix: false,
          step: Math.max(state.step, at('STIR')),
          events: event(`Cho ${state.info.formula}`),
        },
        `Đã cho ${g.toFixed(2)} g ${state.info.solid} vào nhiệt lượng kế. Khuấy để chất rắn tan hết.`
      );
    }

    /* ---------------------------- TN2 trộn -------------------------- */
    case 'POUR_B1_TO_CAL': {
      if (!neutral) return reject('Thao tác không hợp lệ.');
      if (state.b1.ml === 0) return reject('Becher 1 đang trống.');
      if (state.thermometer.location === 'b1') return reject('Hãy rút nhiệt kế ra khỏi Becher 1 trước khi đổ.');
      if (state.step < at('MIX')) {
        return reject('Chưa đến bước này: cần có HCl trong nhiệt lượng kế và đã ghi t₂ trước khi trộn.', 'ORDER_MIX_EARLY');
      }
      const c = state.cal;
      const mB = state.b1.ml * RX_CONST.SOLN_DENSITY;
      const mass = c.mass + mB;
      const mixedT = (c.mass * c.waterC + mB * state.b1.T) / mass;
      const nA = (state.delivered.b1 * RX_CONST.CONC) / 1000;
      const nB = (state.delivered.cal * RX_CONST.CONC) / 1000;
      const Q = Math.min(nA, nB) * -state.info.dH;
      const instant = Q * 0.55;
      return ok(
        {
          ...state,
          b1: { ...state.b1, ml: 0 },
          cal: {
            ...c,
            ml: c.ml + state.b1.ml,
            mass,
            waterC: mixedT + instant / mass,
            pendingQ: Q - instant,
            strat: -(instant / mass) * 0.4,
          },
          mixAt: state.simTime,
          extreme: null,
          hasStirredAfterMix: false,
          step: at('STIR'),
          events: event('Trộn NaOH + HCl'),
        },
        'Đã đổ nhanh NaOH vào HCl trong nhiệt lượng kế. Khuấy đều ngay!'
      );
    }

    case 'STIR': {
      if (state.cal.ml === 0) return reject('Nhiệt lượng kế chưa có dung dịch để khuấy.');
      const afterMix = state.mixAt !== null;
      return ok(
        {
          ...state,
          stirUntil: state.simTime + PHYS.STIR_DURATION,
          hasStirredAfterMix: state.hasStirredAfterMix || afterMix,
          step: cur === 'STIR' && afterMix ? state.step + 1 : state.step,
          events: event('Khuấy'),
        },
        afterMix ? 'Đang khuấy đều… Theo dõi nhiệt kế đến khi đạt cực trị.' : 'Đang khuấy dung dịch trong nhiệt lượng kế…'
      );
    }

    case 'MOVE_THERMOMETER': {
      const target = action.target ?? null;
      if (target === state.thermometer.location) return { nextState: state, valid: true, message: '' };
      if (target === 'b1' && !(state.b1?.ml > 0)) return reject('Becher 1 đang trống, chưa có gì để đo.');
      if (target === 'cal' && state.cal.ml === 0) return reject('Nhiệt lượng kế đang trống, chưa có gì để đo.');
      return ok(
        { ...state, thermometer: { ...state.thermometer, location: target } },
        target ? `Đã cắm nhiệt kế vào ${LOC_NAME[target]}. Chờ cột chất lỏng đứng yên rồi đọc trên kính lúp.` : 'Đã đặt nhiệt kế về giá đỡ.'
      );
    }

    /* ---------------------------- Ghi sổ ---------------------------- */
    case 'RECORD':
      return recordValue(state, action, exam, { reject, ok, addMistake, event, at });

    default:
      return reject('Thao tác không hợp lệ.');
  }
}

/** Kiểm tra trước khi mở van / nhỏ giọt. Trả về kết quả từ chối hoặc null. */
function valveCheck(state, slot, exam) {
  const cur = rxStep(state).key;
  const zeroing = cur === 'ZERO_A' || cur === 'ZERO_B';
  const dispensing = cur === 'DISP_A' || cur === 'DISP_B';
  const want = cur === 'DISP_A' ? 'b1' : cur === 'DISP_B' ? 'cal' : 'waste';
  if (!slot) {
    return { nextState: state, valid: false, message: 'Không có bình nào dưới buret – dung dịch sẽ chảy ra bàn! Hãy đặt bình hứng trước.' };
  }
  if (!zeroing && !dispensing) {
    if (exam && slot !== 'waste') {
      return { nextState: state, valid: false, message: 'Chưa đến lúc xả dung dịch.' };
    }
    if (!exam) return { nextState: state, valid: false, message: 'Chưa đến lúc xả dung dịch ở bước này.' };
  }
  if (!exam && slot !== want) {
    return {
      nextState: state,
      valid: false,
      message: zeroing ? 'Xả bọt khí phải hứng bằng cốc hứng – kéo cốc hứng vào dưới buret.' : `Bước này cần xả vào ${LOC_NAME[want]} – hãy đặt đúng bình dưới buret.`,
    };
  }
  if (exam) {
    const reagent = state.burette.reagent;
    const wrong = (slot === 'b1' && reagent !== 'NaOH') || (slot === 'cal' && reagent !== 'HCl');
    if (wrong) {
      return {
        nextState: { ...state, mistakes: [...state.mistakes, { code: 'WRONG_VESSEL', msg: `Định xả ${reagent} vào ${LOC_NAME[slot]}.`, step: state.step, at: state.simTime }] },
        valid: false,
        message: `Không thể xả ${reagent} vào ${LOC_NAME[slot]} – sai bình.`,
      };
    }
  }
  return null;
}

/** Chế độ thi: bắt đầu xả vào bình đích thì coi như đang ở bước lấy dung dịch. */
function examJump(state, slot, exam) {
  if (!exam) return state.step;
  if (slot === 'b1' && state.burette.reagent === 'NaOH') return Math.max(state.step, rxStepIndex(state.subId, 'DISP_A'));
  if (slot === 'cal' && state.burette.reagent === 'HCl') return Math.max(state.step, rxStepIndex(state.subId, 'DISP_B'));
  return state.step;
}

/** Lỗi (chế độ thi) khi bắt đầu xả vào bình đích mà chưa xả bọt / chưa chỉnh vạch 0. */
function valveMistakes(state, slot, exam) {
  if (!exam || slot === 'waste') return state.mistakes;
  const list = [...state.mistakes];
  const b = state.burette;
  const tag = b.reagent;
  const once = (code, msg) => {
    if (!list.some((m) => m.code === code && m.msg.includes(tag))) list.push({ code, msg, step: state.step, at: state.simTime });
  };
  if (b.bubble) once('BUBBLE', `Chưa xả bọt khí ở đầu buret trước khi lấy ${tag}.`);
  const startReading = b.reading;
  if (Math.abs(startReading) > RX_CONST.VOL_TOL && !b.dispenseStarted) once('ZERO_OFF', `Bắt đầu lấy ${tag} khi mặt khum ở ${startReading.toFixed(2)} ml (không phải 0,00).`);
  return list;
}

/** Sau mỗi lần khoá van / nhỏ giọt: cập nhật bước & thông báo. */
function finishValve(s, mode) {
  const exam = mode === 'exam';
  const b = { ...s.burette, autoClosed: false };
  const cur = rxStep(s).key;
  const slot = rxSlotVessel(s);
  let step = s.step;
  let message = `Mặt khum ở ${b.reading.toFixed(2)} ml.`;
  if (slot && slot !== 'waste') b.dispenseStarted = true;

  if (cur === 'ZERO_A' || cur === 'ZERO_B') {
    if (b.reading >= -RX_CONST.VOL_TOL && b.reading <= RX_CONST.VOL_TOL && !b.bubble) {
      step += 1;
      message = 'Đã xả bọt khí và chỉnh đúng vạch 0,00 ml. ';
      message += cur === 'ZERO_A' ? 'Tiếp theo: đặt Becher 1 dưới buret.' : 'Tiếp theo: đặt nhiệt lượng kế dưới buret.';
    } else if (b.reading > RX_CONST.VOL_TOL) {
      message = exam
        ? `Mặt khum ở ${b.reading.toFixed(2)} ml.`
        : `Quá vạch 0 (đang ${b.reading.toFixed(2)} ml). Kéo chai ${b.reagent} lên buret để rót lại.`;
      if (!exam) step = Math.max(0, step - 1);
    } else if (b.bubble) {
      message = `Mặt khum ở ${b.reading.toFixed(2)} ml – vẫn còn bọt khí ở đầu buret.`;
    } else {
      message = `Mặt khum ở ${b.reading.toFixed(2)} ml – còn trên vạch 0. Nhỏ giọt thêm.`;
    }
  } else if (cur === 'DISP_A' || cur === 'DISP_B') {
    if (b.overshoot && !exam) {
      message = `Quá vạch 25,00 (đang ${b.reading.toFixed(2)} ml)! Luyện tập: bấm "Làm lại bước lấy dung dịch" để lấy lại.`;
    } else if (Math.abs(b.reading - 25) <= RX_CONST.VOL_TOL) {
      message = `Mặt khum ở ${b.reading.toFixed(2)} ml – đọc vạch và ghi ${cur === 'DISP_A' ? 'V₁' : 'V₂'} vào sổ.`;
    } else if (b.reading < 25) {
      message = `Mặt khum ở ${b.reading.toFixed(2)} ml. Gần 25 thì chuyển sang nhỏ giọt.`;
    }
  }
  return { nextState: { ...s, burette: b, step }, valid: true, message, tone: 'info' };
}

/** Lùi lại đầu giai đoạn lấy dung dịch hiện tại (chỉ chế độ luyện tập). */
export function redoTransfer(state) {
  const cur = rxStep(state).key;
  const isA = ['FILL_A', 'ZERO_A', 'PLACE_A', 'DISP_A'].includes(cur);
  const isB = ['FILL_B', 'ZERO_B', 'PLACE_B', 'DISP_B'].includes(cur);
  if (!isA && !isB) return state;
  const s = {
    ...state,
    burette: { reagent: null, reading: null, bubble: false, open: false, overshoot: false },
    waste: { ...state.waste, pos: 'slot' },
    b1: { ...state.b1, pos: 'home' },
    cal: { ...state.cal, pos: 'home' },
    step: rxStepIndex(state.subId, isA ? 'FILL_A' : 'FILL_B'),
    practiceTarget: null,
  };
  if (isA) {
    s.b1 = { ...s.b1, ml: 0, reagent: null };
    s.delivered = { ...state.delivered, b1: 0 };
  } else {
    s.cal = { ...s.cal, ml: 0, mass: 0, reagent: null };
    s.delivered = { ...state.delivered, cal: 0 };
  }
  return s;
}

function trendPerSec(state) {
  const sm = state.samples;
  if (sm.length < 6) return 0;
  const a = sm[sm.length - 6];
  const b = sm[sm.length - 1];
  if (a.loc !== b.loc) return 0;
  return (b.T - a.T) / Math.max(1, b.t - a.t);
}

function recordValue(state, action, exam, h) {
  const { key } = action;
  const rows = getRxRecordRows(state.subId);
  const row = rows.find((r) => r.key === key);
  const value = Number(action.value);
  if (!row) return h.reject('Thao tác không hợp lệ.');
  if (!Number.isFinite(value)) return h.reject(`Hãy nhập giá trị ${row.label} (${row.unit}).`);
  if (state.records[key]) return h.reject(`${row.label} đã được ghi.`);

  const needIdx = h.at(row.step);
  const isFinal = (state.subId === 'tn2' && key === 't3') || (state.subId !== 'tn2' && key === 't2');
  const finalStirStep = isFinal && exam && state.step === h.at('STIR');
  if (state.step < needIdx && !finalStirStep) return h.reject('Chưa đến lúc ghi giá trị này – hãy làm đúng trình tự.', exam ? 'ORDER_RECORD' : undefined);

  const issues = [];
  let actual;

  if (row.unit === 'ml') {
    actual = state.burette.reading;
    const vessel = key === 'vA' ? 'b1' : 'cal';
    if (rxSlotVessel(state) !== vessel && !exam) return h.reject(`Hãy đọc buret ngay sau khi xả vào ${LOC_NAME[vessel]}.`);
    if (Math.abs(value - actual) > RX_CONST.BURETTE_READ_TOL) {
      issues.push({ code: 'MISREAD_BURETTE', msg: `Ghi ${row.label} = ${value.toFixed(2)} ml nhưng mặt khum ở ${actual.toFixed(2)} ml.` });
    }
    if (Math.abs(actual - 25) > RX_CONST.VOL_TOL) {
      issues.push({ code: 'VOL_OFF', msg: `Lấy ${actual.toFixed(2)} ml thay vì 25,00 ml.` });
    }
  } else if (row.unit === 'g') {
    actual = state.dish.g;
    if (Math.abs(value - actual) > 0.005) issues.push({ code: 'MISREAD_BALANCE', msg: `Ghi m = ${value.toFixed(2)} g nhưng cân chỉ ${actual.toFixed(2)} g.` });
    if (Math.abs(actual - RX_CONST.TARGET_MASS) > RX_CONST.MASS_TOL) issues.push({ code: 'MASS_OFF', msg: `Cân ${actual.toFixed(2)} g thay vì 4,00 ± 0,05 g.` });
  } else {
    const where = key === 't1' && state.subId === 'tn2' ? 'b1' : 'cal';
    if (state.thermometer.location !== where) {
      return h.reject(`Nhiệt kế đang ở ${LOC_NAME[state.thermometer.location]}. Hãy cắm vào ${LOC_NAME[where]} để đo ${row.label}.`, exam ? 'WRONG_PLACE' : undefined);
    }
    actual = state.thermometer.tempC;
    if (isFinal) {
      const ext = state.extreme?.T ?? actual;
      const higher = state.info.kind === 'neutral' || state.info.exo;
      const trend = trendPerSec(state);
      const stillMoving = higher ? trend > 0.012 : trend < -0.012;
      const pendingLeft = state.info.kind === 'neutral' ? Math.abs(state.cal.pendingQ) > 8 : rxUndissolved(state) > 0.04;
      if (!state.hasStirredAfterMix) issues.push({ code: 'NO_STIR', msg: `Ghi ${row.label} khi chưa khuấy sau khi trộn.` });
      if (pendingLeft && state.info.kind === 'solid') issues.push({ code: 'UNDISSOLVED', msg: `Ghi ${row.label} khi chất rắn chưa tan hết (còn ${Math.round(rxUndissolved(state) * 100)}%).` });
      else if (stillMoving || pendingLeft) issues.push({ code: 'PEAK_EARLY', msg: `Ghi ${row.label} khi nhiệt độ vẫn đang ${higher ? 'tăng' : 'giảm'} – chưa đạt cực trị.` });
      if (Math.abs(value - ext) > RX_CONST.READ_TOL && Math.abs(value - actual) <= RX_CONST.READ_TOL && Math.abs(ext - actual) > RX_CONST.READ_TOL) {
        issues.push({ code: 'PEAK_LATE', msg: `Ghi ${value.toFixed(1)}°C trong khi nhiệt độ ${higher ? 'cao' : 'thấp'} nhất đã đạt ≈ ${ext.toFixed(1)}°C.` });
      } else if (Math.abs(value - actual) > RX_CONST.READ_TOL && Math.abs(value - ext) > RX_CONST.READ_TOL) {
        issues.push({ code: 'MISREAD', msg: `Ghi ${row.label} = ${value.toFixed(1)}°C nhưng nhiệt kế chỉ ${actual.toFixed(2)}°C.` });
      }
    } else {
      if (!rxSettled(state)) issues.push({ code: 'NOT_SETTLED', msg: `Đọc ${row.label} khi cột chất lỏng nhiệt kế chưa đứng yên.` });
      if (Math.abs(value - actual) > RX_CONST.READ_TOL) {
        issues.push({ code: 'MISREAD', msg: `Ghi ${row.label} = ${value.toFixed(1)}°C nhưng nhiệt kế chỉ ${actual.toFixed(2)}°C.` });
      }
    }
  }

  if (!exam && issues.length) {
    const first = issues[0];
    const hint = {
      MISREAD_BURETTE: 'Nhìn kính lúp buret: đọc ở đáy mặt khum, mỗi vạch nhỏ 0,1 ml, ước lượng đến 0,01 ml.',
      VOL_OFF: 'Xả tiếp hoặc nhỏ giọt đến đúng 25,00 ml.',
      MISREAD_BALANCE: 'Ghi đúng số hiển thị trên cân.',
      MASS_OFF: 'Xúc thêm hoặc bớt đến 4,00 ± 0,05 g.',
      NOT_SETTLED: 'Chờ vài giây cho nhiệt kế ổn định.',
      MISREAD: 'Nhìn kỹ kính lúp: mỗi vạch nhỏ = 0,2°C, ước lượng đến 0,1°C.',
      NO_STIR: 'Hãy khuấy đều trước.',
      UNDISSOLVED: 'Khuấy tiếp đến khi tan hết.',
      PEAK_EARLY: 'Chờ đến khi nhiệt độ ngừng thay đổi.',
      PEAK_LATE: 'Đây phải là giá trị cực trị – xem lại đồ thị T–t để tìm đỉnh.',
    }[first.code];
    return { nextState: state, valid: false, message: `${first.msg} ${hint ?? ''}` };
  }

  const rec = { value: round(value, 3), actual: round(actual, 3), at: round(state.simTime, 1) };
  let step = state.step;
  if (state.step === needIdx || finalStirStep) step = Math.max(state.step, needIdx) + 1;
  if (finalStirStep) step = getRxSteps(state.subId).steps.length - 1;
  const mistakes = [...state.mistakes, ...issues.map((i) => ({ ...i, step: state.step, at: state.simTime }))];
  return h.ok(
    { ...state, records: { ...state.records, [key]: rec }, step, mistakes, events: h.event(`Ghi ${key}`) },
    `Đã ghi ${row.label} = ${value.toFixed(row.digits)} ${row.unit}.`
  );
}

/* ------------------------------------------------------------------ */
/* Tính toán                                                           */
/* ------------------------------------------------------------------ */

/**
 * Tính ΔH từ số liệu ghi trong sổ (như sinh viên tính).
 * TN2: Q = (m_dd·c + m₀c₀)(t₃ − (t₁+t₂)/2); m_dd = (V₁+V₂)·d; n = C·V/1000; ΔH = −Q/n
 * TN3/4: Q = (m_dd·c + m₀c₀)(t₂ − t₁); m_dd = 50 + m; n = m/M; ΔH = −Q/n
 */
export function computeRxResult(subId, rec, m0c0) {
  const v = (k) => rec[k]?.value ?? rec[k];
  if (subId === 'tn2') {
    const [V1, V2, t1, t2, t3] = ['vA', 'vB', 't1', 't2', 't3'].map(v);
    if ([V1, V2, t1, t2, t3].some((x) => typeof x !== 'number')) return null;
    const mDd = (V1 + V2) * RX_CONST.SOLN_DENSITY;
    const dT = t3 - (t1 + t2) / 2;
    const Q = (mDd * RX_CONST.C + m0c0) * dT;
    const n = (Math.min(V1, V2) * RX_CONST.CONC) / 1000;
    return { mDd: round(mDd, 2), dT: round(dT, 2), Q: round(Q, 1), n: round(n, 5), dH: Math.round(-Q / n) };
  }
  const info = RX_INFO[subId];
  const [m, t1, t2] = ['m', 't1', 't2'].map(v);
  if ([m, t1, t2].some((x) => typeof x !== 'number')) return null;
  const mDd = RX_CONST.WATER_ML + m;
  const dT = t2 - t1;
  const Q = (mDd * RX_CONST.C + m0c0) * dT;
  const n = m / info.M;
  return { mDd: round(mDd, 2), dT: round(dT, 2), Q: round(Q, 1), n: round(n, 5), dH: Math.round(-Q / n) };
}

const DIAG = {
  BUBBLE: 'Không xả bọt khí: bọt khí ở đầu buret chiếm chỗ ~0,3 ml, nên thể tích thực lấy ra ít hơn số đọc → n và m_dd thực nhỏ hơn giá trị dùng để tính.',
  ZERO_OFF: 'Không chỉnh về vạch 0 trước khi lấy: thể tích lấy ra khác 25 ml.',
  VOL_OFF: 'Thể tích lấy khác 25,00 ml: lượng chất phản ứng thay đổi → Q thay đổi; nếu tính với 25 ml thì ΔH sai.',
  MISREAD_BURETTE: 'Đọc sai vạch buret: đọc ở đáy mặt khum, mắt ngang vạch, chính xác đến 0,01 ml.',
  MASS_OFF: 'Cân lệch 4,00 g: n chất tan thay đổi; Δt tỉ lệ theo n.',
  MISREAD_BALANCE: 'Ghi sai số chỉ trên cân.',
  NOT_SETTLED: 'Đọc khi nhiệt kế chưa ổn định: cột chất lỏng cần vài giây để đạt nhiệt độ dung dịch.',
  MISREAD: 'Đọc sai vạch nhiệt kế: Δt chỉ vài độ nên sai 0,2°C đã gây sai số ~4–5% cho ΔH.',
  NO_STIR: 'Không khuấy: dung dịch phân lớp, phản ứng/hoà tan diễn ra chậm, nhiệt kế đọc không đại diện.',
  UNDISSOLVED: 'Chất rắn chưa tan hết: chỉ một phần nhiệt hoà tan được giải phóng → |Δt| nhỏ, |ΔH| tính ra nhỏ hơn thực tế.',
  PEAK_EARLY: 'Ghi nhiệt độ trước khi đạt cực trị: |Δt| bị đo thiếu → |ΔH| nhỏ hơn thực tế.',
  PEAK_LATE: 'Ghi nhiệt độ sau khi đã qua cực trị: hệ đã trao đổi nhiệt với môi trường → |Δt| nhỏ hơn.',
  WRONG_PLACE: 'Ghi số liệu khi nhiệt kế không nằm trong đúng bình cần đo.',
  WRONG_REAGENT: 'Dùng nhầm hoá chất cho bước đang làm.',
  WRONG_VESSEL: 'Định xả dung dịch vào nhầm bình.',
  ORDER: 'Sai trình tự thao tác.',
  ORDER_RECORD: 'Ghi số liệu không đúng bước.',
  ORDER_MIX_EARLY: 'Trộn trước khi đo đủ t₁, t₂: không còn cách nào biết nhiệt độ đầu của hai dung dịch.',
  ORDER_SOLID_BEFORE_T1: 'Cho chất rắn trước khi đo t₁: không xác định được nhiệt độ đầu.',
};

export function diagnoseRx(code) {
  return DIAG[code] ?? null;
}
