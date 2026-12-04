/**
 * Simulation engines for Bài 2:
 * - TN2: Nhiệt trung hòa HCl 1M + NaOH 1M
 * - TN3: Nhiệt hòa tan CuSO4 khan (tỏa nhiệt)
 * - TN4: Nhiệt hòa tan NH4Cl tinh thể (thu nhiệt, thiếu V nước gốc -> dùng DEMO 50 ml)
 */

export const BAI2_SHARED = {
  DEMO_M0C0: 15.0, // cal/°C (DEMO hoặc lấy từ TN1)
  DEMO_ROOM_TEMP_C: 26.5, // °C (DEMO)
};

export const TN2_CONSTANTS = {
  VOL_ML: 25,
  CONC_M: 1.0,
  DENSITY_G_ML: 1.02,
  C_CAL_G_C: 1.0,
  // ΔH_neutralization ≈ -13700 cal/mol -> Q ≈ 342.5 cal -> Δt ≈ 342.5 / (51 + 15) ≈ 5.19°C
  DEMO_DELTA_H_CAL_MOL: -13700,
};

export const TN3_CONSTANTS = {
  MASS_SOLID_G: 4.0,
  MOLAR_MASS: 159.6,
  DEMO_WATER_VOL_ML: 50,
  C_CAL_G_C: 1.0,
  // CuSO4 khan hòa tan tỏa nhiệt ~ -15900 cal/mol -> n = 4/159.6 = 0.02506 mol -> Q ≈ 398.5 cal -> Δt ≈ +5.78°C
  DEMO_DELTA_H_CAL_MOL: -15900,
};

export const TN4_CONSTANTS = {
  MASS_SOLID_G: 4.0,
  MOLAR_MASS: 53.49,
  TODO_WATER_VOL_ML: 50, // TODO: thiếu trong tài liệu gốc, dùng DEMO 50 ml
  C_CAL_G_C: 1.0,
  // NH4Cl hòa tan thu nhiệt ~ +3530 cal/mol -> n = 4/53.49 = 0.07478 mol -> Q ≈ 264 cal -> Δt ≈ -3.83°C
  DEMO_DELTA_H_CAL_MOL: 3530,
};

export function createInitialSubState(subId, m0c0FromTn1) {
  const m0c0 = typeof m0c0FromTn1 === 'number' && m0c0FromTn1 > 0 ? m0c0FromTn1 : BAI2_SHARED.DEMO_M0C0;
  if (subId === 'tn2') {
    return {
      subId: 'tn2',
      m0c0,
      buretteChemical: 'NaOH 1M', // 'NaOH 1M' -> 'HCl 1M'
      buretteVolumeMl: 0, // 0, 28 (dư), 25 (đã xả bọt khí về vạch 25)
      buretteBubbleCleared: false,
      becher1VolumeMl: 0,
      becher1TempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
      becher2VolumeMl: 0,
      becher2TempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
      becher2TargetTempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
      thermometerLocation: null, // null | 'becher1' | 'becher2'
      isStirring: false,
      hasStirred: false,
      mixed: false,
      t1: null,
      t2: null,
      t3: null,
      mistakes: [],
    };
  }

  // TN3 (CuSO4) & TN4 (NH4Cl)
  const waterVol = subId === 'tn3' ? TN3_CONSTANTS.DEMO_WATER_VOL_ML : TN4_CONSTANTS.TODO_WATER_VOL_ML;
  return {
    subId,
    m0c0,
    solidAdded: false,
    becher2VolumeMl: waterVol,
    becher2TempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
    becher2TargetTempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
    thermometerLocation: null, // null | 'becher2'
    isStirring: false,
    hasStirred: false,
    t1: null,
    t2: null,
    mistakes: [],
  };
}

export function computeTn2Result(t1, t2, t3, m0c0) {
  if (t1 === null || t2 === null || t3 === null) return null;
  const mDd = (TN2_CONSTANTS.VOL_ML + TN2_CONSTANTS.VOL_ML) * TN2_CONSTANTS.DENSITY_G_ML; // 51 g
  const tMean = (t1 + t2) / 2;
  const qCal = (mDd * TN2_CONSTANTS.C_CAL_G_C + m0c0) * (t3 - tMean);
  const nMol = (TN2_CONSTANTS.VOL_ML / 1000) * TN2_CONSTANTS.CONC_M; // 0.025 mol
  const deltaH = -qCal / nMol;
  return {
    mDd: Number(mDd.toFixed(2)),
    qCal: Number(qCal.toFixed(1)),
    deltaH: Number(deltaH.toFixed(0)),
  };
}

