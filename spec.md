# Đặc tả yêu cầu kỹ thuật — DATA-12

**Tên dự án:** AI Agent dọn dẹp và chuẩn hóa dữ liệu bẩn  
**Phiên bản:** 1.1  
**Trạng thái:** Đặc tả MVP — kiến trúc đã chốt  
**Tài liệu liên quan:** [PRD.md](PRD.md)

## 1. Mục đích và phạm vi

Tài liệu này quy định yêu cầu kỹ thuật và giao diện hệ thống cho MVP DATA-12. Sản phẩm nhận dữ liệu khách hàng dạng bảng, profile dữ liệu, phát hiện vấn đề và đề xuất luật làm sạch. Người dùng xem preview rồi duyệt hoặc từ chối trước khi áp dụng. Dữ liệu gốc luôn được giữ nguyên; kết quả được lưu thành artifact mới và có thể hoàn tác bằng cách quay lại phiên bản trước.

MVP hỗ trợ CSV và Excel `.xlsx`, một sheet/bảng cho mỗi phiên làm việc, domain hồ sơ khách hàng Việt Nam. JSON, ảnh/PDF, kết nối database, tự động gộp hồ sơ, semantic layer, lineage và phát hiện drift không thuộc phạm vi triển khai MVP.

## 2. Quy ước và nguyên tắc thiết kế

1. **LLM chỉ đề xuất.** LLM không được thực thi SQL, Python hoặc ghi dữ liệu trực tiếp.
2. **Thực thi xác định.** Preview và apply dùng chung rule engine, cùng phiên bản luật, từ điển và dữ liệu đầu vào.
3. **Duyệt trước khi apply.** Chỉ luật ở trạng thái `approved` mới được chạy toàn bộ.
4. **Không ghi đè nguồn.** File upload bất biến; mỗi lần apply sinh output mới.
5. **Không đoán dữ liệu mơ hồ.** Bỏ qua giá trị không đủ chắc chắn và báo số lượng cần xem lại.
6. **Mặc định riêng tư.** Nội dung ô dữ liệu không được ghi vào log ứng dụng; gửi mẫu cho LLM phải giới hạn, giảm nhận dạng và cấu hình được.

## 3. Kiến trúc hệ thống đã chốt

MVP dùng **modular monolith**: một codebase backend Python, chia package theo trách nhiệm nghiệp vụ; một frontend React riêng. Backend chạy thành hai process từ cùng image/codebase: API và worker. PostgreSQL là nguồn trạng thái chuẩn cho job; worker claim job bằng transaction `FOR UPDATE SKIP LOCKED`, không thêm Redis/Celery vào MVP. Cách này giữ được xử lý nền mà không phải vận hành thêm message broker.

```mermaid
flowchart LR
    U[Browser] -->|HTTPS JSON + multipart| FE[React + TypeScript]
    FE --> API[FastAPI API process]
    API --> APP[Application use cases]
    APP --> DB[(PostgreSQL)]
    APP --> FS[(File storage)]
    APP --> Q[(PostgreSQL job queue)]
    W[Worker process] --> Q
    W --> DOMAIN[Domain + deterministic rule engine]
    W --> DUCK[DuckDB processing]
    W --> FS
    W --> DB
    DOMAIN --> DICT[Versioned VN dictionary]
    APP --> AGENT[Agent proposal service]
    AGENT --> LLM[LLM provider adapter]
```

### 3.1 Quyết định công nghệ

| Lớp | Quyết định MVP | Không đưa vào MVP |
|---|---|---|
| Frontend | React + TypeScript + Vite; gọi REST API; polling trạng thái job | SSR/framework full-stack |
| API | FastAPI + Pydantic; REST JSON; OpenAPI | GraphQL |
| Persistence | PostgreSQL + SQLAlchemy 2 + Alembic | MongoDB hoặc nhiều database |
| File processing | DuckDB; `openpyxl` chỉ đọc workbook `.xlsx`; xử lý theo batch | Spark, pandas làm engine chính |
| Matching | RapidFuzz + từ điển CSV/JSON có version | Vector database, embedding search |
| Agent | Một service đề xuất luật có cấu trúc; provider adapter; workflow Python tường minh | Multi-agent, LangGraph bắt buộc |
| Jobs | Bảng job PostgreSQL; worker process dùng chung backend package | Redis, Celery, Kafka |
| Storage | Local volume trong dev; adapter tương thích S3/GCS khi deploy | Ghi file dữ liệu vào PostgreSQL |
| Packaging | Docker Compose cho frontend, API, worker, PostgreSQL | Kubernetes |

