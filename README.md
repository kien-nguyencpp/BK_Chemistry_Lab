<div align="center">

<img src="public/favicon.svg" width="88" alt="Logo Mol" />

# Mol

**Phòng lab Hóa đại cương ngay trong trình duyệt.**
Luyện chuẩn độ, pha loãng, đo nhiệt và bấm giờ trước khi vào phòng thi thực hành.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)
![KaTeX](https://img.shields.io/badge/KaTeX-công_thức-329894)

</div>

![Trang chủ Mol](docs/home.png)

## Mol là gì?

Mol mô phỏng lại các bài thực hành Hóa đại cương để sinh viên tự luyện trước buổi lab và buổi thi. Bạn kéo dụng cụ, mở van buret, nhỏ từng giọt, đọc vạch mặt khum và ghi số liệu vào sổ như ở phòng thí nghiệm thật. Làm sai thì làm lại, không tốn hoá chất.

Mỗi bài đi theo 4 bước:

1. **Lý thuyết & quy trình:** công thức, phương trình và các bước, gói gọn trong một trang.
2. **Phòng thí nghiệm:** thao tác trên bàn lab 2D. Có chế độ **Luyện tập** (gợi ý, chặn thao tác sai) và **Thi thử** (tự làm, cuối bài mới chấm).
3. **Kết quả & tính toán:** tự tính từ chính số liệu vừa đo, kiểm tra từng bước, xem phân tích lỗi thao tác.
4. **Kiểm tra:** câu hỏi trắc nghiệm củng cố lý thuyết.

![Phòng thí nghiệm chuẩn độ](docs/lab.png)

## Các bài thực hành

| Bài | Nội dung | Thí nghiệm |
|---|---|---|
| **Bài 2 – Nhiệt phản ứng** | Xác định nhiệt phản ứng bằng nhiệt lượng kế | TN1 nhiệt dung nhiệt lượng kế m₀c₀ · TN2 nhiệt trung hòa HCl + NaOH · TN3 nhiệt hòa tan CuSO₄ khan · TN4 nhiệt hòa tan NH₄Cl |
| **Bài 4 – Động hóa học** | Xác định bậc phản ứng Na₂S₂O₃ + H₂SO₄ | TN1 bậc theo Na₂S₂O₃ · TN2 bậc theo H₂SO₄ |
| **Bài 8 – Phân tích thể tích** | Chuẩn độ axit – bazơ | TN2 HCl với phenolphtalein · TN3 HCl với metyl da cam · TN4 CH₃COOH với 2 chỉ thị |
| **Kiểm tra cuối kì** | Pha loãng rồi chuẩn độ lại | YC1 pha 100 ml HCl 0,1N · YC2 chuẩn độ dung dịch vừa pha |

## Điểm nổi bật

- **Thao tác như thật:** kéo thả dụng cụ, giữ van để xả nhanh hoặc nhỏ từng giọt, kính lúp đọc mặt khum, sổ thí nghiệm ghi số đọc.
- **Làm lại từng phần:** quy trình chia theo lần làm và theo bước. Hỏng lần 2 thì làm lại riêng lần 2, các phần đã xong vẫn giữ nguyên.
- **Mô phỏng có sai số:** đọc vạch lệch, quá điểm cuối, không lắc đều… đều làm kết quả lệch và được giải thích ở trang kết quả.
- **Hướng dẫn lần đầu:** mỗi thí nghiệm có tour ngắn chỉ vào từng vùng trên bàn lab.
- **Giao diện sáng/tối** theo bảng màu Catppuccin (Latte / Mocha), font Be Vietnam Pro.
- **Trang chủ 3D:** bình erlen dựng bằng three.js, mặt nước luôn nằm ngang và sóng sánh theo chuyển động của bình. Kéo để lắc thử.
- **Không cần tài khoản:** tiến độ lưu ngay trên trình duyệt (localStorage).

![Lý thuyết và quy trình](docs/theory.png)

## Chạy trên máy

Cần Node.js 20.19 trở lên.

```bash
git clone https://github.com/kien-nguyencpp/mol.git
cd mol
npm install
npm run dev        # mở http://localhost:5173
```

| Lệnh | Việc làm |
|---|---|
| `npm run dev` | Chạy bản phát triển, tự tải lại khi sửa code |
| `npm run build` | Build bản chạy thật vào thư mục `dist/` |
| `npm run preview` | Xem thử bản build |
| `npm run lint` | Kiểm tra code bằng oxlint |

## Đưa lên mạng

Mol là trang tĩnh nên không cần máy chủ riêng. Repo đã có sẵn `vercel.json` (lệnh build, thư mục `dist`, header bảo mật và cache):

1. Vào [vercel.com](https://vercel.com) → **Add New → Project** → chọn repo này.
2. Giữ nguyên cấu hình Vercel tự nhận (Vite) → **Deploy**.

Mỗi lần đẩy code lên nhánh chính, trang sẽ tự cập nhật.

## Cấu trúc thư mục

```
src/
├── pages/
│   ├── Home/            Trang chủ: hero, thẻ bài, hiệu ứng nền
│   └── Experiment/      Trang bài: 4 tab lý thuyết, lab, kết quả, kiểm tra
├── components/
│   ├── LabWorkspace/    Bàn lab của từng bài, bộ khung quy trình, làm lại từng phần
│   ├── Equipment/       Dụng cụ vẽ bằng SVG, kính lúp, đồ thị
│   ├── ResultPanel/     Trang kết quả và tính toán từng bước
│   ├── Erlen3D/         Bình erlen 3D ở trang chủ (three.js, tải riêng)
│   ├── Tour/            Hướng dẫn lần đầu
│   └── Math/            Hiển thị công thức bằng KaTeX + mhchem
├── simulation/          Mô phỏng tách khỏi giao diện: nhiệt lượng, động học, chuẩn độ, pha loãng
├── data/                Nội dung các bài, quy trình, hướng dẫn
└── utils/               Lưu tiến độ, hiệu ứng chuyển trang
```

Logic mô phỏng trong `src/simulation/` không phụ thuộc React: mỗi engine nhận trạng thái và thao tác, trả về trạng thái mới cùng thông báo. Nhờ vậy thêm bài mới chủ yếu là viết engine, khai báo quy trình và vẽ bàn lab.

## Công nghệ

- [React 19](https://react.dev) + [Vite](https://vite.dev)
- [three.js](https://threejs.org) + [@react-three/fiber](https://r3f.docs.pmnd.rs) cho bình erlen 3D
- [KaTeX](https://katex.org) + mhchem cho công thức và phương trình hóa học
- CSS thuần với biến màu [Catppuccin](https://catppuccin.com), SVG cho dụng cụ thí nghiệm

## Góp ý

Thấy số liệu chưa đúng với tài liệu thực hành, thao tác chưa giống thật, hay muốn thêm bài mới? Mở một [issue](../../issues) để mô tả, kèm ảnh chụp nếu có.
