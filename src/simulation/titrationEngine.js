/**
 * Engine mô phỏng Bài 8 – Phân tích thể tích (chuẩn độ axit – bazơ).
 *   TN1: Dựng đường cong chuẩn độ HCl bằng NaOH (máy đo pH).
 *   TN2: Chuẩn độ HCl, chỉ thị phenolphtalein (không màu → hồng nhạt bền).
 *   TN3: Chuẩn độ HCl, chỉ thị metyl da cam (đỏ → cam).
 *   TN4: Chuẩn độ CH₃COOH với phenolphtalein (lần 1) và metyl da cam (lần 2).
 *
 * pH tính từ cân bằng điện tích thật (axit mạnh / axit yếu Ka = 1,8·10⁻⁵).
 * NaOH vừa nhỏ vào chưa lắc thì chỉ đổi màu cục bộ; lắc đều mới thấy màu của cả dung dịch.
 */
import { FLOW, addMistake, clamp, drainBurette, emptyBurette, filledBurette, flowRate, rand, round } from './labCommon.js';

export const TIT = {
  C_NAOH: 0.1,
  V_PIPET: 10,
  V_WATER: 10,
  KA: 1.8e-5,
  KW: 1e-14,
  ZERO_TOL: 0.03,
  PIPET_TOL: 0.03,
  READ_TOL: 0.03,
  POINT_TOL: 0.1,
  MIX_TAU: 25, // s – tự hoà trộn khi không lắc
};

export const CURVE_POINTS = [0, 2, 4, 6, 8, 9, 9.5, 9.8, 10, 10.2, 10.4, 10.6, 10.8, 11, 11.5, 12, 13];

export const INDICATORS = {
  php: { name: 'Phenolphtalein', short: 'PP', range: 'pH 8,2–10: không màu → hồng', end: [8.2, 10.4], color: 'hồng nhạt bền' },
  mo: { name: 'Metyl da cam', short: 'MO', range: 'pH 3,1–4,4: đỏ → cam → vàng', end: [3.7, 4.6], color: 'cam' },
};

export const TIT_INFO = {
  tn1: { title: 'Đường cong chuẩn độ HCl bằng NaOH', acid: 'HCl', strong: true, curve: true },
  tn2: { title: 'Chuẩn độ HCl – phenolphtalein', acid: 'HCl', strong: true, inds: ['php', 'php'] },
  tn3: { title: 'Chuẩn độ HCl – metyl da cam', acid: 'HCl', strong: true, inds: ['mo', 'mo'] },
  tn4: { title: 'Chuẩn độ CH₃COOH – PP & MO', acid: 'CH₃COOH', strong: false, inds: ['php', 'mo'] },
  // Kiểm tra cuối kì – Yêu cầu 2: chuẩn độ lại dung dịch HCl vừa pha ở Yêu cầu 1
  yc2: { title: 'Chuẩn độ dung dịch HCl vừa pha', acid: 'HCl', strong: true, inds: ['php', 'php'], fromDilution: true },
};

/* ------------------------------------------------------------------ */
/* Hoá học                                                             */
/* ------------------------------------------------------------------ */

/** pH của hỗn hợp: nA mol axit, nB mol NaOH trong V ml. */
export function phOf(strong, nA, nB, Vml) {
  if (Vml <= 0) return 7;
  const V = Vml / 1000;
  const { KW, KA } = TIT;
  if (strong) {
    const D = (nA - nB) / V;
    const H = (D + Math.sqrt(D * D + 4 * KW)) / 2;
    return -Math.log10(H);
  }
  const Ca = nA / V;
  const Na = nB / V;
  // cân bằng điện tích: H + Na = OH + A⁻ ; giải theo pH bằng chia đôi
  let lo = 0;
  let hi = 14;
  for (let i = 0; i < 60; i++) {
    const pH = (lo + hi) / 2;
    const H = 10 ** -pH;
    const f = H + Na - KW / H - (Ca * KA) / (KA + H);
    if (f > 0) lo = pH;
    else hi = pH;
  }
  return (lo + hi) / 2;
}

/** Thể tích NaOH (ml) cần để dung dịch đạt pH đích (chia đôi theo thể tích). */
export function naohForPH(strong, acidMl, Ca, otherMl, pHt) {
  const nA = (acidMl * Ca) / 1000;
  let lo = 0;
  let hi = (nA / TIT.C_NAOH) * 1000 * 2 + 5;
  for (let i = 0; i < 50; i++) {
    const v = (lo + hi) / 2;
    const pH = phOf(strong, nA, (v * TIT.C_NAOH) / 1000, acidMl + otherMl + v);
    if (pH < pHt) lo = v;
    else hi = v;
  }
  return (lo + hi) / 2;
}

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