### 3.2 Quy tắc phụ thuộc

- `domain` không phụ thuộc FastAPI, PostgreSQL, DuckDB hay LLM SDK.
- `application` điều phối use case và chỉ phụ thuộc interface/port cùng domain.
- `infrastructure` hiện thực các port: PostgreSQL, file storage, DuckDB, LLM và từ điển.
- `api` chỉ parse request, gọi use case và định dạng response; không chứa logic làm sạch.
- `worker` nhận `job_id`, gọi application use case; không triển khai lại rule engine.
- Frontend chỉ gọi API, không được chứa logic chuẩn hóa quyết định kết quả.

## 4. Package diagram và cấu trúc code

```plantuml
@startuml
skinparam packageStyle rectangle

package "frontend" {
  package "app/pages" as FEApp
  package "features" as FEFeatures
  package "components" as FEComponents
  package "lib/api-client" as FEClient
  FEApp --> FEFeatures
  FEFeatures --> FEComponents
  FEFeatures --> FEClient
}

package "backend/app" {
  package "api/v1" as API
  package "worker" as Worker
  package "application/use_cases" as Application
  package "application/ports" as Ports
  package "domain" as Domain
  package "infrastructure/db" as DBAdapter
  package "infrastructure/storage" as StorageAdapter
  package "infrastructure/processing" as ProcessingAdapter
  package "infrastructure/llm" as LLMAdapter

  API --> Application
  Worker --> Application
  Application --> Domain
  Application --> Ports
  DBAdapter ..> Ports : implements
  StorageAdapter ..> Ports : implements
  ProcessingAdapter ..> Ports : implements
  LLMAdapter ..> Ports : implements
}

FEClient --> API : REST/JSON
DBAdapter --> PostgreSQL
StorageAdapter --> FileStorage
ProcessingAdapter --> DuckDB
LLMAdapter --> LLMProvider
@enduml
```

Sơ đồ module chi tiết (dùng Mermaid để xem dependency tổng thể):

```mermaid
flowchart TB
    subgraph Frontend[frontend/src]
      UI[app/pages]
      FEComponents[components]
      FEFeatures[features: datasets, profile, rules, jobs]
      FEApi[lib/api-client]
      UI --> FEFeatures
      FEFeatures --> FEComponents
      FEFeatures --> FEApi
    end

    subgraph Backend[backend/app]
      API[api: routes, dependencies, schemas]
      UseCases[application: commands, queries, services]
      Domain[domain: entities, enums, rule types, policies]
      Ports[application/ports: repositories, storage, profiler, llm]
      Infra[infrastructure: db, storage, duckdb, llm, dictionaries]
      Worker[worker: claim job, dispatch job]
      API --> UseCases
      Worker --> UseCases
      UseCases --> Domain
      UseCases --> Ports
      Infra -. implements .-> Ports
    end

    FEApi --> API
    Infra --> PG[(PostgreSQL)]
    Infra --> Files[(File storage)]
    Infra --> Engine[DuckDB + rule engine adapters]
    Infra --> Provider[LLM provider]
```

Đề xuất layout repo:

```text
frontend/
  src/
    app/                 # router, app shell
    components/          # component dùng chung
    features/
      datasets/          # upload, dataset list/detail
      profile/            # profile và findings
      rules/              # proposal, editor, preview, approve/reject
      jobs/               # job status, history, download, rollback
    lib/api-client/       # typed API client, auth/session
backend/
  app/
    api/v1/               # route handlers, request/response schemas
    application/          # use cases và orchestration
      ports/              # interface repository/storage/engine/agent
    domain/               # entities, enums, validation policies
      rules/              # DSL, validator, deterministic transforms
    infrastructure/
      db/                  # SQLAlchemy models, repositories, migrations
      storage/             # local và object-storage adapters
      processing/          # DuckDB, CSV/XLSX ingestion, profiling
      dictionaries/        # loader và versioned dictionaries
      llm/                 # provider adapter, prompt/schema
    worker/                # PostgreSQL job polling và dispatch
    config.py
  migrations/
  pyproject.toml
docker-compose.yml
```

