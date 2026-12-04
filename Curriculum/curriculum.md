# Tài Liệu Chuẩn – Thực Hành Hóa Đại Cương (HCMUT)

Tài liệu này tổng hợp và chuẩn hóa nội dung từ các ảnh gốc trong thư mục `curriculum/`.

---

## 1. Tổng Quan & Kỹ Thuật Phòng Thí Nghiệm (`overall/`)

### 1.1. Dụng cụ thủy tinh & Đặc điểm nhận dạng (để dựng 2D SVG)
- **Dụng cụ chứa hóa chất**:
  - **Cốc thủy tinh (`Becher`)**: Hình trụ đáy phẳng, miệng loe nhẹ có **mũi rót** ở một bên; có vạch chia ước lượng (vd: `40`, `80`, `100 ml`) và ô trắng ghi nhãn.
  - **Bình tam giác (`Erlen`)**: Đáy phẳng rộng, thân hình nón thuôn lên cổ hẹp để dễ **lắc đều** mà không bắn dung dịch; có vạch chia ước lượng (vd: `25`, `75`, `100 ml`, hoặc `150 ml`).
  - **Bình cầu**: Thân tròn (đáy bằng hoặc đáy tròn), cổ hẹp dài, dùng chứa hoặc đun (vd: `100 ml`).
- **Dụng cụ lấy hóa chất**:
  - *Thể tích chính xác* (sai số rất nhỏ):
    - **Pipet bầu**: Ống thủy tinh mảnh, ở giữa phình to thành **bầu trụ**, đầu trên có **1 vạch định mức duy nhất**, đầu dưới vuốt nhọn; dùng kèm **quả bóp cao su** (các cỡ `1, 5, 10, 25 ml`).
    - **Bình định mức (`Fiol`)**: Bầu tròn/lê đáy phẳng, cổ dài rất hẹp có **1 vạch chuẩn** và nắp đậy (các cỡ `100, 250, 500, 1000 ml`).
  - *Có chia độ*:
    - **Buret**: Ống thủy tinh dài, thẳng, chia vạch chi tiết từ `0` (trên) xuống `25 ml` (dưới), đáy có **khóa van** (thủy tinh/nhựa) và **đầu vuốt nhọn**; luôn kẹp thẳng đứng trên giá đỡ.
    - **Pipet khắc vạch**: Ống thẳng chia nhiều vạch dọc thân, đầu dưới vuốt nhọn.
    - **Ống đong**: Ống trụ đứng có đế rộng, miệng có mũi rót, chia vạch dọc thân (`0–100 ml`).

### 1.2. Thao tác cơ bản
- **Rửa dụng cụ**: Dùng chổi lông với xà phòng/nước máy (hoặc dung dịch rửa chuyên dụng), tráng lại bằng nước cất hoặc sấy khô trước khi dùng.
- **Sử dụng pipet**: Dùng quả bóp cao su hút hóa chất (tuyệt đối không hút bằng miệng).
- **Sử dụng buret**: Tráng buret, rót dung dịch, xả bọt khí ở đầu vuốt nhọn, chỉnh về vạch 0 trước khi chuẩn độ.
- **Độ ngờ & Sai số**:
  - *Độ ngờ*: Trung bình của các độ lệch tuyệt đối so với giá trị trung bình (biểu thị độ lặp lại). Ví dụ: `0,1022 ± 0,0003 M`.
  - *Sai số*: Hiệu giữa giá trị đo được và giá trị thực (`sai số = đo - thực`), liên quan đến sai số hệ thống.

---

## 2. Bài 2: Nhiệt Phản Ứng (`lab2/`)

### Bối cảnh & Mục đích
- Xác định hiệu ứng nhiệt (`ΔH`) của quá trình hóa học/hòa tan ở điều kiện đẳng áp: tỏa nhiệt (`ΔH < 0`, nhiệt độ tăng) hoặc thu nhiệt (`ΔH > 0`, nhiệt độ giảm).
- Kiểm tra **Định luật Hess**: Hiệu ứng nhiệt chỉ phụ thuộc vào trạng thái đầu và trạng thái cuối, không phụ thuộc đường đi (`ΔH₃ = ΔH₁ + ΔH₂` với `CuSO₄ khan → CuSO₄·5H₂O → dung dịch CuSO₄`).
- **Lưu ý đo nhiệt độ**: Do nhiệt lượng kế không cách nhiệt tuyệt đối, cần chờ `~2 phút` để hệ đạt cân bằng nhiệt (hoặc đo mỗi `30 giây` vẽ đồ thị ngoại suy `ΔT`).

### Dụng cụ & Hóa chất
- **Dụng cụ**: Nhiệt lượng kế, 2 Becher `100 ml`, đũa khuấy thủy tinh, phễu thủy tinh, buret + giá đỡ, nhiệt kế.
- **Hóa chất**: `NaOH 1M`, `HCl 1M`, `CuSO₄` khan, `NH₄Cl` tinh thể.

