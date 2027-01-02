# Nhật Ký Phát Triển — App Chi Tiêu

Sổ ghi **vì sao** — không phải lý do kỹ thuật khô khan mà là lý do thật đằng sau mỗi quyết định —
để sau này bất kỳ ai (kể cả một AI khác, hoặc chính Khoa) cầm repo lên đều hiểu được mạch suy nghĩ,
không phải đoán mò.

- **CLAUDE.md** = hiến pháp ngắn: cách làm việc + cấu trúc + nguồn (đọc mỗi phiên).
- **NHAT_KY.md** (file này) = sổ công trình: kể lại từng quyết định + vì sao + bài học (tra khi cần).
- Mục mới thêm lên **trên cùng** (mới nhất trước).

Mỗi mục theo khung: **Vấn đề → Quyết định → Vì sao → Bài học/Rủi ro.**

---

## 2027-01-02 — Bỏ khối "Khoản hay ghi" (v75)

**Quyết định:** gỡ hẳn khối nút làm ở v72 và phần tính của nó, không để lại công tắc ẩn. Khoa dùng thật một ngày rồi báo
không xài. Ghi khoản mới vẫn như trước v72.

**Kiểm:** đủ bộ test; thêm bài gõ số rồi bấm Ghi lại ở `tests/stats-man.browser.js` thay bài cũ đã gỡ.

**Bài học:** đoán từ sổ rằng khoản lặp nhiều thì cần nút bấm sẵn là chưa đủ; khối này còn đẩy bàn phím số xuống dưới.

---

## 2027-01-01 (tối) — Màn Thống kê mới, nối với Dự toán (v74)

**Vấn đề:** Thống kê chỉ so % với thu nhập, không biết còn được tiêu bao nhiêu; có khối Công nợ trùng màn Công nợ.

**Quyết định:** hai màn hai việc. Dự toán = cả năm dạng bảng. Thống kê = tiền đi đâu, xem tới từng khoản.
- Xem tháng: hạng mục so với kế hoạch (còn / vượt / ngoài kế hoạch), "còn được chi", số ngày chưa ghi gì.
- Xem cả năm: một biểu đồ cột 12 tháng, cột đặc là sổ thật, nét đứt là kế hoạch; bấm cột rồi "Xem tháng".
- Bấm tên tháng trong bảng Dự toán nhảy sang Thống kê tháng đó, bỏ tấm trượt cũ.
- Bỏ: Công nợ cần thu, so tháng trước, chi trung bình ngày, mục "Tất cả năm". Giữ Tiết kiệm %, Cần xem lại.

**Vì sao:** số mỗi ngày chỉ tính Tiền ăn, vì chia tiền trọ ra từng ngày là số ảo. Ngày trống đặt đầu màn vì sổ thiếu thì số
bên dưới chưa đủ tin. Chỉ tháng đã LẬP dự toán mới đem ra so, số điền sẵn tạm tính thì không. Trung bình tháng bỏ
tháng đang chạy dở.

**Kiểm:** node (mục 19) và 5 bài Chromium đạt hết, thêm `tests/stats-man.browser.js`; phá thử 15 chỗ đều bị bắt; chạy trên
sổ thật (chỉ đọc) 8 tháng của 2026 khớp thu, chi với bảng Dự toán.

**Bài học:** chạy trên sổ thật ngày mùng 1 mới lòi ra cảnh "tháng này chưa có dòng nào", dữ liệu bịa không nghĩ tới.

---

## 2027-01-01 (tối) — Đối soát: nút ghi bù + nhắc lần cuối (v73)

**Vấn đề:** màn Đối soát đã báo lệch nhưng Khoa vẫn phải tự tính rồi tự ghi khoản "ko rõ".

**Quyết định:** thiếu tiền thì có nút "Ghi bù <số lệch>", ghi vào Không xác định với chi tiết "ghi bù đối soát". Dư tiền chỉ
báo, vì thường là quên ghi thu hoặc có người trả nợ chưa tick, bù bừa sẽ che lỗi công nợ. Thẻ số dư có dòng "Đối soát lần
cuối", quá 7 ngày thì vàng. Code.gs không đổi.

**Vì sao:** khoản bù nằm ở Không xác định nên tự vào mục "Cần xem lại", nhớ ra thì sửa. Ngày đối soát lấy từ khoản bù trong
sổ và lần khớp (`ct_doisoat`, chỉ nhớ trên máy đó), nên lưu hỏng hay hoàn tác thì ngày tự lùi. Đang lưu khoản khác thì chưa
so, tránh lệch giả; sổ đổi lúc đang mở thì tính lại và từ chối số cũ.

**Kiểm:** Chromium 63/63 (`tests/reconcile.browser.js`) + 49/49 + 77/77 + 30/30, node 210/210; phá thử 9 chỗ đều bị bắt.

**Bài học:** một kết quả có hai nguồn thì phải kiểm riêng từng nguồn, không thì nguồn này che nguồn kia hỏng.

---

## 2027-01-01 (tối) — Nút ghi nhanh khoản hay ghi (v72)

**Vấn đề:** đọc sổ thấy số khoản cá nhân giảm đều từ tháng 5 tới tháng 12 trong khi tiền ăn không giảm, cuối năm có
khoản gộp nhiều ngày. Ghi thưa thì dự toán và thống kê đều sai theo.

**Quyết định:** đầu màn ghi có tối đa 8 nút, tự rút từ sổ 120 ngày gần nhất (`quickItems`). Giá lặp lại thì bấm là ghi
luôn rồi về Trang chủ, hoàn tác bằng nút sẵn có. Mỗi lần một giá (BHX) thì nút viền đứt, chỉ điền tên + hạng mục chờ gõ
số. Đang gõ dở một số thì nút nào cũng chỉ điền tên. Code.gs không đổi.

**Vì sao:** không bắt Khoa tự cài danh sách. Lần ghi gần nặng hơn nên đổi giá thì nút đổi theo. Hạng mục lấy theo đa số vì
"xăng" từng có lần ghi nhầm sang Tiền ăn. Bấm nút đi qua đúng `submit0` nên không có luật ghi thứ hai. Nút chỉ vẽ lúc mở
màn: vẽ lại khi đồng bộ về sẽ đổi chỗ ngay dưới ngón tay.

**Kiểm:** node 210/210, Chromium 49/49 (`tests/quick.browser.js`) + 77/77 + 30/30; phá thử 11 chỗ đều bị bắt.

**Bài học:** phá thử phải có một bản KHÔNG phá để đối chứng; lượt đầu bài kiểm chết vì bản sao thiếu file mà trông như bắt
được lỗi. Trước khi đề xuất tính năng phải tra app đã có chưa: "Chốt ví" trùng phần lớn với màn Đối soát có sẵn.

---

## 2027-01-01 (tối) — Bỏ công nợ khỏi tồn của bảng dự toán (v71)

**Vấn đề:** Khoa bảo tra lại toàn bộ số liệu app và Sheet. Sổ, số dư ví, công nợ, Thống kê, Dự toán khớp nhau; chỉ tồn các
tháng cũ trong bảng dự toán thấp hơn đúng bằng tiền đang cho mượn, vì app trừ nợ hiện tại lùi về mọi tháng.

**Quyết định:** tồn của bảng = số dư ban đầu + thu − chi, không tính công nợ. Ví = tồn này − tiền đang cho mượn.
Code.gs không đổi.

**Vì sao:** dự toán chỉ tổng hợp và lập kế hoạch năm; nợ hôm nay không liên quan tới tồn của nửa năm trước.

**Kiểm:** node 203/203, Chromium 77/77 + 30/30; chạy trên sổ thật (chỉ đọc): tháng đầu bắt đầu đúng số dư ban đầu, cuối
T12/2026 bằng ví cộng công nợ ròng.

**Bài học:** đổi cách neo số thì so với bảng cũ của Khoa ở tháng ĐẦU, không chỉ tháng cuối.

---

## 2027-01-01 (tối) — Dự toán tách khỏi số dư ví, tự đặt Tồn đầu (v70)

**Vấn đề:** Khoa chỉ ra dự toán là kế hoạch riêng, lấy tồn từ số dư ví hiện tại là không hợp lý.

**Quyết định:** hàng Tồn đầu tháng gõ được. Đặt ở tháng nào thì từ tháng đó trở đi chạy theo số đó (gạch chân vàng);
xóa trống thì về tính tự động. Chưa đặt tháng nào thì tạm lấy từ ví (chữ nghiêng, có dòng nhắc). Ô tháng này hiện đúng
số kế hoạch, chi vượt chỉ tô đỏ. Tháng đã qua vẫn là số thực tế, tính tiếp từ tồn đầu đã đặt.

**Vì sao:** v68 trộn kế hoạch với thực tế trong cùng một ô nên kế hoạch tự đổi khi chi tiền. So kế hoạch với thực tế
để ở tấm chi tiết tháng. Tồn đầu lưu loại riêng `Tồn đầu` để không bị cộng nhầm vào Thu → **Code.gs có đổi**, phải đẩy
Apps Script TRƯỚC giao diện.

**Kiểm:** node 203/203, Chromium 77/77 + 30/30. Phá thử 4 chỗ; một chỗ lúc đầu lọt vì bài kiểm gõ trùng số cũ, đã sửa.

**Bài học:** bảng kế hoạch thì đừng tự ý nối vào số dư thật.

---

## 2027-01-01 (tối) — Kéo ngang chép số + hoàn tác (v69)

**Vấn đề:** Khoa quen kéo góc ô sang ngang như trên Sheet. Điền/kéo đổi nhiều tháng một lúc mà chưa có đường quay lại.
(Lương T2–T12 bằng 0 trong ảnh là Khoa CỐ Ý để trống, không phải lỗi.)

**Quyết định:** ô đang chọn có nút ở góc, kéo ngang là chép số, dừng ở tháng nào cũng được; điện thoại kéo sát mép thì
bảng tự cuộn. Thêm "Hoàn tác" (Ctrl+Z), mỗi lượt kéo/điền/gõ là một bước. Chỉ kéo ngang, chưa kéo dọc.

**Vì sao:** lúc kéo chỉ tô ô, thả tay mới ghi, nên bấm Esc giữa chừng không đổi gì. Hoàn tác giữ trong lần mở màn này,
trả cả tháng về số trước đó rồi lưu lên Sheet như thường.

