# App Chi Tiêu — PWA quản lý chi tiêu & công nợ cá nhân

## Cách làm việc

- Xưng hô: agent xưng **tao**, gọi Khoa là **mày** — luôn luôn (Khoa chốt 18/07, xem `AGENTS.md`).
- Giải thích như báo cáo cho sếp không chuyên IT — tránh jargon kỹ thuật.
- Đưa khuyến nghị rõ ràng, không liệt kê options trung lập.
- **Quy tắc vàng:** chỉ thay GIAO DIỆN, **không phá logic JS / chức năng đã hoàn thiện**. Khi áp
  thiết kế từ ngoài (vd Claude Design): tách "visual thuần (an toàn)" vs "cấu trúc (phải kiểm)".
- **Mô hình sếp–nhân viên:** Khoa học kinh tế, KHÔNG code, nhưng muốn *hiểu cái mình làm ra* và
  *nắm cốt lõi cách Claude hoạt động*. → Những việc dọn dẹp / sửa lỗi hợp lý thì **cứ chủ động làm**,
  KHÔNG cần hỏi từng cái nhỏ; đổi lại **bắt buộc ghi lại "làm gì + vì sao" vào `NHAT_KY.md`** (và cập
  nhật `CLAUDE.md` nếu đổi cấu trúc/quy ước). Tài liệu md = cách Khoa giám sát và học, không phải thủ tục.
- **Repo người khác/dự án khác trên máy:** chỉ sửa repo đang có đủ context; repo khác (lehai-tools,
  company-os, fb-auto-post...) thì **kiểm tra + báo cáo**, KHÔNG tự sửa source khi chưa nắm rõ.

## Tài liệu

- **CLAUDE.md** (file này) = hiến pháp ngắn: cách làm việc + cấu trúc + con trỏ. Đọc mỗi phiên — giữ gọn.
- **[NHAT_KY.md](NHAT_KY.md)** = nhật ký phát triển: vì sao đằng sau mỗi quyết định + bài học. Mỗi
  thay đổi đáng kể → ghi 1 mục (Vấn đề → Quyết định → Vì sao → Bài học). Mục mới lên **trên cùng**.

## Mục đích

App PWA quản lý **chi tiêu cá nhân + công nợ** (ai nợ mình, mình nợ ai). Mỗi người dùng có **Google
Sheet + Google Apps Script riêng** → dữ liệu độc lập, cá nhân hóa qua Sheet (tên người, hạng mục).
Phạm vi đã chốt: **nhập liệu + theo dõi + công nợ + dự toán tháng** (Khoa thêm dự toán 01/01/2027, thay
chốt cũ "hoạch định/định mức tự làm bằng Sheet").

---

## Kiến trúc

```
app-chi-tieu/
├── CLAUDE.md
├── NHAT_KY.md
├── deploy.ps1            ← deploy: copy pwa/* → force-push nhánh gh-pages
└── pwa/
    ├── index.html        ← TOÀN BỘ frontend (HTML + CSS + JS trong 1 file, vanilla, dark theme)
    ├── Code.gs           ← backend Google Apps Script (mỗi user tự deploy bản riêng)
    ├── sw.js             ← service worker, cache "chi-tieu-vNN"
    ├── manifest.json     ← PWA manifest (icon, theme tối, maskable)
    └── icon-192/512.png  ← logo (ví tím gradient, full-bleed maskable)
```

> Bản Flutter cũ (`flutter_app/`) và bot Telegram cũ (`apps_script/`) đã gỡ ngày 2026-06-22 — vẫn
> nằm trong git history nếu cần xem lại (xem [NHAT_KY.md](NHAT_KY.md)).

**Frontend** (`pwa/index.html`): JS render mọi thứ lúc chạy (đưa URL app cho công cụ không chạy JS
sẽ chỉ thấy vỏ trống). Font **Plus Jakarta Sans**. Hàm render then chốt ghi thẳng vào DOM cố định:
`renderBalance` (id `card-total`,`bar-avail`,`leg-*`...), `renderRows`, `renderDebts` (id `debt-net`
...), `renderStats` (id `stats-content`) → **xóa/đổi id các phần tử này = crash**.

