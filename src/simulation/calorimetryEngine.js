/**
 * Pure simulation engine for Experiment 02 – Sub-experiment 1:
 * Determination of Calorimeter Heat Capacity (m0c0).
 *
 * Kept strictly separate from React UI components.
 */

export const EXP1_CONSTANTS = {
  WATER_VOLUME_ML: 50,
  WATER_DENSITY_G_PER_ML: 1.0, // DEMO: standard water density
  WATER_SPECIFIC_HEAT_CAL_PER_G_C: 1.0, // cal/(g·°C)
  DEMO_ROOM_TEMP_C: 26.5, // DEMO: simulated room-temperature water
  DEMO_HOT_WATER_INITIAL_C: 60.0, // ~60°C per procedure
  DEMO_TRUE_M0C0_CAL_PER_C: 15.0, // DEMO: simulated calorimeter heat capacity
  WAIT_DURATION_SEC: 120, // ~2 minutes per procedure
};

export const EXP1_PHASES = {
  PREPARATION: 'PREPARATION',
  SETUP: 'SETUP',
  MEASURE_T1: 'MEASURE_T1',
  POUR_HOT_WATER: 'POUR_HOT_WATER',
  WAIT_2MIN_T2: 'WAIT_2MIN_T2',
  POUR_COLD_WATER: 'POUR_COLD_WATER',
  STIR_AND_WAIT_T3: 'STIR_AND_WAIT_T3',
  CALCULATION: 'CALCULATION',
  RESULT: 'RESULT',
};

export function createInitialExp1State() {
  return {
    phase: EXP1_PHASES.MEASURE_T1,
    // Placed equipment (để sẵn trên bàn thí nghiệm)
    hasOuterBeaker: true,
    hasCalorimeter: true,
    hasFunnel: false,
    thermometerLocation: null, // null | 'outerBeaker' | 'calorimeter'
    isStirring: false,
    hasStirred: false,

    // Liquid states
    outerBeakerVolumeMl: 0,
    outerBeakerTempC: EXP1_CONSTANTS.DEMO_ROOM_TEMP_C,
    calorimeterVolumeMl: 0,
    calorimeterTempC: EXP1_CONSTANTS.DEMO_ROOM_TEMP_C,
    calorimeterTargetTempC: EXP1_CONSTANTS.DEMO_ROOM_TEMP_C,

    // Timer
    timerRunning: false,
    timerSeconds: 0,
    timerTargetSeconds: EXP1_CONSTANTS.WAIT_DURATION_SEC,

    // Recorded measurements
    t1: null,
    t2: null,
    t3: null,

    // Exam mode tracking
    mistakes: [],
    actionHistory: [],
  };
}

/**
 * Computes equilibrium temperature t3 from heat balance:
 * (m_hot * c + m0c0) * (t2 - t3) = m_cold * c * (t3 - t1)
 */
export function computeEquilibriumT3(t1, t2, m0c0 = EXP1_CONSTANTS.DEMO_TRUE_M0C0_CAL_PER_C) {
  const mCold = EXP1_CONSTANTS.WATER_VOLUME_ML * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML;
  const mHot = EXP1_CONSTANTS.WATER_VOLUME_ML * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML;
  const c = EXP1_CONSTANTS.WATER_SPECIFIC_HEAT_CAL_PER_G_C;

  const numerator = (mHot * c + m0c0) * t2 + mCold * c * t1;
  const denominator = mHot * c + m0c0 + mCold * c;
  return Number((numerator / denominator).toFixed(2));
}

/**
 * Computes m0c0 from recorded experimental measurements (t1, t2, t3).
 * m0c0 = [m_cold * c * (t3 - t1) - m_hot * c * (t2 - t3)] / (t2 - t3)
 */
