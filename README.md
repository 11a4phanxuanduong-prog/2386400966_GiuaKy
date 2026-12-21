# TOEIC Reading – Bài giữa kỳ (MSSV 2386400966)

Hệ thống thi TOEIC Reading gồm:

| Thành phần | Công nghệ | Thư mục |
|---|---|---|
| Backend API + website giảng viên | FastAPI, SQLModel, Alembic, SQL Server; React 19 + Vite + TanStack + shadcn/ui | `backend/` (web ở `backend/web/`) |
| Ứng dụng sinh viên | Flutter (chạy trên Android emulator) | `frontend/` |
| Tài liệu | Bộ thẻ Word, đề mẫu | `docs/`, `Reading_v03_2386400966.docx` |

Dự án được xây dựng trên starter của giảng viên `full-stack-fastapi-template-0.12.0` (giữ đăng nhập JWT, giao diện React), thay Postgres bằng **SQL Server** và thay module Items bằng module đề thi.

> Thư mục `starter-full-stack-fastapi-template-0.12.0/` là bản gốc nguyên vẹn của starter do giảng viên cung cấp (để đối chiếu). Mã đang chạy nằm ở `backend/` (đã chỉnh từ starter).

## Chức năng
- **Giảng viên (web):** import đề từ file Word có thẻ `[2386400966_...]`, kiểm tra nghiêm ngặt (có lỗi thì không lưu gì và trả danh sách lỗi), xem trước/sửa câu hỏi, xuất bản, thống kê (lượt thi, điểm trung bình, Top 10 câu sai nhiều).
- **Sinh viên (mobile):** xem danh sách đề đã xuất bản, làm bài 75 phút (cảnh báo gần hết giờ, tự nộp khi hết giờ), đổi/xóa đáp án, đếm câu chưa làm và xác nhận khi nộp, xem kết quả đúng/sai/bỏ qua và đáp án chi tiết. Chấm điểm ở server (đúng × 5, tối đa 495).
- Đáp án đúng trong đề mẫu tạm đặt là **A** cho mọi câu.

## 1. Yêu cầu cài đặt
- Python 3.14 và [uv](https://docs.astral.sh/uv/)
- Node.js 20+ (npm)
- SQL Server (bản Express) và **ODBC Driver 17 for SQL Server**
- Flutter 3.x và Android Studio (Android emulator)

## 2. Chạy backend + website giảng viên

**Bước 1 – Tạo database:** trong SSMS chạy `CREATE DATABASE ToeicExam;`

**Bước 2 – Cấu hình:** ở thư mục gốc dự án
```powershell
copy .env.example .env
```
Mở `.env`, sửa `DATABASE_URL` cho đúng tên SQL Server của máy (mặc định `localhost\SQLEXPRESS`, đăng nhập Windows) và đặt `SECRET_KEY` bất kỳ. Tài khoản quản trị mặc định nằm trong `.env`: `FIRST_SUPERUSER` / `FIRST_SUPERUSER_PASSWORD`.

**Bước 3 – Cài và tạo bảng:**
```powershell
cd backend
uv sync
uv run alembic upgrade head
uv run python -m app.initial_data
```
(Script tạo bảng tham khảo: `backend/schema.sql`.)

**Bước 4 – Build giao diện web (một lần):**
```powershell
cd web
npm install
npm run build
cd ..
```

**Bước 5 – Chạy server:**
```powershell
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**Bước 6 – Dùng web:** mở http://localhost:8000 và đăng nhập (mặc định `admin@example.com` / `Toeic@2386400966`).
1. **Import đề Word** → chọn `Reading_v03_2386400966.docx` → *Kiểm tra & import đề thi*. File sai thẻ/đáp án/đánh số sẽ bị từ chối kèm bảng lỗi.
2. Vào đề vừa import để xem trước, sửa nếu cần → **Xuất bản đề thi**.
3. **Thống kê kết quả** và **Tổng quan** để xem số liệu sau khi sinh viên thi.

Tài liệu API: http://localhost:8000/docs. Chạy test: `uv run pytest -q`.

> Khi sửa giao diện web có thể chạy `npm run dev` trong `backend/web` (cổng 5173, gọi API ở cổng 8000).

## 3. Chạy ứng dụng Flutter (sinh viên)
Backend phải đang chạy và đã có đề được xuất bản (API sinh viên không cần đăng nhập).
```powershell
cd frontend
flutter pub get
flutter run
```
Emulator gọi backend qua `http://10.0.2.2:8000` (đổi trong `frontend/lib/api.dart` nếu chạy máy thật). Nhập mã sinh viên bất kỳ → chọn đề → *Bắt đầu*.

## 4. Bộ thẻ trong file Word
Tất cả bắt đầu bằng `[2386400966_`; mô tả đầy đủ ở `docs/TAGS.md`.

| Thẻ | Ý nghĩa |
|---|---|
| `EXAM` | Tên đề |
| `PART` | Part 5, 6 hoặc 7 |
| `GROUP` / `ENDGROUP` | Bắt đầu / kết thúc nhóm đoạn văn (Part 6, 7) |
| `PASSAGE`, `IMAGE` | Đoạn văn, ảnh đi kèm |
| `Q` | Câu hỏi (đánh số lại theo Part: 101–130, 131–146, 147–200) |
| `OPT_A` … `OPT_D` | 4 phương án |
| `ANS` | Đáp án đúng |
| `HINT` | Gợi ý / giải thích |
| `SHUFFLE_Q`, `SHUFFLE_OPT` | Cho phép xáo trộn câu / đáp án (true/false) |

## 5. Cấu trúc thư mục
```
backend/    app/ (API, models, parser, alembic), web/ (React), tests/, schema.sql
frontend/   lib/ (api.dart, theme.dart, screens/)
docs/       TAGS.md, đề mẫu .docx
```

## 6. Lỗi thường gặp
- **Không kết nối được SQL Server:** kiểm tra tên instance trong `DATABASE_URL` và đã cài ODBC Driver 17.
- **Cổng 8000 đang bận:** tắt tiến trình uvicorn cũ rồi chạy lại.
- **Mở web thấy trống/404:** chưa chạy `npm run build` trong `backend/web`.
- **Emulator báo “không kết nối máy chủ”:** backend phải chạy với `--host 0.0.0.0` và đề đã được xuất bản.
- **Import báo lỗi:** xem bảng lỗi (câu, Part, dòng) và sửa file Word theo `docs/TAGS.md`.
