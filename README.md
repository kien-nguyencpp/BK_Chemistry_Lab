# Virtual Chemistry Lab (HCMUT General Chemistry)

Phòng thí nghiệm Hóa đại cương 2D tương tác dành cho sinh viên HCMUT ôn tập và chuẩn bị thi thực hành.

## Tính năng chính
- **Bàn thí nghiệm 2D tương tác (SVG + Pointer Events)**: Kéo thả tự do dụng cụ (bình nước, becher, nhiệt lượng kế, buret, nhiệt kế, đũa khuấy) với hiệu ứng rót chất lỏng, khuấy dung dịch và biến thiên nhiệt độ theo thời gian.
- **Tách biệt logic mô phỏng & giao diện**: Các phép tính cân bằng nhiệt, hiệu ứng nhiệt (`ΔH`), và kiểm tra trình tự thao tác được xử lý độc lập trong `src/simulation/`.
- **Chế độ Thi (Exam Mode)**: Ẩn hướng dẫn từng bước và ghi nhận lỗi thao tác để sinh viên tự kiểm tra.
- **Tính toán & Học tập**: Kiểm tra kết quả tính toán dựa trên chính số liệu thực nghiệm vừa đo được, kèm giải thích ý nghĩa vật lý và lỗi thường gặp.

## Trạng thái phát triển
- **Bài 2 – Nhiệt Phản Ứng**: Đã hoàn thiện mô phỏng 2D cho cả 4 thí nghiệm (`TN1`: Tìm `m₀c₀`, `TN2`: Nhiệt trung hòa `HCl + NaOH`, `TN3`: Nhiệt hòa tan `CuSO₄` khan, `TN4`: Nhiệt hòa tan `NH₄Cl`).
- **Bài 4 – Xác định bậc phản ứng**: Đang phát triển.
- **Bài 8 – Phân tích thể tích (Chuẩn độ)**: Đang phát triển.

## Công nghệ sử dụng
- React 19 + Vite
- JavaScript (ES Modules)
- Plain CSS & 2D SVG
- LocalStorage (lưu tiến độ thực hành)

## Cài đặt & Chạy local
```bash
npm install
npm run dev
```

Build production:
```bash
npm run build
```
