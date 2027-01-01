/* ============================================================
   APP CHI TIÊU — GOOGLE APPS SCRIPT (v2)
   Chỉ phục vụ PWA app, không có bot Telegram.

   CẤU TRÚC SHEET (tự tạo khi chạy lần đầu):
   ├── to_nhap_lieu    : dữ liệu chi tiêu (7 cột)
   ├── danh_sach_ten   : A=Tên | B=Từ khóa tắt (phẩy)   ← dòng 2 = CHỦ SỞ HỮU
   ├── hang_muc        : A=Emoji | B=Tên | C=Loại | D=Từ khóa
   └── du_toan         : A=Tháng (yyyy-MM) | B=Loại | C=Hạng mục | D=Số tiền  ← tạo khi lưu dự toán lần đầu

   Muốn thêm tên/hạng mục: thêm trong app HOẶC gõ thẳng vào Sheet.
   KHÔNG cần sửa code này nữa.

   Deploy: Web App | Execute as: Me | Anyone can access
   ============================================================ */

// ============ CẤU HÌNH ============
var SHEET_ID    = "PASTE_SHEET_ID_HERE";   // ← thay bằng ID Google Sheet của ông
var API_TOKEN   = "chi_tieu_app_secret_2024";
var API_VERSION = 2;

var TAB_DATA   = "to_nhap_lieu";
var TAB_PEOPLE = "danh_sach_ten";
var TAB_CATS   = "hang_muc";
var TAB_CFG    = "cau_hinh";
var TAB_BUDGET = "du_toan";

// ============ DỮ LIỆU MẪU (chỉ dùng seed lần đầu) ============
var SEED_PEOPLE = [
  ["Khoa",        "khoa"],
  ["A. Hải",      "a hải, a hai, anh hải, hải"],
  ["C. Kỳ",       "c kỳ, c ky, chị kỳ, kỳ, ky"],
  ["Quan",        "quan"],
  ["A. Huy",      "a huy, anh huy"],
  ["C. Lan",      "c lan, chị lan, lan"],
  ["C. Đức",      "c đức, c duc, chị đức, đức"],
  ["Phi",         "phi"],
  ["Trí",         "trí, tri"],
  ["Lực",         "lực, luc"],
  ["Minh",        "minh"],
  ["Khoa béo",    "khoa béo, khoabeo, béo"],
  ["Phúc",        "phúc, phuc"],
  ["A. Thuận",    "a thuận, a thuan, thuận, thuan"],
  ["Đạt",         "đạt, dat"],
  ["A. Phúc",     "a phúc, a phuc"],
  ["A. Phước",    "a phước, a phuoc, anh phước"],
  ["A. Tài",      "a tài, a tai, anh tài"],
  ["A. Khánh Hí", "a khánh hí, khánh hí, khanh hi, khánh"],
  ["Việt",        "việt, viet"],
  ["Hân",         "hân, han"]
];

var SEED_CATS = [
  ["🍜", "Tiền ăn",                      "Cá nhân",       "ăn, an, cơm, com, bún, phở, pho, bánh, hủ tiếu, mì, cháo, lẩu, nướng, buffet, bữa, bhx, bách hóa, chợ, rau, thịt, trứng, đồ ăn"],
  ["🏠", "Tiền trọ/ điện nước",          "Cá nhân",       "trọ, tro, tiền nhà, tiền điện, wifi, mạng, internet, giặt đồ"],
  ["⛽", "Đi lại, đổ xăng",              "Cá nhân",       "xăng, xang, gửi xe, taxi, grab, gojek, rửa xe, bus, xe buýt"],
  ["☕", "Giải trí, cf, bạn bè",         "Cá nhân",       "cf, cafe, cà phê, trà sữa, nhậu, xem phim, karaoke, hát"],
  ["🛍️", "Mua sắm, đồ dùng",            "Cá nhân",       "áo, quần, giày, dép, shopee, lazada, cắt tóc, sữa tắm, mỹ phẩm"],
  ["💊", "Ốm đau, y tế",                 "Cá nhân",       "thuốc, khám bệnh, nha khoa, bệnh viện, y tế, bác sĩ"],
  ["💪", "Gym, thể thao, TPBS",          "Cá nhân",       "gym, whey, bơi, cầu lông, sân bóng, thể thao"],
  ["🎊", "Quan hệ xã hội, văn hóa",      "Cá nhân",       "cưới, sinh nhật, thôi nôi, ma chay, đám, lì xì"],
  ["📚", "Học tập/ Phát triển bản thân", "Cá nhân",       "học phí, sách, khóa học, domain, hosting"],
  ["💳", "Trả nợ",                       "Cá nhân",       "trả nợ, tín dụng, trả góp, thẻ credit"],
  ["🏡", "Gửi về",                       "Cá nhân",       "gửi mẹ, gửi về, gửi ba, gửi nhà, cho nhà"],
  ["📈", "Dòng tiền đầu tư",             "Cá nhân",       "đầu tư, cổ phiếu, chứng khoán, coin"],
  ["❓", "Không xác định",               "Cá nhân",       ""],
  ["🍚", "Cơm nước",                     "Cho mượn/ Ứng", "cơm, com, ăn, an, bún, phở, pho, bánh, hủ tiếu, mì, cháo, lẩu, nướng, buffet, bữa, thịt, bhx, bách hóa, chợ, rau, trứng, đồ ăn"],
  ["🏢", "Cty",                          "Cho mượn/ Ứng", "cty, công ty, văn phòng"],
  ["📢", "Marketing",                    "Cho mượn/ Ứng", "ads, marketing, quảng cáo, qc"],
  ["⚽", "Thể thao",                     "Cho mượn/ Ứng", "thể thao, đá bóng, cầu lông, bơi"],
  ["📦", "Khác",                         "Cho mượn/ Ứng", "taxi, grab, xăng, bus, khác, khac"],
  ["💵", "Lương",                        "Thu nhập",      "lương, luong"],
  ["🎁", "Thưởng",                       "Thu nhập",      "thưởng, thuong, bonus"],
  ["📦", "Thu nhập khác",                "Thu nhập",      "bán, ban, hoàn, hoan"]
];

