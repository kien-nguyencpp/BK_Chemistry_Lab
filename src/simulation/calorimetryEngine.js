/**
 * Engine mô phỏng Bài 2 – TN1: Xác định nhiệt dung nhiệt lượng kế (m₀c₀).
 *
 * Mô hình nhiệt (tách biệt hoàn toàn khỏi UI):
 *   - Nước trong nhiệt lượng kế  <->  thành nhiệt lượng kế (becher trong + nhiệt kế + đũa)  <->  môi trường
 *   - Nước chưa khuấy bị phân lớp: bầu nhiệt kế đọc lệch so với nhiệt độ trung bình.
 *   - Nhiệt kế có quán tính (τ ≈ 5 s): phải chờ cột chất lỏng ổn định mới đọc.
 *   - Điều kiện ban đầu ngẫu nhiên mỗi lần làm, m₀c₀ "thật" của dụng cụ cũng ngẫu nhiên.
 *
 * Vì vậy thao tác sai (đọc t₂ quá sớm, không khuấy, đọc khi nhiệt kế chưa ổn định,
 * đọc sai vạch) sẽ làm số liệu lệch thật sự.
 */

export const EXP1_CONSTANTS = {
  WATER_VOLUME_ML: 50,
  WATER_DENSITY_G_PER_ML: 1.0,
  WATER_SPECIFIC_HEAT_CAL_PER_G_C: 1.0,
  WAIT_DURATION_SEC: 120,
  THERMOMETER_DIVISION_C: 0.2,
  READING_TOLERANCE_C: 0.15,
  SETTLED_TOLERANCE_C: 0.15,
};

const PHYS = {
  G_WATER_WALL: 0.8, // cal/(s·°C) trao đổi nước – thành nhiệt lượng kế
  STIR_FACTOR: 3,
  G_LOSS_WALL: 0.004, // cal/(s·°C) thất thoát qua vỏ cách nhiệt
  G_LOSS_SURFACE: 0.0015, // cal/(s·°C) thất thoát qua mặt nước/nắp
  K_OPEN_BEAKER: 1 / 1500, // 1/s, becher hở trao đổi với không khí
  TAU_THERMOMETER: 5, // s
  TAU_STRAT_STILL: 80, // s, phân lớp tự tan khi không khuấy
  TAU_STRAT_STIR: 2.5, // s
  STIR_DURATION: 12, // s mô phỏng
  SAMPLE_EVERY: 1, // s
  MAX_SAMPLES: 1200,
};

export const EXP1_STEPS = [
  { key: 'POUR_TAP', short: 'Rót nước thường', text: 'Kéo ống đong nước thường (50 ml) rót vào Becher 1.' },
  { key: 'T1', short: 'Đo t₁', text: 'Cắm nhiệt kế vào Becher 1, chờ cột chất lỏng đứng yên rồi đọc và ghi t₁ vào sổ.' },
  { key: 'POUR_HOT', short: 'Rót nước nóng', text: 'Kéo ống đong nước nóng (~60°C, 50 ml) rót vào nhiệt lượng kế. Đồng hồ sẽ tự bấm giờ.' },
  { key: 'T2', short: 'Chờ 2 phút, đo t₂', text: 'Chuyển nhiệt kế sang nhiệt lượng kế. Chờ đủ ~2 phút để nhiệt lượng kế cân bằng với nước nóng rồi đọc t₂.' },
  { key: 'POUR_COLD', short: 'Đổ nước lạnh', text: 'Kéo Becher 1 đổ nhanh 50 ml nước lạnh vào nhiệt lượng kế.' },
  { key: 'STIR', short: 'Khuấy đều', text: 'Kéo đũa khuấy vào nhiệt lượng kế để khuấy đều (không dùng nhiệt kế để khuấy).' },
  { key: 'T3', short: 'Chờ 2 phút, đo t₃', text: 'Chờ ~2 phút cho hệ cân bằng, đọc nhiệt độ cân bằng t₃ và ghi vào sổ.' },
  { key: 'DONE', short: 'Tính m₀c₀', text: 'Đã đủ số liệu. Chuyển sang phần Tính toán.' },
];

