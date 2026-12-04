/**
 * Engine mô phỏng Kiểm tra cuối kì – Yêu cầu 1: pha loãng dung dịch.
 *   Pha 100 ml HCl 0,1N từ HCl gốc C₀ bằng pipet bầu + bình định mức 100 ml.
 *
 * Quy trình: tính V₀ → chọn pipet đúng dung tích, hút HCl gốc → chỉnh vạch → xả vào bình định mức
 *            → thêm nước cất gần vạch, nhỏ từng giọt đến vạch → đậy nắp, lắc đảo đều.
 * Nồng độ thật của dung dịch pha được = C₀·V_pipet / V_bình – dùng tiếp cho Yêu cầu 2 (chuẩn độ).
 */
import { rand, round } from './labCommon.js';

export const DIL = {
  TARGET_C: 0.1,
  FLASK: 100,
  PIPETS: [5, 10, 20],
  STOCKS: [0.5, 1, 2],
  PIPET_TOL: 0.03, // ml lệch vạch pipet chấp nhận
  MARK_TOL: 0.08, // ml lệch vạch bình định mức chấp nhận
  WATER_FAST: 6, // ml/s khi bóp mạnh bình tia
  WATER_SLOW_FROM: 98.5, // luyện tập: tự dừng bóp mạnh ở đây, phải nhỏ giọt tiếp
  DROP: 0.05,
  BRIM: 111, // ml khi nước đã đầy tới miệng bình định mức
  PIPET_RATE: 0.25,
};

export const DIL_STEPS = [
  { key: 'CALC', phase: 0, short: 'Tính V₀ cần lấy', text: 'Tính thể tích HCl gốc cần lấy để pha 100 ml HCl 0,1N: V₀ = 0,1·100/C₀. Ghi V₀ vào sổ.' },
  { key: 'FILL', phase: 1, short: 'Chọn pipet & hút HCl gốc', text: 'Chọn pipet bầu có dung tích đúng bằng V₀, kéo vào chai HCl gốc để hút lên trên vạch mức.' },
  { key: 'ADJ', phase: 1, short: 'Chỉnh vạch pipet', text: 'Giữ "thả bóp từ từ" (hoặc nhả từng giọt) đến khi đáy mặt khum chạm vạch mức – xem kính lúp Pipet.' },
  { key: 'OUT', phase: 1, short: 'Xả vào bình định mức', text: 'Kéo pipet vào miệng bình định mức 100 ml để xả hết HCl.' },
  { key: 'WATER', phase: 2, short: 'Thêm nước gần vạch', text: 'Giữ "bóp bình tia" để thêm nước cất đến gần vạch (cổ bình).' },
  { key: 'MARK', phase: 2, short: 'Nhỏ giọt đến vạch', text: 'Nhỏ từng giọt nước cất đến khi đáy mặt khum chạm vạch mức – xem kính lúp Cổ bình.' },
  { key: 'MIX', phase: 3, short: 'Đậy nắp, lắc đảo', text: 'Đậy nắp bình định mức và lắc đảo nhiều lần cho dung dịch đồng nhất.' },
  { key: 'DONE', phase: 4, short: 'Hoàn thành', text: 'Đã pha xong 100 ml dung dịch. Chuyển sang phần Kết quả, rồi làm Yêu cầu 2 (chuẩn độ).' },
];
export const DIL_PHASES = ['Tính toán', 'Lấy HCl gốc bằng pipet bầu', 'Định mức bằng nước cất', 'Đậy nắp & lắc đều'];

const idx = (k) => DIL_STEPS.findIndex((s) => s.key === k);

export function createDilState(lab) {
  const C0 = lab?.stockC ?? DIL.STOCKS[Math.floor(Math.random() * DIL.STOCKS.length)];
  return {
    C0,
    step: 0,
    simTime: 0,
    records: {},
    size: null, // dung tích pipet đã chọn
    pipet: { fill: null },
    pipetOpen: false,
    flask: { acidMl: 0, waterMl: 0, stopper: false, mixed: 0 },
    waterOpen: false,
    mistakes: [],
    events: [],
  };
}