// ============ HÀM PHỤ — SHEET ============
// Mở Sheet 1 lần cho cả lượt chạy — mỗi lần openById tốn thêm thời gian, mà 1 lệnh cũ gọi tới 4–6 lần.
var _ss = null;
function getSS() { return _ss || (_ss = SpreadsheetApp.openById(SHEET_ID)); }
function getSheet() { return getSS().getSheetByName(TAB_DATA); }

// Tự tạo các tab + seed dữ liệu mẫu nếu chưa có (chạy lần đầu)
function ensureSetup() {
  var ss = getSS();

  if (!ss.getSheetByName(TAB_DATA)) {
    var s = ss.insertSheet(TAB_DATA);
    s.appendRow(["Ngày", "Tên", "Phân loại", "Hạng mục", "Chi tiết", "Số tiền", "Đã thu", "Ngày thu"]);
    s.getRange(1, 1, 1, 8).setFontWeight("bold");
  } else {
    // Migration: thêm cột "Ngày thu" cho sheet cũ (chỉ chạy 1 lần)
    var ds = ss.getSheetByName(TAB_DATA);
    if (String(ds.getRange(1, 8).getValue()).trim() === "") {
      ds.getRange(1, 8).setValue("Ngày thu").setFontWeight("bold");
    }
  }

  if (!ss.getSheetByName(TAB_PEOPLE)) {
    var s = ss.insertSheet(TAB_PEOPLE);
    s.appendRow(["Tên", "Từ khóa tắt (phẩy)"]);
    s.getRange(1, 1, 1, 2).setFontWeight("bold");
    SEED_PEOPLE.forEach(function(r) { s.appendRow(r); });
  }

  if (!ss.getSheetByName(TAB_CATS)) {
    var s = ss.insertSheet(TAB_CATS);
    s.appendRow(["Emoji", "Tên hạng mục", "Loại", "Từ khóa (phẩy)"]);
    s.getRange(1, 1, 1, 4).setFontWeight("bold");
    SEED_CATS.forEach(function(r) { s.appendRow(r); });
  }

  if (!ss.getSheetByName(TAB_CFG)) {
    var s = ss.insertSheet(TAB_CFG);
    s.appendRow(["Khóa", "Giá trị"]);
    s.getRange(1, 1, 1, 2).setFontWeight("bold");
    s.appendRow(["so_du_ban_dau", 0]);
    s.appendRow(["tu_ngay", today()]);
  }
}

// Đọc / ghi cấu hình theo khóa
function readCfg(key) {
  var s = getSS().getSheetByName(TAB_CFG);
  if (!s || s.getLastRow() < 2) return "";
  var data = s.getRange(2, 1, s.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) return data[i][1];
  }
  return "";
}

function writeCfg(key, value) {
  var s = getSS().getSheetByName(TAB_CFG);
  var data = s.getRange(2, 1, Math.max(s.getLastRow() - 1, 1), 2).getValues();
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) {
      s.getRange(i + 2, 2).setValue(value);
      return;
    }
  }
  s.appendRow([key, value]);
}

// dd/MM/yyyy → "yyyyMMdd" để so sánh
function dateKey(d) {
  return d.length >= 10 ? d.slice(6, 10) + d.slice(3, 5) + d.slice(0, 2) : "";
}

