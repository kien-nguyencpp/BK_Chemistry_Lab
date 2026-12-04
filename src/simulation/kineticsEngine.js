/**
 * Engine mô phỏng Bài 4 – Xác định bậc phản ứng
 *   H₂SO₄ + Na₂S₂O₃ → Na₂SO₄ + SO₂ + S↓ + H₂O
 *
 * Đo thời gian Δt từ lúc đổ ống nghiệm (H₂SO₄) vào bình (Na₂S₂O₃ + H₂O) đến khi dung dịch
 * vừa chuyển đục (lượng S kết tủa cố định). v ~ 1/Δt = k·[Na₂S₂O₃]^m·[H₂SO₄]^n.
 *
 * Hệ quả thao tác: lấy sai thể tích, bấm giờ lệch lúc đổ, không lắc, bấm dừng sớm/muộn,
 * không tráng bình (lưu huỳnh còn bám làm mầm kết tủa → đục sớm hơn).
 */
import { FLOW, addMistake, clamp, drainBurette, flowRate, rand, round, zeroedBurette } from './labCommon.js';

export const KIN = {
  C_H2SO4: 0.4,
  C_THIO: 0.1,
  VOL_TOL: 0.1, // ml
  START_TOL: 1.5, // s – bấm giờ lệch lúc đổ
  READ_TOL: 0.15, // s
  OPACITY_AT_END: 0.12, // độ đục coi là "vừa đục"
};

export const KIN_RUNS = {
  tn1: [
    { h: 8, t: 4, w: 28 },
    { h: 8, t: 8, w: 24 },
    { h: 8, t: 16, w: 16 },
  ],
  tn2: [
    { h: 4, t: 8, w: 28 },
    { h: 8, t: 8, w: 24 },
    { h: 16, t: 8, w: 16 },
  ],
};

export const KIN_INFO = {
  tn1: { title: 'Bậc phản ứng theo Na₂S₂O₃', vary: 't', orderKey: 'm', trueOrder: 1.0 },
  tn2: { title: 'Bậc phản ứng theo H₂SO₄', vary: 'h', orderKey: 'n', trueOrder: 0.1 },
};

export const BURETTE_NAMES = { H: 'H₂SO₄ 0,4M', T: 'Na₂S₂O₃ 0,1M', W: 'Nước cất' };
const VESSEL_NAME = { tube: 'ống nghiệm', flask: 'bình tam giác' };

/* ------------------------------------------------------------------ */
/* Các bước                                                            */
/* ------------------------------------------------------------------ */

function runSteps(subId, r) {
  const v = KIN_RUNS[subId][r];
  return [
    { key: 'H', short: `Lấy ${v.h} ml H₂SO₄ vào ống nghiệm`, text: `Kéo ống nghiệm vào dưới buret H₂SO₄, mở van lấy đúng ${v.h},00 ml (gần vạch thì nhỏ giọt).` },
    { key: 'T', short: `Lấy ${v.t} ml Na₂S₂O₃ vào bình`, text: `Kéo bình tam giác vào dưới buret Na₂S₂O₃, lấy đúng ${v.t},00 ml.` },
    { key: 'W', short: `Lấy ${v.w} ml nước cất vào bình`, text: `Chuyển bình sang dưới buret nước cất, lấy đúng ${v.w},00 ml.` },
    { key: 'BACK', short: 'Đặt bình trước tấm giấy dấu X', text: 'Kéo bình tam giác về vị trí quan sát (phía trước tấm giấy có dấu X).' },
    { key: 'POUR', short: 'Đổ nhanh & bấm giờ', text: 'Kéo ống nghiệm đổ nhanh vào bình, đồng thời bấm "Bắt đầu" trên đồng hồ.' },
    { key: 'SHAKE', short: 'Lắc nhẹ cho đều', text: 'Bấm "Lắc bình" (hoặc bấm vào bình) để trộn đều dung dịch.' },
    { key: 'STOP', short: 'Bấm dừng khi vừa đục', text: 'Quan sát kính lúp: khi dung dịch vừa chớm đục (dấu X bắt đầu mờ) thì bấm "Dừng".' },
    { key: 'REC', short: `Ghi Δt${'₁₂₃'[r]}`, text: `Đọc đồng hồ và ghi Δt${'₁₂₃'[r]} (giây) vào sổ.` },
    { key: 'WASH', short: 'Đổ bỏ & tráng bình', text: 'Kéo bình vào bồn rửa để đổ bỏ, rồi bấm "Tráng nước cất" để rửa sạch lưu huỳnh bám thành bình.' },
  ].map((s) => ({ ...s, key: `${s.key}${r}`, base: s.key, phase: r, run: r }));
}