**Kiểm:** node 192/192, Chromium 71/71 (chuột ở 1366, cảm ứng ở 320 và 393), Thống kê 30/30. Phá thử 3 chỗ
đều bị bắt; một đoạn phòng xa phá đi vẫn đúng nên đã gỡ.

**Bài học:** chỗ nào sửa được nhiều ô một lúc thì phải có hoàn tác ngay từ đầu.

---

## 2027-01-01 (tối) — Đẩy Apps Script bằng clasp, khỏi dán tay

**Vấn đề:** v68 lên rồi nhưng app báo "Apps Script đang là bản cũ": phần Code.gs của v67 chưa được phát hành, agent
lại bảo Khoa khỏi dán mà không kiểm.

**Quyết định:** Khoa giao agent tự làm. Thêm `tools/day-script.mjs`: tải bản đang chạy về, chỉ đẩy khi nó trùng một bản
trong git, cất bản cũ, phát hành trên đúng link cũ.

**Kiểm:** link thật trước khi đẩy trả "Unknown action: getBudget", sau khi đẩy trả danh sách rỗng (chưa lưu dự toán nào);
số dư trước và sau trùng nhau. Bản triển khai 12 → 13.

**Bài học:** trước khi nói "không phải dán lại" thì gọi thử link thật một lệnh chỉ đọc.

---

## 2027-01-01 (tối) — Dự toán đổi thành BẢNG CẢ NĂM (v68)

**Vấn đề:** bản v67 vừa deploy, Khoa chê hai điều: khó điền nhanh (mở tấm trượt, cuộn 16 ô, bấm Lưu) và chỉ
nhìn được 1 tháng, trong khi dự toán của Khoa là nhìn cả năm như trên Sheet.

**Quyết định:** thay hẳn bằng bảng 12 tháng: tồn đầu, thu, chi, tồn cuối, cột cả năm; hàng tháng + cột tên + hàng
tồn cuối đứng yên khi cuộn. Gõ thẳng vào ô, không có nút Lưu. Máy tính: Enter/Tab/mũi tên/Esc như Sheet.
Điện thoại: bàn phím số riêng. Nút "Điền tới tháng 12" thay cho kéo ô. Bấm tên tháng mở chi tiết đã chi/còn lại.

**Vì sao:**
- Tháng đã qua là thực tế, tháng này trở đi là dự toán. Ô tháng này mà đã chi vượt thì hiện số đã chi, tô đỏ, để
  cột nào cũng cộng đúng: đầu + thu − chi = cuối.
- Neo ở số dư khả dụng hiện tại rồi tính lui/tới, nên không cần lưu tồn từng tháng. Tiền đang cho mượn được trừ
  ở mọi cột, ghi một dòng trên bảng.
- Cột "tạm tính" (chữ nghiêng) là trung bình; sửa một ô thì cả cột đó chốt theo số đang thấy.
- Số tồn hiện sẵn khi vào màn (v67 che sẵn là vướng), rời app thì che lại.
- Ngừng gõ 1,5 giây mới gửi. Code.gs KHÔNG đổi so với v67.

**Kiểm:** node 189/189; Chromium 49/49 ở 320, 393, 1366 + 30/30 màn Thống kê. Ảnh chụp bắt được nút đổi năm bị bóp dẹp mà bộ thử
bỏ sót → đã thêm phép đo. Chưa chạy trên điện thoại và Apps Script thật.

**Bài học:** Khoa đưa ảnh bảng năm ngay từ đầu mà vẫn bị cắt thành màn từng tháng cho "hợp điện thoại". Thay một thứ
đang dùng thì giữ cách nhìn cũ trước, rồi mới thêm cái hay; và cho xem mẫu trước khi làm.

---

## 2027-01-01 — Màn Dự toán: điền sẵn, theo dõi, dự kiến tồn (v67)

**Vấn đề:** Khoa lập dự toán bằng tab `quan_ly_tai_chinh` trên Sheet, app không có. Bảng đó lệch ở 3 chỗ:
hạng mục chưa chi bị lấp bằng định mức, khoản thiếu hạng mục bị bỏ sót, tiền đang cho mượn không trừ.

**Quyết định:** thêm màn Dự toán trong app (không làm tool riêng vì thực chi đã nằm sẵn ở đây), lưu ở tab
mới `du_toan`. Ba phần: điền sẵn theo trung bình 6 tháng trọn gần nhất; từng hạng mục đã chi/còn lại/vượt;
dự kiến tồn tháng này + 5 tháng tới.

**Vì sao:**
- Khoản hiếm (có ở chưa tới nửa số tháng, như một lần trả nợ lớn) điền 0 kèm ghi chú, không chia đều: chia đều
  thì tháng nào cũng gánh một khoản không có thật.
- Dự kiến tồn = khả dụng + còn phải thu − còn phải chi (từng hạng mục, vượt thì còn 0). Dự toán và thực chi
  không bao giờ trộn vào một ô như bảng cũ. Tiền cho mượn không giả định sẽ thu về, ghi riêng một dòng.
- Khoản thiếu hạng mục có dòng riêng, bấm sang Thống kê để chọn.
- Số tồn che chung công tắc với con mắt trang chủ, vì từ nó suy ngược ra được số dư.
- Lưu thẳng vào máy rồi gửi nền; `saveBudget` thay trọn tháng nên gửi lại được khi mạng lỗi.

**Kiểm:** node 177/177 (28 mới), Chromium 18/18 + 30/30; phá thử 6 chỗ thì cả 6 đều đỏ. Chạy công thức trên bản
xuất Sheet thật (chỉ đọc): khả dụng khớp số cộng độc lập. CHƯA chạy trên Apps Script thật.

**Rủi ro:** phải dán lại `Code.gs` thì dự toán mới lên Sheet; chưa dán thì màn vẫn chạy, số giữ trên máy và
có dòng nhắc. Tab `quan_ly_tai_chinh` giữ số gõ tay 05/2025–04/2026 không có trong sổ app: ẩn, đừng xóa.

---

## 2026-10-26 (tối) — Nút con mắt che số trên thẻ số dư (v66)

**Vấn đề:** Đổi định danh (v65) đã lên thật mà Chrome Xiaomi vẫn không cài được app → app vẫn chạy
trong tab, ai mở Chrome là thấy số. Khoa bỏ hướng cài app, cũng không cần PIN kiểu app ngân hàng:
chỉ cần che số tổng bằng con mắt, muốn xem thì bấm.

**Quyết định:** thẻ số dư mặc định CHE 4 con số (số dư, Khả dụng, Công nợ, Tài sản thực) thành
chấm; con mắt cạnh chữ "Số dư khả dụng" bấm để hiện/che. Rời app (thoát Chrome, tắt màn, chuyển tab)
→ tự che lại. Mở trang lần mới cũng che. Các màn khác (Lịch sử, Thống kê, Công nợ) giữ nguyên.

**Vì sao:** che bằng CSS (`.money-hidden .money` cỡ chữ 0 + chấm `::after`) nên `renderBalance` và
các id không đổi — đúng quy tắc vàng. Nút có `stopPropagation` để bấm mắt không mở Đối soát.
Không lưu trạng thái "đang hiện" vào máy: lần mở nào cũng bắt đầu bằng che.

**Rủi ro:** thanh màu khả dụng/công nợ vẫn hiện tỉ lệ (không có số). Kiểm bằng Playwright: mặc định
che, bấm hiện, giả rời app che lại, không mở Đối soát; test 149/149, browser 30/30.

---

## 2026-10-26 — Đổi định danh app để cài lại được trên Xiaomi (v65)

**Vấn đề:** Icon Chi Tiêu trên máy Khoa (Redmi 23053RN02A, Android 15, Chrome 155) chỉ là lối tắt
mở tab trình duyệt → mở Chrome đọc truyện thì tab sổ chi tiêu hiện ra trước mặt người khác. Gỡ đi
cài lại thì Chrome báo "ứng dụng đã được cài đặt", bấm Mở thì "không thể mở ứng dụng". Cắm adb đọc
log: `cr_WebApkValidator: WebApk validation failure - WebAPK is not a single APK`, trong khi máy
KHÔNG còn gói WebAPK nào của Chi Tiêu (gói duy nhất là khảo sát hiện trường, mở vẫn chạy). Chrome
nhớ một bản cài cũ hỏng theo địa chỉ app; khởi động lại Chrome không hết.

**Quyết định:** manifest thêm `id` + đổi `start_url` sang `/app-chi-tieu/?app=2`, ghi rõ `scope`.
Bump `chi-tieu-v65`. Không đụng index.html/Code.gs.

**Vì sao:** Chrome nhận diện app theo `id` (thiếu thì lấy `start_url`). Định danh mới = app mới
trong mắt Chrome → hiện lại nút "Cài đặt ứng dụng", bỏ qua bản ghi cũ hỏng. Không xóa dữ liệu site
(sổ trên máy có thể còn dòng chưa đồng bộ). `?app=2` vô hại: service worker so khớp trang bỏ phần `?`.

**Rủi ro:** người đã cài bản cũ (nếu có) sẽ thấy 2 app — gỡ bản cũ. Cài lại chưa kiểm trên máy thật
lúc ghi mục này.

---

## 2026-09-29 → 06/10 — Lưu xong số đổi ngay, Google treo không kẹt app, mở app bằng bản lưu (v64)

**Vấn đề (Khoa nêu):** "dạo này hơi chậm" — cụ thể là **số lâu cập nhật, lưu lâu**. Soát (Codex + Claude,
chỉ đọc) ra 3 chỗ app tự cộng thêm thời gian chờ ngoài cái sàn ~3s/lệnh của Google:

1. Một lần Lưu = **2 lượt Google nối đuôi**: lệnh ghi, rồi tải lại CẢ sổ — số dư chỉ đổi sau lượt 2.
   Google nguội thì mỗi lượt 20–40s → cả phút mới thấy số.
2. `api()` **không có hạn chờ**. Một lượt treo giữ `_syncing` mãi → mọi màn bám lượt đó, "đang đồng
   bộ…" đứng tới khi tắt hẳn app; nút lưu khi sửa khoản quay mãi.
3. Service worker **đợi mạng trước**, bản lưu chỉ dùng khi mạng BÁO LỖI. Mạng chập chờn không báo
   lỗi mà treo → app đã cài vẫn đứng màn chờ. Font Google (chặn vẽ trang) không được lưu luôn.