// Đọc danh sách tên từ Sheet → [{name, keys[]}]; dòng 2 = chủ sở hữu
function loadPeople() {
  var s = getSS().getSheetByName(TAB_PEOPLE);
  if (!s || s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 2).getValues()
    .filter(function(r) { return String(r[0]).trim() !== ""; })
    .map(function(r) {
      return {
        name: String(r[0]).trim(),
        keys: String(r[1] || "").toLowerCase().split(",").map(function(k) { return k.trim(); }).filter(Boolean)
      };
    });
}

// Đọc hạng mục từ Sheet → [{emoji, name, type, keys[]}]
function loadCats() {
  var s = getSS().getSheetByName(TAB_CATS);
  if (!s || s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 4).getValues()
    .filter(function(r) { return String(r[1]).trim() !== ""; })
    .map(function(r) {
      return {
        emoji: String(r[0] || "").trim(),
        name:  String(r[1]).trim(),
        type:  String(r[2] || "Cá nhân").trim(),
        keys:  String(r[3] || "").toLowerCase().split(",").map(function(k) { return k.trim(); }).filter(Boolean)
      };
    });
}

function getOwner() {
  var people = loadPeople();
  return people.length ? people[0].name : "Khoa";
}

// Dò hạng mục theo từ khóa (đọc từ Sheet, không hardcode)
function autoHM(text, type) {
  var t = " " + text.toLowerCase() + " ";
  var cats = loadCats().filter(function(c) { return c.type === type; });
  for (var i = 0; i < cats.length; i++) {
    for (var j = 0; j < cats[i].keys.length; j++) {
      if (t.indexOf(cats[i].keys[j]) !== -1) return cats[i].name;
    }
  }
  return "";
}

function today() { return Utilities.formatDate(new Date(), "GMT+7", "dd/MM/yyyy"); }

function dateStr(val) {
  return val instanceof Date
    ? Utilities.formatDate(val, "GMT+7", "dd/MM/yyyy")
    : String(val);
}

// ============ TÍNH TỪ BẢNG ĐÃ ĐỌC ============
// Mỗi hàm dưới nhận `data` = toàn bộ tab to_nhap_lieu (8 cột, từ dòng 2) đã đọc SẴN, để lệnh gộp
// (getHome, getStatsBundle) đọc Sheet 1 lần rồi tính nhiều thứ. Lệnh lẻ cũ cũng đi qua đây nên
// hai đường không thể lệch công thức.
function readData() {
  var sheet = getSheet();
  var last  = sheet.getLastRow();
  return last < 2 ? [] : sheet.getRange(2, 1, last - 1, 8).getValues();
}

function toRow(row, rowIndex) {
  return {
    rowIndex:      rowIndex,
    date:          dateStr(row[0]),
    name:          String(row[1] || ""),
    category:      String(row[2] || ""),
    subcategory:   String(row[3] || ""),
    detail:        String(row[4] || ""),
    amount:        Number(row[5]) || 0,
    collected:     row[6] === true,
    collectedDate: row[7] ? dateStr(row[7]) : ""
  };
}

// Dòng thuộc kỳ (month/year rỗng = không lọc vế đó), mới nhất trước
function rowsOf(data, month, year) {
  var rows = [];
  data.forEach(function(row, i) {
    var d = dateStr(row[0]);
    if (month && d.slice(3, 5) !== month) return;
    if (year  && d.slice(6, 10) !== year)  return;
    rows.push(toRow(row, i + 2));
  });
  return rows.reverse();
}

function statsOf(data, month, year) {
  var total = 0, totalIncome = 0, byPerson = {}, byCat = {};
  data.forEach(function(row) {
    var d = dateStr(row[0]);
    if (month && d.slice(3, 5) !== month) return;
    if (year  && d.slice(6, 10) !== year)  return;

    var name = String(row[1] || "");
    var sub  = String(row[3] || "");
    var amt  = Number(row[5]) || 0;

    // Thu nhập tách riêng, không lẫn vào thống kê chi tiêu
    if (String(row[2]) === "Thu nhập") { totalIncome += amt; return; }

    total += amt;
    byPerson[name] = (byPerson[name] || 0) + amt;
    if (sub) byCat[sub] = (byCat[sub] || 0) + amt;
  });
  return { total: total, totalIncome: totalIncome, byPerson: byPerson, byCategory: byCat };
}

function debtsOf(data) {
  var debtMap = {}, collected = [];
  data.forEach(function(row, i) {
    if (String(row[2]) !== "Cho mượn/ Ứng") return;

    var name = String(row[1] || "");
    var amt  = Number(row[5]) || 0;

    if (row[6] === true) {
      // đã thu/đã trả → vào lịch sử (chỉ tính khoản có ngày thu)
      if (row[7]) {
        collected.push({
          rowIndex:      i + 2,
          name:          name,
          detail:        String(row[4] || ""),
          amount:        amt,
          date:          dateStr(row[0]),
          collectedDate: dateStr(row[7])
        });
      }
      return;
    }

    if (!debtMap[name]) debtMap[name] = { balance: 0, rows: [] };
    debtMap[name].balance += amt;
    debtMap[name].rows.push({
      rowIndex: i + 2,
      date:     dateStr(row[0]),
      detail:   String(row[4] || ""),
      amount:   amt
    });
  });

  var debts = Object.keys(debtMap).map(function(name) {
    return { name: name, balance: debtMap[name].balance, rows: debtMap[name].rows };
  }).sort(function(a, b) { return b.balance - a.balance; });

  // Lịch sử đã thu: mới nhất trước, lấy tối đa 20 khoản
  collected.sort(function(a, b) { return dateKey(b.collectedDate) < dateKey(a.collectedDate) ? -1 : 1; });
  return { debts: debts, recentCollected: collected.slice(0, 20) };
}

