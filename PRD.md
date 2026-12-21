# PRD — AI Agent dọn dẹp và chuẩn hóa dữ liệu bẩn

**Mã đề:** DATA-12  
**Phiên bản:** 1.0 — bản đề xuất  
**Lĩnh vực:** Dữ liệu doanh nghiệp  
**Người dùng chính:** Người dùng nghiệp vụ hoặc phân tích dữ liệu

## 1. Tóm tắt sản phẩm

Ứng dụng web giúp người dùng tải lên dữ liệu khách hàng dạng bảng, phát hiện các vấn đề chất lượng dữ liệu và nhận đề xuất luật làm sạch từ AI Agent. Người dùng xem trước thay đổi, duyệt hoặc từ chối từng luật trước khi áp dụng. Hệ thống giữ nguyên dữ liệu gốc, lưu lịch sử biến đổi và hỗ trợ hoàn tác.

AI Agent chỉ đề xuất luật và giải thích kết quả. Việc kiểm tra, thực thi, lưu dữ liệu và phân quyền được xử lý bởi các thành phần xác định trong hệ thống.

## 2. Vấn đề cần giải quyết

Dữ liệu khách hàng nhập tay thường không nhất quán về số điện thoại, địa chỉ, tỉnh/thành, cách viết hoa, khoảng trắng và dấu câu. Điều này làm khó việc lọc, tổng hợp, đối chiếu và lập báo cáo.

Các công cụ làm sạch thủ công thường khiến người dùng phải tự tìm lỗi, tự viết quy tắc và khó biết quy tắc đã thay đổi những dòng nào. Nếu biến đổi trực tiếp trên dữ liệu gốc, việc kiểm tra và khôi phục cũng khó khăn.

## 3. Mục tiêu

- Phát hiện các vấn đề chất lượng dữ liệu phổ biến trong bảng khách hàng Việt Nam.
- Đề xuất luật làm sạch có ví dụ và giải thích rõ ràng.
- Cho phép người dùng kiểm tra preview trước khi duyệt và áp dụng luật.
- Giữ dữ liệu gốc, ghi audit và hỗ trợ hoàn tác.
- Đo được độ chính xác của đề xuất trên tập dữ liệu gán nhãn.

## 4. Không nằm trong phạm vi MVP

- Nhận dạng dữ liệu từ ảnh hoặc PDF.
- Kết nối trực tiếp tới cơ sở dữ liệu doanh nghiệp.
- Tự động gộp các hồ sơ khách hàng thành một thực thể.
- Tự động áp dụng luật chưa được người dùng duyệt.
- Làm sạch đồng thời nhiều domain như khách hàng, sản phẩm, giao dịch và địa chỉ giao hàng.
- Phân tích lineage hoặc semantic layer tổng quát.
- Phát hiện drift trên luồng dữ liệu thời gian thực.

## 5. Người dùng và quyền hạn

### Người dùng

Một vai trò duy nhất trong MVP. Người dùng có thể:

- Tải lên dữ liệu.
- Chọn file, sheet và cột cần phân tích.
- Xem vấn đề được phát hiện.
- Xem, chỉnh sửa, duyệt hoặc từ chối luật.
- Áp dụng luật đã duyệt.
- Xem lịch sử và hoàn tác lần chạy.

Hệ thống ghi nhận tài khoản người thực hiện từng hành động để phục vụ audit.

### Admin — tùy chọn

Có thể bổ sung khi triển khai nhiều người dùng: quản lý tài khoản, cấu hình giới hạn upload và cập nhật từ điển chuẩn.

## 6. Phạm vi dữ liệu

### Domain MVP

**Hồ sơ khách hàng Việt Nam**, ví dụ:

```text
customer_id, full_name, phone, email, province, district, address
```

### Định dạng đầu vào

- **CSV:** bắt buộc.
- **Excel `.xlsx`:** bắt buộc, mỗi lần xử lý một sheet.
- **JSON/JSONL dạng phẳng:** có thể bổ sung sau MVP.
- **Ảnh, PDF, JSON lồng sâu, Parquet:** ngoài phạm vi MVP.

