# Tìm hiểu cháy rừng và cách phòng tránh (STEM Công nghệ 12)

Website giáo dục trả lời câu hỏi trung tâm:
> *“Vì sao có đám cháy chỉ ở lớp lá dưới đất, nhưng có đám lan lên cả tán cây?”*

- **Nhóm thực hiện:** Phan Tiến Anh (thiết kế & xây dựng website), Nguyễn Văn Minh Nhật (chuẩn bị nội dung), Ninh Đăng Khôi (chuẩn bị nội dung), Tạ Minh Trí (thuyết trình & giới thiệu website).
- **Trường / Lớp:** Trường Phổ thông Năng khiếu (ĐHQG-HCM) · Lớp 12 Tin LN · Năm học 2026–2027.
- **Link GitHub Pages:** https://phantienanhhuy.github.io/chay-rung/

---

## 1. Cấu trúc thư mục

```text
Chayrung/
├── index.html                  # Trang chủ: Tam giác cháy, Thang nhiên liệu 3 tầng, Checklist 2 tab
├── cay-va-vat-lieu.html        # Thông / Bạch đàn / Keo, bảng 3x3, cỏ/lá/cành khô, mini demo Rời rạc vs Liền mạch
├── thu-tinh-huong.html         # Mô phỏng lưới 80x50, chỉ số nguy cơ I–V, so sánh A/B khóa biến, 5 kịch bản
├── ve-du-an.html               # Thông tin dự án, timeline, thành viên, bảng thuật ngữ A–Z, 7 tài liệu tham khảo
├── favicon.svg                 # Biểu tượng SVG nét mảnh
├── README.md                   # Tài liệu hướng dẫn này
└── assets/
    ├── css/
    │   └── style.css           # Hệ thống màu sắc, bố cục, responsive, a11y, @media print
    ├── data/
    │   └── content.js          # Kho dữ liệu: 16 thuật ngữ, bảng so sánh, checklist, 5 kịch bản, 7 nguồn
    ├── js/
    │   ├── main.js             # Menu hamburger, thanh tiến trình, IntersectionObserver, SVG animation
    │   ├── glossary.js         # Popover thuật ngữ & tìm kiếm Bảng thuật ngữ A–Z
    │   ├── checklist.js        # Checklist 2 tab lưu localStorage + In checklist
    │   ├── simulation.js       # Engine automat tế bào mulberry32 + chế độ A/B + biểu đồ
    │   └── comparison.js       # Bộ lọc bảng so sánh + mini mô phỏng Rời rạc vs Liền mạch
    └── images/
        ├── rung-thong-da-lat.jpeg
        ├── la-thong-mat-dat.jpeg
        ├── lop-la-kho.jpeg
        └── bien-canh-bao-chay.jpeg
```

---

## 2. Cách chạy thử trên máy

### Cách A — Mở trực tiếp từ trình quản lý tệp (`file://`)
Website sử dụng hoàn toàn HTML, CSS và JavaScript thuần với namespace toàn cục `window.ChayRung` (không dùng ES6 `type="module"`), vì vậy bạn có thể **nhấp đúp mở thẳng tệp `index.html`** bằng trình duyệt bất kỳ để xem bài và chạy toàn bộ mô phỏng mà không cần cài server.

### Cách B — Chạy qua HTTP server cục bộ (tương đương môi trường GitHub Pages)
```bash
cd /home/goldphan/Downloads/Chayrung
python3 -m http.server 8000
```
Sau đó mở trình duyệt tại địa chỉ: `http://localhost:8000/`

---

## 3. Hướng dẫn từng bước cập nhật lên GitHub Pages

Repo đã được khởi tạo trên nhánh `main` và cấu hình GitHub Pages xuất bản từ nhánh `main` thư mục `/ (root)`. Khi bạn chỉnh sửa nội dung và muốn cập nhật bản web trực tuyến:

1. Kiểm tra các file đã thay đổi:
   ```bash
   git status
   ```
2. Đưa thay đổi vào commit mới:
   ```bash
   git add .
   git commit -m "Cập nhật nội dung website"
   ```