export function getKinSteps(subId) {
  const steps = [0, 1, 2].flatMap((r) => runSteps(subId, r));
  steps.push({ key: 'DONE', base: 'DONE', phase: 3, short: 'Tính bậc phản ứng', text: 'Đã đủ 3 lần đo. Chuyển sang phần Tính toán.' });
  const phases = KIN_RUNS[subId].map(
    (v, r) => `Lần ${r + 1}: ${subId === 'tn1' ? `${v.t} ml Na₂S₂O₃ + ${v.w} ml H₂O` : `${v.h} ml H₂SO₄ (bình: 8 ml Na₂S₂O₃ + ${v.w} ml H₂O)`}`
  );
  return { steps, phases };
}

export const kinStep = (s) => getKinSteps(s.subId).steps[s.step];

export function getKinRecordRows() {
  return [0, 1, 2].map((r) => ({ key: `dt${r}`, label: `Δt${'₁₂₃'[r]}`, unit: 's', desc: `Thời gian đến khi vừa đục – lần ${r + 1}`, step: `REC${r}`, digits: 1 }));
}

/* ------------------------------------------------------------------ */
/* Khởi tạo                                                            */
/* ------------------------------------------------------------------ */

const freshBurettes = () => ({ H: zeroedBurette(25, 'H'), T: zeroedBurette(25, 'T'), W: zeroedBurette(50, 'W') });

export function createKinState(subId, lab) {
  const info = KIN_INFO[subId];
  // A hiệu chỉnh sao cho lần 1 TN1 (C_T = 0,01; C_H = 0,08) ≈ 105 s; nhiệt độ phòng làm k thay đổi ±10%
  const tempFactor = lab?.kinFactor ?? rand(0.9, 1.1);
  return {
    subId,
    info,
    params: { A: 105 * 0.01 * 0.08 ** 0.1 * tempFactor, m: 1.0, n: 0.1 },
    simTime: 0,
    step: 0,
    run: 0,
    burettes: freshBurettes(),
    open: null, // buret đang mở: 'H' | 'T' | 'W'
    tube: { pos: 'home', h: 0, t: 0, w: 0 },
    flask: { pos: 'home', h: 0, t: 0, w: 0, dirty: false, empty: true },
    pourAt: null,
    shakenAt: null,
    endAt: null, // thời điểm "vừa đục" thật
    teBase: null,
    lateShake: false,
    sw: { start: null, stop: null },
    records: {},
    runs: [],
    mistakes: [],
    events: [],
    practiceTarget: null,
  };
}

/* ------------------------------------------------------------------ */
/* Đọc trạng thái                                                     */
/* ------------------------------------------------------------------ */

/** Độ đục 0..1 của bình tại thời điểm hiện tại. */
export function kinOpacity(s) {
  if (s.pourAt === null || s.endAt === null) return 0;
  const te = s.endAt - s.pourAt;
  const tau = 0.35 * te + 4;
  const tc = s.endAt - tau * KIN.OPACITY_AT_END ** (1 / 1.3);
  const x = clamp((s.simTime - tc) / tau, 0, 1);
  return clamp(x ** 1.3, 0, 1);
}

export function kinStopwatch(s) {
  if (s.sw.start === null) return 0;
  return (s.sw.stop ?? s.simTime) - s.sw.start;
}

export function kinSlotOf(s, buret) {
  if (s.tube.pos === buret) return 'tube';
  if (s.flask.pos === buret) return 'flask';
  return null;
}

/* ------------------------------------------------------------------ */
/* Thời gian                                                           */
/* ------------------------------------------------------------------ */