### Nguyên tắc dữ liệu

- Không ghi đè file gốc.
- Tạo file kết quả mới sau khi áp dụng luật.
- Mỗi lần chạy gắn với một phiên bản dữ liệu đầu vào và phiên bản luật.
- Người dùng có thể tải file kết quả và báo cáo thay đổi.

## 7. Luồng chính

1. Người dùng tải CSV hoặc Excel lên.
2. Hệ thống kiểm tra định dạng, kích thước, encoding, tiêu đề và cấu trúc bảng.
3. Hệ thống profile dữ liệu: kiểu cột, giá trị thiếu, giá trị phổ biến và các mẫu không nhất quán.
4. AI Agent đề xuất vấn đề và luật làm sạch.
5. Người dùng mở một đề xuất để xem giải thích, ví dụ và preview.
6. Người dùng có thể chỉnh sửa, duyệt hoặc từ chối luật.
7. Hệ thống kiểm tra luật đã duyệt và chạy trên toàn bộ dữ liệu.
8. Hệ thống lưu file đầu ra, thống kê, audit và thông tin hoàn tác.
9. Người dùng tải dữ liệu đã làm sạch hoặc hoàn tác lần chạy.

## 8. Yêu cầu chức năng

| ID | Yêu cầu |
|---|---|
| FR-01 | Cho phép tải lên CSV và Excel `.xlsx`. |
| FR-02 | Cho phép chọn sheet Excel và hiển thị preview ban đầu. |
| FR-03 | Kiểm tra file lỗi, file rỗng, bảng không có tiêu đề hoặc cấu trúc không hợp lệ. |
| FR-04 | Profile dữ liệu theo cột, gồm kiểu dữ liệu, số giá trị thiếu, số giá trị duy nhất và ví dụ phổ biến. |
| FR-05 | Phát hiện các vấn đề MVP: số điện thoại không nhất quán, tỉnh/thành không khớp từ điển, khoảng trắng thừa, định dạng email cơ bản và giá trị rỗng. |
| FR-06 | Đề xuất luật theo cấu trúc có thể kiểm tra, không chỉ trả về văn bản tự do. |
| FR-07 | Giải thích lý do đề xuất và hiển thị ví dụ giá trị trước/sau. |
| FR-08 | Cho phép chạy preview trên mẫu và xem số dòng dự kiến bị ảnh hưởng. |
| FR-09 | Cho phép người dùng chỉnh sửa, duyệt hoặc từ chối luật. |
| FR-10 | Chỉ luật đã duyệt mới được áp dụng trên toàn bộ dữ liệu. |
| FR-11 | Kiểm tra hợp lệ, phạm vi ảnh hưởng và quyền trước khi chạy. |
| FR-12 | Không sửa trực tiếp dữ liệu gốc; tạo file đầu ra riêng. |
| FR-13 | Ghi lại luật, phiên bản, người duyệt, thời điểm, số dòng thay đổi và trạng thái chạy. |
| FR-14 | Cho phép tải dữ liệu đầu ra và báo cáo thay đổi. |
| FR-15 | Cho phép hoàn tác bằng cách khôi phục phiên bản dữ liệu trước lần chạy. |
| FR-16 | Hiển thị trạng thái xử lý và thông báo lỗi có thể hiểu được. |

## 9. Loại luật trong MVP

### 9.1 Số điện thoại

- Loại bỏ khoảng trắng và ký tự phân cách được cho phép.
- Nhận diện dạng số điện thoại có mã quốc gia theo quy tắc đã cấu hình.
- Không tự điền hoặc đoán chữ số bị thiếu.
- Đưa trường hợp không chắc chắn vào trạng thái cần xem xét.

### 9.2 Tỉnh/thành