Không tạo package/service riêng chỉ để bọc một hàm. Tách module theo ownership và interface ở trên; chỉ tách thành service độc lập nếu có yêu cầu scale hoặc deployment thực tế chứng minh cần thiết.

## 5. Luồng xử lý và ranh giới transaction

### Upload/profile

1. API xác thực user, validate đuôi và nội dung file, giới hạn size, tạo storage key UUID.
2. API lưu file nguồn bất biến, tính SHA-256, tạo dataset và job `profile` trong PostgreSQL.
3. Worker claim job, đọc file qua storage adapter, kiểm tra schema và profile bằng DuckDB.
4. Worker lưu schema/profile, cập nhật dataset/job status. API trả trạng thái qua polling.

### Proposal/preview/approve/apply

1. Proposal use case đọc profile và dữ liệu mẫu tối thiểu; gọi agent adapter. Kết quả phải validate theo Pydantic + Rule DSL.
2. Preview tạo job. Worker sử dụng đúng deterministic rule engine, rule version, input hash và dictionary version.
3. Approve ghi `approved_rule_hash`, `input_sha256`, `dictionary_version` và timestamp. Apply chỉ nhận đủ các giá trị này.
4. Worker tạo output tạm, xác thực hoàn tất rồi publish thành artifact; chỉ sau đó đánh dấu job thành công.
5. Lỗi worker không công bố output chưa hoàn chỉnh. Job retry phải idempotent theo job ID; file temp đặt theo job ID và được dọn khi lỗi.

Job queue claim pattern: transaction ngắn chọn một job `queued`, lock `SKIP LOCKED`, chuyển sang `running`, commit; thực thi file processing ngoài transaction; cuối cùng ghi kết quả trong transaction riêng. Không giữ transaction DB mở trong lúc chạy DuckDB hoặc gọi LLM.

## 6. Nguyên tắc package/API vận hành

- API process và worker process cùng dùng chung domain/application/infrastructure, nhưng entrypoint riêng (`app.api.main`, `app.worker.main`).
- Job API trả `202 Accepted`; frontend poll mỗi 1–2 giây khi chạy, dừng polling khi terminal state hoặc tab đóng.
- Use case nhận DTO/domain values, không nhận `Request`, `UploadFile`, SQLAlchemy model hoặc DuckDB connection trực tiếp.
- Repository trả entity/DTO, không để ORM model rò ra API.
- Tạo ID/hash ở application layer; lưu file qua `StoragePort` để đổi local sang cloud mà không sửa use case.
- Summary số liệu được tính từ output engine, không từ LLM.

## 7. Thứ tự triển khai để giữ tiến độ

Các giai đoạn là dependency order; cuối mỗi giai đoạn phải có luồng chạy được trong môi trường dev.

1. **Skeleton và data contract:** repo layout, Docker Compose, PostgreSQL migrations, health endpoint, frontend shell và API client.
2. **Upload và profile:** storage adapter, CSV/XLSX ingest, dataset status, worker PostgreSQL queue, profile UI.
3. **Rule engine không LLM:** Rule DSL, phone/whitespace/dictionary transforms, preview và summary xác định.
4. **Approval và audit:** state machine, approve/reject, stale approval check, apply output mới, history/rollback.
5. **Agent proposal:** LLM adapter trả schema; fallback deterministic templates; lỗi LLM không chặn luồng rule thủ công.
6. **Hardening/demo:** auth/ownership, giới hạn upload, thông báo lỗi, Docker runbook, dữ liệu demo và chỉ số đánh giá.

Không bắt đầu multi-agent, vector DB, lineage hay cloud deployment trước khi giai đoạn 1–4 chạy end-to-end.

## 8. Architecture Decision Records (ADR) MVP