/** Màu dung dịch theo chỉ thị & pH: trả về [r,g,b,alpha]. */
export function indicatorColor(ind, pH, amount = 1) {
  const water = [186, 230, 253];
  if (!ind || amount <= 0) return [...water, 0.5];
  if (ind === 'php') {
    const a = clamp((pH - 8.2) / 4, 0, 1);
    if (a <= 0) return [...water, 0.5];
    return [...mix(water, [236, 72, 153], 0.3 + 0.7 * a), 0.5 + 0.35 * a];
  }
  // metyl da cam
  const red = [220, 38, 38];
  const orange = [249, 115, 22];
  const yellow = [250, 204, 21];
  if (pH <= 3.1) return [...red, 0.7];
  if (pH <= 4.0) return [...mix(red, orange, (pH - 3.1) / 0.9), 0.7];
  if (pH <= 4.6) return [...mix(orange, yellow, (pH - 4.0) / 0.6), 0.68];
  return [...yellow, 0.62];
}

export const rgba = (c) => `rgba(${c[0]},${c[1]},${c[2]},${c[3]})`;

/* ------------------------------------------------------------------ */
/* Các bước                                                            */
/* ------------------------------------------------------------------ */

const prepBurette = (sfx, phase) => [
  { key: `FILL${sfx}`, base: 'FILL', phase, short: 'Rót NaOH 0,1N vào buret', text: 'Kéo chai NaOH 0,1N lên miệng buret để rót dư trên vạch 0.' },
  { key: `ZERO${sfx}`, base: 'ZERO', phase, short: 'Xả bọt khí, chỉnh vạch 0', text: 'Cốc hứng ở dưới buret: giữ "Mở van" xả bọt khí, gần vạch 0 thì nhỏ giọt đến đúng 0,00 ml.' },
];
const pipetSteps = (sfx, phase, acid, into) => [
  { key: `PFILL${sfx}`, base: 'PFILL', phase, short: `Hút ${acid} bằng pipet`, text: `Kéo pipet bầu 10 ml (đã gắn quả bóp) vào chai ${acid} để hút lên trên vạch mức.` },
  { key: `PADJ${sfx}`, base: 'PADJ', phase, short: 'Chỉnh đúng vạch mức', text: 'Giữ "Thả bóp từ từ" cho mặt khum hạ xuống đúng vạch mức (xem kính lúp pipet).' },
  { key: `POUT${sfx}`, base: 'POUT', phase, short: `Cho 10 ml vào ${into}`, text: `Kéo pipet vào ${into} để xả hết 10,00 ml axit.` },
];

export function getTitSteps(subId) {
  const info = TIT_INFO[subId];
  if (info.curve) {
    const steps = [
      ...prepBurette('', 0),
      ...pipetSteps('', 1, 'HCl', 'becher'),
      { key: 'PLACE', base: 'PLACE', phase: 2, short: 'Đặt becher lên máy khuấy từ', text: 'Kéo becher vào dưới buret (trên máy khuấy từ).' },
      { key: 'PROBE', base: 'PROBE', phase: 2, short: 'Nhúng điện cực pH', text: 'Kéo điện cực của máy đo pH nhúng vào becher.' },
      { key: 'POINTS', base: 'POINTS', phase: 3, short: 'Thêm NaOH & ghi pH', text: 'Xả NaOH đến từng thể tích trong bảng (gần vạch thì nhỏ giọt), rồi bấm "Ghi" ở dòng tương ứng.' },
      { key: 'DONE', base: 'DONE', phase: 4, short: 'Vẽ đường cong & xử lý', text: 'Đã đủ số liệu. Chuyển sang phần Kết quả để xác định điểm tương đương.' },
    ];
    return { steps, phases: ['Chuẩn bị buret NaOH', 'Lấy 10 ml HCl bằng pipet bầu', 'Lắp hệ đo pH', 'Chuẩn độ & ghi pH theo V NaOH'] };
  }
  const steps = [];
  const phases = [];
  info.inds.forEach((ind, r) => {
    const sfx = String(r);
    const I = INDICATORS[ind];
    const p = r * 3;
    phases.push(`Lần ${r + 1}: chuẩn bị buret`, `Lần ${r + 1}: chuẩn bị erlen (${I.short})`, `Lần ${r + 1}: chuẩn độ`);
    steps.push(
      ...prepBurette(sfx, p),
      ...pipetSteps(sfx, p + 1, info.acid, 'erlen'),
      { key: `WATER${sfx}`, base: 'WATER', phase: p + 1, short: 'Thêm 10 ml nước cất', text: 'Kéo ống đong 10 ml nước cất đổ vào erlen.' },
      { key: `IND${sfx}`, base: 'IND', phase: p + 1, short: `Nhỏ 2 giọt ${I.name.toLowerCase()}`, text: `Kéo lọ ${I.name} nhỏ 2 giọt vào erlen.` },
      { key: `PLACE${sfx}`, base: 'PLACE', phase: p + 2, short: 'Đặt erlen dưới buret', text: 'Kéo erlen vào dưới buret (đặt trên tờ giấy trắng để dễ nhìn màu).' },
      {
        key: `TITR${sfx}`,
        base: 'TITR',
        phase: p + 2,
        short: ind === 'php' ? 'Chuẩn độ đến hồng nhạt bền' : 'Chuẩn độ đến màu cam',
        text:
          ind === 'php'
            ? 'Mở van cho NaOH chảy, vừa xả vừa lắc erlen. Gần điểm cuối nhỏ từng giọt, lắc đều; khi xuất hiện màu hồng nhạt bền thì dừng, đọc buret và ghi V.'
            : 'Mở van cho NaOH chảy, vừa xả vừa lắc erlen. Gần điểm cuối nhỏ từng giọt; khi dung dịch chuyển từ đỏ sang cam thì dừng, đọc buret và ghi V.',
      },
      { key: `WASH${sfx}`, base: 'WASH', phase: p + 2, short: 'Đổ bỏ & rửa erlen', text: 'Kéo erlen vào bồn rửa để đổ bỏ và tráng sạch.' }
    );
  });
  steps.push({ key: 'DONE', base: 'DONE', phase: phases.length, short: 'Tính nồng độ', text: 'Đã chuẩn độ xong. Chuyển sang phần Tính toán.' });
  return { steps, phases };
}

