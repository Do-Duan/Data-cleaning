# Kế hoạch triển khai DATA-12 theo giai đoạn

## Mục tiêu

Triển khai MVP DATA-12 theo từng phần, bắt đầu từ nền tảng và luồng dữ liệu cốt lõi, sau đó hoàn thiện AI đề xuất và đánh giá. MVP gồm upload CSV/XLSX, profile dữ liệu, đề xuất và preview luật, duyệt rồi áp dụng, lưu audit và hỗ trợ hoàn tác.

Repo hiện có giao diện React; một số trạng thái và dữ liệu trong giao diện đang là demo. Vì vậy, kế hoạch bắt đầu bằng việc nối frontend với backend thực.

## Giai đoạn 1 — Chốt nền tảng và hợp đồng dữ liệu

**Thời lượng:** Ngày 1–2

### Phần việc

- Tạo cấu trúc backend FastAPI theo modular monolith, cấu hình PostgreSQL và Docker Compose.
- Thiết lập migration, health endpoint và các trạng thái dataset/job/rule.
- Chốt schema request/response giữa frontend và API.

### Bàn giao

- Frontend gọi được API health.
- Có cấu hình chạy local cho frontend, API, worker và PostgreSQL.
- Hợp đồng API khớp với các màn hình và luồng MVP.

### Hoàn thành khi

Các thành phần khởi động được trong môi trường dev và API có thể ghi/đọc trạng thái cơ bản.

## Giai đoạn 2 — Upload, đọc file và profile

**Thời lượng:** Ngày 3–4

### Phần việc

- Hỗ trợ CSV và XLSX; với XLSX cho chọn một sheet.
- Kiểm tra file rỗng, tiêu đề, encoding và giới hạn kích thước/số dòng.
- Lưu file nguồn bất biến, tạo job profile trong PostgreSQL.
- Dùng worker và DuckDB để đọc bảng, tính thống kê cột và phát hiện vấn đề cơ bản.
- Nối giao diện upload, trạng thái xử lý, preview bảng và profile với API.

### Bàn giao

- Upload file thật và hiển thị tiến độ/trạng thái.
- Profile gồm kiểu cột, giá trị thiếu, số giá trị duy nhất và ví dụ phù hợp.

### Hoàn thành khi

Dữ liệu hợp lệ được profile; file lỗi trả thông báo có mã lỗi rõ ràng.

## Giai đoạn 3 — Rule engine và preview xác định

**Thời lượng:** Ngày 5–6

### Phần việc

- Xây Rule DSL allowlist cho `trim_whitespace`, `normalize_phone`, `map_to_dictionary`, `validate_email`.
- Nạp từ điển tỉnh/thành có phiên bản; đặt ngưỡng và bỏ qua trường hợp mơ hồ.
- Dùng chung rule engine cho preview và apply.
- Trả số dòng thay đổi, không đổi, bỏ qua và ví dụ trước/sau.
- Nối màn hình xem và chỉnh sửa đề xuất với API.

### Bàn giao

- Preview chạy trên mẫu dữ liệu thực.
- Không thực thi code hoặc SQL do AI sinh; mọi tham số luật được backend kiểm tra.

### Hoàn thành khi

Preview cho kết quả xác định, có giải thích và thống kê chính xác trên mẫu.

## Giai đoạn 4 — Duyệt, áp dụng, audit và hoàn tác

**Thời lượng:** Ngày 7–8

### Phần việc

- Hoàn thiện chuyển trạng thái luật: đề xuất → preview → duyệt/từ chối → áp dụng.
- Ràng buộc approval với phiên bản luật, hash dữ liệu đầu vào và phiên bản từ điển.
- Chạy apply trên toàn bộ dữ liệu và tạo artifact đầu ra riêng.
- Lưu actor, thời điểm, phiên bản, số dòng thay đổi và trạng thái job.
- Thêm lịch sử, tải file kết quả và rollback.

### Bàn giao