| ADR | Quyết định | Lý do / hệ quả |
|---|---|---|
| ADR-001 | Modular monolith, không microservices | Ít deployment surface, domain modules vẫn tách rõ; phù hợp MVP và nhóm nhỏ |
| ADR-002 | PostgreSQL cho metadata và job queue | Một hệ thống lưu trạng thái; bỏ Redis/Celery, worker claim job bằng row locking |
| ADR-003 | DuckDB cho xử lý dữ liệu bảng | Một engine cho profile, preview và apply; code path nhất quán |
| ADR-004 | Rule DSL allowlist thay vì generated SQL | Chặn thực thi tùy ý, dễ validate, audit và tái lập |
| ADR-005 | Python workflow thay vì LangGraph trong MVP | State machine nhỏ, dễ debug; có thể chuyển khi thật sự cần graph persistence phức tạp |
| ADR-006 | File storage tách khỏi metadata DB | Giữ database gọn; source/output có thể chuyển local sang GCS/S3 qua adapter |
| ADR-007 | LLM chỉ tạo proposal | Deterministic engine chịu trách nhiệm mọi con số và biến đổi |

Thay đổi ADR cần ghi lý do, tác động tới package/API và cập nhật sơ đồ trước khi triển khai để tránh các nhóm làm lệch kiến trúc.

## 9. Môi trường và lệnh vận hành chuẩn

`docker-compose.yml` khởi chạy tối thiểu `frontend`, `api`, `worker`, `postgres`. API và worker dùng cùng image backend nhưng command khác nhau. Local storage mount vào volume riêng; PostgreSQL dùng named volume. Các service có health check; API chỉ nhận traffic khi migration/DB readiness hoàn tất.

Lệnh chuẩn dự kiến:

```bash
docker compose up --build
docker compose down
```

Không xóa volume bằng lệnh down mặc định; reset dữ liệu dev cần thao tác riêng và phải được ghi rõ trong README.

## 10. Actor và phân quyền

MVP có một vai trò nghiệp vụ: `user`. Mỗi user chỉ truy cập các dataset, đề xuất luật, job và artifact thuộc quyền sở hữu của họ. Backend phải kiểm tra quyền trên từng API; việc ẩn nút ở frontend không được xem là kiểm soát truy cập.

Hành động được ghi audit: upload, tạo đề xuất, sửa luật, duyệt, từ chối, apply, tải output và rollback. Ghi `actor_user_id`, thời gian UTC, đối tượng, hành động và metadata tối thiểu. Không ghi access token, secret hoặc toàn bộ giá trị dữ liệu vào audit.

## 11. Mô hình dữ liệu

Các bảng metadata tối thiểu:

### `users`

- `id UUID PRIMARY KEY`
- `email TEXT UNIQUE NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL`
- `status TEXT NOT NULL`

### `datasets`

- `id UUID PRIMARY KEY`
- `owner_user_id UUID NOT NULL REFERENCES users(id)`
- `source_name TEXT NOT NULL` — tên file hiển thị, đã làm sạch ký tự nguy hiểm
- `source_uri TEXT NOT NULL` — key nội bộ trong file storage
- `source_sha256 CHAR(64) NOT NULL`
- `source_format TEXT NOT NULL` — `csv` hoặc `xlsx`
- `selected_sheet TEXT NULL`
- `row_count BIGINT NULL`
- `schema_json JSONB NOT NULL`
- `status TEXT NOT NULL` — `uploaded|profiling|ready|failed|deleted`
- `created_at TIMESTAMPTZ NOT NULL`

### `profiles`

- `id UUID PRIMARY KEY`, `dataset_id UUID NOT NULL`
- `profile_json JSONB NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL`
- Dữ liệu gồm thống kê cột, kiểu suy luận, null count, distinct estimate/count, mẫu an toàn và findings.

### `rules`

- `id UUID PRIMARY KEY`, `dataset_id UUID NOT NULL`, `owner_user_id UUID NOT NULL`
- `column_name TEXT NOT NULL`
- `rule_type TEXT NOT NULL`
- `rule_config JSONB NOT NULL`
- `explanation TEXT NOT NULL`
- `confidence DOUBLE PRECISION NULL` — chỉ hiển thị, không thay thế validation
- `status TEXT NOT NULL` — `proposed|previewed|approved|rejected|applied|failed`
- `version INTEGER NOT NULL`
- `created_at`, `updated_at TIMESTAMPTZ NOT NULL`