**Quyết định:**

- Lệnh ghi thành công → **chép luôn dòng vừa ghi vào sổ trên máy** (`bookAddRows`, số dòng lấy từ
  Google trả về) và vẽ lại ngay; tải cả sổ vẫn chạy nền để chép đè bản thật. Dòng dựng trên máy y
  hệt Code.gs `addRow/addFronted/addSplit`. Sửa khoản (`bookEditRow`) cũng vậy, theo đúng luật
  `editRow` (đổi chủ ↔ người khác thì đổi phân loại + "Đã thu"). Chưa có sổ trên máy hoặc backend cũ
  (2 lệnh rời) → giữ dòng tạm "Đã lưu" như trước.
- Hạn chờ: **đọc 30s** rồi thử lại (lượt bị bỏ vẫn đánh thức Google nên lượt sau thường nhanh),
  **ghi 90s** và vẫn **không tự thử lại** (chống ghi trùng) — hết hạn thì toast "xem danh sách".
- `sw.js`: trang + font Google **lấy bản lưu trả ngay, tải bản mới ở nền**. Hệ quả: bản deploy mới
  hiện ở **lần mở kế tiếp** (trước là ngay lần đầu nếu mạng tốt). Bump `v64`.
- **Không đổi backend** — Code.gs giữ nguyên, không phải dán lại.

**Vì sao:** Không làm Google nhanh hơn được; chỉ bỏ được những lần app bắt người dùng ngồi chờ
Google không cần thiết. Dòng vừa ghi thì app đã biết hết nội dung + số dòng, chờ tải lại cả sổ chỉ
để thấy lại chính nó.

**Rủi ro:** hạng mục do Google tự dò (khi không chọn chip) có thể lệch vài giây tới lượt đồng bộ —
máy dò bằng `matchHM`, Google bằng `autoHM`. Số dư/tiền không phụ thuộc hạng mục.

**Bằng chứng:** `tests/stats.test.mjs` **148/148**. Mục 16 mới: 5 kiểu ghi, dòng máy dựng == dòng
Code.gs thật ghi (từng trường) + số dư == `getBalance` **trong lúc đồng bộ còn treo**; sửa khoản;
Google không trả lời → đọc bỏ cuộc sau 3 lượt, ghi 1 lượt không thử lại; service worker với mạng ì.
Thử phá 4 chỗ (bỏ chép vào sổ, bỏ sửa trên máy, bỏ hạn chờ, service worker về đợi mạng) → cả 4 đỏ.
Test cũ 14.2 đổi theo hành vi mới (có sổ thì không còn dòng tạm). Sheet giả thêm `setValue` — trước
đó mọi lệnh `editRow` trong test lỗi ngầm.

**Bổ sung 06/10 (phiên tiếp quản, trước khi commit):** Khoa hỏi "có phải vì dữ liệu nhiều nên
chậm?" — không: soát 27/09 đã thử 10 năm sổ vẫn < 0,01s; chậm là do chờ Google + 3 chỗ trên, mà
bản v64 nằm chưa commit từ 29/09 nên điện thoại vẫn chạy v63. Soát lại diff, bắt thêm 1 lỗ: CSS
font Google nạp bằng `<link>` không `crossorigin` → phản hồi "opaque" (`ok=false`) → không bao giờ
vào bản lưu, mạng ì vẫn chặn vẽ. `sw.js` nhận cả opaque; test 16.4 cũ tự nhét sẵn font vào bản lưu
nên không thấy → thêm test opaque (gỡ sửa → đỏ). Node **149/149**, `stats.browser.js` **30/30**.
**Đo đầu-cuối Chromium** (server cục bộ chạy Code.gs thật trên Sheet giả, mỗi lệnh trễ 5s như
Google; service worker thật): | | v63 (đang chạy) | v64 | — Lưu xong số dư đổi: **10,1s → 5,0s**
(đúng 1 lượt Google); mở lại app khi mạng ì: **treo >15s → 0,1s**; font trong bản lưu: **0 → 2**.
Dòng vừa ghi hiện đầu danh sách đúng ngày; số dư khớp sau lượt đồng bộ thật.

---

## 2026-09-27 (chiều) — Sửa khoản cũ ngay trong app + "Cần xem lại" + Họ trả giúp đúng hạng mục

**Vấn đề (Khoa nêu):** (a) chi "Tiền ăn" hay bị thành "Cơm nước", phải sửa tay; (b) khoản ở tháng xa
(vd tháng 7) sai tiền/thiếu thông tin thì không sửa được trong app — Trang chủ chỉ có tháng này, khoản
trong Thống kê bấm không mở gì — nên phải vào Google Sheet lọc tay.

**Soát (sổ thật, chỉ đọc):** (a) chỉ xảy ra ở "Bạn nợ họ → Họ trả giúp": tên người khác nên app hiện
chip nhóm Cho mượn, rồi `addFronted` ghi CẢ 2 dòng chung 1 hạng mục → dòng chi cá nhân mang "Cơm nước".
Sổ thật còn 2 dòng như vậy (cả 2 có cặp dòng nợ đúng dấu hiệu). Tổng ~12 dòng đáng nghi: 1 thiếu hạng
mục, 2 sai nhóm, 2 dòng 99đ, 7 "Không xác định".

**Quyết định (Khoa duyệt cả 3):**

1. Khoản trong Thống kê (mọi tháng/năm) bấm được → cùng bảng chi tiết/sửa như Trang chủ (có chốt
   verify tên + số tiền). Vẽ lại sau khi sửa giữ nguyên các hạng mục đang mở (`data-k`).
2. Khối **"Cần xem lại"** đầu màn Thống kê, thu gọn mặc định, quét CẢ SỔ: thiếu hạng mục, hạng mục
   không thuộc nhóm của dòng, |số tiền| < 1.000đ, "Không xác định". Chỉ chạy khi đã có cấu hình thật.
   Tối đa 30 dòng hiện một lúc.
3. `hmList0()` = một chỗ quyết định chip tab Ghi; "Họ trả giúp" dùng nhóm Cá nhân. Dòng nợ lấy
   `subDebt` (app dò trong nhóm Cho mượn); Code.gs `addFronted` nhận `subDebt`, thiếu thì tự
   `autoHM(detail, "Cho mượn/ Ứng")` — **cần dán lại Code.gs**. Bump `v62`.

**Bằng chứng:** `tests/stats.test.mjs` **108/108** (mục 15: chip, 2 dòng ra Sheet qua Code.gs thật,
backend thiếu subDebt, 4 loại dấu hiệu, bấm khoản tháng 7 → đúng dòng). Gỡ từng phần → đỏ đúng mục
(riêng "app không gửi subDebt" vẫn xanh vì backend tự dò ra cùng kết quả — hai lớp đỡ nhau).
`tests/stats.browser.js` 30/30. Chromium bấm thật: khối Cần xem lại → mở hạng mục → bấm khoản tháng 7
→ Sửa → bảng sửa đúng số tiền/hạng mục; vẽ lại vẫn giữ mục đang mở; không lỗi trang.

---

## 2026-09-27 — Soát tăng trưởng (4–5 dòng/ngày trong nhiều năm) + sửa 3 lỗi

**Soát:** nhịp thật ~150 dòng/tháng (~1.800/năm). Dựng sổ giả 1/3/5/10 năm chạy app thật trên
Chromium (`scratch` sieu-tai.js, đã xóa sau phiên): 10 năm = 18.265 dòng → Trang chủ/Công nợ/Thống kê
tháng < 0,01s, "Tất cả năm" 0,22s (điện thoại ước ~1s). Sổ trên máy 3,7 triệu ký tự; trần localStorage
Chromium đo được ~5,2 triệu ký tự → **đầy sau ~14 năm** (đầy thì app vẫn đúng, chỉ mất lợi thế mở nhanh —
lúc đó đổi sang IndexedDB hoặc nén định dạng). Mạng: Google gzip, cả sổ ~11KB/lần đồng bộ.

**Sửa (Khoa giao "sửa cả 3"):**

1. **Kẹt tháng khi app chạy nền qua ngày mùng 1:** `S.curMonth` chỉ đặt lúc mở app → ghi ngày mùng 1
   không hiện ở Trang chủ (kể cả dòng "Đang lưu"). `drawHome`/`renderRows` luôn lấy tháng hiện tại;
   mở lại từ nền thì vẽ lại ngay.
2. **"Đang lưu…" còn sau khi Sheet đã nhận** (Google chậm 32–43s ngày 27/09): lưu xong dòng đổi thành
   "✓ Đã lưu · đang đồng bộ", ở lại tới khi một lượt đồng bộ BẮT ĐẦU SAU lúc lưu mang bản thật về
   (`savedSeq`); đồng bộ hỏng thì dòng vẫn ở đó chứ không biến mất như chưa ghi.
3. **Rác bộ nhớ v58/v59** (cache lệnh lẻ, có bản ~140KB, không ai xóa): `cleanOldCache()` lúc mở app,
   chỉ giữ sổ + cache cấu hình. Liệt kê khóa bằng `length/key(i)` chuẩn.

Bump `v61`. **Bằng chứng:** `tests/stats.test.mjs` **94/94** (mục 14 tái hiện đúng 3 lỗi; gỡ từng bản
sửa → đỏ đúng mục). `tests/stats.browser.js` 30/30. Chromium: rác 140KB bị dọn khi mở app, nhãn
"Đã lưu" hiện khi đồng bộ còn treo.

---

## 2026-09-25 (tối) — Sổ trên máy (local-first): vẽ ngay, hỏi Google sau

**Vấn đề:** v59 đã deploy, đo lại thật: Trang chủ 4–5s, Thống kê 3,5–4,5s lúc Google "ấm"; lúc nguội
44–87s hoặc Google trả trang "Không tìm thấy trang". Khoa hỏi "vậy app sẽ mãi như vầy à?" — đúng,
chừng nào app còn phải hỏi Google trước khi vẽ thì sàn 3s + cú giật là của Google, app không chữa được.