export const dilStep = (s) => DIL_STEPS[Math.min(s.step, DIL_STEPS.length - 1)];
export const dilV0 = (C0) => round((DIL.TARGET_C * DIL.FLASK) / C0, 2);
export const dilTotal = (s) => s.flask.acidMl + s.flask.waterMl;
/** Nồng độ thật của dung dịch trong bình (N). */
export const dilConc = (s) => (dilTotal(s) > 0 ? (s.C0 * s.flask.acidMl) / dilTotal(s) : 0);

function mistake(s, code, msg) {
  return [...s.mistakes, { code, msg, step: s.step, at: s.simTime }];
}

export function tickDil(state, dt, realDt = 0) {
  if (realDt <= 0) return state;
  let s = state;
  if (state.pipetOpen && state.pipet.fill !== null) {
    s = { ...s, pipet: { fill: round(state.pipet.fill - DIL.PIPET_RATE * realDt, 3) } };
  }
  if (state.waterOpen) {
    let add = DIL.WATER_FAST * realDt;
    const tot = dilTotal(state);
    let waterOpen = true;
    add = Math.max(0, Math.min(add, DIL.BRIM - tot));
    // luyện tập: không cho bóp mạnh vượt quá vùng cổ bình
    if (state.practice && tot + add >= DIL.WATER_SLOW_FROM) {
      add = Math.max(0, DIL.WATER_SLOW_FROM - tot);
      waterOpen = false;
    }
    s = { ...s, waterOpen, autoStop: !waterOpen, flask: { ...s.flask, waterMl: round(s.flask.waterMl + add, 3) } };
  }
  return { ...s, simTime: state.simTime + dt };
}

