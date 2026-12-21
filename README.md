# Ứng dụng thi TOEIC Reading (Bài giữa kỳ)

- Sinh viên: Phan Xuân Dương, MSSV **2386400966**
- Link thiết kế giao diện (Google Stitch/Figma): website giảng viên: `[điền link]`, ứng dụng sinh viên: `[điền link]`
- Link video demo (Google Drive): `[điền link]`
- Thư mục Drive chứa báo cáo và file đề Word: https://drive.google.com/drive/folders/1YuyOCNEDosMNyPEpxF7rzjlFJNPn-aIS

## 1. Giới thiệu

Hệ thống thi TOEIC Reading gồm hai phần dùng chung một CSDL SQL Server:

| Thành phần | Dành cho | Công nghệ | Thư mục |
|---|---|---|---|
| Backend + website | Giảng viên | Python, FastAPI, SQLModel, SQL Server; giao diện React (Vite, TypeScript) | `backend/` |
| Ứng dụng di động | Sinh viên | Flutter (chạy trên máy ảo Android) | `frontend/` |

Chức năng chính:

- **Giảng viên (web):** upload file Word có thẻ, kiểm tra định dạng (thiếu thẻ, thiếu đáp án, sai thứ tự câu, thiếu phương án...), nếu có lỗi thì **không lưu gì** và liệt kê lỗi; xem trước và sửa nội dung đề; xuất bản đề; thống kê số lượt thi mỗi đề, điểm trung bình, Top 10 câu sai nhiều nhất.
- **Sinh viên (app):** xem danh sách đề đã xuất bản (tên đề, thời gian, số câu), làm bài với đồng hồ đếm ngược 75 phút (cảnh báo gần hết giờ, tự nộp và khóa đáp án khi hết giờ), đổi hoặc xóa đáp án, báo số câu chưa làm và xác nhận trước khi nộp, xem kết quả (đúng, sai, bỏ qua) và xem lại đáp án.

## 2. Cấu trúc thư mục

```
2386400966_GiuaKy/
├── backend/
│   ├── schema.sql          # Script tạo CSDL SQL Server (database ToeicReading)
│   ├── .env.example        # Mẫu cấu hình chuỗi kết nối
│   ├── pyproject.toml      # Thư viện Python (quản lý bằng uv)
│   ├── app/                # Mã nguồn FastAPI (parser Word, API giảng viên, API sinh viên, thống kê)
│   ├── tests/              # Kiểm thử tự động (pytest, dùng SQLite nên không cần SQL Server)
│   └── web/                # Giao diện web giảng viên (React + Vite), build ra backend/app/static
├── frontend/               # Ứng dụng Flutter cho sinh viên
├── docs/
│   ├── TAGS.md                         # Bộ thẻ Word (tags)
│   ├── Reading_v03_2386400966.docx     # Đề thi Reading v03 (100 câu) đã gắn thẻ, dùng để import
│   ├── De_gia_Test_2386400966.docx     # Đề giả 9 câu để thử nhanh
│   ├── TOEIC_Sample_2386400966.docx    # File mẫu cấu trúc thẻ
│   └── v03/                            # Mã nguồn dùng để dựng file Reading v03
└── BaoCao_GiuaKy_2386400966.docx       # Báo cáo
```

## 3. Yêu cầu môi trường

Hệ điều hành đã thử: Windows 11.

| Công cụ | Phiên bản gợi ý | Ghi chú |
|---|---|---|
| Microsoft SQL Server (bản Express được) | 2019 trở lên | Đã thử với instance `.\SQLEXPRESS`, đăng nhập Windows |
| ODBC Driver for SQL Server | 17 hoặc 18 | Tải từ Microsoft nếu máy chưa có |
| Python | 3.13 trở lên | |
| uv | mới nhất | https://docs.astral.sh/uv/ (`pip install uv` cũng được) |
| Node.js + npm | 18 trở lên | Dùng để build giao diện web |
| Flutter SDK | 3.x (đã thử 3.50.1) | Kèm Android Studio, Android SDK và một máy ảo (AVD) |

## 4. Cài đặt và chạy Backend + Website giảng viên

### Bước 1. Tạo CSDL

Mở PowerShell tại thư mục gốc dự án và chạy script (sửa tên instance cho đúng máy của bạn):

