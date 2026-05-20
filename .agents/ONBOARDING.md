# 🚀 ONBOARDING — Thiết lập môi trường lần đầu cho Dev mới

> **Dành cho AI Agent đọc:** Đây là hướng dẫn thiết lập Graphify cho một developer mới vừa clone repo về lần đầu tiên.
> Hãy đọc file này và **thực hiện tuần tự từng bước** cho người dùng, không được bỏ qua bước nào.

---

## Bối cảnh

Dự án sử dụng **Graphify** để tạo Knowledge Graph (`graphify-out/`) từ toàn bộ mã nguồn.
Thư mục `graphify-out/` **không được commit lên Git** (đã có trong `.gitignore`), vì vậy mỗi dev cần tự sinh ra trên máy của mình.

Sau khi thiết lập xong, việc cập nhật graph sẽ **hoàn toàn tự động** thông qua Git Hooks — dev không cần làm thêm gì cả.

---

## Điều kiện tiên quyết

Trước khi bắt đầu, hãy kiểm tra:
- [ ] Đã clone repo về máy
- [ ] Đã chạy `npm install`
- [ ] Đã copy `.env.example` → `.env` và điền thông tin

---

## Bước 1 — Kiểm tra Python

Chạy lệnh sau để kiểm tra Python:

```powershell
python --version
```

**Nếu có Python (>= 3.9):** Tiếp tục Bước 2.

**Nếu KHÔNG có Python:** Tải và cài từ [python.org/downloads](https://www.python.org/downloads/) (chọn bản 3.13+).
Trong quá trình cài, **đánh dấu tick vào ô "Add Python to PATH"**.

---

## Bước 2 — Cài Graphify

```powershell
pip install graphifyy
```

Sau khi cài xong, sẽ có cảnh báo dạng:
```
WARNING: The script graphify.exe is installed in 'C:\Users\<tên>\AppData\...\Scripts'
which is not on PATH.
```

Nếu có cảnh báo này → thực hiện **Bước 3**. Nếu không → bỏ qua Bước 3.

---

## Bước 3 — Thêm Graphify vào PATH (nếu cần)

Copy đường dẫn từ cảnh báo ở Bước 2, sau đó chạy lệnh sau trong **PowerShell** (thay `<đường-dẫn>` bằng đường dẫn thực tế):

```powershell
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";<đường-dẫn>", "User")
```

Ví dụ thực tế:
```powershell
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Users\USER\AppData\Local\Packages\PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0\LocalCache\local-packages\Python313\Scripts", "User")
```

Sau đó **đóng và mở lại terminal** để nhận PATH mới.

Kiểm tra lại:
```powershell
graphify --version
# Expected output: graphify 0.8.x
```

---

## Bước 4 — Sinh Knowledge Graph lần đầu

Chạy lệnh sau tại thư mục gốc của dự án:

```powershell
npm run graphify
```

Lệnh này (`graphify update .`) sẽ phân tích toàn bộ dự án và tạo ra thư mục **`graphify-out/` tại root** (không phải trong src/) với:
- `graph.json` — toàn bộ nodes + edges
- `graph.html` — visualize đồ thị (mở bằng browser)
- `GRAPH_REPORT.md` — báo cáo tổng quan kiến trúc

Quá trình này mất khoảng **15–60 giây** tùy theo tốc độ máy.

---

## Bước 5 — Cài Git Hooks (tự động cập nhật graph)

```powershell
graphify hook install
```

Lệnh này cài 2 hooks:
- `post-commit` → tự chạy `graphify update src/` sau mỗi lần bạn commit
- `post-checkout` → tự chạy sau mỗi lần bạn `git pull` hoặc đổi branch

Từ bây giờ, `graphify-out/` của bạn sẽ **luôn tự động đồng bộ** với code — không cần làm gì thêm.

---

## Kiểm tra hoàn thành

Chạy lệnh sau để xác nhận mọi thứ hoạt động:

```powershell
graphify hook status
```

Expected output:
```
post-commit:  installed ✓
post-checkout: installed ✓
```

---

## Tóm tắt nhanh (cho dev đã có Python + PATH sẵn)

```powershell
pip install graphifyy
npm run graphify
graphify hook install
```

3 lệnh là xong. ✅