export function calculateM0C0FromMeasurements(t1, t2, t3) {
  if (t1 === null || t2 === null || t3 === null) return null;
  const denom = t2 - t3;
  if (Math.abs(denom) < 0.001) return null;

  const mCold = EXP1_CONSTANTS.WATER_VOLUME_ML * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML;
  const mHot = EXP1_CONSTANTS.WATER_VOLUME_ML * EXP1_CONSTANTS.WATER_DENSITY_G_PER_ML;
  const c = EXP1_CONSTANTS.WATER_SPECIFIC_HEAT_CAL_PER_G_C;

  const m0c0 = (mCold * c * (t3 - t1) - mHot * c * (t2 - t3)) / denom;
  return Number(m0c0.toFixed(2));
}

/**
 * Exponential approach of temperature toward targetTemp over dt seconds.
 * Stirring increases the rate of thermal equilibration.
 */
export function stepTemperature(currentTemp, targetTemp, dtSeconds, isStirring = false) {
  const rate = isStirring ? 0.14 : 0.05;
  const next = currentTemp + (targetTemp - currentTemp) * (1 - Math.exp(-rate * dtSeconds));
  return Number(next.toFixed(2));
}

/**
 * Validates and applies an action to the Experiment 1 state.
 * Returns { nextState, valid, message }
 */