export function tickKin(state, dt, realDt = 0) {
  if (dt <= 0 && realDt <= 0) return state;
  let s = state;
  if (state.open && realDt > 0) {
    s = { ...state, burettes: { ...state.burettes, [state.open]: { ...state.burettes[state.open] } }, tube: { ...state.tube }, flask: { ...state.flask } };
    const b = s.burettes[s.open];
    const liquid = drainBurette(b, flowRate(b.open) * realDt);
    deliver(s, s.open, liquid);
    if (s.practiceTarget != null && b.reading > s.practiceTarget + KIN.VOL_TOL) {
      b.open = false;
      b.overshoot = true;
      b.autoClosed = true;
    }
    if (!b.open) s.open = null;
  }
  const next = { ...s, simTime: s.simTime + dt };
  // không lắc trong vài giây đầu -> dung dịch không đồng nhất, phản ứng chậm hơn
  if (next.pourAt !== null && next.shakenAt === null && !next.lateShake && next.simTime - next.pourAt > 6) {
    next.lateShake = true;
    next.endAt = next.endAt + 0.12 * next.teBase;
  }
  return next;
}

function deliver(s, buret, liquid) {
  if (liquid <= 0) return;
  const v = kinSlotOf(s, buret);
  const key = buret.toLowerCase();
  if (v) {
    s[v][key] += liquid;
    if (v === 'flask') s.flask.empty = false;
  }
}

/* ------------------------------------------------------------------ */
/* Thao tác                                                            */
/* ------------------------------------------------------------------ */