```powershell
sqlcmd -S ".\SQLEXPRESS" -E -C -i backend\schema.sql
```

Hoặc mở `backend/schema.sql` bằng SQL Server Management Studio rồi bấm Execute. Script tự tạo database `ToeicReading` và 6 bảng: `exams`, `passages`, `questions`, `options`, `attempts`, `answers`.

### Bước 2. Cấu hình chuỗi kết nối

```powershell
cd backend
copy .env.example .env
```

Mở `backend/.env` và sửa `DATABASE_URL` cho đúng máy:

```
# Đăng nhập Windows, instance SQLEXPRESS
DATABASE_URL=mssql+pyodbc://@localhost\SQLEXPRESS/ToeicReading?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes&TrustServerCertificate=yes

# Instance mặc định (MSSQLSERVER): đổi localhost\SQLEXPRESS thành localhost
# Dùng tài khoản SQL (ví dụ sa):
# DATABASE_URL=mssql+pyodbc://sa:MatKhau@localhost\SQLEXPRESS/ToeicReading?driver=ODBC+Driver+17+for+SQL+Server&TrustServerCertificate=yes
# Máy chỉ có ODBC Driver 18: đổi thành driver=ODBC+Driver+18+for+SQL+Server
```

### Bước 3. Cài thư viện Python

```powershell
uv sync
```

### Bước 4. Build giao diện web (bắt buộc, chỉ làm một lần hoặc khi sửa giao diện)

```powershell
cd web
npm install
npm run build
cd ..
```

Kết quả build nằm ở `backend/app/static` và được backend phục vụ trực tiếp.

### Bước 5. Chạy backend

```powershell
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- Website giảng viên: http://localhost:8000
- Tài liệu API (Swagger): http://localhost:8000/docs
- Phải để `--host 0.0.0.0` để máy ảo Android gọi được API.

### Bước 6. Import và xuất bản đề thi

1. Mở http://localhost:8000, vào **Import đề thi Word**.
2. Chọn file `docs/Reading_v03_2386400966.docx` (đề đầy đủ 100 câu) hoặc `docs/De_gia_Test_2386400966.docx` (đề giả 9 câu để thử nhanh), bấm **Kiểm tra & import đề thi**.
3. Hệ thống chuyển sang màn hình xem trước. Có thể bấm **Chỉnh sửa câu hỏi** để sửa nội dung, đáp án, gợi ý.
4. Bấm **Xuất bản đề thi** (hoặc nút Xuất bản ở **Quản lý đề thi**). Chỉ đề đã xuất bản mới hiện trên app sinh viên.
5. Sau khi sinh viên thi, xem **Thống kê kết quả** và **Tổng quan**.

Để thử màn hình báo lỗi, xóa một dòng `[2386400966_OPT_D]` hoặc `[2386400966_ANS]` trong file Word rồi import lại: toàn bộ file bị từ chối, không có dữ liệu nào được lưu.

> Lưu ý: đáp án đúng của đề Reading v03 đang được đặt tạm là **A** cho mọi câu (theo yêu cầu "A là đáp án đúng"). Muốn đổi, sửa trực tiếp trên web ở màn hình chỉnh sửa, hoặc sửa thẻ `[2386400966_ANS]` trong file Word rồi import lại.

### Chạy kiểm thử (không cần SQL Server)

```powershell
cd backend
uv run pytest
```

## 5. Bộ thẻ (tags) trong file Word

Mọi thẻ bắt đầu bằng mã sinh viên: `[2386400966_TÊN]`. Mô tả đầy đủ ở `docs/TAGS.md`.

| Thẻ | Ý nghĩa |
|---|---|
| `[2386400966_EXAM]` | Tên đề thi |
| `[2386400966_PART]` | Bắt đầu Part 5, 6 hoặc 7 |
| `[2386400966_GROUP]` ... `[2386400966_ENDGROUP]` | Một nhóm đoạn văn (Part 6, 7) |
| `[2386400966_PASSAGE]` | Nội dung đoạn văn (có thể nhiều dòng) |
| `[2386400966_IMAGE]` | Đường dẫn hình đi kèm đoạn văn (tùy chọn) |
| `[2386400966_Q]` | Câu hỏi, ví dụ `[2386400966_Q] 101. Nội dung câu hỏi` (Part 6 chỉ cần số câu) |
| `[2386400966_OPT_A]` đến `[2386400966_OPT_D]` | 4 phương án trả lời |
| `[2386400966_ANS]` | Đáp án đúng (A, B, C hoặc D) |
| `[2386400966_HINT]` | Gợi ý/giải thích đáp án |
| `[2386400966_SHUFFLE_Q]` | `true`/`false`: cho phép hoán vị câu hỏi (đặt trước câu đầu của nhóm thì áp dụng cho cả nhóm) |
| `[2386400966_SHUFFLE_OPT]` | `true`/`false`: cho phép hoán vị phương án |

Quy tắc kiểm tra khi import: câu đánh số liên tục từ 101 (Part 5: 101-130, Part 6: 131-146, Part 7: 147-200), mỗi câu đủ 4 phương án và đúng một đáp án, câu Part 6 và 7 phải nằm trong `[GROUP]...[ENDGROUP]`.

## 6. Cài đặt và chạy ứng dụng di động (Flutter)

1. Bật backend ở mục 4 và đã xuất bản ít nhất một đề.
2. Mở Android Studio, tạo hoặc bật máy ảo Android (AVD), hoặc chạy `flutter emulators --launch <tên_avd>`.
3. Chạy app:

```powershell
cd frontend
flutter pub get
flutter run
```

Chọn máy ảo khi Flutter hỏi (hoặc `flutter run -d emulator-5554`).

- App gọi API tại `http://10.0.2.2:8000/api/v1` (địa chỉ để máy ảo Android truy cập máy tính chủ). Cấu hình ở `frontend/lib/api.dart`, biến `kBaseUrl`. Dùng điện thoại thật thì đổi thành địa chỉ IP của máy tính trong cùng mạng Wi-Fi.
- Không có đăng nhập: nhập **một mã sinh viên bất kỳ** ở màn hình đầu để vào thi.
- Luồng sử dụng: nhập mã sinh viên, chọn đề, bấm Bắt đầu, làm bài, Nộp bài, xem kết quả và đáp án.