**Quyết định (Khoa duyệt):** app giữ **bản sao toàn bộ sổ** trên máy (`localStorage` `ct_book`,
709 dòng ≈ 140KB). Mọi màn vẽ NGAY từ bản này; `syncBook()` gọi `getRows scope=all` ở nền rồi vẽ
lại. Số dư/thống kê/công nợ tính trên máy bằng `localBalance/localStats/localDebts/localRows` —
bản dịch 1-1 của `balanceOf/statsOf/debtsOf/rowsOf` trong Code.gs. Google Sheet vẫn là sổ gốc, mọi
lệnh ghi vẫn đi thẳng lên Sheet. **Không đổi backend** (dùng `getRows scope=all` có sẵn từ v58).

- Đồng bộ: vừa đồng bộ < 30s thì chuyển màn không hỏi lại; sau lệnh ghi thì ép đồng bộ; lượt cũ về
  muộn bị bỏ (số thứ tự lượt) để không đè số trước-khi-ghi lên số sau-khi-ghi; mở lại app từ nền
  (`visibilitychange`) cũng đồng bộ.
- Xóa / Hoàn tác / Đánh dấu đã thu sửa luôn sổ trên máy y như Sheet (xóa thì dồn số dòng lên) nên
  thay đổi hiện liền, đồng bộ sau chép đè bằng bản thật.
- Dòng "Cập nhật HH:MM" ở Trang chủ + Công nợ; mất mạng thì "Chưa đồng bộ được · số lúc HH:MM".
- Bonus: khối "7 ngày qua" đọc cả sổ (trước chỉ có dòng tháng này → đầu tháng mất mấy ngày cuối
  tháng trước).
- Frontend thôi dùng `getHome`/`getStatsBundle` (vẫn để ở backend, test dùng làm đối chiếu). Bump `v60`.

**Vì sao:** chỗ chậm là chờ Google, không phải tính toán; bỏ chờ trước khi vẽ là cách duy nhất giữ
được Sheet mà hết lag. Sổ nhỏ (vài trăm dòng/năm) nên chép cả sổ về máy nhiều năm nữa vẫn nhẹ.

**Rủi ro:** số trên máy có thể cũ hơn Sheet vài giây (vừa sửa tay trong Sheet) — có dòng "Cập nhật"
để biết. Lần mở ĐẦU TIÊN trên máy (chưa có sổ) vẫn phải đợi Google (đo 29–73s lúc nguội). Chỗ nguy
nhất là công thức dời xuống máy → khóa bằng test so hai bên.

**Bằng chứng:** `tests/stats.test.mjs` **86/86**, trong đó mục 12 so máy vs Code.gs trên sổ mẫu +
400 dòng ngẫu nhiên × mọi tháng/năm; mục 13 chặn lượt đồng bộ cũ đè. Thử phá 5 chỗ (số dư tính cả
nợ đã thu, bỏ ngày bắt đầu, sai thứ tự duyệt, bỏ chặn lượt cũ, bỏ nghỉ 30s) → cả 5 đỏ.
`tests/stats.browser.js` **30/30**. **Nghiệm thu trên backend thật, chỉ đọc** (Chromium, route chặn
mọi lệnh ghi): 709 dòng, số dư + thống kê 4 kỳ + công nợ máy tính **khớp 100%** Google; mở lại app
0,3–0,5s ra số (màn chào cố ý giữ 0,9s nên mắt thấy ~1,4s), Công nợ 0,04s, Thống kê 0,05s.

---

## 2026-09-25 — App lag: bớt số lần gọi Apps Script + lưu nền

**Vấn đề:** Khoa thấy app "dạo này lag", hỏi có nên chuyển hẳn sang Apps Script. Đo thật backend
(chỉ đọc, 2 vòng): **mỗi lệnh ~3s sàn** dù Sheet chỉ 709 dòng; lúc nguội giật lên **23–42s**
(getDebts 23s, getRows scope=all 42s). Sheet nhỏ, nên thủ phạm là **phí mỗi lần gọi**, không phải
dữ liệu. Trang chủ gọi 2 lệnh NỐI ĐUÔI (~6s), Thống kê 4 lệnh, bấm Lưu phải đứng đợi 3–5s.

**Quyết định:**

- **Không** chuyển giao diện sang Apps Script (HtmlService): app VỐN đã dùng Apps Script làm
  backend, chuyển thì vẫn chờ đúng cái máy đó, lại mất cache/offline/icon cài máy.
- Backend thêm 2 lệnh gộp, đọc Sheet **1 lần**: `getHome` (dòng tháng + số dư) và `getStatsBundle`
  (tổng kỳ + tháng trước + dòng kỳ + công nợ). Công thức tách ra hàm chung (`rowsOf`, `statsOf`,
  `debtsOf`, `balanceOf`) — lệnh lẻ cũ cũng đi qua đó nên hai đường không lệch được. `getSS()` mở
  Sheet 1 lần/lượt chạy thay vì 4–6 lần.
- Frontend: Trang chủ 2 lệnh → 1, Thống kê 4 → 1. **Lưu nền**: bấm Ghi là form đóng ngay, khoản
  hiện mờ "Đang lưu…" trên cùng; lỗi thì toast 7s nêu rõ khoản nào + tải lại danh sách để tự nhìn.
- **Backend chưa dán vẫn chạy:** gặp "Unknown action" thì lùi về lệnh lẻ (Trang chủ giờ gọi song
  song thay vì nối đuôi) và nhớ trong phiên để không tốn thêm lệnh hỏng. Lỗi "Unknown action" không
  thử lại (trước đây lệnh đọc tự thử 3 lần — 3 × 3s vô ích). Bump `v59`.

**Vì sao:** Mỗi lệnh là một lần Google khởi động script, nên cắt số lệnh mới là cắt thời gian;
tối ưu vòng lặp trên 709 dòng gần như không đổi gì. Lưu nền an toàn vì lệnh ghi vẫn KHÔNG tự thử
lại, Hoàn tác vẫn chỉ hiện khi đã có số dòng thật.

**Rủi ro còn lại:** lỗi mạng có thể về SAU khi Sheet đã ghi → toast bảo "xem danh sách, chưa có
thì ghi lại" chứ không khẳng định "chưa lưu". Cú giật 20–40s lúc Google nguội thì app không chữa
được — chỉ đỡ vì giờ ít lệnh hơn và Lưu không bắt đứng đợi.

**Bằng chứng:** `tests/stats.test.mjs` **70/70** (thêm: lệnh gộp = y hệt lệnh lẻ, backend cũ lùi
đúng + không thử lại, lưu nền hiện "Đang lưu" trước khi backend trả lời / lỗi không ghi trùng).
Thử phá: bỏ chặn thử lại → đỏ; đợi lưu xong mới đóng form → test treo không ra ĐẠT.
`tests/stats.browser.js` **30/30**. Chụp Chromium màn "Đang lưu…" 393px: không lỗi trang.

---

## 2026-08-30 — Thống kê: % phải trên THU NHẬP, và "Tất cả năm" phải đọc đủ sổ

**Vấn đề (Khoa nêu, Codex chẩn, Claude soát lại tận dòng — cả 3 đúng):**

1. **% trả lời sai câu hỏi.** Khoa hỏi "ăn uống chiếm mấy phần lương tôi?", app lại trả lời "ăn
   uống chiếm mấy phần tiền tôi đã tiêu" — mỗi khối chia cho tổng của chính nó (`totalCaNhan` /
   `totalChoMuon`). Thu 10tr, tiêu 5tr (ăn 2, nhà 3) → app ghi ăn **40%**, nhà **60%**, cộng luôn
   tròn 100%. Chính cái 100% tròn trịa đó là dấu hiệu chia sai.
2. **"Tất cả năm" chỉ xem được 500 giao dịch.** Frontend xin `getRows limit=500`, backend còn chốt
   cứng `Math.min(limit, 500)` và lấy từ `last - limit + 1` — tức 500 dòng **mới nhất**, nên cắt
   đúng phần **cũ nhất**, im lặng không báo.
3. **Nửa trên và nửa dưới màn đọc hai quyển sổ khác nhau.** Cùng lúc đó `getStats` nhận `year=''`
   rồi backend tự đoán `p.year || năm hiện tại` → thẻ tổng chỉ cộng năm nay, trong khi khối hạng
   mục lấy 500 dòng vắt qua nhiều năm. Tử số một kỳ, mẫu số một kỳ.

**Quyết định:**

- Hai khối hạng mục chia cho `d.totalIncome` của **đúng kỳ đang xem**. Badge được phép vượt 100%
  (đó là cảnh báo thật: tiêu quá thu), nhưng bề rộng thanh kẹp `0..100%` để không tràn thẻ.
  Thu nhập `<= 0` → badge `—`, thanh `0%` (cấm NaN/Infinity). Thêm chú thích nhìn thấy được
  **"% trên thu nhập kỳ đang xem"** ở cả hai khối.
- Thêm **hợp đồng phạm vi `scope=all`** cho cả `getRows` và `getStats`. "Tất cả năm" phải nói rõ
  bằng cờ, KHÔNG dùng `year=''` để backend đoán. Caller cũ không truyền cờ thì hành vi y như trước
  (getRows giữ limit mặc định, getStats vẫn mặc định năm hiện tại) — không biến mọi màn thành tải
  toàn Sheet.
- `loadStats` chỉ vẽ từ cache khi **có đủ cặp** (tổng + rows), và không nuốt lỗi của `getRows` nữa.
- Công nợ vẫn chia trên tổng nợ; Tiết kiệm và "so tháng trước" giữ nguyên công thức. Bump `v58`.

**Vì sao làm vậy:**

- Chia trên tổng khối thì các % luôn cộng thành 100% — nó chỉ mô tả cơ cấu chi, không bao giờ trả
  lời được câu hỏi Khoa thật sự hỏi. Đổi **mẫu số**, giữ nguyên tử số và cách gom, nên không phải
  thiết kế lại công nợ.
- Cờ `scope=all` tường minh chặn được cả một lớp lỗi: hễ frontend im lặng thì backend đoán, mà mỗi
  API đoán một kiểu là hai nửa màn hình lệch nhau. Không đoán nữa thì không lệch được.
- Cache nửa vời rất dễ xảy ra: `cacheSet` nuốt lỗi hết quota localStorage im lặng, mà bộ all-years
  thì to. Thiếu rows mà vẫn vẽ = màn có thẻ tổng còn hạng mục trống trơn, nhìn như kỳ đó không tiêu
  gì — sai nguy hiểm hơn là báo lỗi.