export const titStep = (s) => getTitSteps(s.subId).steps[s.step];

export function getTitRecordRows(subId) {
  const info = TIT_INFO[subId];
  if (info.curve) return [];
  return info.inds.map((ind, r) => ({
    key: `v${r}`,
    label: `V${'₁₂'[r]}`,
    unit: 'ml',
    desc: `V NaOH lần ${r + 1} (${INDICATORS[ind].short})`,
    step: `TITR${r}`,
    digits: 2,
  }));
}

/* ------------------------------------------------------------------ */
/* Khởi tạo                                                            */
/* ------------------------------------------------------------------ */

const freshVessel = () => ({ acidMl: 0, waterMl: 0, naohMixed: 0, naohLocal: 0, ind: null, indDrops: 0, pos: 'home' });

export function createTitState(subId, lab) {
  const info = TIT_INFO[subId];
  const Ca = info.fromDilution ? lab?.finalAcid ?? round(rand(0.097, 0.103), 4) : info.curve ? lab?.hclCurve ?? round(rand(0.099, 0.104), 4) : info.strong ? lab?.hcl ?? round(rand(0.09, 0.115), 4) : lab?.acetic ?? round(rand(0.085, 0.115), 4);
  return {
    subId,
    info,
    params: { Ca },
    simTime: 0,
    step: 0,
    trial: 0,
    burette: emptyBurette(25),
    vessel: freshVessel(), // erlen (TN2–4) hoặc becher (TN1)
    waste: { ml: 0, pos: 'slot' },
    pipet: { fill: null }, // fill = ml trên vạch mức (âm = dưới vạch); null = rỗng
    pipetOpen: false,
    probeIn: false,
    points: [],
    records: {},
    trials: [],
    mistakes: [],
    events: [],
    practiceTarget: null,
    swirlUntil: -1,
  };
}

/* ------------------------------------------------------------------ */
/* Đọc trạng thái                                                     */
/* ------------------------------------------------------------------ */

export function titSlot(s) {
  if (s.waste.pos === 'slot') return 'waste';
  if (s.vessel.pos === 'slot') return 'vessel';
  return null;
}

/** pH của phần dung dịch đã trộn đều. */
export function titPH(s) {
  const v = s.vessel;
  const nA = (v.acidMl * s.params.Ca) / 1000;
  const nB = (v.naohMixed * TIT.C_NAOH) / 1000;
  const V = v.acidMl + v.waterMl + v.naohMixed;
  if (v.acidMl === 0) return v.naohMixed > 0 ? phOf(true, 0, nB, V) : 7;
  return phOf(s.info.strong, nA, nB, V);
}

export function titVolume(s) {
  const v = s.vessel;
  return v.acidMl + v.waterMl + v.naohMixed + v.naohLocal;
}

/** Màu khối dung dịch & màu vệt cục bộ chỗ giọt NaOH rơi xuống. */
export function titColors(s) {
  const v = s.vessel;
  const ind = v.indDrops > 0 ? v.ind : null;
  const bulk = indicatorColor(ind, titPH(s));
  const local = v.naohLocal > 0.004 && ind ? indicatorColor(ind, 12) : null;
  return { bulk: rgba(bulk), local: local ? rgba([local[0], local[1], local[2], clamp(v.naohLocal / 0.15, 0.25, 0.9)]) : null };
}

/** Màu đậm của giọt NaOH vừa rơi vào dung dịch có chỉ thị (null nếu chưa có chỉ thị). */
export function titDropColor(s) {
  const v = s.vessel;
  if (!(v.indDrops > 0)) return null;
  const c = indicatorColor(v.ind, 12);
  return rgba([c[0], c[1], c[2], 0.9]);
}

/* ------------------------------------------------------------------ */
/* Thời gian                                                           */
/* ------------------------------------------------------------------ */

const PIPET_RATE = 0.25; // ml/s khi thả bóp