export function applyKinAction(state, action, mode = 'practice') {
  const exam = mode === 'exam';
  const cur = kinStep(state);
  const runCfg = KIN_RUNS[state.subId][state.run];
  const reject = (message, code) => ({ nextState: code ? { ...state, mistakes: addMistake(state, code, message) } : state, valid: false, message });
  const ok = (nextState, message) => ({ nextState, valid: true, message });
  const event = (label) => [...state.events, { t: state.simTime, label }];
  const idx = (base, r = state.run) => getKinSteps(state.subId).steps.findIndex((x) => x.key === `${base}${r}`);

  switch (action.type) {
    case 'MOVE': {
      const { vessel, to } = action; // to: 'H'|'T'|'W'|'home'
      if (state.open) return reject('Hãy khoá van buret trước khi di chuyển dụng cụ.');
      if (state.pourAt !== null && state.sw.stop === null && vessel === 'flask' && to !== 'home') return reject('Đang theo dõi phản ứng – để yên bình ở vị trí quan sát.');
      if (to !== 'home') {
        const other = vessel === 'tube' ? 'flask' : 'tube';
        if (state[other].pos === to) return reject(`Dưới buret này đang có ${VESSEL_NAME[other]}.`);
      }
      const next = { ...state, [vessel]: { ...state[vessel], pos: to } };
      let step = state.step;
      if (!exam && cur.base === 'BACK' && vessel === 'flask' && to === 'home') step += 1;
      return ok({ ...next, step }, to === 'home' ? `Đã đưa ${VESSEL_NAME[vessel]} về chỗ.` : `Đã đặt ${VESSEL_NAME[vessel]} dưới buret ${BURETTE_NAMES[to]}.`);
    }

    case 'VALVE': {
      const buret = action.buret;
      if (!action.open) {
        if (!state.open) {
          const anyAuto = Object.values(state.burettes).some((b) => b.autoClosed);
          if (!anyAuto) return { nextState: state, valid: true, message: '' };
        }
        const which = buret ?? state.open ?? Object.keys(state.burettes).find((k) => state.burettes[k].autoClosed);
        return finishValve(state, exam, which);
      }
      const check = valveCheck(state, buret, exam, cur);
      if (check) return check;
      const b = { ...state.burettes[buret], open: action.rate === 'slow' ? 'slow' : 'fast', overshoot: false, autoClosed: false };
      return {
        nextState: { ...state, open: buret, burettes: { ...state.burettes, [buret]: b }, practiceTarget: exam ? null : targetFor(state, buret) },
        valid: true,
        message: '',
      };
    }

    case 'DROP': {
      const buret = action.buret;
      const check = valveCheck(state, buret, exam, cur);
      if (check) return check;
      const s = { ...state, burettes: { ...state.burettes, [buret]: { ...state.burettes[buret] } }, tube: { ...state.tube }, flask: { ...state.flask } };
      deliver(s, buret, drainBurette(s.burettes[buret], FLOW.DROP));
      const target = exam ? null : targetFor(state, buret);
      if (target != null && s.burettes[buret].reading > target + KIN.VOL_TOL) s.burettes[buret].overshoot = true;
      return finishValve(s, exam, buret);
    }

    case 'POUR': {
      if (state.tube.h + state.tube.t + state.tube.w === 0) return reject('Ống nghiệm đang trống.');
      if (state.flask.empty) return reject('Bình tam giác đang trống.');
      if (state.flask.pos !== 'home') return reject('Hãy đưa bình về vị trí quan sát (trước tấm giấy dấu X) rồi mới đổ.');
      if (!exam && state.step < idx('POUR')) return reject('Chưa lấy đủ hoá chất – làm theo đúng các bước.');
      const f = state.flask;
      const t = state.tube;
      const vol = { h: f.h + t.h, t: f.t + t.t, w: f.w + t.w };
      const tot = vol.h + vol.t + vol.w;
      const CT = (vol.t * KIN.C_THIO) / tot;
      const CH = (vol.h * KIN.C_H2SO4) / tot;
      const { A, m, n } = state.params;
      let te = (A / (CT ** m * CH ** n)) * rand(0.975, 1.025);
      const mistakes = [...state.mistakes];
      const push = (code, msg) => mistakes.push({ code, msg, step: state.step, at: state.simTime });
      if (f.dirty) {
        te *= 0.82;
        push('NOT_RINSED', `Lần ${state.run + 1}: bình chưa tráng sạch – lưu huỳnh còn bám làm mầm kết tủa.`);
      }
      const off = ['h', 't', 'w'].filter((k) => Math.abs(vol[k] - runCfg[k]) > KIN.VOL_TOL);
      if (off.length) push('VOL_OFF', `Lần ${state.run + 1}: lấy ${off.map((k) => `${{ h: 'H₂SO₄', t: 'Na₂S₂O₃', w: 'H₂O' }[k]} ${vol[k].toFixed(2)} ml (cần ${runCfg[k]})`).join(', ')}.`);
      return ok(
        {
          ...state,
          tube: { ...t, h: 0, t: 0, w: 0, pos: 'home' },
          flask: { ...f, ...vol },
          pourAt: state.simTime,
          endAt: state.simTime + te,
          teBase: te,
          shakenAt: null,
          lateShake: false,
          mixVol: vol,
          mistakes,
          step: Math.max(state.step, idx('SHAKE') - (state.sw.start === null ? 1 : 0)),
          events: event(`Đổ – lần ${state.run + 1}`),
        },
        state.sw.start === null ? 'Đã đổ! Bấm "Bắt đầu" đồng hồ ngay.' : 'Đã đổ. Lắc nhẹ bình cho đều.'
      );
    }

    case 'SW_START': {
      if (state.sw.start !== null && state.sw.stop === null) return reject('Đồng hồ đang chạy.');
      if (state.sw.stop !== null) return reject('Đồng hồ đã dừng – ghi Δt rồi bấm "Đặt lại" ở lần đo sau.');
      const lag = state.pourAt === null ? null : state.simTime - state.pourAt;
      if (!exam) {
        if (lag === null) return reject('Chỉ bấm giờ đúng lúc đổ ống nghiệm vào bình.');
        if (lag > KIN.START_TOL) return { nextState: state, valid: false, message: `Bấm giờ trễ ${lag.toFixed(1)} s so với lúc đổ – Δt sẽ bị thiếu. Bấm "Làm lại lần này".`, redo: true };
      }
      const mistakes = [...state.mistakes];
      if (exam && (lag === null || Math.abs(lag) > KIN.START_TOL)) {
        mistakes.push({ code: lag === null ? 'START_EARLY' : 'START_LATE', msg: lag === null ? 'Bấm giờ trước khi đổ ống nghiệm.' : `Bấm giờ trễ ${lag.toFixed(1)} s sau khi đổ.`, step: state.step, at: state.simTime });
      }
      const step = state.pourAt !== null ? Math.max(state.step, idx('SHAKE')) : state.step;
      return ok({ ...state, sw: { start: state.simTime, stop: null }, mistakes, step }, state.pourAt !== null ? 'Đồng hồ đang chạy. Lắc nhẹ bình cho đều.' : 'Đồng hồ đang chạy.');
    }

    case 'SW_STOP': {
      if (state.sw.start === null || state.sw.stop !== null) return reject('Đồng hồ chưa chạy.');
      const t = state.simTime;
      if (!exam) {
        if (state.endAt === null) return reject('Chưa đổ hoá chất – chưa có gì để đo.');
        if (state.shakenAt === null) return reject('Hãy lắc nhẹ bình cho đều trước.');
        const te = state.endAt - state.pourAt;
        if (t < state.endAt - (1 + 0.02 * te)) return reject('Dung dịch vẫn còn trong – dấu X còn rõ nét. Tiếp tục quan sát!');
        if (t > state.endAt + (2 + 0.08 * te)) return { nextState: state, valid: false, message: 'Dung dịch đã đục rõ – đã quá thời điểm "vừa đục". Bấm "Làm lại lần này".', redo: true };
      }
      const mistakes = [...state.mistakes];
      if (exam && state.endAt !== null) {
        const te = state.endAt - state.pourAt;
        if (t < state.endAt - (1 + 0.02 * te)) mistakes.push({ code: 'STOP_EARLY', msg: `Lần ${state.run + 1}: bấm dừng khi dung dịch chưa đục (sớm ${(state.endAt - t).toFixed(1)} s).`, step: state.step, at: t });
        if (t > state.endAt + (2 + 0.08 * te)) mistakes.push({ code: 'STOP_LATE', msg: `Lần ${state.run + 1}: bấm dừng muộn ${(t - state.endAt).toFixed(1)} s khi dung dịch đã đục rõ.`, step: state.step, at: t });
      }
      return ok({ ...state, sw: { ...state.sw, stop: t }, mistakes, step: Math.max(state.step, idx('REC')) }, `Đã dừng đồng hồ: ${(t - state.sw.start).toFixed(1)} s. Ghi Δt vào sổ.`);
    }

    case 'SW_RESET': {
      if (state.sw.start !== null && state.sw.stop === null) return reject('Hãy dừng đồng hồ trước.');
      return ok({ ...state, sw: { start: null, stop: null } }, 'Đã đặt lại đồng hồ.');
    }

    case 'SHAKE': {
      if (state.flask.empty) return reject('Bình đang trống.');
      const first = state.pourAt !== null && state.shakenAt === null;
      const step = first && (exam || state.sw.start !== null) ? Math.max(state.step, idx('STOP')) : state.step;
      return ok({ ...state, shakenAt: first ? state.simTime : state.shakenAt, step }, first ? 'Đã lắc đều. Quan sát dấu X qua kính lúp, bấm "Dừng" khi dung dịch vừa đục.' : 'Đã lắc bình.');
    }

    case 'RECORD': {
      const key = `dt${state.run}`;
      if (action.key !== key) return reject('Chưa đến lúc ghi giá trị này.');
      const value = Number(action.value);
      if (!Number.isFinite(value)) return reject('Hãy nhập thời gian Δt (giây).');
      if (state.sw.stop === null) return reject('Hãy dừng đồng hồ trước khi ghi.');
      const shown = state.sw.stop - state.sw.start;
      const mistakes = [...state.mistakes];
      if (Math.abs(value - shown) > KIN.READ_TOL) {
        if (!exam) return reject(`Đồng hồ chỉ ${shown.toFixed(1)} s – ghi đúng số hiển thị.`);
        mistakes.push({ code: 'MISREAD', msg: `Ghi Δt = ${value} s nhưng đồng hồ chỉ ${shown.toFixed(1)} s.`, step: state.step, at: state.simTime });
      }
      if (exam && state.shakenAt === null) mistakes.push({ code: 'NO_SHAKE', msg: `Lần ${state.run + 1}: không lắc bình sau khi đổ.`, step: state.step, at: state.simTime });
      const run = {
        vol: state.mixVol ?? { h: 0, t: 0, w: 0 },
        dt: value,
        trueDt: state.endAt !== null ? round(state.endAt - state.pourAt, 2) : null,
      };
      return ok(
        {
          ...state,
          records: { ...state.records, [key]: { value: round(value, 2), at: state.simTime } },
          runs: [...state.runs, run],
          mistakes,
          step: idx('WASH'),
          events: event(`Ghi Δt${state.run + 1}`),
        },
        `Đã ghi Δt${'₁₂₃'[state.run]} = ${value.toFixed(1)} s. Đổ bỏ dung dịch và tráng bình.`
      );
    }

    case 'DUMP': {
      if (state.flask.empty) return reject('Bình đang trống.');
      if (state.records[`dt${state.run}`] === undefined && !exam) return reject('Hãy ghi Δt trước khi đổ bỏ.');
      const next = { ...state, flask: { ...state.flask, h: 0, t: 0, w: 0, empty: true, dirty: state.pourAt !== null, pos: 'home' } };
      if (exam && state.records[`dt${state.run}`] !== undefined) return ok(advanceRun(next), 'Đã đổ bỏ. (Nhớ tráng bình trước lần đo sau.)');
      return ok(next, 'Đã đổ bỏ. Bấm "Tráng nước cất" để rửa sạch bình.');
    }

    case 'RINSE': {
      if (!state.flask.empty) return reject('Hãy đổ bỏ dung dịch trước.');
      const next = { ...state, flask: { ...state.flask, dirty: false } };
      if (cur.base === 'WASH') return ok(advanceRun(next), state.run < 2 ? `Đã tráng sạch. Bắt đầu lần ${state.run + 2} – buret đã được nạp lại về 0,00 ml.` : 'Đã tráng sạch. Hoàn thành 3 lần đo!');
      return ok(next, 'Đã tráng sạch bình.');
    }

    case 'REDO_RUN': {
      if (exam) return reject('Không thể làm lại trong chế độ thi.');
      return ok(
        {
          ...state,
          burettes: freshBurettes(),
          open: null,
          tube: { pos: 'home', h: 0, t: 0, w: 0 },
          flask: { pos: 'home', h: 0, t: 0, w: 0, dirty: false, empty: true },
          pourAt: null,
          endAt: null,
          shakenAt: null,
          lateShake: false,
          sw: { start: null, stop: null },
          practiceTarget: null,
          step: idx('H'),
        },
        `Làm lại lần ${state.run + 1}: buret đã nạp lại, ống nghiệm và bình đã rửa sạch.`
      );
    }

    default:
      return reject('Thao tác không hợp lệ.');
  }
}