export function applyDilAction(state, action, mode) {
  const exam = mode === 'exam';
  const cur = dilStep(state);
  const ok = (nextState, message) => ({ nextState, valid: true, message });
  const reject = (message) => ({ nextState: state, valid: false, message });
  const adv = (k) => Math.max(state.step, idx(k) + 1);
  const ev = (label) => [...state.events, { t: state.simTime, label }];
  const V0 = dilV0(state.C0);

  switch (action.type) {
    case 'RECORD': {
      if (action.key !== 'v0') return reject('Không có ô này.');
      const val = parseFloat(action.value);
      if (Number.isNaN(val)) return reject('Hãy nhập một số.');
      if (Math.abs(val - V0) > 0.05) {
        if (!exam) return reject(`Chưa đúng. Áp dụng định luật pha loãng: C₀·V₀ = C·V ⇒ V₀ = 0,1·100/${String(state.C0).replace('.', ',')}.`);
        return ok(
          { ...state, records: { ...state.records, v0: { value: val } }, step: adv('CALC'), mistakes: mistake(state, 'CALC', `Tính sai V₀ = ${val} ml (đúng: ${V0} ml).`) },
          `Đã ghi V₀ = ${val} ml.`
        );
      }
      return ok({ ...state, records: { ...state.records, v0: { value: val } }, step: adv('CALC') }, `Đúng: cần lấy ${String(V0).replace('.', ',')} ml HCl gốc. Chọn pipet bầu ${V0} ml.`);
    }

    case 'PIPET_FILL': {
      const refill = state.pipet.fill !== null && state.pipet.fill < -DIL.PIPET_TOL; // xuống quá vạch → hút lại
      if (state.pipet.fill !== null && !refill) return reject('Pipet đang chứa dung dịch.');
      if (state.flask.acidMl > 0) return reject('Đã lấy HCl gốc vào bình rồi.');
      if (!exam && !['FILL', 'ADJ'].includes(cur.key)) return reject('Hãy tính và ghi V₀ vào sổ trước.');
      const size = action.size;
      const want = state.records.v0?.value ?? V0;
      if (Math.abs(size - V0) > 0.01) {
        if (!exam) return reject(`Pipet ${size} ml không đúng: cần lấy ${String(want).replace('.', ',')} ml.`);
      }
      const mistakes = Math.abs(size - V0) > 0.01 ? mistake(state, 'WRONG_PIPET', `Dùng pipet ${size} ml thay vì ${V0} ml.`) : state.mistakes;
      return ok(
        { ...state, size, pipet: { fill: round(rand(1.0, 1.8), 2) }, mistakes, step: adv('FILL'), events: ev('Hút HCl gốc') },
        `Đã hút HCl gốc vào pipet ${size} ml, mặt khum đang trên vạch. Thả bóp từ từ để chỉnh về vạch.`
      );
    }

    case 'PIPET_RELEASE': {
      if (state.pipet.fill === null) return reject('Pipet đang rỗng.');
      if (action.open) {
        if (!exam && cur.key !== 'ADJ') return reject('Chưa đến bước chỉnh vạch.');
        return { nextState: { ...state, pipetOpen: true }, valid: true, message: '' };
      }
      return pipetCheck({ ...state, pipetOpen: false }, exam);
    }

    case 'PIPET_DROP': {
      if (state.pipet.fill === null) return reject('Pipet đang rỗng.');
      if (!exam && cur.key !== 'ADJ') return reject('Chưa đến bước chỉnh vạch.');
      return pipetCheck({ ...state, pipet: { fill: round(state.pipet.fill - 0.02, 3) } }, exam);
    }

    case 'PIPET_OUT': {
      const p = state.pipet;
      if (p.fill === null) return reject('Pipet đang rỗng – hãy hút HCl gốc trước.');
      if (!exam && cur.key !== 'OUT') return reject('Hãy chỉnh mặt khum về đúng vạch mức trước.');
      const vol = state.size + p.fill;
      const mistakes = Math.abs(round(p.fill, 2)) > DIL.PIPET_TOL ? mistake(state, 'PIPET_OFF', `Lấy ${vol.toFixed(2)} ml HCl gốc thay vì ${state.size},00 ml (mặt khum lệch vạch).`) : state.mistakes;
      return ok(
        { ...state, pipet: { fill: null }, pipetOpen: false, flask: { ...state.flask, acidMl: round(vol, 3) }, mistakes, step: adv('OUT'), events: ev('Xả HCl vào bình') },
        `Đã xả ${state.size} ml HCl gốc vào bình định mức. Thêm nước cất đến gần vạch.`
      );
    }

    case 'WATER': {
      if (state.flask.stopper) return reject('Bình đã đậy nắp.');
      if (action.open) {
        if (!exam && !['WATER', 'MARK'].includes(cur.key)) return reject(state.flask.acidMl === 0 ? 'Phải cho HCl gốc vào bình trước, sau đó mới thêm nước.' : 'Chưa đến bước thêm nước.');
        if (!exam && dilTotal(state) >= DIL.WATER_SLOW_FROM) return reject('Đã gần vạch – chỉ được nhỏ từng giọt.');
        return { nextState: { ...state, waterOpen: true, practice: !exam }, valid: true, message: '' };
      }
      const tot = dilTotal(state);
      const step = tot >= DIL.WATER_SLOW_FROM - 0.01 ? adv('WATER') : state.step;
      return ok(
        { ...state, waterOpen: false, autoStop: false, step, mistakes: state.flask.acidMl === 0 && !state.mistakes.some((m) => m.code === 'WATER_FIRST') ? mistake(state, 'WATER_FIRST', 'Cho nước vào bình trước khi lấy HCl gốc.') : state.mistakes },
        tot >= DIL.WATER_SLOW_FROM - 0.01 ? 'Mực nước đã lên tới cổ bình. Nhỏ từng giọt đến vạch mức.' : `Đã có khoảng ${Math.round(tot)} ml trong bình.`
      );
    }

    case 'WATER_DROP': {
      if (state.flask.stopper) return reject('Bình đã đậy nắp.');
      if (!exam && cur.key !== 'MARK') return reject(cur.key === 'WATER' ? 'Còn xa vạch – hãy bóp bình tia thêm nước trước.' : 'Chưa đến bước này.');
      const s = { ...state, flask: { ...state.flask, waterMl: round(state.flask.waterMl + DIL.DROP, 3) } };
      const off = dilTotal(s) - DIL.FLASK;
      if (off > DIL.MARK_TOL) {
        if (!exam) return { ...ok(s, 'Quá vạch mức! Dung dịch đã loãng hơn 0,1N – trong thực tế phải đổ bỏ và pha lại.'), redo: true };
        return ok(s, '');
      }
      if (Math.abs(off) <= DIL.MARK_TOL / 2) return ok({ ...s, step: adv('MARK') }, exam ? '' : 'Đáy mặt khum đã chạm vạch mức. Đậy nắp và lắc đảo.');
      return ok(s, '');
    }

    case 'MIX': {
      if (state.flask.acidMl === 0) return reject('Bình chưa có dung dịch.');
      if (!exam && cur.key !== 'MIX') return reject('Hãy định mức đến đúng vạch trước khi đậy nắp.');
      let mistakes = state.mistakes;
      const off = dilTotal(state) - DIL.FLASK;
      if (!state.flask.stopper && Math.abs(off) > DIL.MARK_TOL) mistakes = mistake(state, off > 0 ? 'OVER_MARK' : 'UNDER_MARK', `Thể tích trong bình ${dilTotal(state).toFixed(2)} ml thay vì 100,00 ml (${off > 0 ? 'quá' : 'chưa tới'} vạch).`);
      const mixed = state.flask.mixed + 1;
      return ok(
        { ...state, mistakes, flask: { ...state.flask, stopper: true, mixed }, step: mixed >= 3 ? adv('MIX') : state.step, events: ev('Lắc đảo') },
        mixed >= 3 ? 'Dung dịch đã đồng nhất. Đã pha xong!' : `Đã lắc đảo ${mixed} lần – lắc thêm ${3 - mixed} lần nữa cho đều.`
      );
    }

    case 'REDO': {
      const fresh = createDilState({ stockC: state.C0 });
      return ok({ ...fresh, records: state.records, step: idx('FILL') }, 'Đã đổ bỏ, rửa bình. Pha lại từ bước lấy HCl gốc.');
    }

    case 'FINISH': {
      let mistakes = state.mistakes;
      if (state.flask.mixed === 0 && state.flask.acidMl > 0) mistakes = mistake(state, 'NOT_MIXED', 'Không lắc đảo bình định mức: dung dịch không đồng nhất.');
      else if (state.flask.mixed > 0 && state.flask.mixed < 3) mistakes = mistake(state, 'MIX_LITTLE', 'Lắc đảo quá ít lần.');
      return ok({ ...state, mistakes, step: idx('DONE') }, 'Đã nộp bài pha loãng.');
    }

    default:
      return reject('');
  }
}