export function tickTit(state, dt, realDt = 0) {
  if (dt <= 0 && realDt <= 0) return state;
  const s = { ...state, vessel: { ...state.vessel }, simTime: state.simTime + dt };
  if (state.burette.open && realDt > 0) {
    s.burette = { ...state.burette };
    s.waste = { ...state.waste };
    let dv = flowRate(s.burette.open) * realDt;
    // chế độ luyện tập: van tự khoá ngay khi chạm vạch đích (+0,04 ml)
    if (s.practiceTarget != null) dv = Math.min(dv, s.practiceTarget + 0.02 - s.burette.reading);
    if (dv > 0) deliverNaOH(s, drainBurette(s.burette, dv));
    if (s.practiceTarget != null && s.burette.reading >= s.practiceTarget + 0.015) {
      s.burette.open = false;
      s.burette.autoClosed = true;
    }
  }
  if (state.pipetOpen && realDt > 0 && state.pipet.fill !== null) {
    s.pipet = { ...state.pipet, fill: state.pipet.fill - PIPET_RATE * realDt };
    if (s.pipet.fill < -0.5) s.pipetOpen = false;
  }
  // tự khuếch tán chậm khi không lắc; lắc hoặc khuấy từ thì trộn nhanh
  const v = s.vessel;
  if (v.naohLocal > 0) {
    const stirred = s.info.curve ? v.pos === 'slot' : s.simTime < s.swirlUntil;
    const tau = stirred ? 0.6 : TIT.MIX_TAU;
    const m = v.naohLocal * (1 - Math.exp(-dt / tau));
    v.naohLocal -= m;
    v.naohMixed += m;
    if (v.naohLocal < 1e-4) {
      v.naohMixed += v.naohLocal;
      v.naohLocal = 0;
    }
  }
  return s;
}

function deliverNaOH(s, liquid) {
  if (liquid <= 0) return;
  const slot = titSlot(s);
  if (slot === 'waste') s.waste.ml += liquid;
  else if (slot === 'vessel') {
    s.vessel = { ...s.vessel };
    if (s.info.curve) s.vessel.naohMixed += liquid;
    else s.vessel.naohLocal += liquid;
  } else s.spilled = (s.spilled ?? 0) + liquid;
}

/* ------------------------------------------------------------------ */
/* Thao tác                                                            */
/* ------------------------------------------------------------------ */