// Số dư = ban đầu + thu nhập − chi cá nhân − cho mượn CHƯA thu
// (cho mượn đã thu = tiền ra rồi quay về → triệt tiêu)
function balanceOf(data) {
  var startBalance = Number(readCfg("so_du_ban_dau")) || 0;
  var startRaw     = readCfg("tu_ngay");
  var startDate    = startRaw instanceof Date ? dateStr(startRaw) : String(startRaw || "");
  var startKey     = dateKey(startDate);
  var income = 0, spent = 0, pending = 0;

  data.forEach(function(row) {
    var d = dateStr(row[0]);
    if (startKey && dateKey(d) < startKey) return; // trước ngày bắt đầu, bỏ qua

    var cat = String(row[2] || "");
    var amt = Number(row[5]) || 0;

    if (cat === "Thu nhập")      income += amt;
    else if (cat === "Cá nhân")  spent  += amt;
    else if (cat === "Cho mượn/ Ứng" && row[6] !== true) pending += amt;
  });

  return {
    balance:      startBalance + income - spent - pending,
    income:       income,
    spent:        spent,
    pending:      pending,        // dương = đang cho mượn, âm = đang nợ
    startBalance: startBalance,
    startDate:    startDate
  };
}

// ============ DỰ TOÁN ============
// Mỗi dòng = 1 hạng mục của 1 tháng. Chỉ đụng tab du_toan, không đụng sổ giao dịch.
// Ô tháng ghi dạng chữ; nếu ai sửa tay làm Sheet đổi nó thành ngày thì vẫn đọc ra yyyy-MM.
function readBudget() {
  var s = getSS().getSheetByName(TAB_BUDGET);
  if (!s || s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 4).getValues()
    .map(function(r) {
      return {
        month:  r[0] instanceof Date ? Utilities.formatDate(r[0], "GMT+7", "yyyy-MM") : String(r[0]).trim(),
        type:   String(r[1]).trim(),
        name:   String(r[2]).trim(),
        amount: Number(r[3]) || 0
      };
    })
    .filter(function(x) { return /^\d{4}-\d{2}$/.test(x.month) && x.name; });
}

// Thay TRỌN dự toán của 1 tháng, giữ nguyên các tháng khác. Gửi lại y hệt thì kết quả không đổi
// → app được phép gửi lại khi mạng lỗi mà không sợ ghi trùng.
function writeBudget(month, items) {
  var ss = getSS();
  var s  = ss.getSheetByName(TAB_BUDGET);
  if (!s) {
    s = ss.insertSheet(TAB_BUDGET);
    s.getRange(1, 1, 1, 4).setValues([["Tháng", "Loại", "Hạng mục", "Số tiền"]]).setFontWeight("bold");
  }
  var oldRows = Math.max(s.getLastRow() - 1, 0);
  var out = readBudget().filter(function(x) { return x.month !== month; })
    .concat(items)
    .map(function(x) { return [x.month, x.type, x.name, x.amount]; });
  out.sort(function(a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });

  // Ghi đè trước, xóa phần đuôi thừa sau → đứt giữa chừng cũng không có lúc nào tab bị trống.
  s.getRange(2, 1, out.length, 1).setNumberFormat("@");   // giữ "2027-01" là chữ, không thành ngày
  s.getRange(2, 1, out.length, 4).setValues(out);
  if (oldRows > out.length) s.getRange(2 + out.length, 1, oldRows - out.length, 4).clearContent();
}

function ok(data) {
  return ContentService
    .createTextOutput(JSON.stringify(Object.assign({ success: true }, data)))
    .setMimeType(ContentService.MimeType.JSON);
}

