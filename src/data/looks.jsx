/* Mỗi bài một màu nhấn Catppuccin + biểu tượng riêng */
export const LOOK = {
  'exp-01': {
    hook: 'Đo nhiệt độ, tìm xem phản ứng toả hay thu bao nhiêu nhiệt.',
    acc: 'peach',
    icon: (
      <>
        <path d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" />
        <path d="M12 9v6" />
        <circle cx="12" cy="17" r="1.6" fill="currentColor" stroke="none" />
      </>
    ),
  },
  'exp-02': {
    hook: 'Bấm giờ đến lúc dung dịch vừa đục để tìm bậc phản ứng.',
    acc: 'teal',
    icon: (
      <>
        <circle cx="12" cy="13.5" r="7.5" />
        <path d="M12 13.5V9.5M10 2.5h4M18.5 6l1.4-1.4" />
      </>
    ),
  },
  'exp-03': {
    hook: 'Nhỏ từng giọt NaOH đến khi erlen vừa ngả hồng.',
    acc: 'pink',
    icon: (
      <>
        <path d="M10 2.5h4M11 2.5v6L6 19a1.6 1.6 0 0 0 1.4 2.4h9.2A1.6 1.6 0 0 0 18 19l-5-10.5v-6" />
        <path d="M8.2 15h7.6" />
      </>
    ),
  },
  'exp-final': {
    hook: 'Pha HCl 0,1N rồi tự chuẩn độ lại, giống đề thi thật.',
    acc: 'mauve',
    icon: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 4V2.8h6V4M8.5 12.5l2.4 2.4 4.6-4.8" />
      </>
    ),
  },
};

export const lookOf = (id) => LOOK[id] ?? { acc: 'blue', icon: LOOK['exp-03'].icon };