export function applyTitAction(state, action, mode = 'practice') {
  const exam = mode === 'exam';
  const cur = titStep(state);
  const steps = getTitSteps(state.subId).steps;
  const sfx = state.info.curve ? '' : String(state.trial);
  const idx = (base) => steps.findIndex((x) => x.key === `${base}${sfx}`);
  const reject = (message, code) => ({ nextState: code ? { ...state, mistakes: addMistake(state, code, message) } : state, valid: false, message });
  const ok = (nextState, message) => ({ nextState, valid: true, message });
  const event = (label) => [...state.events, { t: state.simTime, label }];
  const vName = state.info.curve ? 'becher' : 'erlen';
  const adv = (base) => (idx(base) >= 0 ? Math.max(state.step, idx(base) + 1) : state.step);

  switch (action.type) {
    case 'FILL_BURETTE': {
      if (action.reagent !== 'NaOH') return reject('Buret dùng để chứa dung dịch chuẩn NaOH 0,1N.', 'WRONG_REAGENT');
      if (!exam && cur.base !== 'FILL') return reject('Chưa cần rót thêm NaOH vào buret.');
      return ok({ ...state, burette: { ...filledBurette(state.burette, 'NaOH'), started: false }, step: adv('FILL'), events: event('Rót NaOH') }, 'Đã rót dư NaOH 0,1N vào buret.');
    }

    case 'VALVE': {
      const b = state.burette;
      if (!action.open) {
        if (!b.open && !b.autoClosed) return { nextState: state, valid: true, message: '' };
        return finishValve({ ...state, burette: { ...b, open: false, autoClosed: false }, practiceTarget: null }, exam);
      }
      const check = valveCheck(state, exam, cur);
      if (check) return check;
      return {
        nextState: {
          ...state,
          burette: { ...b, open: action.rate === 'slow' ? 'slow' : 'fast', overshoot: false, autoClosed: false },
          practiceTarget: exam ? null : practiceTarget(state, cur),
          mistakes: startMistakes(state, exam),
          step: examJump(state, exam, idx),
        },
        valid: true,
        message: '',
      };
    }

    case 'DROP': {
      const check = valveCheck(state, exam, cur);
      if (check) return check;
      const s = { ...state, burette: { ...state.burette }, waste: { ...state.waste }, mistakes: startMistakes(state, exam), step: examJump(state, exam, idx) };
      deliverNaOH(s, drainBurette(s.burette, FLOW.DROP));
      return finishValve(s, exam, true);
    }

    case 'MOVE': {
      const { item, to } = action; // item: 'waste' | 'vessel'; to: 'slot' | 'home'
      if (state.burette.open) return reject('Hãy khoá van buret trước khi di chuyển dụng cụ.');
      if (item === 'vessel' && state.probeIn && to !== state.vessel.pos) return reject('Hãy rút điện cực pH ra trước khi di chuyển becher.');
      const other = item === 'waste' ? 'vessel' : 'waste';
      const next = { ...state, [item]: { ...state[item], pos: to } };
      if (to === 'slot' && state[other].pos === 'slot') next[other] = { ...state[other], pos: 'home' };
      let step = state.step;
      if (item === 'vessel' && to === 'slot' && state.vessel.acidMl > 0 && (!exam ? cur.base === 'PLACE' : true)) step = adv('PLACE');
      return ok({ ...next, step }, to === 'slot' ? `Đã đặt ${item === 'waste' ? 'cốc hứng' : vName} dưới buret.` : `Đã đưa ${item === 'waste' ? 'cốc hứng' : vName} về chỗ.`);
    }

    /* ----------------------------- Pipet ----------------------------- */
    case 'PIPET_FILL': {
      if (state.pipet.fill !== null) return reject('Pipet đang chứa dung dịch.');
      if (!exam && cur.base !== 'PFILL') return reject('Chưa đến bước lấy axit bằng pipet.');
      return ok({ ...state, pipet: { fill: round(rand(1.0, 1.8), 2) }, step: adv('PFILL'), events: event('Hút axit') }, 'Đã hút axit lên trên vạch mức. Thả bóp từ từ để chỉnh mặt khum về đúng vạch.');
    }

    case 'PIPET_RELEASE': {
      if (state.pipet.fill === null) return reject('Pipet đang rỗng.');
      if (!action.open) {
        const s = { ...state, pipetOpen: false };
        return pipetCheck(s, exam, cur);
      }
      if (!exam && cur.base !== 'PADJ') return reject('Chưa đến bước chỉnh vạch pipet.');
      return { nextState: { ...state, pipetOpen: true }, valid: true, message: '' };
    }

    case 'PIPET_DROP': {
      if (state.pipet.fill === null) return reject('Pipet đang rỗng.');
      if (!exam && cur.base !== 'PADJ') return reject('Chưa đến bước chỉnh vạch pipet.');
      return pipetCheck({ ...state, pipet: { fill: round(state.pipet.fill - 0.02, 3) } }, exam, cur);
    }

    case 'PIPET_OUT': {
      const p = state.pipet;
      if (p.fill === null) return reject('Pipet đang rỗng – hãy hút axit trước.');
      if (!exam && cur.base !== 'POUT') return reject('Hãy chỉnh mặt khum về đúng vạch mức trước.');
      const vol = TIT.V_PIPET + p.fill;
      const mistakes = [...state.mistakes];
      if (Math.abs(round(p.fill, 2)) > TIT.PIPET_TOL) mistakes.push({ code: 'PIPET_OFF', msg: `Lấy ${vol.toFixed(2)} ml axit thay vì 10,00 ml (mặt khum lệch vạch mức).`, step: state.step, at: state.simTime });
      return ok(
        { ...state, pipet: { fill: null }, pipetOpen: false, vessel: { ...state.vessel, acidMl: state.vessel.acidMl + vol }, mistakes, step: Math.max(state.step, idx('POUT') + 1), events: event('Cho axit') },
        `Đã cho 10 ml axit vào ${vName}.`
      );
    }

    case 'ADD_WATER': {
      if (state.info.curve) return reject('Thí nghiệm này không pha thêm nước.');
      if (state.vessel.waterMl > 0) return reject('Đã thêm nước rồi.');
      if (!exam && cur.base !== 'WATER') return reject('Chưa đến bước thêm nước.');
      return ok({ ...state, vessel: { ...state.vessel, waterMl: TIT.V_WATER }, step: adv('WATER') }, 'Đã thêm 10 ml nước cất vào erlen.');
    }

    case 'ADD_IND': {
      const want = state.info.inds?.[state.trial];
      if (state.info.curve) return reject('Thí nghiệm này dùng máy đo pH, không cần chỉ thị.');
      if (!exam && cur.base !== 'IND') return reject('Chưa đến bước nhỏ chỉ thị.');
      if (action.ind !== want) {
        if (!exam) return reject(`Lần này dùng chỉ thị ${INDICATORS[want].name}.`);
      }
      const v = state.vessel;
      if (v.ind && v.ind !== action.ind) return reject('Erlen đã có chỉ thị khác.');
      const mistakes = action.ind !== want ? addMistake(state, 'WRONG_IND', `Dùng ${INDICATORS[action.ind].name} thay vì ${INDICATORS[want].name}.`) : state.mistakes;
      return ok(
        { ...state, vessel: { ...v, ind: action.ind, indDrops: v.indDrops + 2 }, mistakes, step: adv('IND') },
        `Đã nhỏ 2 giọt ${INDICATORS[action.ind].name}.`
      );
    }

    case 'SWIRL': {
      if (titVolume(state) === 0) return reject(`${vName[0].toUpperCase()}${vName.slice(1)} đang trống.`);
      return ok({ ...state, swirlUntil: state.simTime + 2.5 }, '');
    }

    case 'PROBE': {
      if (!state.info.curve) return reject('Thí nghiệm này không dùng máy đo pH.');
      const into = action.into;
      if (into && state.vessel.acidMl === 0) return reject('Becher đang trống.');
      if (into && state.vessel.pos !== 'slot') return reject('Đặt becher lên máy khuấy từ (dưới buret) trước khi nhúng điện cực.');
      const step = into ? adv('PROBE') : state.step;
      return ok({ ...state, probeIn: into, step }, into ? 'Đã nhúng điện cực vào becher. Máy đo pH hiển thị pH dung dịch.' : 'Đã rút điện cực ra.');
    }

    case 'POINT': {
      if (!state.info.curve) return reject('Thao tác không hợp lệ.');
      if (!state.probeIn) return reject('Hãy nhúng điện cực pH vào becher trước.');
      if (state.burette.open) return reject('Khoá van rồi mới ghi.');
      const i = state.points.length;
      if (i >= CURVE_POINTS.length) return reject('Đã ghi đủ các điểm.');
      const target = CURVE_POINTS[i];
      const V = state.burette.reading;
      if (V === null || V < -TIT.ZERO_TOL) return reject('Buret chưa sẵn sàng.');
      if (!exam && Math.abs(V - target) > TIT.POINT_TOL) return reject(`Buret đang ở ${V.toFixed(2)} ml – cần đúng ${target} ml (±0,1) cho điểm này.`);
      const pH = round(titPH(state), 2);
      const points = [...state.points, { target, V: round(V, 2), pH }];
      const done = points.length === CURVE_POINTS.length;
      return ok(
        { ...state, points, step: done ? steps.length - 1 : state.step, events: event(`Điểm ${target} ml`) },
        done ? `Đã ghi đủ ${CURVE_POINTS.length} điểm. Xem đường cong và chuyển sang Kết quả.` : `Đã ghi V = ${V.toFixed(2)} ml, pH = ${pH.toFixed(2)}. Tiếp theo: ${CURVE_POINTS[i + 1]} ml.`
      );
    }

    case 'RECORD': {
      const key = `v${state.trial}`;
      if (action.key !== key) return reject('Chưa đến lúc ghi giá trị này.');
      const value = Number(action.value);
      if (!Number.isFinite(value)) return reject('Hãy nhập thể tích NaOH đọc trên buret (ml).');
      if (state.burette.open) return reject('Khoá van trước khi đọc buret.');
      if (!exam && cur.base !== 'TITR') return reject('Chưa chuẩn độ.');
      const b = state.burette;
      const ind = state.vessel.ind;
      // đánh giá điểm cuối trên dung dịch đã trộn đều hoàn toàn
      const pH = titPH({ ...state, vessel: { ...state.vessel, naohMixed: state.vessel.naohMixed + state.vessel.naohLocal, naohLocal: 0 } });
      const issues = [];
      if (Math.abs(value - b.reading) > TIT.READ_TOL) issues.push({ code: 'MISREAD', msg: `Ghi V = ${value.toFixed(2)} ml nhưng mặt khum ở ${b.reading.toFixed(2)} ml.` });
      if (state.vessel.naohLocal > 0.02) issues.push({ code: 'NOT_SWIRLED', msg: 'Ghi khi chưa lắc đều – màu quan sát được chỉ là màu cục bộ.' });
      if (ind) {
        const [lo, hi] = INDICATORS[ind].end;
        const v = state.vessel;
        const vTurn = naohForPH(state.info.strong, v.acidMl, state.params.Ca, v.waterMl, lo);
        if (pH < lo) issues.push({ code: 'EARLY', msg: `Dừng trước điểm cuối (pH ≈ ${pH.toFixed(1)}): ${ind === 'php' ? 'dung dịch chưa hồng bền' : 'dung dịch vẫn còn đỏ'}.` });
        else if (pH > hi || v.naohMixed + v.naohLocal > vTurn + 0.15)
          issues.push({ code: 'OVER', msg: `Quá điểm cuối ${(v.naohMixed + v.naohLocal - vTurn).toFixed(2)} ml (pH ≈ ${pH.toFixed(1)}): ${ind === 'php' ? 'màu hồng đậm' : 'dung dịch đã vàng'}.` });
      } else issues.push({ code: 'NO_IND', msg: 'Chuẩn độ không có chỉ thị – không thể nhận biết điểm cuối.' });
      if (!exam && issues.length) {
        const f = issues[0];
        const hint = {
          MISREAD: 'Đọc ở đáy mặt khum, chính xác đến 0,01 ml.',
          NOT_SWIRLED: 'Lắc erlen rồi quan sát màu.',
          EARLY: 'Tiếp tục nhỏ từng giọt và lắc.',
          OVER: 'Lần này phải làm lại – bấm "Làm lại lần này".',
        }[f.code];
        return { nextState: state, valid: false, message: `${f.msg} ${hint ?? ''}`, redo: f.code === 'OVER' };
      }
      const nA = (state.vessel.acidMl * state.params.Ca) / 1000;
      const trial = { ind, V: value, reading: b.reading, acidMl: state.vessel.acidMl, Veq: (nA / TIT.C_NAOH) * 1000, pH: round(pH, 2) };
      return ok(
        {
          ...state,
          records: { ...state.records, [key]: { value: round(value, 2), at: state.simTime } },
          trials: [...state.trials, trial],
          mistakes: [...state.mistakes, ...issues.map((i) => ({ ...i, step: state.step, at: state.simTime }))],
          step: idx('WASH'),
          events: event(`Ghi V${state.trial + 1}`),
        },
        `Đã ghi V${'₁₂'[state.trial]} = ${value.toFixed(2)} ml. Đổ bỏ dung dịch và rửa erlen.`
      );
    }

    case 'WASH': {
      if (state.info.curve) return reject('Thao tác không hợp lệ.');
      if (state.burette.open) return reject('Khoá van trước.');
      if (titVolume(state) === 0) return reject('Erlen đang trống.');
      if (!state.records[`v${state.trial}`]) {
        if (!exam) return reject('Hãy ghi V trước khi đổ bỏ.');
      }
      const trial = state.records[`v${state.trial}`] ? state.trial + 1 : state.trial;
      const finished = trial >= state.info.inds.length;
      return ok(
        {
          ...state,
          vessel: freshVessel(),
          trial: Math.min(trial, state.info.inds.length - 1),
          step: finished ? steps.length - 1 : steps.findIndex((x) => x.key === `FILL${trial}`),
          waste: { ...state.waste, pos: 'slot' },
          practiceTarget: null,
        },
        finished ? 'Đã rửa erlen. Hoàn thành các lần chuẩn độ!' : `Đã rửa erlen. Lần ${trial + 1}: rót lại NaOH vào buret và chỉnh vạch 0.`
      );
    }

    case 'REDO_TRIAL': {
      if (exam) return reject('Không thể làm lại trong chế độ thi.');
      const base = state.info.curve ? 'FILL' : `FILL${state.trial}`;
      return ok(
        {
          ...state,
          burette: { ...state.burette, open: false, overshoot: false },
          vessel: freshVessel(),
          waste: { ...state.waste, pos: 'slot' },
          pipet: { fill: null },
          pipetOpen: false,
          probeIn: false,
          points: [],
          practiceTarget: null,
          step: steps.findIndex((x) => x.key === base),
        },
        'Làm lại lần này: đã đổ bỏ dung dịch. Bắt đầu lại từ bước rót NaOH vào buret.'
      );
    }

    default:
      return reject('Thao tác không hợp lệ.');
  }
}