function advanceRun(s) {
  const steps = getKinSteps(s.subId).steps;
  const run = s.run + 1;
  return {
    ...s,
    run: Math.min(run, 2),
    step: run > 2 ? steps.length - 1 : steps.findIndex((x) => x.key === `H${run}`),
    burettes: freshBurettes(),
    open: null,
    tube: { pos: 'home', h: 0, t: 0, w: 0 },
    pourAt: null,
    endAt: null,
    shakenAt: null,
    lateShake: false,
    sw: { start: null, stop: null },
    practiceTarget: null,
    finished: run > 2,
  };
}

function targetFor(state, buret) {
  const cur = kinStep(state);
  if (cur.base !== buret) return null;
  return KIN_RUNS[state.subId][state.run][buret.toLowerCase()];
}

function valveCheck(state, buret, exam, cur) {
  if (!buret) return { nextState: state, valid: false, message: 'Chọn buret cần xả.' };
  if (state.open && state.open !== buret) return { nextState: state, valid: false, message: 'Đang mở van buret khác.' };
  const vessel = kinSlotOf(state, buret);
  if (!vessel) return { nextState: state, valid: false, message: `Chưa có dụng cụ hứng dưới buret ${BURETTE_NAMES[buret]}!` };
  if (state.pourAt !== null) return { nextState: state, valid: false, message: 'Lần đo này đã trộn xong – không lấy thêm hoá chất.' };
  // không được trộn axit với thiosunfat trước khi đo
  const v = state[vessel];
  const mixing = (buret === 'H' && v.t > 0) || (buret === 'T' && v.h > 0);
  if (mixing) {
    return {
      nextState: exam ? { ...state, mistakes: addMistake(state, 'WRONG_VESSEL', `Định cho ${BURETTE_NAMES[buret]} vào ${VESSEL_NAME[vessel]} đã chứa chất còn lại.`) } : state,
      valid: false,
      message: 'Không được trộn H₂SO₄ với Na₂S₂O₃ trước khi bấm giờ – phản ứng sẽ xảy ra ngay!',
    };
  }
  if (!exam) {
    if (cur.base !== buret) return { nextState: state, valid: false, message: `Bước này chưa cần lấy ${BURETTE_NAMES[buret]}.` };
    const want = buret === 'H' ? 'tube' : 'flask';
    if (vessel !== want) return { nextState: state, valid: false, message: `${BURETTE_NAMES[buret]} phải lấy vào ${VESSEL_NAME[want]}.` };
  }
  return null;
}