- Chuẩn hóa khoảng trắng và cách viết hoa.
- Đối chiếu với từ điển địa danh có phiên bản.
- Đề xuất giá trị chuẩn cho trường hợp gần khớp.
- Không tự thay thế khi nhiều ứng viên có độ tương đồng gần nhau.

### 9.3 Khoảng trắng và định dạng văn bản cơ bản

- Xóa khoảng trắng đầu/cuối.
- Chuẩn hóa khoảng trắng lặp.
- Không đổi dấu hoặc sửa chính tả tên riêng nếu chưa có luật và bộ kiểm thử phù hợp.

### 9.4 Email cơ bản

- Kiểm tra định dạng theo quy tắc cú pháp cơ bản.
- Gắn cờ giá trị đáng ngờ; không tự sửa phần địa chỉ email theo phỏng đoán.

## 10. Trải nghiệm người dùng và trạng thái luật

Mỗi đề xuất luật có một trong các trạng thái:

```text
Đề xuất → Đang xem preview → Đã duyệt → Đã áp dụng
                       ↘ Đã từ chối
```

Màn hình preview cần cho biết:

- Tên cột và luật dự kiến áp dụng.
- Giá trị cũ và giá trị mới.
- Số dòng được sửa, không đổi, bỏ qua hoặc cần xem xét.
- Cảnh báo trường hợp mơ hồ.
- Nút duyệt, từ chối hoặc chỉnh sửa luật.

## 11. Yêu cầu phi chức năng

### An toàn dữ liệu

- File gốc không bị ghi đè.
- File được cấp quyền truy cập theo phiên làm việc.
- Không đưa dữ liệu nhạy cảm vào log ứng dụng nếu không cần thiết.
- Có thể xóa file và phiên làm việc theo chính sách lưu trữ của ứng dụng.

### Tính đúng đắn và khả năng truy vết

- Cùng một dữ liệu, luật và từ điển phiên bản giống nhau phải cho kết quả nhất quán.
- Mọi thay đổi cần truy được về luật và phiên bản đã áp dụng.
- Kết quả preview phải dùng cùng logic biến đổi với bước apply.

### Hiệu năng

MVP nên xác định giới hạn file trước khi triển khai. Mốc khởi đầu đề xuất là file CSV/XLSX tối đa **25 MB hoặc 100.000 dòng**, tùy ngưỡng nào đến trước. Cần đo trên môi trường demo và điều chỉnh theo kết quả thực tế.

### Khả năng sử dụng

- Lỗi upload và lỗi xử lý phải nêu được nguyên nhân và cách khắc phục.
- Người dùng phải phân biệt rõ preview với dữ liệu đã áp dụng.
- Không có hành động áp dụng luật chỉ dựa trên đề xuất của AI.

## 12. Yêu cầu an toàn khi thực thi

- AI Agent không được thực thi trực tiếp SQL hoặc code do mô hình sinh ra.
- Luật được biểu diễn bằng các thao tác cho phép, ví dụ `trim_whitespace` hoặc `map_to_dictionary`.
- Backend kiểm tra schema, tham số và quyền trước khi chạy.
- Nếu hỗ trợ SQL ở giai đoạn sau, câu truy vấn phải được parse, giới hạn bảng/cột và ước lượng chi phí trước khi thực thi.
- Các trường hợp độ tin cậy thấp cần được bỏ qua hoặc gửi người dùng xem xét.

## 13. Chỉ số đánh giá

### Chỉ số cho luật làm sạch

- **Precision sửa đổi:** tỷ lệ giá trị đã sửa mà kết quả là đúng.
- **Recall phát hiện:** tỷ lệ giá trị lỗi được hệ thống phát hiện.
- **False correction rate:** tỷ lệ giá trị vốn đúng nhưng bị sửa sai.
- **Tỷ lệ đề xuất được người dùng duyệt.**

### Chỉ số sản phẩm

- Tỷ lệ upload thành công.
- Thời gian từ upload đến preview.
- Tỷ lệ lần chạy hoàn tất.
- Tỷ lệ hoàn tác.
- Số lỗi xử lý không được giải thích rõ.