function pipetCheck(s, exam, cur) {
  const f = round(s.pipet.fill, 2);
  let message = `Mặt khum ${f >= 0 ? 'trên' : 'dưới'} vạch mức ${Math.abs(f).toFixed(2)} ml.`;
  let step = s.step;
  if (Math.abs(f) <= TIT.PIPET_TOL) {
    message = 'Mặt khum đã tiếp xúc đúng vạch mức. Kéo pipet vào bình để xả.';
    if (cur.base === 'PADJ') step += 1;
  } else if (f < -TIT.PIPET_TOL) {
    if (!exam) return { nextState: { ...s, pipet: { fill: null }, pipetOpen: false, step: Math.max(0, cur.base === 'PADJ' ? s.step - 1 : s.step) }, valid: false, message: 'Mặt khum đã xuống dưới vạch mức! Xả bỏ và hút lại (kéo pipet vào chai axit).' };
    message = `Mặt khum dưới vạch mức ${Math.abs(f).toFixed(2)} ml.`;
  }
  return { nextState: { ...s, step }, valid: true, message };
}

function practiceTarget(state, cur) {
  if (cur.base === 'ZERO') return 0;
  if (state.info.curve && cur.base === 'POINTS') return CURVE_POINTS[state.points.length] ?? null;
  return null;
}