function finishValve(state, exam, buret) {
  if (!buret) return { nextState: state, valid: true, message: '' };
  const b = { ...state.burettes[buret], open: false, autoClosed: false };
  const s = { ...state, open: null, practiceTarget: null, burettes: { ...state.burettes, [buret]: b } };
  const cur = kinStep(state);
  const target = KIN_RUNS[state.subId][state.run][buret.toLowerCase()];
  let message = `Buret ${BURETTE_NAMES[buret]}: ${b.reading.toFixed(2)} ml.`;
  let valid = true;
  if (!exam && cur.base === buret) {
    if (Math.abs(b.reading - target) <= KIN.VOL_TOL) {
      s.step = state.step + 1;
      message = `Đã lấy ${b.reading.toFixed(2)} ml ${BURETTE_NAMES[buret]}. ${getKinSteps(state.subId).steps[s.step].text}`;
    } else if (b.reading > target) {
      message = `Quá vạch ${target},00 ml (đang ${b.reading.toFixed(2)} ml)! Bấm "Làm lại lần này".`;
      valid = false;
      return { nextState: s, valid, message, redo: true };
    } else if (target - b.reading < 1) {
      message = `${b.reading.toFixed(2)} ml – gần tới ${target},00 ml, nhỏ từng giọt.`;
    }
  }
  return { nextState: s, valid, message };
}