export function computeSolidDissolutionResult(subId, t1, t2, m0c0) {
  if (t1 === null || t2 === null) return null;
  const isTn3 = subId === 'tn3';
  const c = isTn3 ? TN3_CONSTANTS.C_CAL_G_C : TN4_CONSTANTS.C_CAL_G_C;
  const waterVol = isTn3 ? TN3_CONSTANTS.DEMO_WATER_VOL_ML : TN4_CONSTANTS.TODO_WATER_VOL_ML;
  const massSolid = isTn3 ? TN3_CONSTANTS.MASS_SOLID_G : TN4_CONSTANTS.MASS_SOLID_G;
  const molarMass = isTn3 ? TN3_CONSTANTS.MOLAR_MASS : TN4_CONSTANTS.MOLAR_MASS;

  const mDd = waterVol + massSolid;
  const qCal = (mDd * c + m0c0) * Math.abs(t2 - t1);
  const nMol = massSolid / molarMass;
  // Tỏa nhiệt (t2 > t1) -> ΔH < 0; Thu nhiệt (t2 < t1) -> ΔH > 0
  const sign = t2 >= t1 ? -1 : 1;
  const deltaH = (sign * qCal) / nMol;
  return {
    mDd: Number(mDd.toFixed(2)),
    qCal: Number(qCal.toFixed(1)),
    deltaH: Number(deltaH.toFixed(0)),
  };
}

export function applySubAction(state, action) {
  if (state.subId === 'tn2') {
    return applyTn2Action(state, action);
  }
  return applySolidAction(state, action);
}

