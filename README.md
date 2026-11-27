# 💍 Thiệp cưới online

Ứng dụng tạo thiệp cưới online, dùng **Node.js + Express + SQLite** (`node:sqlite` có sẵn trong Node ≥ 22.5, không cần build thư viện native).

## Chạy

```bash
npm install
npm run seed      # (tuỳ chọn) tạo dự án mẫu "demo", mật khẩu 123456
ADMIN_PASSWORD=matkhau-cua-ban npm start
```

- Trang admin: `http://localhost:3000/admin` (mật khẩu mặc định `admin123`, nên đổi bằng biến `ADMIN_PASSWORD`)
- Biến môi trường: `PORT` (mặc định 3000), `ADMIN_PASSWORD`, `DATA_DIR` (thư mục chứa `wedding.db` và `uploads/`, mặc định `./data`)

## Triển khai bằng Docker

**Ubuntu – cách nhanh nhất:** `./run.sh`. Lệnh này `git pull` code mới, build lại image, chạy lại container, chờ healthcheck,
rồi dọn image cũ và build cache (không đụng tới `./data`). Lần đầu chạy, script tự tạo `.env` với mật khẩu admin ngẫu nhiên.
Dùng `./run.sh --no-pull` để build lại mà không pull.

Hoặc chạy tay:

```bash
cp .env.example .env        # sửa ADMIN_PASSWORD (bắt buộc) và PORT
docker compose up -d --build
```

- Dữ liệu (SQLite `wedding.db` + ảnh/nhạc tải lên) nằm ở `./data` trên máy chủ (mount vào `/app/data`). Sao lưu thư mục này.
- Cập nhật phiên bản: `git pull && docker compose up -d --build` (dữ liệu giữ nguyên).
- Tạo dự án mẫu trong container: `docker compose exec -u node dam-cuoi node --no-warnings src/seed.js`
- Không dùng compose: `docker build -t dam-cuoi . && docker run -d -p 3000:3000 -e ADMIN_PASSWORD=... -v $(pwd)/data:/app/data dam-cuoi`
- Nên đặt sau reverse proxy có HTTPS (nginx, Caddy, Traefik) trỏ tới cổng 3000.

## Cách dùng

1. **Admin** tạo dự án (tên, slug, mật khẩu). Bấm "Sao chép thông tin" để gửi cho cô dâu chú rể:
   link quản lý `/manage/<slug>` + mật khẩu. Không có đăng ký / đăng nhập tài khoản.
2. **Cô dâu chú rể** vào trang quản lý bằng mật khẩu dự án và tự điền:
   - Thông tin hai bên gia đình, ngày cưới, âm lịch, ảnh, nhạc nền, ảnh chia sẻ
   - Sự kiện (ăn hỏi, vu quy, thành hôn…): giờ, địa điểm, bản đồ, lịch trình
   - Album, câu chuyện tình yêu, video YouTube
   - Mẫu thiệp, bật/tắt từng mục, hiệu ứng, màu, phông chữ, có xem trước trên điện thoại / máy tính
   - **Toàn bộ chữ trên thiệp** (tab "Nội dung chữ")
   - Hộp mừng cưới: bật/tắt, nhiều tài khoản, tự tạo mã VietQR hoặc tải ảnh QR riêng
   - Form xác nhận tham dự (RSVP), sổ lưu bút
3. **Link mời chung** `/w/<slug>`: dùng mẫu mặc định, hoặc `/w/<slug>?t=<mã-mẫu>` để dùng mẫu khác.
4. **Thiệp riêng từng khách** `/i/<slug>/<mã>`: có tên khách, lời mời riêng, mẫu riêng, chỉ hiện các sự kiện được mời,
   giới hạn số người đi cùng. Theo dõi khách đã mở thiệp chưa, số người tham dự, lời chúc. Nhập danh sách hàng loạt, xuất CSV.

## Nhạc nền

- **Link nhạc có sẵn** (khai báo trong `src/music.js`), lấy từ các thiệp demo tham khảo:
  "Lễ Đường – Kai Đinh" (cinelove) và nhạc nền thiệp Zephyr. Dự án mới mặc định dùng "Lễ Đường".
  Đây là link ngoài: nếu website gốc đổi/xoá file thì nhạc sẽ không phát; quyền sử dụng bài hát thuộc trách nhiệm người dùng.
- **Thư viện nhạc dùng chung**: admin tải thêm bài (mp3/m4a) hoặc thêm link ở trang `/admin`. Mọi dự án đều chọn được.
- Trong trang quản lý (tab Thông tin cưới), cô dâu chú rể nghe thử rồi chọn một bài trong thư viện,
  hoặc tải nhạc riêng lên, dán link, hay tắt nhạc.

## Mẫu thiệp

| Mã | Tên | Trên máy tính |
|---|---|---|
| `hong-pastel` | Hồng Pastel | khung điện thoại + nền ảnh mờ + QR |
| `do-song-hy` | Đỏ Song Hỷ | khung điện thoại |
| `vuon-xanh` | Vườn Xanh | khung điện thoại |
| `thu-vintage` | Thư Tay Vintage | khung điện thoại |
| `toi-gian` | Tối Giản | bố cục rộng nhiều cột |
| `dien-anh` | Điện Ảnh | bố cục rộng, ảnh tràn màn hình |
| `navy-hoang-gia` | Navy Hoàng Gia | bố cục rộng |
| `thu-dat-nung` | Mùa Thu Đất Nung | bố cục rộng |
| `do-do-sap` | Đỏ Đô Sáp Ấn | bố cục rộng |

Muốn thêm mẫu: thêm một phần tử vào `src/templates.js` (bảng màu, font, kiểu bìa `envelope|curtain|seal|fade`,
kiểu hero `arch|full|split|frame|traditional|letter`, `layout: card|wide`, CSS riêng).

## Cấu trúc

```
server.js            API + trang
src/db.js            SQLite (projects, guests, responses)
src/defaults.js      dữ liệu & chữ mặc định, danh sách ngân hàng
src/templates.js     các mẫu thiệp
src/render.js        dựng HTML thiệp
public/invite/       CSS/JS của thiệp
public/admin/        trang admin
public/manage/       trang quản lý của cô dâu chú rể
data/                wedding.db + ảnh tải lên (nên sao lưu thư mục này)
```

Khi chạy thật, đặt sau HTTPS (nginx/Caddy) để cookie đăng nhập và link chia sẻ an toàn.