**Bằng chứng:** `tests/stats.test.mjs` **44/44** (Node built-in, nạp và chạy chính `Code.gs` +
khối `<script>` của `index.html` trong `node:vm`, Sheet giả và DOM giả, `fetch` giả nối hai đầu —
không chép công thức vào test). Đã **thử phá 3 lần để chứng minh test không phải bù nhìn**: trả mẫu
số về tổng khối → đỏ 8 chỗ và tái hiện đúng con số 40%/60% cũ; trả frontend về `limit:'500'` → đỏ;
tắt `scope` ở backend → đỏ 4 chỗ, `Legacy` biến mất y như bệnh cũ.
`tests/stats.browser.js` **30/30** ở 320/393/412px bằng Chromium có sẵn (ảnh `tests/anh-qa/`).

**Bài học / Rủi ro:**

- **Đo DOM đạt không có nghĩa là mắt thấy đúng.** Lần chụp đầu ra nguyên màn splash mà 30 phép đo
  vẫn xanh: `go('stats')` tự gọi `loadStats()`, nó chạy sau và đè lên màn vẽ tay. Phải cắm fixture
  vào `window.fetch` rồi để app tự chạy đường thật, và luôn MỞ ẢNH RA NHÌN.
- `.screen` là `position:fixed; overflow-y:auto` → `fullPage: true` **không** với tới phần cuộn bên
  dưới; phải cuộn `#s-stats` rồi chụp nhịp hai.
- **Lỗi có sẵn, CHƯA sửa (ngoài phạm vi mẻ này):** ở 320px, số trong hai thẻ tổng bị cắt cụt khi
  tiền từ 8 chữ số trở lên (`numSize` chỉ hạ cỡ khi chuỗi ≥ 11 ký tự). Khối "Chi tiêu 7 ngày qua"
  đọc `S.rows` = rows **tháng hiện tại**, nên mấy ngày đầu tháng nó mất phần cuối tháng trước.
- **`pwa/Code.gs` trong repo ≠ bản đang chạy** (bẫy #4, `CLAUDE.md`): sửa xong phải dán tay vào
  Apps Script rồi sửa deployment CŨ → Phiên bản mới, nếu không thì "Tất cả năm" vẫn hỏng như cũ.

---

## 2026-07-26 — Thống kê: cột % lệch ra ngoài ở dòng có tên hạng mục dài

**Vấn đề:** Khoa chụp màn Thống kê trên điện thoại: dòng "Học tập/ Phát triển bản thân" có
`1.090.000 13%` **thò ra bên phải**, không thẳng hàng với cột % của 8 dòng còn lại (thanh tiến độ
của dòng đó cũng dài hơn). Chỉ lỗi thẩm mỹ, nhưng nhìn là thấy gợn.

**Nguyên nhân (đã đo, không đoán):** khối bọc mỗi dòng hạng mục là `<div class="flex-1">` — thiếu
`min-w-0`. Trong flexbox, một ô con mặc định **không được co nhỏ hơn nội dung tối thiểu của nó**
(`min-width:auto`). Tên hạng mục dài → ô đó tự nống rộng ra khỏi thẻ thay vì để tên bị cắt bớt →
số tiền + % bị đẩy lệch sang phải. Số đo ở bề rộng 380px: 8 dòng kết thúc tại x=343, riêng dòng
"Học tập" tại x=356,3 (thò 13,3px). Ở 320px thì 5/9 dòng lệch — càng màn hẹp càng loạn.

**Quyết định:** thêm `min-w-0` vào 3 chỗ trong `renderStats`/khối công nợ (Chi tiêu cá nhân, Cho
mượn/Ứng, dòng "Công nợ cần thu"). Ô co lại đúng phần được chia → tên dài bị cắt gọn bằng "…" như
thiết kế vốn định, cột % thẳng hàng tuyệt đối. Bump cache `chi-tieu-v56`. Không đụng logic JS.

**Kiểm:** dựng lại harness (đúng khối `<style>` + markup y hệt, 9 hạng mục thật trong ảnh Khoa gửi),
đo mép phải cột % ở 5 bề rộng 320/360/380/393/412px — trước: nhiều mốc khác nhau; sau: **9/9 dòng
cùng một mốc ở mọi bề rộng**. Chụp ảnh trước/sau đối chiếu.

**Bài học:** mục 16/07 cũng "kiểm mắt bằng harness" và kết luận *"cột %/số tiền thẳng hàng. Đạt"* —
nhưng harness hồi đó chạy ở cửa sổ rộng ~500px, chỗ mà lỗi **không xuất hiện**. Harness phải chạy ở
đúng bề rộng điện thoại (320–412px) và **đo bằng số**, chứ nhìn ảnh ở màn rộng thì lỗi ẩn kỹ.
Kèm theo: hễ dùng `flex-1` mà bên trong có chữ `truncate` thì **phải có `min-w-0`**, nếu không
`truncate` chỉ là trang trí.

---

## 2026-07-16 — Thống kê: bấm hạng mục để xổ chi tiết giao dịch + vá deploy.ps1 báo nhầm

**Vấn đề:** Màn Thống kê chỉ hiện tổng mỗi hạng mục; Khoa dùng thấy "thiếu thiếu" — muốn bấm vào
một mục (vd Tiền ăn) là xổ ra các giao dịch trong mục đó, giống dòng ở "Giao dịch gần đây".

**Quyết định (thuần frontend, không đụng Code.gs):**
- `renderStats` gom thêm `caRows`/`cmRows` = mảng giao dịch theo hạng mục (song song với map tổng đã
  có). Mỗi dòng hạng mục ở 2 khối (Chi tiêu cá nhân, Cho mượn/Ứng) thành **accordion**: bấm head →
  toggle class `open` trên `.stat-cat` (thuần CSS, `onclick="this.parentElement.classList.toggle('open')"`).
- Detail dùng `statRows` (cùng nguồn `getRows` với danh sách giao dịch) → nội dung khớp tổng, không
  gọi thêm API. Sắp mới→cũ. Cho mượn: khoản dương xanh, khoản trả (âm) đỏ → tổng detail = tổng mục.
- Thêm caret ▾ (xoay), số lượng giao dịch "·N" cạnh tên. Bump cache `chi-tieu-v55`.
- **Bẫy #1 đã kiểm:** mọi class mới (`gap-1`, `min-w-0`, `flex-shrink-0`, `text-gray-300/600`,
  `font-normal`) đều CÓ trong bộ utility tự viết — grep xác nhận từng cái, không có class chết.
- **Kiểm mắt:** dựng harness dùng đúng khối `<style>` + markup y hệt, chụp Chrome headless →
  accordion mở/đóng, caret xoay, tên dài truncate gọn, cột %/số tiền thẳng hàng. Đạt.

**Vá kèm — `deploy.ps1` báo "thành công" kể cả khi push HỎNG:** hôm nay deploy lần 1 im lặng thất
bại (máy sau reset chưa có danh tính git → bản tạm không commit được) nhưng script vẫn in "Deploy
thanh cong!". Đã thêm: (a) chặn sớm nếu repo chưa có `user.name/email` (in hướng dẫn set); (b)
`try/catch` + kiểm `$LASTEXITCODE` sau commit/push, hỏng thì báo đỏ + `exit 1`, không báo nhầm nữa.

**Bài học:** Dữ liệu để drill-down vốn đã có sẵn trong `statRows` — chỉ là chưa hiện ra. Accordion
thuần CSS (toggle class) an toàn hơn nhồi handler JS. Script deploy PHẢI kiểm mã lỗi, không thì một
lần push hỏng sẽ khiến người ta tưởng bản mới đã lên (đúng cái vừa suýt xảy ra).

---

## 2026-07-16 — Thống kê: thêm % tỷ trọng sau số tiền (Khoa yêu cầu)

**Vấn đề:** Màn Thống kê chỉ hiện số tuyệt đối; Khoa muốn biết mỗi hạng mục/mỗi người chiếm bao
nhiêu phần tổng để có góc nhìn tổng thể (thanh ngang có sẵn nhưng mắt không đọc ra con số).

**Quyết định:** Thêm nhãn % xám nhỏ ngay SAU số tiền ở 3 khối: Công nợ cần thu (% trên tổng nợ),
Chi tiêu cá nhân và Cho mượn/Ứng (% trên tổng khối). Nhãn bề rộng cố định 33px, canh phải → cột %
thẳng hàng giữa các dòng, cột số tiền không bị xô lệch. Dưới 1% hiện `<1%` thay vì `0%`.
Helper `pctBadge` nằm trong `renderStats`. Bump cache `chi-tieu-v54`.

**Vì sao đặt sau số tiền chứ không sau tên:** % là thuộc tính của con số, để cạnh số dễ so;
đặt sau tên sẽ vướng `truncate` khi tên dài. Dùng class `text-gray-500` CÓ SẴN + style inline
(tránh bẫy số 1: utility class tự viết, class lạ âm thầm vô tác dụng).

**Bài học:** % tỷ trọng vốn đã tính cho width thanh ngang (`pct`) — chỉ là chưa hiện ra chữ.
Thay đổi thuần frontend, không đụng Code.gs. (Kiểm bằng node: cú pháp cả khối script + thử
pctBadge với số thật từ màn hình Khoa chụp: 1.423.000/2.078.000 → 68%.)

---

## 2026-07-04 — Tổng kiểm tra an toàn dữ liệu (Khoa lo sau sự cố 404) → vá 2 lỗ hổng lõi

**Vấn đề:** Sau ~1 tháng chạy ổn rồi dính liền 2 sự cố (404 chập chờn, nửa giao dịch), Khoa lo ngại
độ tin cậy — app tài chính, sai âm thầm là mất tiền oan. Yêu cầu: rà toàn bộ.

**Kết quả rà (xếp theo độ nguy hiểm):**
1. **Sửa/Xóa/Tick-đã-thu tin mù quáng vào SỐ THỨ TỰ DÒNG** (`editRow`/`deleteRow`/`markCollected`
   nhận `rowIndex` và làm ngay). Nếu Sheet bị chèn/xóa dòng tay (Khoa hay thao tác trên PC) mà app
   đang cầm bản cũ → sửa/xóa/tick **NHẦM giao dịch khác**, không ai hay. Loại lỗi tệ nhất: sai âm thầm.
2. **Không có khóa chống ghi chồng**: `addSplit`/`addFronted` tính `firstRow = getLastRow()+1` rồi
   append nhiều dòng — 2 lệnh ghi đồng thời có thể chen dòng → `firstRow` sai → **Undo xóa nhầm dòng**.