function examJump(state, exam, idx) {
  if (!exam || titSlot(state) !== 'vessel') return state.step;
  return Math.max(state.step, idx(state.info.curve ? 'POINTS' : 'TITR'));
}

function startMistakes(state, exam) {
  if (!exam || titSlot(state) !== 'vessel') return state.mistakes;
  const list = [...state.mistakes];
  const tag = `lần ${state.trial + 1}`;
  const once = (code, msg) => {
    if (!list.some((m) => m.code === code && m.msg.includes(tag))) list.push({ code, msg, step: state.step, at: state.simTime });
  };
  const b = state.burette;
  if (b.bubble) once('BUBBLE', `Chưa xả bọt khí ở đầu buret (${tag}).`);
  if (!b.started && Math.abs(b.reading) > TIT.ZERO_TOL) once('ZERO_OFF', `Bắt đầu chuẩn độ khi buret ở ${b.reading.toFixed(2)} ml, không phải 0,00 (${tag}).`);
  return list;
}

function valveCheck(state, exam, cur) {
  const b = state.burette;
  if (b.reading === null) return { nextState: state, valid: false, message: 'Buret đang trống – hãy rót NaOH vào trước.' };
  const slot = titSlot(state);
  if (!slot) return { nextState: state, valid: false, message: 'Không có bình nào dưới buret – dung dịch sẽ chảy ra bàn!' };
  if (!exam) {
    if (cur.base === 'ZERO' && slot !== 'waste') return { nextState: state, valid: false, message: 'Xả bọt khí phải hứng bằng cốc hứng – kéo cốc hứng vào dưới buret.' };
    if (['TITR', 'POINTS'].includes(cur.base) && slot !== 'vessel') return { nextState: state, valid: false, message: 'Hãy đặt bình chuẩn độ dưới buret.' };
    if (!['ZERO', 'TITR', 'POINTS'].includes(cur.base)) return { nextState: state, valid: false, message: 'Chưa đến lúc xả buret ở bước này.' };
  }
  return null;
}

