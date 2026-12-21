# TOEIC Reading – Giữa kỳ (MSSV 2386400966)

Xây dựng trên starter `full-stack-fastapi-template-0.12.0` của giảng viên (đăng nhập/JWT, React + TanStack + shadcn), đổi Postgres sang **SQL Server**, thay module Items bằng module đề thi TOEIC.

- `backend/` FastAPI + SQLModel + Alembic; `backend/web/` giao diện giảng viên (React, build vào `backend/app/frontend`)
- `frontend/` ứng dụng Flutter cho sinh viên (Android emulator)
- `docs/TAGS.md` bộ thẻ Word; `Reading_v03_2386400966.docx` đề mẫu 100 câu (đáp án tạm = A)

## 1. Yêu cầu
Python 3.14 + [uv](https://docs.astral.sh/uv/), Node 20+, SQL Server (Express) + ODBC Driver 17, Flutter 3.x + Android emulator.

## 2. Backend + web giảng viên
```powershell
copy .env.example .env          # sửa SECRET_KEY / DATABASE_URL nếu cần
# Tạo database rỗng tên ToeicExam trong SQL Server (SSMS: CREATE DATABASE ToeicExam)
cd backend
uv sync
uv run alembic upgrade head     # tạo bảng (schema tham khảo: backend/schema.sql)
uv run python -m app.initial_data   # tạo tài khoản quản trị
cd web; npm install; npm run build; cd ..
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Mở http://localhost:8000 — đăng nhập `admin@example.com` / `Toeic@2386400966` (đổi trong `.env`).
Quy trình: **Import đề Word** → xem trước/sửa → **Xuất bản** → xem **Thống kê**. Test: `uv run pytest -q`.
Tài liệu API: http://localhost:8000/docs

## 3. Ứng dụng Flutter
Backend phải đang chạy và đề đã xuất bản (API sinh viên không cần đăng nhập).
```powershell
cd frontend
flutter pub get
flutter run        # emulator gọi http://10.0.2.2:8000
```

## 4. Quy tắc chính
Import all-or-nothing (lỗi thẻ/đáp án/đánh số → không lưu, trả danh sách lỗi); sinh viên chỉ thấy đề đã xuất bản; 75 phút, tự nộp khi hết giờ; chấm điểm phía server (đúng×5, tối đa 495).

## 5. Lỗi thường gặp
- Không kết nối DB: kiểm tra tên instance trong `DATABASE_URL` và driver ODBC 17.
- Cổng 8000 bận: tắt tiến trình uvicorn cũ.
- Emulator “không kết nối máy chủ”: backend chạy với `--host 0.0.0.0`.