function pipetCheck(s, exam) {
  const f = s.pipet.fill;
  if (f < -DIL.PIPET_TOL && !exam) return { nextState: s, valid: true, message: 'Mặt khum đã xuống dưới vạch mức! Hút lại: kéo pipet vào chai HCl gốc.', redoPipet: true };
  if (Math.abs(round(f, 2)) <= DIL.PIPET_TOL) {
    const step = exam ? s.step : Math.max(s.step, idx('ADJ') + 1);
    return { nextState: { ...s, step }, valid: true, message: exam ? '' : 'Mặt khum đã chạm vạch mức. Kéo pipet vào bình định mức để xả.' };
  }
  return { nextState: s, valid: true, message: '' };
}

/** Mô tả lỗi cho phần Kết quả. */
export const DIL_DIAG = {
  CALC: 'Tính sai V₀: áp dụng C₀·V₀ = C·V ⇒ V₀ = C·V/C₀.',
  WRONG_PIPET: 'Chọn sai pipet → lượng HCl gốc lấy vào khác V₀, nồng độ dung dịch sai hẳn.',
  PIPET_OFF: 'Mặt khum pipet lệch vạch mức → lượng HCl gốc sai, nồng độ lệch.',
  WATER_FIRST: 'Cho nước vào bình trước: không sai về lượng chất nhưng dễ quá vạch khi xả axit sau; đúng quy trình là cho axit trước.',
  OVER_MARK: 'Quá vạch mức → thể tích lớn hơn 100 ml, dung dịch loãng hơn 0,1N. Không được hút bớt ra – phải pha lại.',
  UNDER_MARK: 'Chưa tới vạch mức → thể tích nhỏ hơn 100 ml, dung dịch đặc hơn 0,1N.',
  NOT_MIXED: 'Không lắc đảo: dung dịch phía dưới đặc, phía trên loãng → mẫu lấy để chuẩn độ không đại diện.',
  MIX_LITTLE: 'Lắc đảo quá ít – cần đảo ngược bình nhiều lần (≥ 3) để đồng nhất.',
};

export function diagnoseDil(mistakes) {
  return [...new Set(mistakes.map((m) => m.code))].map((c) => ({ code: c, text: DIL_DIAG[c] ?? c }));
}