### `jobs`

- `id UUID PRIMARY KEY`, `dataset_id UUID NOT NULL`, `rule_id UUID NULL`
- `job_type TEXT NOT NULL` — `profile|preview|apply|rollback`
- `status TEXT NOT NULL` — `queued|running|succeeded|failed|cancelled`
- `input_uri TEXT NOT NULL`, `output_uri TEXT NULL`
- `summary_json JSONB NULL`
- `error_code TEXT NULL`, `error_message TEXT NULL`
- `started_at TIMESTAMPTZ NULL`, `finished_at TIMESTAMPTZ NULL`

### `audit_events`

- `id UUID PRIMARY KEY`, `owner_user_id UUID NOT NULL`
- `entity_type TEXT NOT NULL`, `entity_id UUID NOT NULL`
- `action TEXT NOT NULL`, `metadata_json JSONB NOT NULL DEFAULT '{}'`
- `created_at TIMESTAMPTZ NOT NULL`

Xóa dataset phải đánh dấu trạng thái và xóa file theo chính sách retention; không cascade xóa audit cần thiết cho truy vết.

## 12. Rule DSL và hành vi chuẩn hóa

Rule chỉ được dùng các loại và config allowlist. Ví dụ:

```json
{
  "rule_type": "map_to_dictionary",
  "column_name": "province",
  "config": {
    "dictionary_id": "vn_provinces",
    "dictionary_version": "v1",
    "threshold": 92,
    "min_margin": 5,
    "ambiguous_action": "skip"
  }
}
```

Các loại rule MVP:

| `rule_type` | Config/đầu ra |
|---|---|
| `trim_whitespace` | Xóa whitespace đầu/cuối; tùy chọn gộp chuỗi whitespace liên tiếp |
| `normalize_phone` | Chuẩn hóa ký tự phân cách và prefix theo cấu hình; không bịa chữ số thiếu |
| `map_to_dictionary` | Match với dictionary/version; chỉ map nếu đạt threshold và margin; nếu không thì skip |
| `validate_email` | Chỉ gắn cờ hợp lệ/đáng ngờ; mặc định không tự sửa |

Backend validate `rule_type`, `column_name`, kiểu config, ngưỡng và dictionary version. Tên cột phải được xác nhận tồn tại trong schema dataset. Không nhận biểu thức code tùy ý hoặc chuỗi SQL do LLM tạo.

Mọi transform phải bảo toàn giá trị gốc khi input null/không hợp lệ/ambiguous, trừ khi rule định nghĩa rõ hành vi khác. Kết quả chuẩn hóa phải giữ nguyên kiểu dữ liệu phù hợp; output CSV/XLSX cần giữ tên cột và thứ tự cột.

## 13. Workflow và state machine

### Dataset

`uploaded → profiling → ready` hoặc `uploaded/profiling → failed`.

### Rule

`proposed → previewed → approved → applied`.

- Từ `proposed` hoặc `previewed`, user có thể `rejected`.
- User sửa config sẽ tạo version mới và đưa trạng thái về `proposed`.
- `approved` phải gắn với hash của rule config, input dataset hash và dictionary version.
- Khi bất kỳ hash nào thay đổi, approval cũ không còn hợp lệ; phải preview/duyệt lại.
- Apply lỗi chuyển rule/job sang `failed`; không đánh dấu `applied` một phần.

### Preview

Preview thực thi cùng transform code với apply trên mẫu xác định. Mẫu mặc định tối đa 1.000 dòng, chọn deterministically theo row order hoặc seed cố định. UI hiển thị số dòng mẫu và nhắc rõ preview không thay thế thống kê full-run. Summary preview gồm số dòng thay đổi, không đổi, skipped/ambiguous và tối đa 100 ví dụ trước/sau. Không trả toàn bộ dữ liệu mẫu vào LLM.

### Apply

Apply chạy trên toàn bộ dataset đã upload, tạo artifact mới, tính summary chính xác từ kết quả thực thi và lưu input/output URI cùng rule hash. Nếu job thất bại, output tạm phải bị dọn hoặc không được hiển thị như output hoàn chỉnh.