function applyTn2Action(state, action) {
  switch (action.type) {
    case 'FILL_BURETTE': {
      const chem = state.t1 === null ? 'NaOH 1M' : 'HCl 1M';
      return {
        nextState: {
          ...state,
          buretteChemical: chem,
          buretteVolumeMl: 28, // Rót dư 28 ml có bọt khí
          buretteBubbleCleared: false,
        },
        valid: true,
        message: `Đã rót dư ${chem} vào buret (28 ml, có bọt khí). Hãy ấn xả bọt khí về vạch 25 ml.`,
      };
    }

    case 'BLEED_BURETTE': {
      if (state.buretteVolumeMl === 0) {
        return { nextState: state, valid: false, message: 'Hãy rót dung dịch vào buret trước.' };
      }
      return {
        nextState: {
          ...state,
          buretteVolumeMl: 25,
          buretteBubbleCleared: true,
        },
        valid: true,
        message: `Đã xả hết bọt khí và chỉnh ${state.buretteChemical} về đúng vạch 25 ml.`,
      };
    }

    case 'DISPENSE_BURETTE': {
      if (state.buretteVolumeMl === 0) {
        return { nextState: state, valid: false, message: 'Buret đang rỗng.' };
      }
      if (!state.buretteBubbleCleared || state.buretteVolumeMl !== 25) {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Chưa xả bọt khí về vạch 25 ml'] },
          valid: false,
          message: 'Hãy xả bọt khí và phần dư về đúng vạch 25 ml trước khi xả vào becher!',
        };
      }
      if (state.buretteChemical === 'NaOH 1M') {
        if (state.becher1VolumeMl > 0) {
          return { nextState: state, valid: false, message: 'Becher 1 đã chứa 25 ml NaOH 1M.' };
        }
        return {
          nextState: {
            ...state,
            buretteVolumeMl: 0,
            becher1VolumeMl: 25,
            becher1TempC: BAI2_SHARED.DEMO_ROOM_TEMP_C,
          },
          valid: true,
          message: 'Đã lấy 25 ml NaOH 1M vào Becher 1. Hãy cắm nhiệt kế đo t₁.',
        };
      } else {
        if (state.t1 === null) {
          return { nextState: state, valid: false, message: 'Hãy đo và ghi nhận t₁ (NaOH) trước.' };
        }
        if (state.becher2VolumeMl > 0) {
          return { nextState: state, valid: false, message: 'Becher 2 (NLK) đã chứa 25 ml HCl 1M.' };
        }
        return {
          nextState: {
            ...state,
            buretteVolumeMl: 0,
            becher2VolumeMl: 25,
            becher2TempC: Number((BAI2_SHARED.DEMO_ROOM_TEMP_C + 0.2).toFixed(1)),
          },
          valid: true,
          message: 'Đã lấy 25 ml HCl 1M vào Becher 2 (NLK). Hãy cắm nhiệt kế đo t₂.',
        };
      }
    }

    case 'MOVE_THERMOMETER': {
      return {
        nextState: { ...state, thermometerLocation: action.target },
        valid: true,
        message: action.target
          ? `Đã cắm nhiệt kế vào ${action.target === 'becher1' ? 'Becher 1' : 'Becher 2 (NLK)'}.`
          : 'Đã rút nhiệt kế ra.',
      };
    }

    case 'RECORD_T1': {
      if (state.becher1VolumeMl === 0 || state.thermometerLocation !== 'becher1') {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Ghi t₁ sai điều kiện'] },
          valid: false,
          message: 'Cần có 25 ml NaOH trong Becher 1 và cắm nhiệt kế vào Becher 1 để đo t₁.',
        };
      }
      return {
        nextState: { ...state, t1: state.becher1TempC },
        valid: true,
        message: `Đã ghi nhận t₁ = ${state.becher1TempC}°C. Tiếp tục nạp HCl 1M vào buret.`,
      };
    }

    case 'RECORD_T2': {
      if (state.becher2VolumeMl === 0 || state.thermometerLocation !== 'becher2') {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Ghi t₂ sai điều kiện'] },
          valid: false,
          message: 'Cần có 25 ml HCl trong Becher 2 (NLK) và cắm nhiệt kế vào Becher 2 để đo t₂.',
        };
      }
      return {
        nextState: { ...state, t2: state.becher2TempC },
        valid: true,
        message: `Đã ghi nhận t₂ = ${state.becher2TempC}°C. Hãy kéo Becher 1 đổ nhanh vào Becher 2.`,
      };
    }

    case 'POUR_NAOH_TO_HCL': {
      if (state.t2 === null) {
        return { nextState: state, valid: false, message: 'Hãy đo và ghi nhận t₂ trước khi trộn.' };
      }
      if (state.mixed) {
        return { nextState: state, valid: false, message: 'Đã trộn NaOH và HCl rồi.' };
      }
      const mDd = 50 * TN2_CONSTANTS.DENSITY_G_ML;
      const q = 0.025 * Math.abs(TN2_CONSTANTS.DEMO_DELTA_H_CAL_MOL);
      const tMean = (state.t1 + state.t2) / 2;
      const t3Target = Number((tMean + q / (mDd * TN2_CONSTANTS.C_CAL_G_C + state.m0c0)).toFixed(2));
      return {
        nextState: {
          ...state,
          becher1VolumeMl: 0,
          becher2VolumeMl: 50,
          becher2TargetTempC: t3Target,
          mixed: true,
          hasStirred: false,
        },
        valid: true,
        message: 'Đã đổ nhanh NaOH vào HCl! Hãy kéo đũa khuấy vào khuấy đều và theo dõi t₃ cực đại.',
      };
    }

    case 'STIR': {
      if (!state.mixed) {
        return { nextState: state, valid: false, message: 'Hãy trộn NaOH vào HCl trước khi khuấy.' };
      }
      return {
        nextState: {
          ...state,
          isStirring: true,
          hasStirred: true,
          becher2TempC: state.becher2TargetTempC,
        },
        valid: true,
        message: `Đang khuấy đều... Nhiệt độ tăng lên cực đại ${state.becher2TargetTempC}°C!`,
      };
    }

    case 'RECORD_T3': {
      if (!state.mixed || !state.hasStirred || state.thermometerLocation !== 'becher2') {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Ghi t₃ khi chưa khuấy hoặc chưa cắm nhiệt kế'] },
          valid: false,
          message: 'Hãy trộn, khuấy đều và cắm nhiệt kế vào Becher 2 để ghi nhận t₃ cực đại.',
        };
      }
      return {
        nextState: { ...state, t3: state.becher2TempC },
        valid: true,
        message: `Đã ghi nhận nhiệt độ cực đại t₃ = ${state.becher2TempC}°C.`,
      };
    }

    default:
      return { nextState: state, valid: false, message: 'Thao tác không hợp lệ.' };
  }
}