function err(msg) {
  return ContentService
    .createTextOutput(JSON.stringify({ success: false, error: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============ MAIN ============
// Các action GHI — phải xếp hàng qua khóa, không cho 2 lệnh ghi chạy chồng nhau
// (2 lệnh ghi đồng thời có thể chen dòng → firstRow sai → Undo xóa nhầm dòng).
var WRITE_ACTIONS = { addRow:1, addSplit:1, addPaidBy:1, addFronted:1, editRow:1,
                      deleteRow:1, markCollected:1, setBalance:1, addPerson:1, addCategory:1,
                      saveBudget:1 };

function doGet(e) {
  var p = e.parameter;

  if (!p.token || p.token !== API_TOKEN) return err("Unauthorized");

  var lock = null;
  try {
    if (WRITE_ACTIONS[p.action]) {
      lock = LockService.getScriptLock();
      lock.waitLock(15000);   // quá 15s không lấy được khóa → ném lỗi, trả về err bên dưới
    }
    switch (p.action) {

      // ── Cấu hình: app gọi 1 lần lúc mở ─────────────────────
      case "getConfig": {
        ensureSetup();
        var people = loadPeople();
        return ok({
          version:      API_VERSION,
          owner:        people.length ? people[0].name : "Khoa",
          people:       people,
          categories:   loadCats(),
          startBalance: Number(readCfg("so_du_ban_dau")) || 0,
          startDate:    String(readCfg("tu_ngay") instanceof Date ? dateStr(readCfg("tu_ngay")) : readCfg("tu_ngay"))
        });
      }

      // ── (giữ tương thích cũ) ───────────────────────────────
      case "getPeople": {
        ensureSetup();
        return ok({ people: loadPeople().map(function(x) { return x.name; }) });
      }

      // ── Thêm người mới ─────────────────────────────────────
      case "addPerson": {
        var name = (p.name || "").trim();
        if (!name) return err("Thiếu tên");

        var exists = loadPeople().some(function(x) { return x.name.toLowerCase() === name.toLowerCase(); });
        if (exists) return err("Tên này đã có rồi");

        // Chỉ ghi cột Tên. Cột "Từ khóa tắt" (B) đã bỏ cùng chức năng nhập nhanh.
        getSS().getSheetByName(TAB_PEOPLE).appendRow([name]);
        return ok({ name: name });
      }

      // ── Thêm hạng mục mới ──────────────────────────────────
      case "addCategory": {
        var name  = (p.name  || "").trim();
        var emoji = (p.emoji || "").trim();
        var type  = (p.type  || "Cá nhân").trim();
        var keys  = (p.keys  || "").trim();
        if (!name) return err("Thiếu tên hạng mục");

        var exists = loadCats().some(function(c) { return c.name.toLowerCase() === name.toLowerCase() && c.type === type; });
        if (exists) return err("Hạng mục này đã có rồi");

        getSS().getSheetByName(TAB_CATS).appendRow([emoji, name, type, keys]);
        return ok({ name: name });
      }

      // ── Lấy giao dịch (lọc theo tháng nếu có month/year) ───
      case "getRows": {
        var sheet = getSheet();
        var last  = sheet.getLastRow();
        if (last < 2) return ok({ rows: [] });

        var month = p.month || "";
        var year  = p.year  || "";
        // scope=all: TOÀN BỘ lịch sử, có chủ ý, KHÔNG cap 500. Phải xin rõ bằng cờ này — trước đây
        // màn Thống kê "Tất cả năm" xin limit=500 nên chỉ lấy 500 dòng MỚI NHẤT, cắt mất phần cũ
        // nhất mà không báo gì. Caller nào không truyền cờ thì giữ nguyên giới hạn mặc định bên dưới.
        var scopeAll = String(p.scope || "") === "all";

        if (scopeAll || month || year) {
          var data = sheet.getRange(2, 1, last - 1, 8).getValues();
          return ok({ rows: scopeAll ? rowsOf(data, "", "") : rowsOf(data, month, year), scope: scopeAll ? "all" : "" });
        }

        var limit = Math.min(parseInt(p.limit || "100"), 500);
        var start = Math.max(2, last - limit + 1);
        var data  = sheet.getRange(start, 1, last - start + 1, 8).getValues();

        var rows = data.map(function(row, i) { return toRow(row, start + i); }).reverse();

        return ok({ rows: rows });
      }

      // ── Trang chủ: dòng của tháng + số dư, ĐỌC SHEET 1 LẦN ──
      // Thay cho getRows(month,year) + getBalance gọi nối đuôi — mỗi lệnh Apps Script tốn ~3s sàn
      // dù dữ liệu ít (đo thật 25/09), nên gộp 2 lệnh = bớt nửa thời gian chờ.
      case "getHome": {
        var data = readData();
        return ok({ rows: rowsOf(data, p.month || "", p.year || ""), balance: balanceOf(data) });
      }

      // ── Thống kê: tổng kỳ + tháng trước + dòng kỳ + công nợ, ĐỌC SHEET 1 LẦN ──
      // Thay cho 4 lệnh lẻ (getStats, getStats tháng trước, getRows, getDebts). Cùng hợp đồng phạm vi
      // với lệnh lẻ: scope=all = toàn bộ lịch sử; không cờ thì năm mặc định là năm hiện tại.
      case "getStatsBundle": {
        var scopeAll = String(p.scope || "") === "all";
        var month = scopeAll ? "" : (p.month || "");
        var year  = scopeAll ? "" : (p.year  || String(new Date().getFullYear()));
        var data  = readData();

        var stats = statsOf(data, month, year);
        stats.month = month; stats.year = year; stats.scope = scopeAll ? "all" : "";

        var prev = null;
        if (month && year) {
          var pm = parseInt(month, 10) - 1, py = parseInt(year, 10);
          if (pm === 0) { pm = 12; py--; }
          var pmStr = (pm < 10 ? "0" : "") + pm;
          prev = statsOf(data, pmStr, String(py));
          prev.month = pmStr; prev.year = String(py);
        }

        return ok({ stats: stats, prev: prev, rows: rowsOf(data, month, year), debts: debtsOf(data) });
      }

      // ── Ghi 1 dòng (chi tiêu hoặc thu nhập) ────────────────
      case "addRow": {
        var name   = p.name   || "";
        var detail = p.detail || "Chi tiêu";
        var amount = parseInt(p.amount || "0");
        var subOvr = p.subcategory || "";

        var cat, sub, daThu;
        if (p.kind === "income") {
          // Thu nhập: luôn ghi tên chủ app, Đã thu = TRUE
          name  = getOwner();
          cat   = "Thu nhập";
          sub   = subOvr || autoHM(detail, "Thu nhập");
          daThu = true;
        } else {
          var isOwner = name === getOwner();
          cat   = isOwner ? "Cá nhân" : "Cho mượn/ Ứng";
          sub   = subOvr || autoHM(detail, cat);
          daThu = isOwner;
        }

        var sheet  = getSheet();
        var newRow = sheet.getLastRow() + 1;
        sheet.appendRow([today(), name, cat, sub, detail, amount, daThu]);

        return ok({ rowIndex: newRow, subcategory: sub });
      }

      // ── Chia bill ──────────────────────────────────────────
      case "addSplit": {
        var detail = p.detail || "Chia bill";
        var amount = parseInt(p.amount || "0");
        var people = (p.people || "").split("|").filter(Boolean);
        var subOvr = p.subcategory || "";

        if (!people.length) return err("Không có người nào");

        var owner = getOwner();
        var per   = Math.round(amount / people.length);
        var rem   = amount - per * people.length;
        var hmCN  = subOvr || autoHM(detail, "Cá nhân");
        var hmCM  = autoHM(detail, "Cho mượn/ Ứng");

        var sheet    = getSheet();
        var firstRow = sheet.getLastRow() + 1;
        var chiTiet  = detail + " (tổng " + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g,'.') + " / " + people.length + " người)";

        people.forEach(function(name, i) {
          var isOwner = name === owner;
          sheet.appendRow([
            today(), name,
            isOwner ? "Cá nhân" : "Cho mượn/ Ứng",
            isOwner ? hmCN : hmCM,
            chiTiet,
            i === 0 ? per + rem : per,
            isOwner   // Đã thu
          ]);
        });

        return ok({ firstRow: firstRow, rowsAdded: people.length, perPerson: per });
      }

      // ── Được trả hộ ────────────────────────────────────────
      case "addPaidBy": {
        var payer  = p.payer  || "";
        var detail = p.detail || "Được trả hộ";
        var amount = parseInt(p.amount || "0");
        var subOvr = p.subcategory || "";

        var owner = getOwner();
        if (!payer || payer === owner) return err("Tên người trả không hợp lệ");

        var halfOwner = Math.round(amount / 2);
        var halfPayer = amount - halfOwner;
        var hmCN = subOvr || autoHM(detail, "Cá nhân");
        var hmCM = autoHM(detail, "Cho mượn/ Ứng");

        var sheet    = getSheet();
        var firstRow = sheet.getLastRow() + 1;
        var chiTiet  = detail + " (tổng " + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g,'.') + " / " + payer + " trả hộ)";

        sheet.appendRow([today(), owner, "Cá nhân",       hmCN, chiTiet,  halfOwner, true]);
        sheet.appendRow([today(), payer, "Cho mượn/ Ứng", hmCM, chiTiet, -halfPayer, false]);

        return ok({ firstRow: firstRow, rowsAdded: 2, halfOwner: halfOwner, halfPayer: halfPayer });
      }

      // ── Họ trả giúp: mình DÙNG khoản, người khác trả hộ TOÀN BỘ ──
      // Ghi 2 dòng (mình chi cá nhân + mình nợ họ) TRONG 1 LẦN CHẠY → atomic: hoặc vào cả hai,
      // hoặc không cái nào. Tránh "nửa giao dịch" như khi frontend gọi 2 lệnh addRow rời (lệnh 2
      // vấp mạng → có khoản chi mà mất khoản nợ).
      case "addFronted": {
        var owner  = getOwner();
        var person = (p.person || "").trim();
        var detail = p.detail || "Chi tiêu";
        var amount = parseInt(p.amount || "0");
        var sub    = p.subcategory || "";
        if (!person || person === owner) return err("Tên người không hợp lệ");
        if (!amount) return err("Thiếu số tiền");
        // Hai dòng thuộc HAI NHÓM hạng mục khác nhau: dòng của mình là Cá nhân (vd "Tiền ăn"), dòng nợ
        // là Cho mượn/ Ứng (vd "Cơm nước"). Trước 27/09 dùng chung 1 hạng mục → chi cá nhân dính "Cơm
        // nước" (Khoa phải sửa tay). Dòng nợ: lấy subDebt app gửi, không có thì dò từ khóa như addPaidBy.
        var subDebt = p.subDebt || autoHM(detail, "Cho mượn/ Ứng");

        var sheet    = getSheet();
        var firstRow = sheet.getLastRow() + 1;
        sheet.appendRow([today(), owner,  "Cá nhân",       sub,     detail,  amount, true]);
        sheet.appendRow([today(), person, "Cho mượn/ Ứng", subDebt, detail, -amount, false]);

        return ok({ firstRow: firstRow, rowsAdded: 2 });
      }

      // ── Sửa giao dịch đã ghi ───────────────────────────────
      case "editRow": {
        var rowIndex = parseInt(p.rowIndex || "0");
        if (rowIndex < 2) return err("Dòng không hợp lệ");

        var sheet = getSheet();
        if (rowIndex > sheet.getLastRow()) return err("Dòng không tồn tại");

        // Chỉ cập nhật field nào được gửi lên
        // Dòng Thu nhập giữ nguyên phân loại, không đổi người
        var curCat  = String(sheet.getRange(rowIndex, 3).getValue());
        var curName = String(sheet.getRange(rowIndex, 2).getValue());

        // CHỐT AN TOÀN: app gửi kèm tên + số tiền nó ĐANG THẤY ở dòng này. Nếu Sheet đã bị
        // xê dịch dòng (chèn/xóa tay trên máy tính) thì nội dung không khớp → TỪ CHỐI sửa,
        // tuyệt đối không sửa nhầm giao dịch khác.
        if (p.verifyName !== undefined && curName.trim() !== String(p.verifyName).trim())
          return err("Dòng đã thay đổi trên Sheet — đóng mở lại app rồi thử lại");
        if (p.verifyAmount !== undefined &&
            (Number(sheet.getRange(rowIndex, 6).getValue()) || 0) !== parseInt(p.verifyAmount))
          return err("Dòng đã thay đổi trên Sheet — đóng mở lại app rồi thử lại");

        if (p.name !== undefined && p.name !== "" && curCat !== "Thu nhập") {
          var isOwner = p.name === getOwner();
          var wasOwner = curName === getOwner();
          sheet.getRange(rowIndex, 2).setValue(p.name);
          sheet.getRange(rowIndex, 3).setValue(isOwner ? "Cá nhân" : "Cho mượn/ Ứng");
          // Chỉ reset "Đã thu" khi đổi bản chất khoản (chủ app ↔ người khác),
          // tránh hồi sinh khoản nợ đã tất toán khi chỉ sửa số tiền/chi tiết
          if (isOwner !== wasOwner) sheet.getRange(rowIndex, 7).setValue(isOwner);
        }
        if (p.subcategory !== undefined) sheet.getRange(rowIndex, 4).setValue(p.subcategory);
        if (p.detail      !== undefined) sheet.getRange(rowIndex, 5).setValue(p.detail);
        if (p.amount      !== undefined) sheet.getRange(rowIndex, 6).setValue(parseInt(p.amount));

        return ok({ rowIndex: rowIndex });
      }

      // ── Xóa dòng ───────────────────────────────────────────
      case "deleteRow": {
        var rowIndex = parseInt(p.rowIndex || "0");
        var count    = parseInt(p.count    || "1");
        if (rowIndex < 2) return err("Dòng không hợp lệ");

        var sheet = getSheet();

        // CHỐT AN TOÀN (như editRow): nội dung dòng phải khớp cái app đang thấy mới cho xóa.
        if (p.verifyName !== undefined &&
            String(sheet.getRange(rowIndex, 2).getValue()).trim() !== String(p.verifyName).trim())
          return err("Dòng đã thay đổi trên Sheet — đóng mở lại app rồi thử lại");
        if (p.verifyAmount !== undefined &&
            (Number(sheet.getRange(rowIndex, 6).getValue()) || 0) !== parseInt(p.verifyAmount))
          return err("Dòng đã thay đổi trên Sheet — đóng mở lại app rồi thử lại");

        sheet.deleteRows(rowIndex, count);
        return ok({ deleted: count });
      }

      // ── Thống kê theo tháng ────────────────────────────────
      case "getStats": {
        // scope=all: cộng TOÀN BỘ lịch sử, không rơi về năm hiện tại. Trước đây "Tất cả năm" gửi
        // year='' rồi backend tự đoán ra năm nay, nên thẻ tổng phía trên và khối hạng mục phía dưới
        // cùng màn lại là hai kỳ khác nhau — tử số một kỳ, mẫu số một kỳ. Caller cũ không truyền cờ
        // thì vẫn mặc định năm hiện tại y như trước.
        var scopeAll = String(p.scope || "") === "all";
        var month = scopeAll ? "" : (p.month || "");
        var year  = scopeAll ? "" : (p.year  || String(new Date().getFullYear()));
        var data = readData();
        if (!data.length) return ok({ total: 0, totalIncome: 0, byPerson: {}, byCategory: {} });

        var s = statsOf(data, month, year);
        s.month = month; s.year = year; s.scope = scopeAll ? "all" : "";
        return ok(s);
      }

      // ── Công nợ ────────────────────────────────────────────
      case "getDebts": {
        var data = readData();
        if (!data.length) return ok({ debts: [] });
        return ok(debtsOf(data));
      }

      // ── Số dư dòng tiền (công thức ở balanceOf) ────────────
      case "getBalance": {
        ensureSetup();
        return ok(balanceOf(readData()));
      }

      // ── Cài số dư ban đầu ──────────────────────────────────
      case "setBalance": {
        ensureSetup();
        var bal  = parseInt(p.balance || "0");
        var date = (p.date || "").trim() || today();
        writeCfg("so_du_ban_dau", bal);
        writeCfg("tu_ngay", date);
        return ok({ startBalance: bal, startDate: date });
      }

      // ── Dự toán: đọc tất cả tháng ──────────────────────────
      case "getBudget": {
        return ok({ budget: readBudget() });
      }

      // ── Dự toán: lưu trọn 1 tháng ──────────────────────────
      // items = JSON [["c"|"t", tên hạng mục, số tiền], ...]; c = Cá nhân (chi), t = Thu nhập, d = Tồn đầu tháng tự đặt
      case "saveBudget": {
        var month = String(p.month || "");
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return err("Tháng dự toán không hợp lệ");
        var raw = JSON.parse(p.items || "[]");
        if (!Array.isArray(raw) || !raw.length) return err("Dự toán trống");

        var items = [];
        for (var bi = 0; bi < raw.length; bi++) {
          var bType = { c: "Cá nhân", t: "Thu nhập", d: "Tồn đầu" }[raw[bi][0]] || "";
          var bName = String(raw[bi][1] || "").trim();
          var bAmt  = Number(raw[bi][2]);
          if (!bType || !bName || !isFinite(bAmt) || bAmt < 0) return err("Dòng dự toán không hợp lệ: " + bName);
          items.push({ month: month, type: bType, name: bName, amount: Math.round(bAmt) });
        }
        writeBudget(month, items);
        return ok({ month: month, count: items.length });
      }

      // ── Đánh dấu đã thu ────────────────────────────────────
      case "markCollected": {
        var indexes = (p.rows || "").split(",").map(Number).filter(function(n) { return n >= 2; });
        if (!indexes.length) return err("Không có dòng nào");

        var sheet = getSheet();

        // CHỐT AN TOÀN: kiểm TÊN + SỐ TIỀN từng dòng trước khi tick. Lệch 1 dòng → từ chối
        // TOÀN BỘ (không tick nửa chừng), báo người dùng làm mới. Chống tick nhầm khi Sheet
        // bị chèn/xóa dòng hoặc app đang cầm danh sách công nợ cũ.
        if (p.verifyAmounts) {
          var vAmts = String(p.verifyAmounts).split(",").map(Number);
          var vName = String(p.verifyName || "").trim();
          for (var vi = 0; vi < indexes.length; vi++) {
            var rN = String(sheet.getRange(indexes[vi], 2).getValue()).trim();
            var rA = Number(sheet.getRange(indexes[vi], 6).getValue()) || 0;
            if ((vName && rN !== vName) || (vi < vAmts.length && rA !== vAmts[vi]))
              return err("Công nợ đã thay đổi — đóng mở lại app rồi thử lại");
          }
        }

        var nowStr = today();
        indexes.forEach(function(r) {
          sheet.getRange(r, 7).setValue(true);
          sheet.getRange(r, 8).setValue(nowStr);   // ghi ngày hoàn tất công nợ
        });
        return ok({ marked: indexes.length, collectedDate: nowStr });
      }

      default:
        return err("Unknown action: " + p.action);
    }

  } catch (e) {
    return err(e.toString());
  } finally {
    if (lock) lock.releaseLock();
  }
}

// ============ WARMUP (giảm cold start) ============
function warmup() {}

function setupWarmupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'warmup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('warmup').timeBased().everyMinutes(20).create();
}