**Backend** (`pwa/Code.gs`, API_VERSION 2): Web App, mỗi user tự deploy (Execute as Me, Anyone),
điền SHEET_ID. Token `chi_tieu_app_secret_2024`. Tự tạo + seed Sheet lần đầu (getConfig). Sheet 3 tab;
tab `to_nhap_lieu` cột: **Ngày | Tên | Phân loại | Hạng mục | Chi tiết | Số tiền | Đã thu | Ngày thu**.
**Dòng 2 của tab `danh_sach_ten` = chủ app (OWNER)**, app xoay theo.
**SỔ TRÊN MÁY (local-first, từ v60):** mỗi lệnh Apps Script ~3s sàn, lúc nguội 40–80s (đo 25/09),
nên frontend giữ bản sao cả sổ (`ct_book`), vẽ từ đó rồi `syncBook()` ở nền. Số liệu tính bằng
`local*` trong index.html = bản dịch 1-1 của `*Of` trong Code.gs → **sửa công thức phải sửa CẢ HAI**,
test mục 12 so hai bên. Lệnh ghi chạy nền (`saveInBackground`), xong thì chép dòng vừa ghi vào sổ
trên máy (`bookAddRows`/`bookEditRow` = bản dịch `addRow/addSplit/addFronted/editRow` → **sửa luật
ghi phải sửa CẢ HAI**, test mục 16) rồi ép đồng bộ. Gọi Google có hạn chờ: đọc 30s, ghi 90s.
**GHI NHANH (v72):** `quickItems` rút tối đa 8 khoản hay ghi từ sổ 120 ngày, `quickTap` điền form rồi gọi `submit0`; chỉ
vẽ lúc mở màn ghi, không vẽ lại khi đồng bộ. Test mục 18 + `tests/quick.browser.js`.
**ĐỐI SOÁT (v73):** `recCalc` so, `recFill` ghi bù phần thiếu (chi tiết `ghi bù đối soát`); `recLastKey` tính ngày nhắc từ
khoản bù + `ct_doisoat`. Test `tests/reconcile.browser.js`.
**THỐNG KÊ (v74):** kỳ xem ở hai ô ẩn `stats-month` (rỗng = cả năm) và `stats-year`; `stOpen(key)` nhảy vào một tháng.
`renderStats` vẽ, `stCats` hạng mục, `stYear` biểu đồ năm, `stMissing` ngày trống. Chỉ so kế hoạch khi tháng có trong
`S.budget.months`. Test mục 19 + `tests/stats-man.browser.js`.
**DỰ TOÁN (v67, bảng năm từ v68):** màn là bảng 12 tháng kiểu Sheet (`budYearData` tính, `drawBudget` vẽ), gõ thẳng vào ô, tự lưu; tab `du_toan` (Tháng yyyy-MM | Loại | Hạng mục | Số tiền), tự tạo khi lưu lần đầu. Trên máy là
`ct_budget`; `saveBudget` thay TRỌN một tháng nên gửi lại được, không trùng dòng. Thực chi luôn tính từ sổ, không lưu
ở tab này. Bảng là KẾ HOẠCH RIÊNG: Tồn đầu tự đặt (Loại `Tồn đầu`, `m.d`) thì cả bảng chạy từ số đó,
không dính số dư ví; chưa đặt thì nối từ sổ (số dư ban đầu + thu − chi, KHÔNG tính công nợ). Ô tháng này hiện số kế hoạch, không trộn số đã chi. Công thức `bud*` chỉ nằm ở index.html (Code.gs chỉ cất/đọc). Test mục 17 + `tests/budget.browser.js`.

---

## ⚠️ Bốn cái bẫy phải nhớ

1. **CSS = bộ utility class TỰ VIẾT, KHÔNG phải Tailwind đầy đủ.** Chỉ một số class màu được định
   nghĩa (vd có `bg-emerald-600`, KHÔNG có `bg-emerald-500`). Class chưa định nghĩa = vô tác dụng,
   âm thầm hỏng (đã từng làm thanh tiết kiệm mất màu). → Grep kiểm tra class trước khi dùng, hoặc
   dùng `style` inline cho chắc.
2. **App đã cài KHÔNG tự cập nhật icon/splash.** Android chốt WebAPK (icon + splash) lúc CÀI. Đổi
   icon/splash → người dùng phải **gỡ app & cài lại** mới thấy. Và **mỗi lần đổi UI BẮT BUỘC bump
   `chi-tieu-vNN` trong `sw.js`**, không service worker phục vụ bản cũ.
3. **`SEED_*` trong `Code.gs` (SEED_PEOPLE/SEED_CATS) = khuôn mẫu ban đầu, chỉ chạy 1 lần.** Code chỉ
   đổ SEED vào Sheet KHI tab CHƯA tồn tại (`if (!getSheetByName(...))`). Sau đó app LUÔN đọc live từ
   Sheet (`loadCats`/`loadPeople`). → Muốn thêm/sửa tên người, hạng mục, **TỪ KHÓA** → sửa thẳng tab
   `hang_muc`/`danh_sach_ten` trong **Google Sheet** (hoặc nút "Thêm…" trong app), KHÔNG sửa `SEED_*`
   (sửa SEED chỉ ảnh hưởng user MỚI tinh chưa có Sheet). Hiệu lực: `enterApp` nạp config 2 lần — cache
   (hiện nhanh) + 1 lần `getConfig` KHÔNG cache (dòng ~607) lấy tươi rồi vẽ lại chip → **sửa tay trong
   Sheet chỉ cần ĐÓNG & MỞ LẠI app 1 lần là có** (KHÔNG phải đợi hết TTL cache 1 ngày). Thêm qua nút
   trong app thì thấy liền (gọi `getConfig` tươi ngay).