3. Đẩy lên GitHub:
   ```bash
   git push origin main
   ```
4. Đợi khoảng 1–2 phút để GitHub Pages tự động dựng lại, sau đó mở `https://phantienanhhuy.github.io/chay-rung/` (nhấn `Ctrl+Shift+R` để làm mới cache).

---

## 4. Hướng dẫn chỉnh sửa nội dung & hệ số mô phỏng

- **Sửa thuật ngữ, checklist, bảng so sánh hoặc 5 kịch bản mẫu:** mở [assets/data/content.js](assets/data/content.js), chỉnh trực tiếp trong các mảng/đối tượng `GLOSSARY`, `TREE_CRITERIA`, `CHECKLIST`, `SIM_PRESETS`, `REFERENCES`.
- **Sửa câu chữ, bài viết từng trang:** mở trực tiếp 4 tệp `.html` tương ứng ở thư mục gốc. Nếu thêm thuật ngữ mới vào bài viết, dùng cú pháp `<button type="button" class="term" data-term="ma-thuat-ngu">từ khóa</button>` khớp `id` trong `GLOSSARY`.
- **Chỉnh trọng số chỉ số nguy cơ hoặc tốc độ lan của mô phỏng:** mở đầu tệp [assets/js/simulation.js](assets/js/simulation.js), chỉnh hai khối hằng số:
  - `RISK_WEIGHTS`: điểm tối đa cho nhiệt độ, độ ẩm không khí, mức gió, tình trạng lớp lá/cỏ và điểm cộng/trừ của tuỳ chọn nâng cao.
  - `SIM_PARAMS`: kích thước lưới (`cols: 80`, `rows: 50`), hệ số khô cơ bản `fuelBaseDryness`, tốc độ gió `windStrength`, đặc tính từng loại rừng `forestProps`, ngưỡng độ phủ `continuityThresholds` và `baseSpreadRate`.

---

## 5. Quyết định của AI

Những điểm kỹ thuật và nội dung đã được chuẩn hóa thống nhất theo yêu cầu dự án:

1. **Không dùng ES6 module (`type="module"`):** Mọi module JavaScript được viết dạng IIFE gắn qua `window.ChayRung` và nạp bằng `<script defer>` để website chạy ổn định trên cả `file://` (nhấp đúp `index.html`) lẫn GitHub Pages, tránh lỗi CORS của ES modules trên giao thức `file://`.
2. **File nội bộ trong `.gitignore`:** `PROMPT.md`, `Tim-hieu-chay-rung-va-cach-phong-tranh.pptx` và bản phác thảo `assets/images/phac-thao-giao-dien.jpeg` được giữ nguyên trên máy cá nhân và loại khỏi Git để không công khai lên GitHub Pages.
3. **Chuẩn hóa trích dẫn đúng 7 nguồn thật `[1]`–`[7]`:** Chỉ gắn số chú thích vào những nội dung thật sự có trong trang nguồn. Hai mốc kinh nghiệm *“quy tắc 30-30-30”* và *“tốc độ lan dốc lên tăng khoảng gấp đôi mỗi +10°”* được ghi rõ là quy tắc kinh nghiệm phổ biến trong ngành chữa cháy rừng; số báo cháy *114* ghi là đường dây nóng báo cháy quốc gia tại Việt Nam.
4. **Thông số mô phỏng & chỉ số nguy cơ:** Chỉ số 0–100 chia 5 cấp I–V và mô hình automat tế bào `mulberry32` dùng hệ số giả định minh họa nguyên lí vật lý cháy lan và vai trò thang nhiên liệu, tách biệt hoàn toàn với công thức dự báo khí tượng chính thức và có ghi chú miễn trừ rõ ràng trên trang.
5. **Tối ưu ảnh sẵn có:** Khai báo đủ `alt`, `width`, `height` khớp kích thước thực; riêng `lop-la-kho.jpeg` (300×400 px) được đặt trong khung tối đa `320px` để giữ độ sắc nét và không chú thích nguồn dưới ảnh.