export function applyExp1Action(state, action) {
  const recordAction = (name) => [...state.actionHistory, { name, phase: state.phase }];
  const recordMistake = (msg) => [...state.mistakes, { msg, phase: state.phase }];

  switch (action.type) {
    case 'PLACE_OUTER_BEAKER': {
      if (state.hasOuterBeaker) {
        return { nextState: state, valid: false, message: 'Beaker ngoài đã có trên bàn thí nghiệm.' };
      }
      const next = {
        ...state,
        hasOuterBeaker: true,
        phase: state.hasCalorimeter ? EXP1_PHASES.MEASURE_T1 : EXP1_PHASES.SETUP,
        actionHistory: recordAction('PLACE_OUTER_BEAKER'),
      };
      return { nextState: next, valid: true, message: 'Đã đặt beaker ngoài 100 ml lên bàn thí nghiệm.' };
    }

    case 'PLACE_CALORIMETER': {
      if (state.hasCalorimeter) {
        return { nextState: state, valid: false, message: 'Nhiệt lượng kế đã có trên bàn thí nghiệm.' };
      }
      const next = {
        ...state,
        hasCalorimeter: true,
        phase: state.hasOuterBeaker ? EXP1_PHASES.MEASURE_T1 : EXP1_PHASES.SETUP,
        actionHistory: recordAction('PLACE_CALORIMETER'),
      };
      return { nextState: next, valid: true, message: 'Đã đặt nhiệt lượng kế lên bàn thí nghiệm.' };
    }

    case 'ADD_ROOM_TEMP_WATER': {
      if (!state.hasOuterBeaker) {
        return {
          nextState: { ...state, mistakes: recordMistake('Rót nước khi chưa đặt beaker ngoài.') },
          valid: false,
          message: 'Hãy đặt beaker ngoài lên bàn thí nghiệm trước.',
        };
      }
      if (state.outerBeakerVolumeMl > 0) {
        return { nextState: state, valid: false, message: 'Beaker ngoài đã có sẵn 50 ml nước.' };
      }
      const next = {
        ...state,
        outerBeakerVolumeMl: EXP1_CONSTANTS.WATER_VOLUME_ML,
        outerBeakerTempC: EXP1_CONSTANTS.DEMO_ROOM_TEMP_C,
        actionHistory: recordAction('ADD_ROOM_TEMP_WATER'),
      };
      return {
        nextState: next,
        valid: true,
        message: `Đã rót 50 ml nước ở nhiệt độ phòng (${EXP1_CONSTANTS.DEMO_ROOM_TEMP_C}°C DEMO) vào beaker ngoài.`,
      };
    }

    case 'MOVE_THERMOMETER': {
      const target = action.target; // 'outerBeaker' | 'calorimeter' | null
      if (target === 'outerBeaker' && !state.hasOuterBeaker) {
        return { nextState: state, valid: false, message: 'Hãy đặt beaker ngoài trước.' };
      }
      if (target === 'calorimeter' && !state.hasCalorimeter) {
        return { nextState: state, valid: false, message: 'Hãy đặt nhiệt lượng kế trước.' };
      }
      const next = {
        ...state,
        thermometerLocation: target,
        actionHistory: recordAction(`MOVE_THERMOMETER_${target}`),
      };
      return {
        nextState: next,
        valid: true,
        message: target
          ? `Đã cắm nhiệt kế vào ${target === 'outerBeaker' ? 'Becher 1' : 'Becher 2 (NLK)'}.`
          : 'Đã rút nhiệt kế ra.',
      };
    }

    case 'RECORD_T1': {
      if (state.outerBeakerVolumeMl === 0) {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₁ khi chưa có nước trong beaker ngoài.') },
          valid: false,
          message: 'Hãy rót 50 ml nước ở nhiệt độ phòng vào beaker ngoài trước.',
        };
      }
      if (state.thermometerLocation !== 'outerBeaker') {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₁ khi chưa cắm nhiệt kế vào beaker ngoài.') },
          valid: false,
          message: 'Hãy cắm nhiệt kế vào beaker ngoài để đo t₁.',
        };
      }
      const next = {
        ...state,
        t1: state.outerBeakerTempC,
        phase: EXP1_PHASES.POUR_HOT_WATER,
        actionHistory: recordAction('RECORD_T1'),
      };
      return { nextState: next, valid: true, message: `Đã ghi nhận t₁ = ${state.outerBeakerTempC}°C.` };
    }

    case 'ADD_HOT_WATER_TO_CALORIMETER': {
      if (state.t1 === null) {
        return {
          nextState: { ...state, mistakes: recordMistake('Rót nước nóng trước khi đo t₁.') },
          valid: false,
          message: 'Hãy đo và ghi nhận t₁ của nước thường trước.',
        };
      }
      if (state.calorimeterVolumeMl > 0) {
        return { nextState: state, valid: false, message: 'Nhiệt lượng kế đã có nước nóng.' };
      }
      const initialHot = EXP1_CONSTANTS.DEMO_HOT_WATER_INITIAL_C;
      const targetAfter2Min = Number((initialHot - 1.5).toFixed(1));
      const next = {
        ...state,
        calorimeterVolumeMl: EXP1_CONSTANTS.WATER_VOLUME_ML,
        calorimeterTempC: initialHot,
        calorimeterTargetTempC: targetAfter2Min,
        timerSeconds: 0,
        timerRunning: true,
        phase: EXP1_PHASES.WAIT_2MIN_T2,
        actionHistory: recordAction('ADD_HOT_WATER_TO_CALORIMETER'),
      };
      return {
        nextState: next,
        valid: true,
        message: 'Đã rót 50 ml nước nóng (~60°C) vào nhiệt lượng kế. Chờ ~2 phút rồi đo t₂.',
      };
    }

    case 'RECORD_T2': {
      if (state.phase !== EXP1_PHASES.WAIT_2MIN_T2) {
        return { nextState: state, valid: false, message: 'Hãy hoàn thành bước rót nước nóng trước.' };
      }
      if (state.timerSeconds < EXP1_CONSTANTS.WAIT_DURATION_SEC) {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₂ trước khi chờ đủ 2 phút.') },
          valid: false,
          message: `Hãy chờ đủ 2 phút (${state.timerSeconds}/${EXP1_CONSTANTS.WAIT_DURATION_SEC}s) trước khi ghi t₂.`,
        };
      }
      if (state.thermometerLocation !== 'calorimeter') {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₂ khi chưa cắm nhiệt kế vào nhiệt lượng kế.') },
          valid: false,
          message: 'Hãy chuyển nhiệt kế sang nhiệt lượng kế để đo t₂.',
        };
      }
      const next = {
        ...state,
        t2: state.calorimeterTempC,
        timerRunning: false,
        phase: EXP1_PHASES.POUR_COLD_WATER,
        actionHistory: recordAction('RECORD_T2'),
      };
      return { nextState: next, valid: true, message: `Đã ghi nhận t₂ = ${state.calorimeterTempC}°C.` };
    }

    case 'PLACE_FUNNEL': {
      if (state.phase !== EXP1_PHASES.POUR_COLD_WATER) {
        return { nextState: state, valid: false, message: 'Chỉ đặt phễu khi chuẩn bị rót nước lạnh vào nhiệt lượng kế.' };
      }
      const next = {
        ...state,
        hasFunnel: true,
        actionHistory: recordAction('PLACE_FUNNEL'),
      };
      return { nextState: next, valid: true, message: 'Đã đặt phễu lên nhiệt lượng kế.' };
    }

    case 'POUR_COLD_WATER_TO_CALORIMETER': {
      if (state.phase !== EXP1_PHASES.POUR_COLD_WATER) {
        return { nextState: state, valid: false, message: 'Hãy ghi nhận t₂ trước khi rót nước lạnh.' };
      }
      const eqT3 = computeEquilibriumT3(state.t1, state.t2);
      const next = {
        ...state,
        outerBeakerVolumeMl: 0,
        calorimeterVolumeMl: EXP1_CONSTANTS.WATER_VOLUME_ML * 2,
        calorimeterTargetTempC: eqT3,
        timerSeconds: 0,
        timerRunning: true,
        hasStirred: false,
        phase: EXP1_PHASES.STIR_AND_WAIT_T3,
        actionHistory: recordAction('POUR_COLD_WATER_TO_CALORIMETER'),
      };
      return {
        nextState: next,
        valid: true,
        message: 'Đã rót nhanh 50 ml nước lạnh từ becher ngoài vào nhiệt lượng kế. Hãy khuấy đều và chờ ~2 phút để đo t₃.',
      };
    }

    case 'TOGGLE_STIR': {
      if (state.phase !== EXP1_PHASES.STIR_AND_WAIT_T3 && state.phase !== EXP1_PHASES.WAIT_2MIN_T2) {
        return { nextState: state, valid: false, message: 'Hiện chưa có dung dịch cần khuấy.' };
      }
      const next = {
        ...state,
        isStirring: action.force !== undefined ? action.force : !state.isStirring,
        hasStirred: state.hasStirred || (action.force !== undefined ? action.force : !state.isStirring),
        actionHistory: recordAction('TOGGLE_STIR'),
      };
      return {
        nextState: next,
        valid: true,
        message: next.isStirring ? 'Đang khuấy đều dung dịch...' : 'Đã khuấy xong, đũa khuấy về vị trí cũ.',
      };
    }

    case 'RECORD_T3': {
      if (state.phase !== EXP1_PHASES.STIR_AND_WAIT_T3) {
        return { nextState: state, valid: false, message: 'Hãy rót nước lạnh vào nhiệt lượng kế trước.' };
      }
      if (!state.hasStirred) {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₃ khi chưa khuấy đều.') },
          valid: false,
          message: 'Hãy dùng đũa khuấy khuấy đều dung dịch trước.',
        };
      }
      if (state.timerSeconds < EXP1_CONSTANTS.WAIT_DURATION_SEC) {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₃ trước khi chờ đủ 2 phút.') },
          valid: false,
          message: `Hãy chờ đủ 2 phút (${state.timerSeconds}/${EXP1_CONSTANTS.WAIT_DURATION_SEC}s) trước khi ghi t₃.`,
        };
      }
      if (state.thermometerLocation !== 'calorimeter') {
        return {
          nextState: { ...state, mistakes: recordMistake('Ghi t₃ khi chưa cắm nhiệt kế vào nhiệt lượng kế.') },
          valid: false,
          message: 'Hãy đảm bảo nhiệt kế đang ở trong nhiệt lượng kế để đo t₃.',
        };
      }
      const next = {
        ...state,
        t3: state.calorimeterTempC,
        isStirring: false,
        timerRunning: false,
        phase: EXP1_PHASES.CALCULATION,
        actionHistory: recordAction('RECORD_T3'),
      };
      return {
        nextState: next,
        valid: true,
        message: `Đã ghi nhận nhiệt độ cân bằng t₃ = ${state.calorimeterTempC}°C. Chuyển sang bước tính toán.`,
      };
    }

    default:
      return { nextState: state, valid: false, message: 'Thao tác không hợp lệ.' };
  }
}
