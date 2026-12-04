/**
 * Nội dung trình bày gọn cho trang "Lý thuyết & Quy trình" và kịch bản tour hướng dẫn.
 * Văn bản dùng $...$ cho công thức (KaTeX), **...** cho chữ đậm. Phương trình hóa học dùng \ce{...}.
 */
import { KIN_RUNS } from '../simulation/kineticsEngine.js';

const kinRows = (id) => KIN_RUNS[id].map((v, r) => [String(r + 1), `${v.h} ml`, `${v.t} ml`, `${v.w} ml`]);

export const GUIDES = {
  'exp-01': {
    brief: 'Đo nhiệt độ trước và sau khi trộn trong nhiệt lượng kế, tính nhiệt lượng $Q$, rồi suy ra nhiệt dung $m_0c_0$ và hiệu ứng nhiệt $\\Delta H$.',
    keyPoints: [
      'Ở áp suất không đổi, nhiệt phản ứng chính là $\\Delta H$: **tỏa nhiệt** $\\Delta H < 0$, **thu nhiệt** $\\Delta H > 0$.',
      'Bản thân nhiệt lượng kế cũng hấp thụ nhiệt, đặc trưng bởi **nhiệt dung $m_0c_0$**. Đo ở TN1, dùng lại cho TN2–TN4.',
      'Lấy $c = 1$ cal/(g·°C) cho nước và dung dịch loãng; khối lượng $m$ tính theo thể tích và khối lượng riêng.',
    ],
    formulas: [
      { label: 'Nhiệt lượng', tex: 'Q = m\\,c\\,\\Delta t' },
      { label: 'TN1 – nhiệt dung nhiệt lượng kế', tex: 'm_0c_0 = m\\,c\\,\\dfrac{(t_3 - t_1) - (t_2 - t_3)}{t_2 - t_3}' },
      { label: 'TN2–TN4 – hiệu ứng nhiệt', tex: 'Q = (m\\,c + m_0c_0)\\,\\Delta t \\qquad \\Delta H = -\\dfrac{Q}{n}' },
    ],
    reactions: [
      '\\ce{HCl + NaOH -> NaCl + H2O}',
      '\\ce{CuSO4 (khan) ->[H2O] Cu^2+ + SO4^2-}',
      '\\ce{NH4Cl (r) ->[H2O] NH4+ + Cl-}',
    ],
    procedure: {
      tn1: [
        { t: 'Đo $t_1$', d: 'Rót 50 ml nước thường vào Becher 1, cắm nhiệt kế, chờ ổn định rồi ghi $t_1$.' },
        { t: 'Đo $t_2$', d: 'Rót 50 ml nước nóng (~60°C) vào nhiệt lượng kế, chờ ~2 phút rồi ghi $t_2$.' },
        { t: 'Trộn, đo $t_3$', d: 'Đổ nước lạnh vào nhiệt lượng kế, khuấy đều, chờ ~2 phút rồi ghi $t_3$.' },
        { t: 'Tính $m_0c_0$', d: 'Thay $t_1, t_2, t_3$ vào phương trình cân bằng nhiệt.' },
      ],
      tn2: [
        { t: 'Lấy NaOH, đo $t_1$', d: 'Lấy 25 ml NaOH 1M bằng buret vào Becher 1, đo $t_1$.' },
        { t: 'Lấy HCl, đo $t_2$', d: 'Lấy 25 ml HCl 1M bằng buret vào nhiệt lượng kế, đo $t_2$.' },
        { t: 'Trộn nhanh', d: 'Đổ nhanh NaOH vào nhiệt lượng kế, khuấy đều.' },
        { t: 'Ghi $t_3$ cực đại', d: 'Ghi nhiệt độ khi ngừng tăng, rồi tính $\\Delta H$ với $\\Delta t = t_3 - \\tfrac{t_1 + t_2}{2}$.' },
      ],
      tn3: [
        { t: 'Cân 4,00 g', d: 'Cân CuSO₄ khan đến 4,00 ± 0,05 g.' },
        { t: 'Nước, đo $t_1$', d: 'Rót 50 ml nước cất vào nhiệt lượng kế, đo $t_1$.' },
        { t: 'Hòa tan', d: 'Cho nhanh chất rắn vào, khuấy đến tan hết.' },
        { t: 'Ghi $t_2$ cực đại', d: 'CuSO₄ khan tan **tỏa nhiệt** — ghi khi nhiệt độ ngừng tăng.' },
      ],
      tn4: [
        { t: 'Cân 4,00 g', d: 'Cân NH₄Cl đến 4,00 ± 0,05 g.' },
        { t: 'Nước, đo $t_1$', d: 'Rót 50 ml nước cất vào nhiệt lượng kế, đo $t_1$.' },
        { t: 'Hòa tan', d: 'Cho nhanh chất rắn vào, khuấy đến tan hết.' },
        { t: 'Ghi $t_2$ cực tiểu', d: 'NH₄Cl tan **thu nhiệt** — ghi khi nhiệt độ ngừng giảm.' },
      ],
    },
    tour: {
      bench: 'Kéo dụng cụ (cốc, ống đong, nhiệt kế, đũa khuấy) vào đúng chỗ. Ở chế độ Luyện tập, dụng cụ cần dùng tiếp theo sẽ **nhấp nháy xanh**.',
      side: 'Nhiệt kế phóng to để đọc vạch chính xác đến 0,1°C. Đọc xong, nhập số vào **Sổ thí nghiệm** bên dưới.',
    },
  },

  'exp-02': {
    brief: 'Trộn $\\ce{H2SO4}$ với $\\ce{Na2S2O3}$, đo thời gian $\\Delta t$ đến khi dung dịch vừa đục. Đổi nồng độ một chất, so sánh $\\Delta t$ để tìm bậc phản ứng.',
    keyPoints: [
      'Tốc độ phản ứng phụ thuộc nồng độ theo **định luật tác dụng khối lượng**; bậc $m, n$ chỉ tìm được bằng thực nghiệm.',
      'Mỗi lần đo dừng ở cùng một độ đục (cùng lượng S) nên $v \\sim \\dfrac{1}{\\Delta t}$.',
      'Giữ một nồng độ cố định, **tăng gấp đôi** nồng độ chất kia. Tổng thể tích luôn 40 ml (bù bằng nước cất).',
      'Kết quả mong đợi: $m \\approx 1$, $n \\approx 0$.',
    ],
    formulas: [
      { label: 'Biểu thức tốc độ', tex: 'v = k\\,[\\ce{Na2S2O3}]^{m}\\,[\\ce{H2SO4}]^{n}' },
      { label: 'Bậc từ hai lần đo', tex: 'm = \\dfrac{\\lg(\\Delta t_1/\\Delta t_2)}{\\lg 2}' },
      { label: 'Lấy trung bình', tex: 'm = \\dfrac{m_1 + m_2}{2}' },
    ],
    reactions: ['\\ce{H2SO4 + Na2S2O3 -> Na2SO4 + SO2 ^ + S v + H2O}'],
    tables: {
      tn1: {
        title: 'Bảng pha TN1 – giữ $[\\ce{H2SO4}]$, gấp đôi $[\\ce{Na2S2O3}]$',
        head: ['Lần', 'Ống nghiệm: $\\ce{H2SO4}$', 'Bình: $\\ce{Na2S2O3}$', 'Bình: $\\ce{H2O}$'],
        rows: kinRows('tn1'),
        note: 'Tổng thể tích mỗi lần luôn là 40 ml.',
      },
      tn2: {
        title: 'Bảng pha TN2 – giữ $[\\ce{Na2S2O3}]$, gấp đôi $[\\ce{H2SO4}]$',
        head: ['Lần', 'Ống nghiệm: $\\ce{H2SO4}$', 'Bình: $\\ce{Na2S2O3}$', 'Bình: $\\ce{H2O}$'],
        rows: kinRows('tn2'),
        note: 'Tổng thể tích mỗi lần luôn là 40 ml.',
      },
    },
    procedure: {
      tn1: [
        { t: 'Ống nghiệm', d: 'Lấy 8 ml $\\ce{H2SO4}$ 0,4M từ buret vào ống nghiệm.' },
        { t: 'Bình tam giác', d: 'Lấy $\\ce{Na2S2O3}$ (4 → 8 → 16 ml) và nước cất cho đủ 40 ml.' },
        { t: 'Đổ & bấm giờ', d: 'Đưa bình về vị trí quan sát, đổ nhanh ống nghiệm vào, **bấm giờ ngay**, lắc nhẹ.' },
        { t: 'Vừa đục → dừng', d: 'Phóng to quan sát: dung dịch vừa chớm đục thì bấm dừng, ghi $\\Delta t$.' },
        { t: 'Rửa & lặp lại', d: 'Đổ bỏ, tráng bình. Làm đủ 3 lần, rồi tính $m$.' },
      ],
      tn2: [
        { t: 'Ống nghiệm', d: 'Lấy $\\ce{H2SO4}$ 0,4M (4 → 8 → 16 ml) vào ống nghiệm.' },
        { t: 'Bình tam giác', d: 'Lấy 8 ml $\\ce{Na2S2O3}$ và nước cất cho đủ 40 ml.' },
        { t: 'Đổ & bấm giờ', d: 'Đưa bình về vị trí quan sát, đổ nhanh ống nghiệm vào, **bấm giờ ngay**, lắc nhẹ.' },
        { t: 'Vừa đục → dừng', d: 'Phóng to quan sát: dung dịch vừa chớm đục thì bấm dừng, ghi $\\Delta t$.' },
        { t: 'Rửa & lặp lại', d: 'Đổ bỏ, tráng bình. Làm đủ 3 lần, rồi tính $n$.' },
      ],
    },
    tour: {
      bench: 'Kéo **ống nghiệm** và **bình tam giác** vào dưới từng buret rồi giữ nút xả. Xong thì đưa bình về vị trí quan sát, kéo ống nghiệm đổ vào bình.',
      side: 'Kính lúp có 2 chế độ: **Buret** để đọc vạch, **Thành bình** để phóng to quan sát độ đục. Đồng hồ bấm giây và sổ ghi $\\Delta t$ cũng ở đây.',
    },
  },

  'exp-03': {
    brief: 'Dùng dung dịch chuẩn NaOH 0,1N trên buret để xác định nồng độ axit, nhận biết điểm cuối bằng sự đổi màu của chất chỉ thị.',
    keyPoints: [
      'Tại **điểm tương đương**, số đương lượng axit bằng số đương lượng bazơ.',
      'Gần điểm tương đương, pH tăng vọt (**bước nhảy pH**). Chất chỉ thị phải đổi màu **trong** bước nhảy này.',
      'HCl – NaOH: bước nhảy rộng (pH ≈ 4–10) nên dùng được cả phenolphtalein lẫn metyl da cam.',
      'CH₃COOH – NaOH: điểm tương đương ở pH ≈ 8,7 nên **chỉ dùng phenolphtalein**.',
    ],
    formulas: [
      { label: 'Định luật đương lượng', tex: 'C_A V_A = C_B V_B' },
      { label: 'Nồng độ axit', tex: 'C_A = \\dfrac{C_{\\ce{NaOH}}\\,V_{\\ce{NaOH}}}{V_A} = \\dfrac{0{,}1 \\cdot V_{\\ce{NaOH}}}{10{,}00}' },
      { label: 'Kết quả', tex: 'C_A = \\overline{C} \\pm \\Delta C' },
    ],
    indicators: [
      { name: 'Phenolphtalein', range: 'pH 8,2 – 10', from: 'không màu', to: 'hồng', fromColor: '#f8fafc', toColor: '#f472b6' },
      { name: 'Metyl da cam', range: 'pH 3,1 – 4,4', from: 'đỏ', to: 'vàng (điểm cuối: cam)', fromColor: '#ef4444', toColor: '#facc15' },
    ],
    reactions: ['\\ce{HCl + NaOH -> NaCl + H2O}', '\\ce{CH3COOH + NaOH -> CH3COONa + H2O}'],
    procedure: {
      tn2: [
        { t: 'Chuẩn bị buret', d: 'Nạp NaOH, xả bọt khí, chỉnh vạch 0,00 ml.' },
        { t: 'Pipet 10 ml HCl', d: 'Hút, chỉnh mặt khum đúng vạch, xả vào erlen.' },
        { t: 'Nước + chỉ thị', d: 'Thêm 10 ml nước cất và 2 giọt **phenolphtalein**.' },
        { t: 'Chuẩn độ', d: 'Vừa xả vừa lắc; gần cuối nhỏ từng giọt. Dừng khi **hồng nhạt bền 30 s**.' },
        { t: 'Đọc & lặp lại', d: 'Đọc $V_{\\ce{NaOH}}$ đến 0,01 ml. Làm 2 lần, tính $C_A$.' },
      ],
      tn3: [
        { t: 'Chuẩn bị buret', d: 'Nạp NaOH, xả bọt khí, chỉnh vạch 0,00 ml.' },
        { t: 'Pipet 10 ml HCl', d: 'Hút, chỉnh mặt khum đúng vạch, xả vào erlen.' },
        { t: 'Nước + chỉ thị', d: 'Thêm 10 ml nước cất và 2 giọt **metyl da cam**.' },
        { t: 'Chuẩn độ', d: 'Vừa xả vừa lắc; gần cuối nhỏ từng giọt. Dừng khi **đỏ chuyển cam**.' },
        { t: 'Đọc & lặp lại', d: 'Đọc $V_{\\ce{NaOH}}$ đến 0,01 ml. Làm 2 lần, tính $C_A$.' },
      ],
      tn4: [
        { t: 'Chuẩn bị buret', d: 'Nạp NaOH, xả bọt khí, chỉnh vạch 0,00 ml.' },
        { t: 'Pipet 10 ml CH₃COOH', d: 'Hút, chỉnh mặt khum đúng vạch, xả vào erlen.' },
        { t: 'Lần 1: phenolphtalein', d: 'Chuẩn độ đến **hồng nhạt bền**, ghi $V_1$.' },
        { t: 'Lần 2: metyl da cam', d: 'Chuẩn độ đến **cam**, ghi $V_2$.' },
        { t: 'So sánh', d: 'Tính $C_A$ theo từng chỉ thị, giải thích vì sao metyl da cam sai.' },
      ],
    },
    tour: {
      bench: 'Mọi thao tác bằng **kéo thả**: chai NaOH lên buret, pipet vào cốc axit, erlen xuống dưới buret. Khi cầm buret/pipet, bảng nút điều khiển (van, nhỏ giọt, lắc) hiện ngay trên bàn.',
      side: 'Kính lúp **Buret / Pipet** giúp đọc mặt khum chính xác. Số đọc (thể tích, pH) được ghi vào bảng số liệu ngay bên dưới.',
    },
  },
  'exp-final': {
    brief: 'Bài kiểm tra thực hành gồm 2 yêu cầu liên tiếp: pha 100 ml HCl 0,1N từ HCl gốc, rồi chuẩn độ chính dung dịch vừa pha bằng NaOH 0,1N để kiểm tra.',
    keyPoints: [
      'Khi pha loãng, **số đương lượng chất tan không đổi**: $C_0V_0 = CV$.',
      'Lấy HCl gốc bằng **pipet bầu đúng dung tích** $V_0$; định mức bằng **bình định mức 100 ml**.',
      'Cho **axit vào trước**, nước sau. Gần vạch phải **nhỏ từng giọt**; quá vạch thì phải pha lại.',
      'Đậy nắp, **lắc đảo nhiều lần** trước khi lấy mẫu chuẩn độ – nếu không, kết quả YC2 sẽ lệch.',
    ],
    formulas: [
      { label: 'Định luật pha loãng', tex: 'C_0V_0 = C\\,V \\;\\Rightarrow\\; V_0 = \\dfrac{0{,}1 \\cdot 100}{C_0}' },
      { label: 'Kiểm tra bằng chuẩn độ', tex: 'C_{\\ce{HCl}} = \\dfrac{0{,}1 \\cdot \\overline{V}_{\\ce{NaOH}}}{10{,}00}' },
    ],
    reactions: ['\\ce{HCl + NaOH -> NaCl + H2O}'],
    tables: {
      yc1: {
        text: true,
        title: 'Dụng cụ đo thể tích chính xác',
        head: ['Dụng cụ', 'Dùng để', 'Đọc vạch'],
        rows: [
          ['Pipet bầu 5/10/20 ml', 'Lấy đúng V₀ ml HCl gốc', 'Đáy mặt khum chạm vạch'],
          ['Bình định mức 100 ml', 'Pha đúng 100 ml dung dịch', 'Nhỏ giọt đến vạch, không quá'],
          ['Bình tia', 'Thêm nước cất', 'Bóp mạnh xa vạch, nhỏ giọt gần vạch'],
        ],
        note: 'Pipet bầu và bình định mức chỉ có **một vạch mức** – không đọc được thể tích khác.',
      },
      yc2: {
        text: true,
        title: 'Đánh giá dung dịch đã pha qua $V_{\\ce{NaOH}}$ (10,00 ml mẫu)',
        head: ['$V_{\\ce{NaOH}}$ (ml)', '$C_{\\ce{HCl}}$ (N)', 'Kết luận'],
        rows: [
          ['< 9,90', '< 0,099', 'Loãng hơn yêu cầu (quá vạch, lấy thiếu axit)'],
          ['9,90 – 10,10', '0,099 – 0,101', 'Đạt yêu cầu 0,1N'],
          ['> 10,10', '> 0,101', 'Đặc hơn yêu cầu (chưa tới vạch, lấy dư axit)'],
        ],
        note: 'Không lắc đều bình định mức → hai lần chuẩn độ lệch nhau và lệch khỏi 0,1N.',
      },
    },
    procedure: {
      yc1: [
        { t: 'Tính V₀', d: '$V_0 = 0{,}1 \\cdot 100 / C_0$ – ghi vào sổ.' },
        { t: 'Hút HCl gốc', d: 'Chọn **pipet bầu đúng V₀**, kéo vào chai HCl gốc.' },
        { t: 'Chỉnh vạch pipet', d: 'Thả bóp từ từ đến khi **đáy mặt khum chạm vạch**.' },
        { t: 'Xả vào bình định mức', d: 'Kéo pipet vào miệng bình 100 ml.' },
        { t: 'Định mức', d: 'Bóp bình tia đến cổ bình, rồi **nhỏ từng giọt** đến vạch.' },
        { t: 'Lắc đều', d: 'Đậy nắp, **lắc đảo ≥ 3 lần**.' },
      ],
      yc2: [
        { t: 'Chuẩn bị buret', d: 'Nạp NaOH 0,1N, xả bọt khí, chỉnh vạch 0,00 ml.' },
        { t: 'Pipet 10 ml HCl vừa pha', d: 'Hút, chỉnh mặt khum đúng vạch, xả vào erlen.' },
        { t: 'Nước + chỉ thị', d: 'Thêm 10 ml nước cất và 2 giọt **phenolphtalein**.' },
        { t: 'Chuẩn độ', d: 'Dừng khi **hồng nhạt bền 30 s**. Làm 2 lần.' },
        { t: 'Tính & so sánh', d: 'Tính $C_{\\ce{HCl}}$ và so với 0,1N.' },
      ],
    },
    tour: {
      noSpeed: true,
      yc1: {
        bench: 'Kéo **pipet bầu** từ giá vào chai HCl gốc để hút, rồi kéo vào miệng **bình định mức** để xả. Bảng nút cạnh bình dùng để bóp bình tia, nhỏ giọt và lắc đảo.',
        side: 'Kính lúp **Pipet / Cổ bình** để chỉnh đáy mặt khum đúng vạch. Ghi thể tích $V_0$ đã tính vào sổ ở bên dưới.',
      },
      bench: 'Thao tác giống Bài 8, nhưng axit trong cốc chính là **dung dịch HCl bạn vừa pha** ở Yêu cầu 1.',
      side: 'Kính lúp **Buret / Pipet** giúp đọc mặt khum chính xác. Ghi thể tích NaOH mỗi lần vào sổ bên dưới.',
    },
  },
};