3. (Đã vá v52) fronted 2 lệnh rời → nửa giao dịch. 4. (Đã vá v51) 404 → retry lệnh đọc.
5. (Ghi nhận, chưa sửa) Undo (`deleteRow` count>1) không xác minh nội dung — cửa sổ 60s, rủi ro thấp.
6. (Ghi nhận) Token cố định trong URL — ai có URL là đọc/ghi được dữ liệu → URL phải giữ kín như
   mật khẩu, không đăng ảnh chụp có URL đầy đủ.

**Quyết định (vá 1+2, cùng lần dán Code.gs với addFronted):**
- **Chốt xác minh nội dung:** app gửi kèm `verifyName`/`verifyAmount(s)` = tên + số tiền nó ĐANG
  thấy; backend so lại từng dòng TRƯỚC khi sửa/xóa/tick, lệch → từ chối toàn bộ + báo "đóng mở lại
  app". Fail-safe: thà bắt làm mới còn hơn sai âm thầm. Tương thích 2 chiều (backend cũ bỏ qua param
  lạ; frontend cũ không gửi thì backend mới bỏ qua kiểm).
- **LockService** cho mọi action ghi (`waitLock 15s`, release trong `finally`) → lệnh ghi xếp hàng,
  hết cảnh chen dòng.
- Đã mô phỏng logic chốt bằng node: từ chối đúng ca "Sheet dịch dòng", cho qua ca khớp + số âm.

**Bài học:** App tài chính phải thiết kế theo nguyên tắc "**xác minh trước khi phá hủy**" — định danh
bằng nội dung, đừng chỉ bằng vị trí. Hai sự cố tuần này đều chung một gốc: tin vào trạng thái cũ
(row index cũ, lệnh ghi tách đôi). Backend là bản dán tay → mọi vá backend chỉ có hiệu lực sau khi
DÁN LẠI `pwa/Code.gs` + Triển khai bản mới.

---

## 2026-07-04 — "Họ trả giúp" bị nửa giao dịch: gộp 2 dòng thành 1 lệnh atomic (addFronted)

**Vấn đề:** Ghi kiểu "Bạn nợ họ → Họ trả giúp" (móc treo 40k, Việt trả hộ) → hiện khoản CHI của Khoa
nhưng KHÔNG có khoản NỢ Việt. Nguyên nhân: đường `submit0` fronted gọi **2 lệnh addRow rời** (dòng 1
= Khoa chi Cá nhân; dòng 2 = Việt −40k Cho mượn). Lệnh 2 vấp 404 (xem mục trên) → chỉ ghi được dòng
1 → **nửa giao dịch**. Đã xác nhận `getDebts`/`renderDebts` cộng đúng khoản âm (mình nợ) → không phải
lỗi hiển thị, mà là dòng nợ chưa vào Sheet.

**Quyết định:** Thêm action backend **`addFronted`** ghi CẢ 2 dòng trong 1 lần chạy Apps Script →
atomic (một execution: hoặc cả hai `appendRow` chạy, hoặc không; kể cả khi phản hồi 404 thì 2 dòng
ĐÃ vào Sheet, dữ liệu vẫn nhất quán). Frontend gọi `addFronted`; nếu backend cũ trả `"Unknown action"`
thì fallback về 2 lệnh rời (giữ tương thích, KHÔNG vỡ máy chưa dán lại Code.gs). **Chỉ fallback khi
lỗi là "Unknown action"** — lỗi 404 KHÔNG fallback, tránh ghi trùng.

**Vì sao atomic ở backend chứ không retry ở frontend:** không thể retry an toàn lệnh ghi (đã vào Sheet
dù phản hồi lỗi → retry = trùng). Gộp vào 1 execution là cách duy nhất đảm bảo "cả hai hoặc không".
addSplit/addPaidBy vốn đã 1-lệnh nên an toàn; chỉ đường fronted trước đây lỡ tách 2 lệnh.

**Bài học:** Nhiều thao tác ghi phải-đi-cùng-nhau thì DỒN vào 1 lệnh backend, đừng chuỗi nhiều lệnh
từ client (mỗi lệnh là một lần phơi ra lỗi mạng, lại không atomic). Vận hành: **phải DÁN LẠI
`pwa/Code.gs`** vào Apps Script thì addFronted mới có tác dụng; chưa dán thì vẫn chạy kiểu cũ. Dữ liệu
"móc treo" nửa vời hiện tại: Khoa cần dọn tay (xóa khoản chi mồ côi rồi ghi lại, hoặc thêm khoản nợ Việt).

---

## 2026-07-04 — HTTP 404 chập chờn khi mở app: thêm thử-lại cho lệnh ĐỌC

**Vấn đề:** App báo "HTTP 404" khi ghi/đọc. Triệu chứng: 1 giao dịch ("móc treo") bị ghi TRÙNG 3 lần +
thẻ số dư hiện "---". Tức là lệnh GHI đã vào Sheet nhưng phản hồi 404 làm app tưởng lỗi → Khoa bấm Ghi
lại nhiều lần → trùng; và `getBalance` (lệnh đọc) cũng 404.

**Chẩn đoán:** Cùng một URL mà lúc được lúc 404 → KHÔNG phải URL sai (URL sai thì hỏng sạch). Đây là
404/302 chập chờn của Apps Script — hạ tầng Google hay lỗi tạm khi bị bắn nhiều request gần như đồng
thời lúc mở app (getConfig×2 + getRows + getBalance…). Lỗi phía server, không phải bug giao diện.

**Quyết định:** Thêm cơ chế thử-lại trong `api()` CHỈ cho lệnh ĐỌC (getConfig/getRows/getBalance/
getStats/getDebts/getPeople) — idempotent nên thử lại an toàn (2 lần, giãn 500ms/1s). Lệnh GHI GIỮ
nguyên 1 lần, KHÔNG tự thử lại (lệnh có thể đã vào Sheet dù phản hồi lỗi → thử lại sẽ ghi trùng, đúng
cái vừa xảy ra). Muốn ép thử lại thủ công thì truyền `{retry:n}`.

**Vì sao không tự thử lại lệnh GHI:** an toàn dữ liệu > tiện lợi. Ghi trùng khó dọn hơn là hiện lỗi để
người dùng tự bấm lại. Khoa cần xóa 2 dòng "móc treo" thừa.

**Bài học:** Web app Apps Script không chịu tải tốt khi nhiều request song song; client nên (a) thử
lại lệnh đọc, (b) TUYỆT ĐỐI không tự thử lại lệnh ghi không-idempotent. Về sau nếu vẫn trùng, cân
nhắc chống double-submit ở nút Ghi (khóa nút tới khi có phản hồi — hiện đã có setLoading nhưng lỗi
mạng vẫn mở lại nút).

---

## 2026-06-23 — Thêm nút Đăng xuất / Đổi URL (kèm xóa cache theo URL)

**Vấn đề:** Cài đặt chưa có chỗ thoát — URL Apps Script lưu trong localStorage, muốn đổi sang URL người
khác (xem dữ liệu họ) thì không có nút nào.

**Quyết định:** Thêm nút "Đăng xuất / Đổi URL kết nối" ở cuối sheet Cài đặt (bấm 2 lần, tự reset sau 3s).
`doLogout` xóa `apiUrl` + **toàn bộ key cache `ct_*`** rồi `location.reload()` → về màn nhập URL.

**Vì sao XÓA CẢ CACHE:** `cacheKey = 'ct_' + JSON.stringify(params)` — KHÔNG kèm URL. Nếu chỉ xóa
`apiUrl` rồi nhập URL người khác, các key cache trùng nhau → app **hiện nhầm dữ liệu người trước** cho
tới khi cache hết hạn (getRows 60s, getStats 5 phút…). Đây là lỗi rò rỉ dữ liệu chéo tài khoản, nên
logout phải dọn sạch cache. Dùng `location.reload()` cho chắc (init không thấy `apiUrl` → tự hiện màn
setup), tránh tự bật/tắt từng màn dễ sót trạng thái.

**Bài học:** Cache key nên gắn danh tính nguồn (URL/tài khoản) nếu app có thể đổi nguồn. Ở đây chọn
cách đơn giản & an toàn hơn: đổi nguồn = xóa sạch cache. (Chưa kiểm thử click được vì preview cần URL
Apps Script thật để vào app; đã kiểm cú pháp JS.)

---

## 2026-06-23 — Gỡ di sản "nhập nhanh" (quickAdd) + bỏ cột Từ khóa của danh_sach_ten

**Vấn đề:** Khoa đã bỏ chức năng "điền tên nhanh" (nhập kiểu bot "khoa ăn cơm 35") khỏi giao diện, muốn
xóa cột B "Từ khóa tắt" của tab `danh_sach_ten` cho gọn. Kiểm tra: cột B CHỈ phục vụ `quickAdd`; ô
input `quick-inp` đã không còn trong HTML (UI đã gỡ), nhưng CODE còn rác: `doQuickAdd` (frontend chết,
trỏ tới phần tử không tồn tại), case `quickAdd` (backend không ai gọi), và `addPerson` vẫn ghi 1 từ
khóa vào cột B mỗi lần thêm người → xóa cột xong vẫn "mọc lại".

**Quyết định:** (1) Xóa `doQuickAdd` (index.html). (2) Xóa case `quickAdd` (Code.gs). (3) `addPerson`
chỉ `appendRow([name])`, không ghi cột B nữa. Giữ `loadPeople`/`autoHM` (autoHM vẫn dùng cho
addSplit/addPaidBy; loadPeople đọc 2 cột vẫn an toàn — cột B rỗng → keys=[], không ai đọc keys nữa).

**Vì sao:** Frontend chỉ lấy TÊN người (cột A); cột B (keys người) chỉ quickAdd đọc → quickAdd chết thì
cột B = dữ liệu chết. Phải dọn `addPerson` nếu không cột B tái sinh. Không xóa nhầm `autoHM` (đó là dò
từ khóa HẠNG MỤC, khác keys NGƯỜI).