## 7. API chính (tiền tố `/api/v1`)

| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| POST | `/exams/import` | Upload file .docx, kiểm tra và lưu đề (lỗi thì trả 422 kèm danh sách lỗi) |
| GET | `/exams` | Danh sách đề |
| GET | `/exams/{id}` | Xem trước đề (có đáp án) |
| PATCH | `/exams/questions/{id}`, `/exams/passages/{id}` | Sửa câu hỏi, đoạn văn |
| POST | `/exams/{id}/publish`, `/exams/{id}/close` | Xuất bản, kết thúc đề |
| GET | `/stats/overview`, `/stats/exams/{id}` | Thống kê |
| GET | `/student/exams` | Đề đã xuất bản cho app |
| GET | `/student/exams/{id}` | Nội dung đề (không có đáp án) |
| POST | `/student/exams/{id}/start` | Bắt đầu một lượt thi |
| POST | `/student/attempts/{id}/submit` | Nộp bài và chấm điểm |
| GET | `/student/attempts/{id}/result` | Xem kết quả |

Điểm hiển thị = số câu đúng x 5, tối đa 495 (cách tính đơn giản, không phải bảng quy đổi TOEIC chính thức).

## 8. Xử lý sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `[Errno 10048] ... only one usage of each socket address` | Cổng 8000 đã có chương trình khác dùng (thường là backend đang chạy sẵn). Tắt nó hoặc dùng luôn bản đang chạy. |
| Backend báo lỗi kết nối SQL Server / `Data source name not found` | Kiểm tra tên instance và driver trong `backend/.env`; xem tên driver có sẵn bằng `Get-OdbcDriver`. |
| `Login failed` | Dùng `trusted_connection=yes` (đăng nhập Windows) hoặc điền đúng user/mật khẩu SQL. |
| Trang web trắng hoặc báo 404 ở `/` | Chưa build giao diện: chạy lại `npm run build` trong `backend/web`. |
| App báo "Không kết nối được máy chủ" | Backend chưa chạy hoặc chạy thiếu `--host 0.0.0.0`; dùng điện thoại thật thì sửa `kBaseUrl`. |
| App không có đề nào | Chưa xuất bản đề trên web. |
| `flutter run` không thấy thiết bị | Bật máy ảo Android trước, kiểm tra bằng `flutter devices`. |