function applySolidAction(state, action) {
  const isTn3 = state.subId === 'tn3';
  const cfg = isTn3 ? TN3_CONSTANTS : TN4_CONSTANTS;
  const chemName = isTn3 ? 'CuSO₄ khan (4 g)' : 'NH₄Cl tinh thể (4 g)';

  switch (action.type) {
    case 'MOVE_THERMOMETER': {
      return {
        nextState: { ...state, thermometerLocation: action.target },
        valid: true,
        message: action.target ? 'Đã cắm nhiệt kế vào Becher 2 (NLK).' : 'Đã rút nhiệt kế ra.',
      };
    }

    case 'RECORD_T1': {
      if (state.thermometerLocation !== 'becher2') {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Ghi t₁ khi chưa cắm nhiệt kế'] },
          valid: false,
          message: 'Hãy cắm nhiệt kế vào Becher 2 (NLK) để đo nhiệt độ nước ban đầu t₁.',
        };
      }
      return {
        nextState: { ...state, t1: state.becher2TempC },
        valid: true,
        message: `Đã ghi nhận t₁ = ${state.becher2TempC}°C. Tiếp theo, kéo ${chemName} vào Becher 2.`,
      };
    }

    case 'ADD_SOLID': {
      if (state.t1 === null) {
        return { nextState: state, valid: false, message: 'Hãy đo và ghi nhận t₁ trước khi cho chất rắn vào.' };
      }
      if (state.solidAdded) {
        return { nextState: state, valid: false, message: `Đã cho ${chemName} vào rồi.` };
      }
      const waterVol = isTn3 ? cfg.DEMO_WATER_VOL_ML : cfg.TODO_WATER_VOL_ML;
      const mDd = waterVol + cfg.MASS_SOLID_G;
      const nMol = cfg.MASS_SOLID_G / cfg.MOLAR_MASS;
      const q = nMol * Math.abs(cfg.DEMO_DELTA_H_CAL_MOL);
      const deltaT = q / (mDd * cfg.C_CAL_G_C + state.m0c0);
      const target = isTn3 ? state.t1 + deltaT : state.t1 - deltaT;

      return {
        nextState: {
          ...state,
          solidAdded: true,
          becher2TargetTempC: Number(target.toFixed(2)),
          hasStirred: false,
        },
        valid: true,
        message: `Đã cho ${chemName} vào Becher 2. Hãy kéo đũa khuấy vào khuấy tan hoàn toàn.`,
      };
    }

    case 'STIR': {
      if (!state.solidAdded) {
        return { nextState: state, valid: false, message: `Hãy cho ${chemName} vào Becher 2 trước.` };
      }
      return {
        nextState: {
          ...state,
          isStirring: true,
          hasStirred: true,
          becher2TempC: state.becher2TargetTempC,
        },
        valid: true,
        message: isTn3
          ? `Đang khuấy tan CuSO₄... Dung dịch chuyển màu xanh lam, nhiệt độ tăng lên ${state.becher2TargetTempC}°C!`
          : `Đang khuấy tan NH₄Cl... Nhiệt độ giảm xuống ${state.becher2TargetTempC}°C!`,
      };
    }

    case 'RECORD_T2': {
      if (!state.solidAdded || !state.hasStirred || state.thermometerLocation !== 'becher2') {
        return {
          nextState: { ...state, mistakes: [...state.mistakes, 'Ghi t₂ khi chưa khuấy tan hoặc chưa cắm nhiệt kế'] },
          valid: false,
          message: 'Hãy cho chất rắn vào, khuấy tan và cắm nhiệt kế vào Becher 2 để ghi nhận t₂.',
        };
      }
      return {
        nextState: { ...state, t2: state.becher2TempC },
        valid: true,
        message: `Đã ghi nhận t₂ = ${state.becher2TempC}°C.`,
      };
    }

    default:
      return { nextState: state, valid: false, message: 'Thao tác không hợp lệ.' };
  }
}