Cần tạo tập dữ liệu gán nhãn tiếng Việt cho từng nhóm luật. Không dùng một benchmark duy nhất để đại diện cho chuẩn hóa số điện thoại, địa danh và phát hiện drift.

## 14. Kiến trúc đề xuất

```text
React + TypeScript
        │
      FastAPI
        │
 ┌──────┼───────────┐
 │      │           │
Agent  Rule Engine  Audit/API
 │      │           │
LLM   DuckDB     PostgreSQL
        │
   File storage
```

- **React + TypeScript:** upload, profile, preview và duyệt luật.
- **FastAPI + Pydantic:** API và kiểm tra dữ liệu đầu vào/đầu ra.
- **DuckDB:** profile và biến đổi CSV/Excel đã đọc vào bảng.
- **PostgreSQL:** người dùng, luật, phiên bản, audit và trạng thái chạy.
- **File storage:** giữ file gốc và kết quả.
- **RapidFuzz:** tạo ứng viên so khớp với từ điển chuẩn.
- **LangGraph tùy chọn:** điều phối workflow có bước dừng chờ người dùng; MVP có thể dùng workflow Python đơn giản.
- **LLM:** phân tích mẫu và tạo đề xuất có cấu trúc; không trực tiếp ghi dữ liệu.

## 15. Tiêu chí nghiệm thu MVP

MVP được xem là hoàn thành khi:

1. Người dùng tải lên được CSV và XLSX hợp lệ.
2. Hệ thống profile dữ liệu và hiển thị vấn đề trên ít nhất ba loại trường: số điện thoại, tỉnh/thành và văn bản có khoảng trắng bất thường.
3. Hệ thống tạo được đề xuất luật kèm ví dụ và giải thích.
4. Người dùng xem được preview và duyệt hoặc từ chối luật.
5. Luật bị từ chối không thể được áp dụng.
6. Luật đã duyệt tạo file đầu ra mới; file gốc vẫn giữ nguyên.
7. Hệ thống ghi được người duyệt, phiên bản luật, thời điểm và thống kê thay đổi.
8. Người dùng tải được kết quả và hoàn tác được lần chạy.
9. Có tập dữ liệu gán nhãn để tính precision, recall và tỷ lệ sửa nhầm.
10. Khi luật không đủ chắc chắn, hệ thống bỏ qua hoặc yêu cầu người dùng xem xét thay vì tự đoán.

## 16. Rủi ro và hướng giảm thiểu

| Rủi ro | Hướng xử lý |
|---|---|
| AI đề xuất luật không đúng | Dùng luật có cấu trúc, preview bắt buộc và duyệt thủ công |
| Sửa nhầm tên hoặc địa chỉ hợp lệ | Giới hạn domain, dùng từ điển phiên bản, đặt ngưỡng và hỗ trợ bỏ qua |
| Kết quả preview khác kết quả apply | Dùng chung một rule engine cho cả preview và apply |
| File Excel có nhiều sheet hoặc cấu trúc phức tạp | MVP yêu cầu người dùng chọn một sheet và giới hạn kiểu bảng hỗ trợ |
| Gộp bản ghi sai | Để entity resolution ngoài MVP |
| Không giải thích được thay đổi | Lưu giá trị cũ/mới, luật, phiên bản từ điển và thống kê áp dụng |

## 17. Lộ trình đề xuất

**Giai đoạn 1 — MVP:** CSV/XLSX, profile, ba nhóm luật, preview, duyệt/từ chối, apply, audit và hoàn tác.

**Giai đoạn 2 — Chất lượng đánh giá:** bộ dữ liệu tiếng Việt gán nhãn, dashboard chỉ số, cải thiện ngưỡng fuzzy và quản lý phiên bản từ điển.

**Giai đoạn 3 — Mở rộng:** JSON phẳng, phát hiện drift, entity resolution hoặc phân tích tác động lineage — mỗi nhánh cần mục tiêu và bộ đánh giá riêng.