export const STEP = Object.fromEntries(EXP1_STEPS.map((s, i) => [s.key, i]));

const rand = (a, b) => a + Math.random() * (b - a);
const round = (v, d = 2) => Number(v.toFixed(d));

export function createSessionParams() {
  const ambient = round(rand(26, 30.5), 2);
  return {
    ambient,
    tapWater: round(ambient - rand(0.4, 1.4), 2),
    hotWater: round(rand(58.5, 62.5), 2),
    trueM0c0: round(rand(10, 24), 1),
  };
}

export function createInitialExp1State(params = createSessionParams()) {
  return {
    params,
    simTime: 0,
    step: STEP.POUR_TAP,

    beaker1: { volumeMl: 0, tempC: params.ambient },
    cal: { volumeMl: 0, waterC: params.ambient, wallC: params.ambient, strat: 0 },
    thermometer: { location: null, tempC: params.ambient },
    stirUntil: -1,
    hasStirredAfterMix: false,

    stopwatchStart: null,

    records: { t1: null, t2: null, t3: null },
    mistakes: [],
    samples: [],
    lastSampleAt: -Infinity,
    events: [],
  };
}

/* ------------------------------------------------------------------ */
/* Đọc trạng thái                                                     */
/* ------------------------------------------------------------------ */

export function localTempAt(state, location) {
  if (location === 'beaker1' && state.beaker1.volumeMl > 0) return state.beaker1.tempC;
  if (location === 'calorimeter' && state.cal.volumeMl > 0) return state.cal.waterC + state.cal.strat;
  if (location === 'calorimeter') return state.cal.wallC;
  return state.params.ambient;
}

export function thermometerReading(state) {
  return state.thermometer.tempC;
}

export function isThermometerSettled(state) {
  const loc = state.thermometer.location;
  return Math.abs(state.thermometer.tempC - localTempAt(state, loc)) <= EXP1_CONSTANTS.SETTLED_TOLERANCE_C;
}

export function stopwatchElapsed(state) {
  return state.stopwatchStart === null ? 0 : state.simTime - state.stopwatchStart;
}

export function isStirring(state) {
  return state.simTime < state.stirUntil;
}

/* ------------------------------------------------------------------ */
/* Bước thời gian                                                      */
/* ------------------------------------------------------------------ */

function integrate(s, dt) {
  const { ambient } = s.params;
  const stirring = s.simTime < s.stirUntil;

  if (s.beaker1.volumeMl > 0) {
    s.beaker1.tempC += (ambient - s.beaker1.tempC) * (1 - Math.exp(-PHYS.K_OPEN_BEAKER * dt));
  }

  const cal = s.cal;
  const C0 = s.params.trueM0c0;
  if (cal.volumeMl > 0) {
    const Cw = cal.volumeMl * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML * EXP1_CONSTANTS.WATER_SPECIFIC_HEAT_CAL_PER_G_C;
    const G = PHYS.G_WATER_WALL * (stirring ? PHYS.STIR_FACTOR : 1);
    const q = G * (cal.waterC - cal.wallC) * dt;
    cal.waterC -= q / Cw;
    cal.wallC += q / C0;
    cal.wallC -= (PHYS.G_LOSS_WALL * (cal.wallC - ambient) * dt) / C0;
    cal.waterC -= (PHYS.G_LOSS_SURFACE * (cal.waterC - ambient) * dt) / Cw;
    const tau = stirring ? PHYS.TAU_STRAT_STIR : PHYS.TAU_STRAT_STILL;
    cal.strat *= Math.exp(-dt / tau);
  } else {
    cal.wallC += (ambient - cal.wallC) * (1 - Math.exp(-dt / 600));
  }

  const local = localTempAt(s, s.thermometer.location);
  s.thermometer.tempC += (local - s.thermometer.tempC) * (1 - Math.exp(-dt / PHYS.TAU_THERMOMETER));

  s.simTime += dt;
}