### Rollback

Rollback không sửa ngược file nguồn. Hệ thống chuyển dataset view/download về artifact trước đó hoặc tạo bản output mới từ input gốc và tập rule được giữ lại. Ghi audit event và liên kết với job apply đã rollback.

## 14. API contract

Prefix: `/api/v1`. JSON lỗi thống nhất:

```json
{"error":{"code":"INVALID_FILE","message":"File không được hỗ trợ.","details":{}}}
```

Endpoints MVP:

| Method / path | Mục đích |
|---|---|
| `POST /datasets` | Upload multipart; nhận `file`, `sheet_name` tùy chọn; trả dataset và job profile |
| `GET /datasets/{dataset_id}` | Metadata, trạng thái, schema và artifact hiện hành |
| `GET /datasets/{dataset_id}/profile` | Profile và findings |
| `POST /datasets/{dataset_id}/proposals` | Tạo đề xuất luật từ profile và giới hạn mẫu |
| `GET /datasets/{dataset_id}/rules` | Danh sách luật/trạng thái |
| `PATCH /rules/{rule_id}` | Sửa rule config; tăng version và vô hiệu hóa approval cũ |
| `POST /rules/{rule_id}/preview` | Tạo preview job |
| `POST /rules/{rule_id}/approve` | Duyệt version/hash đã preview |
| `POST /rules/{rule_id}/reject` | Từ chối kèm ghi chú tùy chọn |
| `POST /rules/{rule_id}/apply` | Chạy luật đã duyệt trên toàn dataset |
| `GET /jobs/{job_id}` | Poll trạng thái và summary job |
| `GET /datasets/{dataset_id}/history` | Audit/history theo dataset |
| `GET /jobs/{job_id}/download` | Tạo hoặc trả file output sau kiểm tra quyền |
| `POST /jobs/{job_id}/rollback` | Hoàn tác job apply thành công |
| `DELETE /datasets/{dataset_id}` | Xóa dataset và artifact theo policy |

API khởi tạo job trả `202 Accepted` cùng `job_id`. Frontend poll `GET /jobs/{id}`; có thể bổ sung SSE sau. Không cho phép client truyền filesystem path hoặc storage URI trực tiếp.

## 15. Upload và xử lý file

- Allowlist extension và xác minh nội dung file; không tin MIME type do client gửi.
- MVP giới hạn đề xuất: 25 MB hoặc 100.000 dòng, lấy ngưỡng nào chạm trước. Cấu hình được qua environment.
- CSV: hỗ trợ UTF-8/UTF-8 BOM; nếu không decode được thì trả lỗi hướng dẫn. Cho cấu hình delimiter khi autodetect thất bại.
- XLSX: chỉ `.xlsx`, giới hạn một sheet được chọn; từ chối macro-enabled formats.
- Từ chối file rỗng, thiếu header, header trùng/blank chưa được xử lý, hoặc file có cấu trúc không bảng.
- Header trùng phải được sửa/đặt alias ở ingest có thông báo cho user; không âm thầm ghi đè cột.
- File được đặt tên lưu trữ bằng UUID, không dùng tên người dùng làm path. Ngăn path traversal và kiểm tra quota.

## 16. Yêu cầu agent/LLM

- Input: profile đã giảm nhận dạng, danh sách column metadata, từ điển được chọn và mẫu tối thiểu cần thiết.
- Output: JSON theo schema `proposal`; bắt buộc có `rule_type`, `column_name`, `config`, `reason`, `examples`, `confidence`.
- Parse và validate bằng Pydantic; output không hợp lệ bị từ chối, không được thực thi.
- AI không tự phê duyệt, không gọi công cụ có quyền ghi file/DB và không truy cập dữ liệu ngoài dataset được cấp.
- Lưu model/provider, prompt version, rule output và thời gian xử lý trong metadata; không lưu secrets.
- Khi LLM lỗi/timeout, hệ thống vẫn cho phép profile và dùng rule templates xác định nếu có.

## 17. Bảo mật, riêng tư và audit