/**
 * Kịch bản tour cho một thí nghiệm con. Mỗi bước: { sel?, title, text, place? }.
 * sel không có → thẻ ở giữa màn hình. full=false → bản rút gọn khi chuyển sang TN khác cùng bài.
 */
export function buildTour(experiment, sub, full) {
  const g = GUIDES[experiment.id];
  const proc = g?.procedure?.[sub?.id] ?? [];
  const code = sub?.code ?? '';
  const name = sub?.title ?? experiment.title;
  const tourTx = { ...g?.tour, ...g?.tour?.[sub?.id] };
  const intro = {
    title: `${code} · ${name}`,
    text: g ? g.brief : '',
    list: proc.map((p) => p.t),
    listTitle: 'Bạn sẽ làm lần lượt:',
  };
  const steps = [
    intro,
    {
      sel: '.lab-proc',
      title: `Đây là quy trình làm ${code}`,
      text: 'Làm theo từ trên xuống. Bước đang làm được **mở rộng** kèm hướng dẫn chi tiết; xong bước nào sẽ được đánh dấu ✓.',
      place: 'right',
    },
    {
      sel: '.lab-stage',
      title: 'Bàn thí nghiệm',
      text: `${tourTx.bench ?? 'Kéo thả dụng cụ để thao tác.'} Dòng thông báo phía trên cho biết thao tác vừa rồi đúng hay sai.`,
      place: 'right',
    },
    {
      sel: '.lab-side',
      title: 'Đo đọc & ghi số liệu',
      text: tourTx.side ?? 'Đọc số đo rồi ghi vào sổ thí nghiệm.',
      place: 'left',
    },
  ];
  if (full) {
    steps.push(
      {
        sel: '.lab-toolbar .seg',
        title: 'Luyện tập hay Thi thử',
        text: '**Luyện tập**: có gợi ý, làm sai sẽ được nhắc ngay. **Thi thử**: ẩn gợi ý, tự làm theo trình tự; mọi lỗi được chấm ở phần Kết quả.',
        place: 'bottom',
      },
      {
        sel: '.xp-subs',
        title: 'Các thí nghiệm trong bài',
        text: 'Chuyển giữa các TN ở đây. TN nào làm xong sẽ có dấu ✓. Sau khi làm, xem tính toán ở tab **Kết quả & Tính toán**.',
        place: 'bottom',
      },
    );
    if (!g?.tour?.noSpeed)
      steps.splice(steps.length - 1, 0, {
        sel: '.lab-toolbar .tb-speed',
        title: 'Tốc độ thời gian',
        text: 'Tăng tốc khi phải chờ lâu (ổn định nhiệt độ, xả buret…). Một số lúc cần bấm giờ chính xác, tốc độ sẽ tự khóa ở 1×.',
        place: 'bottom',
      });
  }
  steps.push({
    title: 'Bắt đầu thôi!',
    text: `Bước đầu tiên: ${proc[0] ? proc[0].t : 'xem bảng Quy trình'}. Muốn xem lại hướng dẫn này, bấm nút **? Hướng dẫn** ở góc trên.`,
  });
  return steps;
}