/* ------------------------------------------------------------------ */
/* Tính toán                                                           */
/* ------------------------------------------------------------------ */

/** Bậc phản ứng từ 3 thời gian (nồng độ gấp đôi mỗi lần). */
export function computeOrder(dts) {
  if (dts.length < 3 || dts.some((x) => !(x > 0))) return null;
  const o1 = Math.log10(dts[0] / dts[1]) / Math.log10(2);
  const o2 = Math.log10(dts[1] / dts[2]) / Math.log10(2);
  return { o1: round(o1, 3), o2: round(o2, 3), mean: round((o1 + o2) / 2, 3) };
}

const DIAG = {
  VOL_OFF: 'Lấy sai thể tích: nồng độ trong bình không còn gấp đôi chính xác giữa các lần → tỉ số Δt sai, bậc phản ứng lệch.',
  START_LATE: 'Bấm giờ trễ so với lúc đổ: Δt đo được ngắn hơn thực tế. Lần có Δt nhỏ (nồng độ cao) bị ảnh hưởng mạnh nhất.',
  START_EARLY: 'Bấm giờ trước khi đổ: Δt dài hơn thực tế.',
  STOP_EARLY: 'Bấm dừng khi dung dịch chưa đục: Δt ngắn hơn thực tế.',
  STOP_LATE: 'Bấm dừng khi đã đục rõ: Δt dài hơn thực tế – cần chọn cùng một mức "vừa đục" cho cả 3 lần.',
  NO_SHAKE: 'Không lắc sau khi đổ: dung dịch không đồng nhất, phản ứng chậm và không lặp lại được.',
  NOT_RINSED: 'Không tráng bình: lưu huỳnh bám thành bình làm mầm kết tủa → dung dịch đục sớm hơn bình thường.',
  MISREAD: 'Ghi sai số trên đồng hồ.',
  WRONG_VESSEL: 'Định trộn H₂SO₄ với Na₂S₂O₃ trước khi bấm giờ.',
};
export const diagnoseKin = (c) => DIAG[c] ?? null;