/** Tiến mô phỏng thêm `dt` giây (bất biến: trả về state mới). */
export function tickExp1(state, dt) {
  if (dt <= 0) return state;
  const s = {
    ...state,
    beaker1: { ...state.beaker1 },
    cal: { ...state.cal },
    thermometer: { ...state.thermometer },
  };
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

const LOC_NAME = { beaker1: 'Becher 1', calorimeter: 'nhiệt lượng kế', null: 'giá đỡ' };

/**
 * Áp dụng thao tác. `mode` = 'practice' (chặn & gợi ý) | 'exam' (ghi lỗi, số liệu chịu hệ quả).
 * Trả về { nextState, valid, message }.
 */
export function applyExp1Action(state, action, mode = 'practice') {
  const exam = mode === 'exam';
  const mistake = (code, msg) => [...state.mistakes, { code, msg, step: state.step, at: state.simTime }];
  const event = (label) => [...state.events, { t: state.simTime, label }];
  const reject = (message, code) => ({
    nextState: code ? { ...state, mistakes: mistake(code, message) } : state,
    valid: false,
    message,
  });

  switch (action.type) {
    case 'POUR_TAP_TO_B1': {
      if (state.beaker1.volumeMl > 0 || state.step > STEP.POUR_TAP) return reject('Becher 1 đã có nước rồi.');
      return {
        nextState: {
          ...state,
          beaker1: { volumeMl: 50, tempC: state.params.tapWater },
          step: STEP.T1,
          events: event('Rót nước thường'),
        },
        valid: true,
        message: 'Đã rót 50 ml nước thường vào Becher 1. Cắm nhiệt kế vào để đo t₁.',
      };
    }

    case 'POUR_HOT_TO_CAL': {
      if (state.cal.volumeMl > 0) return reject('Nhiệt lượng kế đã có nước.');
      if (state.step < STEP.POUR_HOT) {
        return reject('Chưa đến bước này: phải đo và ghi t₁ của nước thường trước khi rót nước nóng.', 'ORDER_HOT_BEFORE_T1');
      }
      return {
        nextState: {
          ...state,
          cal: { ...state.cal, volumeMl: 50, waterC: state.params.hotWater, strat: 0 },
          stopwatchStart: state.simTime,
          step: STEP.T2,
          events: event('Rót nước nóng'),
        },
        valid: true,
        message: 'Đã rót 50 ml nước nóng vào nhiệt lượng kế. Đồng hồ bắt đầu chạy – chờ ~2 phút rồi đo t₂.',
      };
    }

    case 'POUR_B1_TO_CAL': {
      if (state.beaker1.volumeMl === 0) return reject('Becher 1 đang trống.');
      if (state.step < STEP.POUR_COLD) {
        const code = state.cal.volumeMl > 0 ? 'ORDER_COLD_BEFORE_T2' : 'ORDER_COLD_EARLY';
        return reject('Chưa đến bước này: cần có nước nóng trong nhiệt lượng kế và đã ghi t₂ trước khi đổ nước lạnh.', code);
      }
      if (state.thermometer.location === 'beaker1') {
        return reject('Hãy rút nhiệt kế ra khỏi Becher 1 trước khi đổ.');
      }
      const cal = state.cal;
      const Cw = cal.volumeMl;
      const mixed = (Cw * cal.waterC + 50 * state.beaker1.tempC) / (Cw + 50);
      return {
        nextState: {
          ...state,
          beaker1: { ...state.beaker1, volumeMl: 0 },
          // Nước lạnh nặng chìm xuống đáy -> bầu nhiệt kế ở đáy đọc thấp hơn trung bình
          cal: { ...cal, volumeMl: Cw + 50, waterC: mixed, strat: -(mixed - state.beaker1.tempC) * 0.45 },
          stopwatchStart: state.simTime,
          hasStirredAfterMix: false,
          step: STEP.STIR,
          events: event('Đổ nước lạnh'),
        },
        valid: true,
        message: 'Đã đổ nhanh nước lạnh vào nhiệt lượng kế. Đồng hồ bấm lại từ 0 – hãy khuấy đều.',
      };
    }

    case 'STIR': {
      if (state.cal.volumeMl === 0) return reject('Nhiệt lượng kế chưa có nước để khuấy.');
      const afterMix = state.step >= STEP.STIR;
      return {
        nextState: {
          ...state,
          stirUntil: state.simTime + PHYS.STIR_DURATION,
          hasStirredAfterMix: state.hasStirredAfterMix || afterMix,
          step: state.step === STEP.STIR ? STEP.T3 : state.step,
          events: event('Khuấy'),
        },
        valid: true,
        message: afterMix ? 'Đang khuấy đều dung dịch… Chờ đủ ~2 phút rồi đo t₃.' : 'Đang khuấy nước trong nhiệt lượng kế…',
      };
    }

    case 'MOVE_THERMOMETER': {
      const target = action.target ?? null;
      if (target === state.thermometer.location) return { nextState: state, valid: true, message: '' };
      if (target === 'beaker1' && state.beaker1.volumeMl === 0) return reject('Becher 1 đang trống, chưa có gì để đo.');
      return {
        nextState: { ...state, thermometer: { ...state.thermometer, location: target } },
        valid: true,
        message: target
          ? `Đã cắm nhiệt kế vào ${LOC_NAME[target]}. Chờ cột chất lỏng đứng yên rồi đọc trên kính lúp.`
          : 'Đã đặt nhiệt kế về giá đỡ.',
      };
    }

    case 'RECORD': {
      const { key } = action; // 't1' | 't2' | 't3'
      const value = Number(action.value);
      if (!Number.isFinite(value)) return reject('Hãy nhập giá trị đọc được trên nhiệt kế (°C).');

      const need = { t1: STEP.T1, t2: STEP.T2, t3: STEP.T3 }[key];
      const where = key === 't1' ? 'beaker1' : 'calorimeter';
      if (state.records[key]) return reject(`${key} đã được ghi.`);
      // Chế độ thi: cho phép ghi t₃ khi chưa khuấy (hệ quả sẽ thể hiện ở số liệu)
      const unstirredT3 = exam && key === 't3' && state.step === STEP.STIR;
      if (state.step < need && !unstirredT3) {
        return reject('Chưa đến lúc ghi giá trị này – hãy làm đúng trình tự.', key === 't3' && state.step === STEP.STIR ? 'T3_NO_STIR' : 'ORDER_RECORD');
      }
      if (state.thermometer.location !== where) {
        return reject(`Nhiệt kế đang ở ${LOC_NAME[state.thermometer.location]}. Hãy cắm vào ${LOC_NAME[where]} để đo ${key}.`, 'WRONG_PLACE');
      }

      const actual = state.thermometer.tempC;
      const waited = stopwatchElapsed(state);
      const settled = isThermometerSettled(state);
      const readErr = value - actual;
      const issues = [];

      if ((key === 't2' || key === 't3') && waited < EXP1_CONSTANTS.WAIT_DURATION_SEC - 5) {
        issues.push({
          code: key === 't2' ? 'T2_EARLY' : 'T3_EARLY',
          msg: `Ghi ${key} khi mới chờ ${Math.floor(waited)} s (cần ~120 s) – hệ chưa cân bằng nhiệt.`,
        });
      }
      if (!settled) {
        issues.push({ code: 'NOT_SETTLED', msg: `Đọc ${key} khi cột chất lỏng nhiệt kế còn đang ${actual < localTempAt(state, where) ? 'dâng' : 'hạ'}.` });
      }
      if (Math.abs(readErr) > EXP1_CONSTANTS.READING_TOLERANCE_C) {
        issues.push({ code: 'MISREAD', msg: `Đọc ${key} = ${value.toFixed(1)}°C nhưng nhiệt kế chỉ ${actual.toFixed(2)}°C (lệch ${readErr > 0 ? '+' : ''}${readErr.toFixed(2)}).` });
      }

      if (!exam && issues.length > 0) {
        const first = issues[0];
        const hint = {
          T2_EARLY: 'Hãy chờ đồng hồ đủ ~2 phút (có thể tăng tốc độ thời gian).',
          T3_EARLY: 'Hãy chờ đồng hồ đủ ~2 phút (có thể tăng tốc độ thời gian).',
          NOT_SETTLED: 'Chờ vài giây cho nhiệt kế ổn định.',
          MISREAD: 'Nhìn kỹ kính lúp: mỗi vạch nhỏ = 0,2°C, đọc ước lượng đến 0,1°C.',
        }[first.code];
        return { nextState: state, valid: false, message: `${first.msg} ${hint}` };
      }

      const nextStep = key === 't1' ? STEP.POUR_HOT : key === 't2' ? STEP.POUR_COLD : STEP.DONE;
      const rec = { value: round(value, 2), actual: round(actual, 3), waited: round(waited, 1), settled, at: round(state.simTime, 1) };
      const extraMistakes = issues.map((i) => ({ ...i, step: state.step, at: state.simTime }));
      if (key === 't3' && !state.hasStirredAfterMix) {
        extraMistakes.push({ code: 'T3_NO_STIR', msg: 'Ghi t₃ khi chưa khuấy đều sau khi đổ nước lạnh.', step: state.step, at: state.simTime });
      }
      return {
        nextState: {
          ...state,
          records: { ...state.records, [key]: rec },
          step: nextStep,
          stopwatchStart: key === 't1' ? state.stopwatchStart : null,
          mistakes: [...state.mistakes, ...extraMistakes],
          events: event(`Ghi ${key}`),
        },
        valid: true,
        message: `Đã ghi ${key} = ${value.toFixed(1)}°C vào sổ.${key === 't3' ? ' Chuyển sang bước tính toán.' : ''}`,
      };
    }

    default:
      return reject('Thao tác không hợp lệ.');
  }
}

/* ------------------------------------------------------------------ */
/* Tính toán                                                           */
/* ------------------------------------------------------------------ */

/** m₀c₀ = m·c·[(t₃ − t₁) − (t₂ − t₃)] / (t₂ − t₃) */
export function calculateM0C0FromMeasurements(t1, t2, t3) {
  if (t1 == null || t2 == null || t3 == null) return null;
  const denom = t2 - t3;
  if (Math.abs(denom) < 0.001) return null;
  const m = EXP1_CONSTANTS.WATER_VOLUME_ML * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML;
  const c = EXP1_CONSTANTS.WATER_SPECIFIC_HEAT_CAL_PER_G_C;
  return round((m * c * (t3 - t1 - (t2 - t3))) / denom, 2);
}

const DIAGNOSIS = {
  T2_EARLY: 'Đọc t₂ quá sớm: thành nhiệt lượng kế chưa kịp hấp thụ nhiệt nên t₂ cao hơn thực tế → (t₂ − t₃) lớn, m₀c₀ tính ra bị sai lệch đáng kể.',
  T3_EARLY: 'Đọc t₃ trước khi hệ cân bằng: nhiệt độ còn đang thay đổi nên t₃ chưa phải nhiệt độ cân bằng.',
  T3_NO_STIR: 'Không khuấy: nước lạnh chìm xuống đáy, bầu nhiệt kế đọc thấp hơn nhiệt độ trung bình → t₃ thấp, m₀c₀ bị tính thấp.',
  NOT_SETTLED: 'Đọc khi nhiệt kế chưa ổn định: nhiệt kế cần vài giây để cột chất lỏng đạt nhiệt độ của dung dịch.',
  MISREAD: 'Đọc sai vạch chia: chỉ lệch 0,1–0,2°C ở t₂ hoặc t₃ đã có thể làm m₀c₀ lệch 5–10%, vì công thức chứa hiệu (t₂ − t₃).',
  WRONG_PLACE: 'Ghi số liệu khi nhiệt kế không nằm trong đúng bình cần đo.',
  ORDER_HOT_BEFORE_T1: 'Sai trình tự: rót nước nóng trước khi đo t₁.',
  ORDER_COLD_BEFORE_T2: 'Sai trình tự: đổ nước lạnh trước khi ghi t₂.',
  ORDER_COLD_EARLY: 'Sai trình tự: đổ nước lạnh khi nhiệt lượng kế chưa có nước nóng.',
  ORDER_RECORD: 'Sai trình tự: ghi số liệu không đúng bước.',
};

export function diagnoseMistakeCode(code) {
  return DIAGNOSIS[code] ?? null;
}