- Tất cả endpoint yêu cầu authentication; authorization theo `owner_user_id`.
- Giới hạn upload, request body, thời gian chạy và số preview rows.
- Chỉ serve/download artifact qua endpoint kiểm tra quyền hoặc URL ký hạn ngắn.
- Dùng TLS khi deploy; secrets đặt trong secret manager/environment an toàn.
- Log kỹ thuật chỉ ghi ID, trạng thái, thời lượng, mã lỗi và số lượng; tránh log raw cell values.
- Có thời hạn lưu file cấu hình được. Xóa file nguồn/output khi dataset bị xóa hoặc hết hạn; lưu sự kiện xóa trong audit nếu cần.
- Nội dung dữ liệu được xem là untrusted input; không dùng trực tiếp làm prompt instruction, SQL identifier hoặc filesystem path.

## 18. Khả năng quan sát và lỗi

Mỗi request/job có `request_id`/`job_id` để liên kết log. Job lưu trạng thái, thời lượng, số dòng đọc/đổi/bỏ qua và error code.

Mã lỗi tối thiểu: `UNSUPPORTED_FILE`, `FILE_TOO_LARGE`, `INVALID_FILE`, `INVALID_SCHEMA`, `DATASET_NOT_FOUND`, `RULE_INVALID`, `RULE_NOT_APPROVED`, `STALE_APPROVAL`, `JOB_FAILED`, `LLM_UNAVAILABLE`, `QUOTA_EXCEEDED`, `ACCESS_DENIED`.

Thông báo hiển thị cho người dùng không chứa stack trace, SQL nội bộ, đường dẫn máy chủ hoặc secrets.

## 19. Chỉ số và nghiệm thu kỹ thuật

Mỗi loại rule được đánh giá riêng trên tập dữ liệu tiếng Việt có nhãn. Báo cáo phải gồm precision, recall, false correction rate, skipped/ambiguous rate và số lượng mẫu. Báo cáo không được suy ra con số bằng LLM; số liệu lấy trực tiếp từ job summary.

MVP đạt nghiệm thu kỹ thuật khi:

1. Upload và profile được CSV/XLSX trong giới hạn cấu hình; lỗi file được trả mã và thông báo xác định.
2. Hệ thống đề xuất được rule schema hợp lệ cho phone, province và whitespace.
3. Preview thể hiện trước/sau và summary chính xác trên tập mẫu đã chạy.
4. Rule chưa approved hoặc approval stale không thể apply.
5. Apply sinh output mới, giữ nguyên source và summary khớp chính xác số dòng xử lý.
6. Audit truy được actor, rule version/hash, input hash, dictionary version và job.
7. Rollback làm cho artifact trước đó khả dụng và tạo audit event tương ứng.
8. User không thể đọc hoặc tải dataset/artifact của user khác.
9. LLM output sai schema, timeout hoặc unavailable không gây ghi dữ liệu.
10. Các con số UI lấy từ kết quả deterministic của job, không do LLM diễn giải/sáng tạo.

## 20. Cấu hình môi trường tối thiểu

```text
APP_ENV
DATABASE_URL
STORAGE_BACKEND=local|s3
LOCAL_STORAGE_ROOT (chỉ local)
MAX_UPLOAD_BYTES
MAX_ROWS
PREVIEW_ROWS
LLM_PROVIDER
LLM_API_KEY (secret, không commit)
LLM_MODEL
DATA_RETENTION_DAYS
```

Giá trị mặc định cho giới hạn dữ liệu phải được cấu hình tại runtime và hiển thị/ghi nhận khi tạo dataset để kết quả có thể tái lập.

## 21. Ngoài phạm vi và điểm mở

- RBAC nhiều vai trò ngoài user đơn lẻ.
- RLS trên warehouse doanh nghiệp; MVP chỉ phân quyền dataset trong ứng dụng.
- SQL AST, ước lượng chi phí truy vấn warehouse và lineage.
- Vector database; dictionary + deterministic fuzzy matching đủ cho use case MVP.
- Multi-agent; một workflow điều phối có bước người dùng duyệt là đủ.
- OCR, streaming drift, entity resolution và semantic metrics.

Các phần này chỉ được thêm khi có use case, nguồn dữ liệu, chính sách quyền và bộ đo riêng.