### Các thí nghiệm
1. **TN1 – Xác định nhiệt dung nhiệt lượng kế (`m₀c₀`)**:
   - Lấy `50 ml` nước nhiệt độ phòng vào becher ngoài, đo `t₁`.
   - Lấy `50 ml` nước `~60°C` vào nhiệt lượng kế; sau `~2 phút` đo `t₂`.
   - Dùng phễu đổ nhanh `50 ml` nước lạnh vào nhiệt lượng kế; sau `~2 phút` đo `t₃`.
   - Công thức: `m₀c₀ = m·c·[(t₃ - t₁) - (t₂ - t₃)] / (t₂ - t₃)`, với `c = 1 cal/(g·độ)`.
2. **TN2 – Nhiệt trung hòa `HCl + NaOH → NaCl + H₂O`**:
   - Dùng buret lấy `25 ml NaOH 1M` vào becher ngoài, đo `t₁`.
   - Dùng buret lấy `25 ml HCl 1M` vào nhiệt lượng kế, đo `t₂`.
   - Đổ nhanh `NaOH` vào `HCl`, khuấy đều, đo `t₃`.
   - Hằng số dung dịch muối `0,5M`: `c = 1 cal/(g·độ)`, `d = 1,02 g/ml`.
3. **TN3 – Nhiệt hòa tan `CuSO₄` khan (kiểm tra định luật Hess)**:
   - Cho `50 ml` nước vào nhiệt lượng kế, đo `t₁`.
   - Cân chính xác `4 g CuSO₄` khan, cho nhanh vào nhiệt lượng kế, khuấy tan hết, đo `t₂`.
   - `c ≈ 1 cal/(g·độ)`.
4. **TN4 – Nhiệt hòa tan `NH₄Cl` tinh thể**:
   - Làm tương tự TN3 nhưng thay `CuSO₄` khan bằng `NH₄Cl` tinh thể; `c ≈ 1 cal/(g·độ)` (tài liệu gốc không ghi rõ lại thể tích nước; thực tế dùng cùng quy trình `50 ml` như TN3).

---

## 3. Bài 4: Xác Định Bậc Phản Ứng (`lab4/`)

- **Bối cảnh & Mục đích**: Nghiên cứu ảnh hưởng của nồng độ chất phản ứng đến vận tốc phản ứng (`V = k·C_A^n·C_B^m`) và xác định bậc phản ứng `m, n` bằng thực nghiệm (không thể suy trực tiếp từ hệ số phương trình).
- **Phản ứng**: `H₂SO₄ + Na₂S₂O₃ → Na₂SO₄ + H₂SO₃ + S↓`
- **Nguyên tắc**: Cố định lượng lưu huỳnh kết tủa (`ΔC`), đo thời gian `Δt` từ lúc trộn đến khi dung dịch vừa chuyển đục. Bậc phản ứng: `m = lg(t₁ / t₂) / lg 2`.
- **TN1 – Xác định bậc theo `Na₂S₂O₃`** (`H₂SO₄ 0,4M` cố định `8 ml` trong ống nghiệm):
  - Lần 1: `4 ml Na₂S₂O₃ 0,1M` + `28 ml H₂O`
  - Lần 2: `8 ml Na₂S₂O₃ 0,1M` + `24 ml H₂O`
  - Lần 3: `16 ml Na₂S₂O₃ 0,1M` + `16 ml H₂O`
- **TN2 – Xác định bậc theo `H₂SO₄`** (`Na₂S₂O₃ 0,1M` cố định `8 ml`):
  - Lần 1: `4 ml H₂SO₄ 0,4M` + `28 ml H₂O`
  - Lần 2: `8 ml H₂SO₄ 0,4M` + `24 ml H₂O`
  - Lần 3: `16 ml H₂SO₄ 0,4M` + `16 ml H₂O`

---

## 4. Bài 8: Phân Tích Thể Tích (`lab8/`)

- **Bối cảnh & Mục đích**: Dựa trên phản ứng trung hòa `HA + MOH → MA + H₂O`, xây dựng đường cong chuẩn độ (`pH` theo `V_NaOH`) để xác định **điểm tương đương** và **bước nhảy pH**, từ đó chọn chất chỉ thị màu phù hợp và xác định nồng độ axit chưa biết (`HCl`, `CH₃COOH`).
- **Nguyên tắc**: `C_HA · V_HA = C_MOH · V_MOH`.
- **Dụng cụ & Hóa chất**: Buret `25 ml`, pipet `10 ml`, 3 erlen `150 ml`; `HCl`, `NaOH 0,1N`, `CH₃COOH`, phenolphtalein (`pH 8,0–10,0`: không màu → hồng), metyl da cam (`pH 3,1–4,4`: đỏ → vàng cam).
- **Các thí nghiệm**:
  1. **TN1**: Xây dựng đường cong chuẩn độ axit mạnh (`HCl`) bằng bazơ mạnh (`NaOH`) theo bảng số liệu `V_NaOH (0 → 13 ml)` và `pH (0,96 → 12,01)` để xác định bước nhảy pH và điểm tương đương.
  2. **TN2**: Chuẩn độ `10 ml HCl` (+ `10 ml` nước cất + `2 giọt` phenolphtalein) bằng `NaOH 0,1N` đến màu hồng nhạt bền. Lặp lại 2 lần.
  3. **TN3**: Tương tự TN2 nhưng thay chỉ thị bằng metyl da cam (đỏ → cam).
  4. **TN4**: Tương tự TN2 nhưng thay `HCl` bằng `CH₃COOH`, làm 2 lần với phenolphtalein và metyl da cam.