- Luồng hoàn chỉnh từ luật được duyệt đến file kết quả.
- Lịch sử biến đổi và thao tác hoàn tác trong giao diện.

### Hoàn thành khi

Luật chưa duyệt hoặc duyệt cũ không thể apply; file gốc không bị sửa; rollback khôi phục được artifact trước đó.

## Giai đoạn 5 — Tích hợp AI đề xuất luật

**Thời lượng:** Ngày 9

### Phần việc

- Tạo adapter LLM trả về đề xuất theo schema đã định.
- Giới hạn dữ liệu gửi đi và kiểm tra kết quả bằng Pydantic cùng Rule DSL.
- Bổ sung mẫu đề xuất xác định làm fallback khi LLM lỗi hoặc không khả dụng.
- Hiển thị lý do, ví dụ và độ tin cậy; AI không tự duyệt hay áp dụng luật.

### Bàn giao

- Đề xuất luật có cấu trúc, gắn với profile và có thể xem preview.
- Lỗi LLM không làm hỏng luồng profile hoặc xử lý thủ công.

## Giai đoạn 6 — Hoàn thiện demo và tiêu chí nghiệm thu

**Thời lượng:** Ngày 10

### Phần việc

- Hoàn thiện xác thực và quyền truy cập theo chủ sở hữu dataset.
- Thêm dữ liệu demo và hướng dẫn chạy.
- Chuẩn bị tập dữ liệu tiếng Việt có nhãn tối thiểu cho các nhóm luật chính.
- Ghi nhận precision, recall, false correction rate và tỷ lệ bỏ qua/mơ hồ.

### Bàn giao

- Demo chạy được từ upload đến tải kết quả và rollback.
- Runbook, dữ liệu demo và báo cáo đánh giá ban đầu.

### Hoàn thành khi

Các tiêu chí nghiệm thu MVP trong PRD/spec có thể được trình diễn và kiểm tra.

## Thứ tự ưu tiên nếu thời gian bị giới hạn

Ưu tiên hoàn thành **Giai đoạn 1–4** trước: đây là luồng sản phẩm cốt lõi và không phụ thuộc LLM. Giai đoạn 5 có thể dùng adapter/fallback đơn giản trong demo; giai đoạn 6 tập trung chứng minh dữ liệu được xử lý đúng, có thể truy vết và không tự động sửa khi chưa được duyệt.

Các mốc ngày giả định một người làm trong hai tuần và ưu tiên luồng end-to-end. Có thể chuyển kế hoạch này thành checklist theo ngày hoặc bảng phân công frontend/backend khi cần.

## Theo dõi tiến độ

### Giai đoạn 1 — Chốt nền tảng và hợp đồng dữ liệu

- **Trạng thái:** Đang thực hiện
- **Cập nhật:** 2026-12-21
- **Đã hoàn thành:** Tạo package layout; cấu hình dự án Python và Docker image; cấu hình Docker Compose cho frontend, API, worker và PostgreSQL; tạo Alembic migration ban đầu cho metadata; thêm health endpoint có kiểm tra DB; định nghĩa response lỗi chuẩn; thêm typed health API client và hướng dẫn chạy Docker Compose hoặc từng phần trên Windows PowerShell. Đã build/chạy API và worker qua Docker Compose; migration được áp dụng khi API khởi động; health endpoint trả `status=ok`, `database=ok`; API và worker đều healthy.
- **Tiêu chí hoàn thành:** Repo layout/package; Docker Compose cho frontend/API/worker/PostgreSQL; migration nền tảng; health endpoint có kiểm tra DB; frontend shell/API client; stack khởi động được và migration/health được xác nhận.
- **Phạm vi tiếp theo:** CRUD nghiệp vụ, upload và profile thuộc Giai đoạn 2. Tiêu chí endpoint ghi/đọc trạng thái đã được bỏ vì không nằm trong phạm vi Giai đoạn 1 đã chốt ở `spec.md`.
- **Tiếp theo:** Chạy build frontend và kiểm tra toàn bộ stack Compose để chốt Giai đoạn 1.