function finishValve(s, exam) {
  const b = { ...s.burette };
  const cur = titStep(s);
  let step = s.step;
  let message = `Mặt khum ở ${b.reading.toFixed(2)} ml.`;
  if (titSlot(s) === 'vessel') b.started = true;
  if (cur.base === 'ZERO') {
    if (Math.abs(round(b.reading, 2)) <= TIT.ZERO_TOL && !b.bubble) {
      step += 1;
      message = 'Đã xả bọt khí và chỉnh đúng vạch 0,00 ml.';
    } else if (b.reading > TIT.ZERO_TOL) {
      if (!exam) {
        step -= 1;
        message = `Quá vạch 0 (đang ${b.reading.toFixed(2)} ml). Kéo chai NaOH lên buret để rót lại.`;
      }
    } else if (b.bubble) message = `Mặt khum ở ${b.reading.toFixed(2)} ml – vẫn còn bọt khí ở đầu buret.`;
    else message = `Mặt khum ở ${b.reading.toFixed(2)} ml – còn trên vạch 0. Nhỏ giọt thêm.`;
  } else if (cur.base === 'POINTS' && !exam) {
    const target = CURVE_POINTS[s.points.length];
    if (b.overshoot || b.reading > target + TIT.POINT_TOL) {
      return { nextState: { ...s, burette: b, step }, valid: false, message: `Quá ${target} ml (đang ${b.reading.toFixed(2)} ml)! Bấm "Làm lại lần này".`, redo: true };
    }
    if (Math.abs(b.reading - target) <= TIT.POINT_TOL) message = `Buret ở ${b.reading.toFixed(2)} ml – bấm "Ghi" ở dòng ${target} ml.`;
  }
  return { nextState: { ...s, burette: b, step }, valid: true, message };
}

/* ------------------------------------------------------------------ */
/* Tính toán                                                           */
/* ------------------------------------------------------------------ */

/** Điểm tương đương từ đường cong: điểm có dpH/dV lớn nhất. */
export function curveEquivalence(points) {
  let best = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dv = b.V - a.V;
    if (dv <= 0) continue;
    const slope = (b.pH - a.pH) / dv;
    if (!best || slope > best.slope) best = { slope, V: (a.V + b.V) / 2, from: a, to: b };
  }
  return best;
}

export function concFromV(V, Va = TIT.V_PIPET) {
  return (TIT.C_NAOH * V) / Va;
}

const DIAG = {
  BUBBLE: 'Không xả bọt khí: bọt khí ở đầu buret thoát ra trong lúc chuẩn độ làm thể tích đọc được lớn hơn thể tích NaOH thật.',
  ZERO_OFF: 'Không chỉnh về vạch 0 trước khi chuẩn độ: thể tích đọc cuối không bằng thể tích đã dùng.',
  PIPET_OFF: 'Pipet không đúng vạch mức: lượng axit khác 10,00 ml nên nồng độ tính ra sai theo tỉ lệ.',
  MISREAD: 'Đọc sai vạch buret: phải đọc ở đáy mặt khum, mắt ngang vạch, chính xác 0,01 ml.',
  NOT_SWIRLED: 'Không lắc đều: chỉ thị đổi màu cục bộ chỗ giọt NaOH rơi xuống – dừng sớm hơn điểm cuối thật.',
  EARLY: 'Dừng chuẩn độ trước điểm cuối: V NaOH nhỏ → nồng độ axit tính ra thấp.',
  OVER: 'Quá điểm cuối (thừa NaOH): V NaOH lớn → nồng độ axit tính ra cao. Gần điểm cuối phải nhỏ từng giọt.',
  NO_IND: 'Không có chất chỉ thị thì không nhận biết được điểm cuối.',
  WRONG_IND: 'Dùng sai chất chỉ thị cho lần chuẩn độ này.',
  WRONG_REAGENT: 'Nạp nhầm dung dịch vào buret.',
};
export const diagnoseTit = (c) => DIAG[c] ?? null;