4. **`pwa/Code.gs` trong repo ≠ bản backend ĐANG CHẠY.** Apps Script chạy bản dán tay vào IDE, không
   tự sync repo. Mọi sửa đổi backend chỉ có hiệu lực sau khi: mở Apps Script → dán đè `pwa/Code.gs`
   → Lưu → **Triển khai → Quản lý bản triển khai → sửa deployment CŨ → Phiên bản mới** (giữ nguyên
   URL, KHÔNG tạo deployment mới kẻo đổi URL). Sửa xong Code.gs trong repo phải NHẮC Khoa dán lại.
   **Riêng bản của Khoa (từ 01/01/2027):** khi Khoa giao thì Claude tự đẩy: `node tools/day-script.mjs` (chỉ xem), thêm
   `--that` để đẩy + phát hành trên link cũ. Tool tự cất bản cũ vào `apps-script/ban-cu/` và dừng nếu bản đang chạy
   bị sửa tay trên web. Mã dự án nằm ở `apps-script/` (ngoài git).

---

## Nguồn / vị trí (source of truth)

- **GitHub `tankfire4-dot/app-chi-tieu` = nguồn chính của GIAO DIỆN.** `master` = source code;
  `gh-pages` = bản chạy live tại `https://tankfire4-dot.github.io/app-chi-tieu/`.
- **`C:\Users\tankf\Desktop\agent_lab_khoa\projects\app-chi-tieu`** = bản làm việc trên máy (dời vào
  lab 16/07/2026, trước đó nằm ngoài Desktop). Sửa ở đây → commit + **push `master`** (agent được,
  từ 21/07, nếu repo đã bật Branch protection) → **`gh-pages` thì KHOA tự deploy**, agent không đụng.
- **Google Sheet + Apps Script của mỗi user = DỮ LIỆU.** KHÔNG nằm ở GitHub. Mất GitHub → giao diện
  sập (khôi phục được vì code có ở local + master + gh-pages) nhưng **dữ liệu vẫn an toàn** ở Google.
- **NGHIỆM THU trên dữ liệu thật — RIÊNG Claude Code được ĐỌC** (Khoa chốt 15/09/2026). Claude được
  gọi backend `/exec` **chỉ-đọc** (`getStats`, `getRows`, `getDebts`…) hoặc mở Sheet thật để **kiểm
  chứng bản chạy**. Ràng buộc: **chỉ Claude, KHÔNG Codex**; **chỉ ĐỌC — cấm GHI/SỬA/XÓA** dữ liệu
  thật; và **cấm nhét dữ liệu thật vào fixture test tự động** (test vẫn chạy fixture giả). Điều này
  **thay** câu "Cấm đọc/ghi dữ liệu Sheet thật để test" ở brief cũ
  (`handoff/task-app-chi-tieu-thong-ke.md` §9) — câu đó giờ chỉ còn áp cho **Codex** và cho việc **GHI**.

## Quy trình đổi giao diện

1. Sửa `pwa/index.html` (và/hoặc CSS, JS) trên máy.
2. **Bump cache** `chi-tieu-vNN` trong `pwa/sw.js`.
3. `git add` + commit lên `master`, rồi **push `master`** — được phép từ 21/07, với điều kiện repo
   đã bật Branch protection; chưa bật thì dừng ở commit local.
4. **`gh-pages` thì KHÔNG** — đó là app đang chạy thật. Ghi lệnh deploy vào `KHOA.md` →
   **Khoa tự chạy**. Lệnh phải ghi ĐẦY ĐỦ dạng này, vì máy Khoa khóa chạy script `.ps1`
   (`ExecutionPolicy` Restricted — gõ `.\deploy.ps1` trần là báo lỗi đỏ, đã vấp 26/07), và
   ghi **đường dẫn đầy đủ** chứ không phải `.\` (Khoa hay đứng ở thư mục lab, `.\` là lỗi thứ hai
   vấp cùng ngày). Script tự lấy `$PSScriptRoot` nên không cần `cd`:
   `powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\tankf\Desktop\agent_lab_khoa\projects\app-chi-tieu\deploy.ps1"`
   Agent không deploy, không `--force`, không xóa nhánh
   (luật CONG GITHUB 21/07, xem `agent_lab_khoa/AGENTS.md`).
5. Người dùng đóng/mở lại app 1–2 lần để service worker nhận bản mới.
