# DATA-12 — AI Agent dọn dẹp dữ liệu

Dự án cá nhân trong hai tuần đầu thực tập tại VSF. Tài liệu yêu cầu và lộ trình nằm trong [PRD.md](PRD.md), [spec.md](spec.md) và [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Chạy môi trường phát triển

Cài Docker Desktop, sau đó chạy từ thư mục gốc dự án:

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- API docs: http://localhost:8000/docs
- Health endpoint: http://localhost:8000/api/v1/health

API và worker dùng chung image backend; API chạy migration trước khi phục vụ traffic. PostgreSQL và file storage dùng Docker named volumes. Dừng stack bằng `docker compose down`.

Các biến backend có mẫu trong [`backend/.env.example`](backend/.env.example). Docker Compose cung cấp các giá trị phát triển mặc định.

## Chạy riêng từng phần trên Windows PowerShell

Trước tiên, mở PostgreSQL bằng Docker từ thư mục gốc dự án:

```powershell
docker compose up -d postgres
```

### Backend API

Mở terminal PowerShell riêng tại thư mục gốc dự án:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e .
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.api.main:app --reload --host 0.0.0.0 --port 8000
```

Để chạy worker skeleton trong terminal backend thứ hai:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m app.worker.main
```

### Frontend

Mở terminal PowerShell khác tại thư mục gốc dự án:

```powershell
cd frontend
npm ci
npm run dev
```

Frontend mở tại http://localhost:3000 và backend API tại http://localhost:8000. Lệnh backend áp dụng migration trước khi khởi động API; khi schema thay đổi, chạy lại `alembic upgrade head`.