**Bài học:** Gỡ một tính năng phải truy ĐỦ chuỗi phụ thuộc: UI (đã gỡ) → handler JS (doQuickAdd) →
action backend (quickAdd) → cột dữ liệu (B) → nơi GHI vào cột đó (addPerson). Bỏ sót `addPerson` thì
cột rác cứ quay lại. Lưu ý vận hành: backend `Code.gs` chạy bản dán tay → muốn `addPerson` thôi ghi
cột B trong app THẬT thì phải DÁN LẠI `pwa/Code.gs`; chưa dán lại thì cứ thêm người bằng cách gõ thẳng
cột A trong Sheet (cũng giữ cột B sạch).

---

## 2026-06-23 — Sửa auto-chọn hạng mục: lệch tên trường keys ↔ keywords + chuẩn hóa Unicode

**Vấn đề:** Gõ "lẩu" trong màn Ghi chi tiêu (mà "lẩu" có trong từ khóa "Tiền ăn" ở Sheet) nhưng chip
hạng mục KHÔNG tự sáng. Lỗi với MỌI từ khóa, không riêng "lẩu".

**Quyết định:** (1) Frontend `applyConfig` đọc từ khóa sai trường: backend `getConfig` trả mỗi hạng
mục có `keys` (MẢNG) nhưng `mk` lại đọc `c.keywords` → luôn rỗng → `autoHM` không có gì để dò, rớt về
so theo TÊN hạng mục (gõ "lẩu" không khớp "Tiền ăn"). Sửa `mk` đọc `c.keys` (join thành chuỗi). (2)
Thêm `.normalize('NFC')` cho cả từ khóa lẫn chữ người dùng gõ — bàn phím tiếng Việt trên điện thoại
hay xuất ký tự tổ hợp (NFD) lệch mã với chữ dựng sẵn (NFC) lưu trong Sheet, khiến `includes` trượt dù
nhìn giống hệt.

**Vì sao:** Đây là lỗi "âm thầm" kinh điển do hai đầu (Apps Script ↔ JS) đặt tên trường khác nhau —
`undefined` không báo lỗi, chỉ lặng lẽ thành rỗng. Backend `quickAdd` vẫn tự phân loại đúng vì nó
dùng `keys` server-side; chỉ chip auto-sáng ở client hỏng → đúng triệu chứng Khoa thấy.

**Bài học:** Khi frontend đọc dữ liệu từ backend, phải khớp ĐÚNG tên trường (ở đây `keys`, không phải
`keywords`). Và mọi so khớp chuỗi tiếng Việt nên `normalize('NFC')` hai phía. Đã test mô phỏng 6 input
(lẩu/cơm/phở/bún bò/wifi nhà/trọ tháng 6) → khớp đúng hạng mục.

---

## 2026-06-23 — Chuẩn hóa tên hạng mục trong dữ liệu cũ (script chạy một lần)

**Vấn đề:** Gốc của loạt lỗi xếp-ô/icon hôm trước là tên hạng mục trong DỮ LIỆU (`to_nhap_lieu`) lệch
danh sách chuẩn (`hang_muc`) — vd dữ liệu "Tiền mua sắm, đồ dùng cá nhân" vs chuẩn "Mua sắm, đồ dùng";
còn có 2 tên cho cùng 1 thứ ("Gym, thể thao, TPBS" và "Tiền gym, thể thao, TPBS"). App đã được làm
"chịu lệch" (tách theo cột Phân loại + tra icon theo độ trùng từ), nhưng Khoa muốn dọn DỮ LIỆU cho
sạch hẳn — cần cho dài hạn.

**Quyết định:** Viết `tools/chuan-hoa-hang-muc.gs` — script Apps Script chạy MỘT LẦN, hướng chuẩn hóa
= **sửa dữ liệu cũ cho khớp `hang_muc`** (vì `hang_muc` là danh sách app dùng tạo chip nhập; dữ liệu
mới đã tự khớp). Quy trình AN TOÀN 2 bước: `xemTruocChuanHoa()` ghi đề xuất "tên cũ → tên mới" vào
tab tạm `_xem_truoc_chuan_hoa` để Khoa DUYỆT; ưng mới chạy `apDungChuanHoa()`. Khớp bằng độ-trùng-từ
TRONG CÙNG phân loại, chỉ đổi khi trùng ≥ nửa số từ của tên chuẩn; tên lạ không hợp → giữ nguyên.
Chỉ đụng cột Hạng mục, không đụng số tiền/phân loại/công nợ.

**Vì sao:** Sửa dữ liệu thật là việc khó lùi → bắt buộc có bước xem-trước + nhắc Khoa rằng Google
Sheet có "Lịch sử phiên bản" để hoàn tác. Hướng dữ-liệu→chuẩn là điểm hội tụ tự nhiên (gộp luôn tên
trùng). Script chạy bằng SHEET_ID/TAB_* sẵn có trong Code.gs nên chỉ cần dán vào cùng project.

**Bài học:** Đây là hệ quả của việc data lưu hạng mục bằng CHUỖI (không phải ID) → đổi tên ở config
là lệch ngay. App đã "chịu lệch" để luôn hiển thị đúng, nhưng muốn data sạch thì thi thoảng chạy lại
script chuẩn hóa này sau khi đổi tên hạng mục. File để trong `tools/` (thư mục này tái xuất hiện chỉ
để chứa công cụ ops chạy tay, KHÔNG deploy lên app).

---

## 2026-06-22 — Thống kê: tách Cá nhân/Cho mượn theo CỘT PHÂN LOẠI (sửa tận gốc) + bật lại biểu đồ 7 ngày

**Vấn đề:** Sau bản v43, mấy hạng mục cá nhân của Khoa (Tiền trọ/điện nước sinh hoạt, Đi lại đổ xăng
cơ bản, Học tập, Tiền mua sắm, Tiền gym, Giải trí…) lại "nhảy" sang ô **Cho mượn/Ứng** — sai ô.
Gốc: TÊN hạng mục trong dữ liệu lệch danh sách config (thêm chữ "Tiền…", "…sinh hoạt", thiếu khoảng
trắng) nên mọi cách so-theo-tên đều xếp nhầm.

**Quyết định:**
1. **Bỏ hẳn việc đoán theo tên.** Màn Thống kê lấy thêm các DÒNG đúng kỳ đang xem (`getRows` theo
   tháng/năm; "Tất cả năm" → xin tối đa 500 dòng gần nhất), rồi tách 2 nhóm theo **cột Phân loại
   thật** (`r.category`: "Cá nhân" vs "Cho mượn/ Ứng"), gom theo hạng mục. Không phụ thuộc danh sách
   config nữa → không thể xếp nhầm/rơi mất.
2. **Bật lại biểu đồ "Chi tiêu 7 ngày qua".** Điều kiện cũ `caSet.has(r.category)` so Phân loại với
   tên hạng mục → LUÔN sai → biểu đồ chưa từng hiện. Sửa thành `r.category === 'Cá nhân'`.
3. Bỏ `byCat`/`caNhanNames`/`caSet` (không còn dùng).

**Vì sao:** Cột Phân loại là NGUỒN SỰ THẬT do chính app ghi lúc nhập (chủ app→Cá nhân, người khác→Cho
mượn). Tên hạng mục thì người dùng tự đặt, hay lệch — lấy nó làm khóa phân loại là sai về bản chất.
Cách mới chạy NGAY, **không cần dán lại Code.gs** (backend `getStats`/`getRows` giữ nguyên). Lưu ý:
"Tất cả năm" với >500 giao dịch thì phần bóc tách lấy 500 dòng gần nhất (tổng dòng tiền vẫn đủ vì lấy
từ `getStats`).

**Bài học:** Phân loại dữ liệu phải dựa trên TRƯỜNG dữ liệu có cấu trúc (cột Phân loại), KHÔNG suy ra
từ chuỗi người dùng tự gõ. Bản v43 ("không-phải-cá-nhân") chỉ chữa phần ngọn và bị thay bởi bản này.

**Nối tiếp (v45 — icon hạng mục):** Sau khi tách đúng ô, icon hạng mục lại toàn hiện 📌 (gim). Lý do
y hệt gốc trên: tên hạng mục trong DỮ LIỆU lệch tên trong CONFIG (vd config "Mua sắm, đồ dùng" / dữ
liệu "Tiền mua sắm, đồ dùng cá nhân"; config "Đi lại, đổ xăng" / dữ liệu "…cơ bản") nên tra emoji
đòi-khớp-đúng-tên bị trượt. Sửa: hàm `statEmoji(tên, danh_sách_nhóm)` chọn hạng mục config **trùng
NHIỀU TỪ nhất** trong đúng nhóm (Cá nhân/Cho mượn) → chịu được thừa/thiếu chữ. Đã test 9 tên thật:
tra đúng 100% (kể cả "Giải trí, cf, ăn uống bạn bè" → ☕). Bài học: khi đối chiếu tên do người dùng
tự gõ, dùng **so trùng từ** thay vì so bằng tuyệt đối.

---

## 2026-06-22 — 3 sửa nhỏ phần Công nợ & Thống kê (tick từng khoản, format số, chống rơi hạng mục)

**Vấn đề:** (1) Bấm "Đã thu rồi" đánh dấu CẢ CỤM khoản — nhưng thực tế người ta hay trả trước một
phần (nợ 30 khoản, mới trả 15). (2) Chuỗi mô tả khoản chia bill ghi số liền `108000đ` thay vì
`108.000`. (3) Khoa nghi biểu đồ Thống kê "thiếu hạng mục".

**Quyết định:**
1. **Tick từng dòng:** mỗi khoản trong sheet chi tiết công nợ có checkbox (mặc định tick hết); chỉ
   khoản được tick mới `markCollected`. Không tick gì → báo lỗi.
2. **Format số trong detail:** `Code.gs` thêm dấu chấm + bỏ "đ" khi sinh chuỗi (`addSplit`,
   `addPaidBy`). Thêm `fmtDetail()` ở frontend áp vào 4 chỗ HIỂN THỊ → fix luôn dữ liệu CŨ đã lưu
   trong Sheet (không sửa được từng dòng trong Sheet, nên fix lúc render).
3. **Chống rơi hạng mục ở Thống kê:** nhóm "Cho mượn/Ứng" đổi từ "khớp đúng `HM_CHO_MUON`" sang
   "mọi hạng mục KHÔNG phải cá nhân". Bỏ biến thừa `choMuonNames`.

**Vì sao:** (3) là lỗi tiềm ẩn thật: biểu đồ tách Cá nhân/Cho mượn bằng cách so tên hạng mục với
DANH SÁCH CONFIG. Hạng mục bị đổi tên / xóa khỏi tab `hang_muc` / lệch khoảng trắng sẽ khớp KHÔNG
nhóm nào → âm thầm biến mất khỏi biểu đồ dù tiền vẫn cộng vào tổng. Lấy "phần bù của Cá nhân" làm
nhóm Cho mượn → partition đầy đủ, không khoản nào rơi mất. Lưu ý: nếu config sạch thì hiển thị Y HỆT
trước — đây là lưới an toàn, không phải thứ "thêm hạng mục"; nghĩa là nếu Khoa thấy ít hạng mục thì
đúng là tháng đó chỉ chi vào bấy nhiêu hạng mục thật.

**Bài học:** Biểu đồ chỉ liệt kê hạng mục CÓ chi tiêu trong tháng, sắp xếp giảm dần, KHÔNG cap số
lượng (khác với block "Công nợ cần thu" cố tình `slice(0,4)`). `Code.gs` trong repo đã sửa nhưng
Apps Script chạy bản dán tay → lần mở Apps Script tiếp theo phải dán lại `pwa/Code.gs` mới có format
số cho dữ liệu MỚI (dữ liệu cũ đã được `fmtDetail` lo khi hiển thị).

---

## 2026-06-22 — Lập mô hình "sếp–nhân viên" & dọn di sản khỏi repo

**Vấn đề:** Khoa giải thích lý do sâu xa của việc viết CLAUDE.md/NHAT_KY.md: Khoa học kinh tế, không
biết code, nhưng muốn *hiểu cái mình làm ra* và *nắm cốt lõi cách Claude hoạt động* — như một người
sếp biết năng lực nhân viên. Đồng thời nhờ kiểm tra & dọn các repo trên máy.

**Quyết định:**
1. Chốt **nguyên tắc làm việc** vào CLAUDE.md: việc dọn dẹp/sửa lỗi hợp lý thì Claude cứ chủ động làm,
   không hỏi vặt, ĐỔI LẠI phải ghi "làm gì + vì sao" vào NHAT_KY.md. Repo chưa đủ context thì chỉ
   kiểm tra + báo cáo, không tự sửa.
2. **Khảo sát 4 repo trên máy:** `app-chi-tieu` (đang làm), `lehai-tools`, `company-os`,
   `fb-auto-post`. Ba repo sau đều sạch & đã push, RIÊNG `fb-auto-post` đang sửa dở 1 file
   (`src/main.action.js`) → **không đụng** (việc dở của dự án khác).
3. **Dọn `app-chi-tieu`:** gỡ `demo_ui.html`, `apps_script/` (bot Telegram cũ), `flutter_app/` (12
   file Flutter bỏ dở) — đã grep xác nhận `pwa/` không tham chiếu gì tới chúng.

**Vì sao:** Repo này giờ thuần PWA; giữ đám di sản chỉ làm rối người đọc (nhất là người không rành
code muốn nắm cốt lõi). Git history vẫn lưu vĩnh viễn nên gỡ là **không mất gì** — khôi phục bằng
`git log`/`git checkout` bất cứ lúc nào. Không tự sửa repo khác vì sửa ẩu khi thiếu context dễ làm
hỏng dự án của Khoa — rủi ro lớn hơn lợi ích của việc "dọn cho gọn".

**Bài học:** Tài liệu md không phải thủ tục hành chính mà là **giao diện để sếp giám sát & học** —
nên ưu tiên kể "vì sao" dễ hiểu hơn là liệt kê kỹ thuật. Mỗi việc tự quyết → 1 dòng mạch lạc ở đây.

---

## 2026-06-22 — Dọn Netlify, chốt GitHub Pages là nguồn duy nhất, lập tài liệu

**Vấn đề:** Repo còn dấu vết Netlify (`netlify.toml`, folder `.netlify`) dù app đã chuyển sang GitHub
Pages từ lâu. Khoa lo "mất repo này là app chết?" và chưa có tài liệu kiến trúc để đọng lại.

**Quyết định:** Gỡ sạch Netlify; gỡ luôn bộ công cụ snapshot cũ (`snapshot.html`, `_gen-snapshot.js`,
`tools/*`) đã ngưng dùng; viết `CLAUDE.md` + `NHAT_KY.md` theo mẫu repo `lehai-tools`.

**Vì sao:** Phải tách bạch rõ **CODE (GitHub)** vs **DỮ LIỆU (Google Sheet mỗi người)**. Mất GitHub
thì *giao diện* sập (dùng chung 1 link nên ảnh hưởng mọi user) nhưng *dữ liệu* an toàn ở Google và
code khôi phục được (có 3 bản: local + master + gh-pages). Một nguồn deploy duy nhất (gh-pages) tránh
lẫn lộn như thời còn cả Netlify lẫn Pages.

**Bài học:** GitHub = điểm chết của GIAO DIỆN, KHÔNG phải của dữ liệu. Backup dữ liệu thật = export
Google Sheet / bật version history. Mỗi user nên 1 Sheet riêng để độc lập.

---

## 2026-06-22 — Loạt lỗi do CSS utility tự viết & nút không kế thừa font

**Vấn đề:** (1) Thanh "Tiết kiệm" khi ≥20% hiện trắng/trống. (2) Chữ trên nút ("Ghi chi tiêu", nhãn
nav) nhìn khác font phần còn lại.

**Quyết định:** (1) Thanh tiết kiệm dùng màu **inline** (`#2FD49B`/`#fbbf24`) thay class. (2) Thêm
rule toàn cục `button,input,select,textarea{font-family:inherit}`.

**Vì sao:** (1) App KHÔNG dùng Tailwind CDN mà là **bộ utility class tự viết** — `bg-emerald-500`
chưa được định nghĩa (chỉ có `-600`) nên fill mất màu, âm thầm hỏng MỌI tháng tiết kiệm ≥20%. (2)
Thẻ `<button>` mặc định của trình duyệt KHÔNG kế thừa `font-family` → mọi nút render bằng Arial.

**Bài học:** Đây là 2 cái bẫy đặc trưng của repo (đã đưa vào CLAUDE.md). Sửa UI app này: đừng tin
class kiểu Tailwind nào cũng có — grep kiểm tra, hoặc dùng `style` inline. Việc nhỏ (1 dòng CSS) mà
làm cả app sạch hơn — Khoa tinh mắt phát hiện font sai.

---

## 2026-06-21..22 — Áp ngôn ngữ thiết kế mới (lọc từ bản Claude Design)

**Vấn đề:** Giao diện cần hiện đại/premium hơn. Claude Design gửi mockup đẹp nhưng **lẫn nhiều chức
năng CŨ đã bỏ** (3 nút thao tác, thẻ số dư kiểu mini-card). Có lần áp nguyên si → "hồi sinh" tính
năng đã gỡ, Khoa phải báo sửa lại.

**Quyết định:** Chỉ lấy phần **VISUAL thuần**: font Plus Jakarta Sans, hệ màu tím/mint/coral, 2 thẻ
tổng ở Thống kê, Dòng tiền dạng danh sách dọc, biểu đồ "Chi tiêu 7 ngày qua" (tính client-side từ
`S.rows`), blob glow tạo chiều sâu cho thẻ Công nợ, icon hạng mục cho avatar giao dịch, **bỏ hết
đơn vị "đ"**, thiết kế lại splash + nút "Ghi chi tiêu" + logo (ví tím). KHÔNG bê lại cấu trúc cũ.

**Vì sao:** Quy tắc vàng — chức năng đã hoàn thiện, chỉ đổi giao diện. Mockup dựng trên bản app cũ
nên dễ kéo theo tính năng đã gỡ.

**Bài học:** Khi áp design ngoài, phân loại "visual thuần (an toàn)" vs "cấu trúc (phải kiểm)". Các
hàm `renderBalance/renderRows/renderDebts/renderStats` ghi thẳng vào DOM có id cố định → đổi cấu trúc
HTML dễ làm `getElementById` trả null → crash. Biểu đồ 7 ngày tự tính từ `S.rows` nên KHÔNG cần đụng
backend Apps Script.

---

## 2026-06-22 — Splash xám & icon cũ dù đã deploy (WebAPK không tự cập nhật)

**Vấn đề:** Đổi splash sang nền tối + đổi logo, deploy xong nhưng điện thoại Khoa vẫn màn xám/icon cũ.

**Quyết định:** Manifest để `background_color` tối + icon full-bleed maskable; báo Khoa phải **gỡ app
& cài lại**. Mỗi đổi UI đều bump `chi-tieu-vNN` trong `sw.js`.

**Vì sao:** Android sinh **WebAPK** (icon + splash) tại thời điểm CÀI, không tự đổi theo manifest mới.
Service worker cũng cache bản cũ. → Người dùng đã cài phải cài lại mới thấy icon/splash mới.

**Bài học:** Ghi cứng vào CLAUDE.md (mục "Hai cái bẫy"): đổi UI → bump cache; đổi icon/splash → cài
lại. Splash trong app (`#splash` HTML) thì cập nhật ngay theo deploy, nhưng splash *native* của
Android thì không.

---

## (Các phiên trước) — Vì sao PWA, vì sao tách khỏi bot Telegram

**Vấn đề:** Có sẵn bot Telegram quản lý chi tiêu nhưng muốn một app riêng, đẹp, dễ dùng trên điện thoại.

**Quyết định:** Tách hẳn thành dự án độc lập (bot Telegram cũ vẫn chạy riêng). Bỏ hướng Flutter, chọn
**PWA**. Mỗi người dùng tự deploy 1 Google Apps Script + 1 Google Sheet riêng.

**Vì sao:** PWA deploy bằng cách đẩy file tĩnh, auto-update cho mọi người qua service worker, không
cần lên store. Sheet/Apps Script riêng từng người = dữ liệu độc lập, cá nhân hóa (tên người, hạng
mục) mà không phải sửa code. Backend tự tạo + seed Sheet lần đầu để onboard nhẹ.

**Bài học / nợ kỹ thuật:** `flutter_app/` và `apps_script/` (bot cũ) là di sản — giữ trong repo nhưng
KHÔNG dùng cho PWA. Backend chạy bằng bản dán tay vào Apps Script IDE → không tự sync với `Code.gs`
trong repo; onboard người mới phải dán đúng `pwa/Code.gs` rồi deploy.
