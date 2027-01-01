// ============================================================
// TEST MÀN THỐNG KÊ — Node built-in only (node:fs, node:vm, node:assert)
// Chạy:  node tests/stats.test.mjs
//
// NGUYÊN TẮC: KHÔNG chép công thức vào test. Test nạp và chạy CHÍNH code đang chạy thật:
//   • pwa/Code.gs      → chạy trong vm, Sheet giả là mảng trong RAM (không đụng Sheet thật)
//   • pwa/index.html   → lấy nguyên khối <script>, chạy trong vm với DOM giả
//   • fetch giả nối frontend → backend, nên đường đi y hệt app thật (kể cả cache localStorage).
// Sửa công thức trong production mà quên sửa ý nghĩa → test này phải đỏ.
// ============================================================
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAS_SRC  = readFileSync(join(ROOT, 'pwa', 'Code.gs'), 'utf8');
const HTML_SRC = readFileSync(join(ROOT, 'pwa', 'index.html'), 'utf8');
const APP_JS   = (() => {
  const m = HTML_SRC.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Không tìm thấy khối <script> chính trong index.html');
  return m[1];
})();

// ============ ĐẾM ĐIỂM ============
let pass = 0; const fails = [];
function check(name, cond, got) {
  if (cond) { pass++; return true; }
  fails.push(name + (got !== undefined ? `  → thực tế: ${JSON.stringify(got)}` : ''));
  return false;
}
function eq(name, actual, expect) { return check(name + ` = ${JSON.stringify(expect)}`, JSON.stringify(actual) === JSON.stringify(expect), actual); }

// ============ SHEET GIẢ + BACKEND THẬT ============
// row: [Ngày, Tên, Phân loại, Hạng mục, Chi tiết, Số tiền, Đã thu, Ngày thu]
const row = (date, cat, sub, amount, opt = {}) =>
  [date, opt.name || 'Khoa', cat, sub, opt.detail || '', amount, opt.collected === true, opt.collectedDate || ''];

// fmtDate: Sheet giả mặc định trả nguyên Date (các mục cũ dựa vào đó); mục 16 cần ngày dd/MM/yyyy như Google.
function makeBackend(rows, cfg = [], cats = [], fmtDate = (d) => d) {
  const sheet = {
    getLastRow: () => rows.length + 1,                     // +1 vì dòng 1 là header
    appendRow: (v) => { rows.push(v.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => rows.slice(r - 2, r - 2 + nr).map(x => x.slice(c - 1, c - 1 + nc)),
      getValue:  () => (r === 1 ? 'tiêu đề' : rows[r - 2][c - 1]),  // dòng 1 = header (ensureSetup đọc)
      setValue:  (v) => { rows[r - 2][c - 1] = v; }                  // editRow ghi từng ô
    })
  };
  // Các tab phụ (tên người, hạng mục, cấu hình) có sẵn nhưng trống → ensureSetup không phải tạo mới
  const emptyTab = { getLastRow: () => 1, getRange: () => ({ getValues: () => [], getValue: () => 'tiêu đề' }) };
  // Tab cau_hinh: cfg = [[khóa, giá trị], ...] (số dư ban đầu, ngày bắt đầu)
  // Tab hang_muc: cats = [[emoji, tên, loại, từ khóa], ...]
  const catTab = { getLastRow: () => cats.length + 1,
                   getRange: (r, c, nr, nc) => ({ getValues: () => cats.slice(r - 2, r - 2 + nr).map(x => x.slice(c - 1, c - 1 + nc)) }) };
  const cfgTab = { getLastRow: () => cfg.length + 1,
                   getRange: (r, c, nr, nc) => ({ getValues: () => cfg.slice(r - 2, r - 2 + nr).map(x => x.slice(c - 1, c - 1 + nc)) }) };
  // Tab du_toan: CHƯA có cho tới khi saveBudget tạo (như Sheet thật). budgetRows gồm cả dòng tiêu đề.
  let budgetRows = null;
  const budTab = {
    getLastRow: () => budgetRows.length,
    getRange: (r, c, nr, nc) => { const o = {
      getValues: () => budgetRows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)),
      setValues: (v) => { v.forEach((x, i) => { budgetRows[r - 1 + i] = x.slice(); }); return o; },
      clearContent: () => { budgetRows.splice(r - 1, nr); return o; },   // chỉ dùng cho phần đuôi
      setNumberFormat: () => o, setFontWeight: () => o }; return o; }
  };
  const out = (t) => ({ __text: t, setMimeType: () => out(t) });
  const ctx = vm.createContext({
    SpreadsheetApp: { openById: () => ({ insertSheet: (n) => { if (n !== 'du_toan') throw new Error('tạo nhầm tab ' + n); budgetRows = []; return budTab; }, getSheetByName: (n) => (n === 'du_toan' ? (budgetRows ? budTab : null) : n === 'to_nhap_lieu' ? sheet : n === 'cau_hinh' ? cfgTab : n === 'hang_muc' ? catTab : emptyTab) }) },
    ContentService: { createTextOutput: out, MimeType: { JSON: 'application/json' } },
    Utilities:      { formatDate: fmtDate },
    LockService:    { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    console
  });
  vm.runInContext(GAS_SRC, ctx);
  call.budgetRows = () => budgetRows;
  return call;
  function call(params) {
    ctx.__e = { parameter: Object.assign({ token: 'chi_tieu_app_secret_2024' }, params) };
    return JSON.parse(vm.runInContext('doGet(__e)', ctx).__text);
  }
}

// ============ DOM GIẢ + FRONTEND THẬT ============
function makeApp(backend) {
  const els = new Map();
  const mkEl = (id) => ({
    id, innerHTML: '', textContent: '', value: '', className: '', disabled: false,
    style: {}, dataset: {}, children: [], _timer: null,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(c) { this.children.push(c); return c; },
    removeChild() {}, remove() {}, addEventListener() {}, removeEventListener() {},
    setAttribute() {}, getAttribute: () => null, insertAdjacentHTML() {},
    focus() {}, blur() {}, click() {}, scrollIntoView() {},
    querySelector: () => null, querySelectorAll: () => [], closest: () => null
  });
  const document = {
    getElementById(id) { if (!els.has(id)) els.set(id, mkEl(id)); return els.get(id); },
    createElement: (tag) => mkEl('<' + tag + '>'),
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
    body: mkEl('body'), documentElement: mkEl('html'), fonts: { ready: Promise.resolve() }
  };
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    get length() { return store.size; },
    key: (i) => [...store.keys()][i] ?? null
  };
  const net = { offline: false, calls: [] };
  const ctx = vm.createContext({
    document, localStorage, console, URL, setTimeout, clearTimeout, setInterval, clearInterval,
    navigator: {}, location: { href: 'https://app.local/' }, alert() {}, confirm: () => true,
    fetch: async (u) => {
      const url = new URL(u);
      const params = {}; url.searchParams.forEach((v, k) => (params[k] = v));
      net.calls.push(params);
      if (net.offline) throw new Error('offline');
      const json = backend(params);
      return { ok: true, status: 200, json: async () => json };
    }
  });
  ctx.window = ctx;
  vm.runInContext(APP_JS, ctx);
  vm.runInContext("S.url = 'https://fake.local/exec'", ctx);
  const run = (code, args) => { ctx.__in = args || {}; return vm.runInContext(code, ctx); };
  return {
    ctx, els, store, net, run,
    html: () => document.getElementById('stats-content').innerHTML,
    render(d, month, year, rows) {
      run('renderStats(__in.d, __in.m, __in.y, __in.rows)', { d, m: month, y: year, rows: rows || [] });
      return this.html();
    },
    async loadStats(year, month) {
      document.getElementById('stats-year').value  = year;
      document.getElementById('stats-month').value = month;
      run("S.screen = 'stats'");   // như go('stats') — đồng bộ xong mới biết vẽ lại màn nào
      try { await run('loadStats()'); } catch (e) { /* loadStats tự nuốt, giữ để test đọc màn */ }
      return this.html();
    }
  };
}

// ============ ĐỌC LẠI MÀN (parse HTML mà production vừa vẽ) ============
const num = (s) => parseInt(String(s).replace(/\./g, ''), 10);
function blocks(html) {
  const at = t => html.indexOf('<p class="text-white font-semibold">' + t + '</p>');
  const iCa = [at('Chi tiêu cá nhân'), at('Chi tiêu so với kế hoạch'), at('Tiền đi đâu cả năm')].find(i => i >= 0) ?? -1, iCm = at('Cho mượn / Ứng');
  const cut = (from, ...after) => {
    if (from < 0) return '';
    const next = after.filter(x => x > from).sort((a, b) => a - b)[0];
    return html.slice(from, next === undefined ? html.length : next);
  };
  return { caNhan: cut(iCa, iCm), choMuon: cut(iCm) };
}
function cats(blockHtml) {
  return blockHtml.split(/<div class="stat-cat" data-k="(?:ca|cm):[^"]*">/).slice(1).map(b => ({
    name:   (b.match(/class="text-gray-200 text-sm truncate">([^<]*)</) || [])[1],
    count:  Number((b.match(/font-size:11px">·(\d+)</) || [])[1]),
    money:  num((b.match(/font-bold ml-2 flex-shrink-0">([\d.]+)/) || [])[1] || '0'),
    note:   (b.match(/<span class="st-note"[^>]*>([^<]*)</) || [])[1],
    badge:  (b.match(/<span class="text-gray-500" style="font-size:11px;font-weight:600[^>]*>([^<]*)<\/span>/) || [])[1],
    width:  Number((b.match(/class="prog-fill[^"]*" style="width:([\d.]+)%/) || [])[1]),
    detail: (b.match(/<span style="color:#[0-9A-Fa-f]{6};font-weight:700;font-size:12px;flex-shrink:0">([^<]*)</g) || [])
              .map(s => { const m = s.match(/>([^<]*)<$/)[1]; return (m[0] === '−' ? -1 : 1) * num(m.replace(/^[+−]/, '')); })
  }));
}
const headerMoney = (blockHtml) => num((blockHtml.match(/text-xs text-right">([\d.]+)<\/span>/) || [])[1] || '0');
const savePct = (html) => (html.match(/id="st-save">(\d+)%<\/span>/) || [])[1];

// ============ FIXTURE ============
const F_KY = [                                            // kỳ mẫu 08/2026 — dùng cho tiêu chí 1
  row('01/08/2026', 'Thu nhập', 'Lương',   10000000),
  row('02/08/2026', 'Cá nhân',  'Tiền ăn',  2000000),
  row('03/08/2026', 'Cá nhân',  'Nhà',      3000000),
  row('04/08/2026', 'Cho mượn/ Ứng', 'Cty',  1500000),
  row('05/08/2026', 'Cho mượn/ Ứng', 'Cty',  -500000),
  row('06/08/2026', 'Cho mượn/ Ứng', 'Marketing', 2000000, { collected: true })
];
const period = (be, month, year) => ({
  d: be({ action: 'getStats', month, year }),
  rows: be({ action: 'getRows', month, year }).rows
});
const allYears = (be) => ({
  d: be({ action: 'getStats', scope: 'all' }),
  rows: be({ action: 'getRows', scope: 'all' }).rows
});

console.log('=== TEST MÀN THỐNG KÊ (chạy logic production) ===\n');

// ============ 1. MẪU SỐ LÀ THU NHẬP ============
{
  const be = makeBackend(F_KY), app = makeApp(be);
  const { d, rows } = period(be, '08', '2026');
  const b = blocks(app.render(d, '08', '2026', rows));
  const ca = cats(b.caNhan), cm = cats(b.choMuon);
  eq('1. Tiền ăn',   ca.find(x => x.name === 'Tiền ăn').badge,   '20%');
  eq('1. Nhà',       ca.find(x => x.name === 'Nhà').badge,       '30%');
  eq('1. Cho mượn: không chia % trên thu nhập nữa', cm.map(x => x.badge), [undefined, undefined]);
  eq('1. tiền Cty cộng có dấu (1.5tr − 0.5tr)', cm.find(x => x.name === 'Cty').money, 1000000);
  const badges = [...ca, ...cm].map(x => x.badge);
  check('1. cách cũ 40/60 và 33/67 KHÔNG còn', !badges.some(x => ['40%', '60%', '33%', '67%'].includes(x)), badges);

  // đổi riêng cờ Đã thu của Marketing → bốn số trên không đổi
  const F2 = F_KY.map(r => r.slice()); F2[5][6] = false;
  const be2 = makeBackend(F2), app2 = makeApp(be2);
  const p2 = period(be2, '08', '2026');
  const b2 = blocks(app2.render(p2.d, '08', '2026', p2.rows));
  eq('1. bỏ cờ Đã thu → tiền y nguyên',
     [...cats(b2.caNhan), ...cats(b2.choMuon)].map(x => x.name + ':' + x.money),
     [...ca, ...cm].map(x => x.name + ':' + x.money));
}

// ============ 2. DƯỚI 1% ============
{
  const be = makeBackend([
    row('01/08/2026', 'Thu nhập', 'Lương', 10000000),
    row('02/08/2026', 'Cá nhân',  'Tiền ăn',  50000)
  ]);
  const app = makeApp(be), { d, rows } = period(be, '08', '2026');
  const c = cats(blocks(app.render(d, '08', '2026', rows)).caNhan)[0];
  eq('2. 50.000/10.000.000 hiện <1% (không phải 1%)', c.badge, '&lt;1%');
}

// ============ 3. KHÔNG CÓ THU NHẬP ============
{
  const be = makeBackend([row('02/08/2026', 'Cá nhân', 'Tiền ăn', 100000)]);
  const app = makeApp(be), { d, rows } = period(be, '08', '2026');
  const html = app.render(d, '08', '2026', rows);
  const c = cats(blocks(html).caNhan)[0];
  eq('3. tiền hạng mục vẫn hiện', c.money, 100000);
  eq('3. badge', c.badge, '—');
  eq('3. thanh rộng', c.width, 0);
  check('3. HTML không có NaN', !html.includes('NaN'), html.match(/.{0,25}NaN.{0,25}/));
  check('3. HTML không có Infinity', !html.includes('Infinity'));
}

// ============ 4. VƯỢT THU NHẬP ============
{
  const be = makeBackend([
    row('01/08/2026', 'Thu nhập', 'Lương', 10000000),
    row('02/08/2026', 'Cá nhân',  'Tiền ăn', 12000000)
  ]);
  const app = makeApp(be), { d, rows } = period(be, '08', '2026');
  const c = cats(blocks(app.render(d, '08', '2026', rows)).caNhan)[0];
  eq('4. badge vượt 100%', c.badge, '120%');
  check('4. thanh kẹp ≤ 100%', c.width <= 100, c.width);
}

// ============ 5. CẢ NĂM CỤ THỂ TRÊN 500 DÒNG (đang đúng — chống hồi quy) ============
{
  const big = [row('01/01/2025', 'Thu nhập', 'Lương', 90000000)];
  for (let i = 0; i < 501; i++) big.push(row('02/03/2025', 'Cá nhân', 'Tiền ăn', 1000));
  const be = makeBackend(big), app = makeApp(be);
  const res = be({ action: 'getRows', month: '', year: '2025' });
  eq('5. getRows cả năm 2025 trả đủ', res.rows.length, 502);
  const c = cats(blocks(app.render(be({ action: 'getStats', month: '', year: '2025' }), '', '2025', res.rows)).caNhan)[0];
  eq('5. tiền = tổng 501 dòng', c.money, 501000);
  eq('5. đếm ·N', c.count, 501);
}

// ============ 6. TẤT CẢ NĂM ============
{
  const many = [
    row('05/02/2024', 'Cá nhân', 'Legacy', 700000),            // dòng CŨ NHẤT
    row('06/02/2024', 'Thu nhập', 'Lương', 1000000),
    row('07/03/2025', 'Thu nhập', 'Lương', 2000000),
    row('08/04/2026', 'Thu nhập', 'Lương', 7000000)
  ];
  for (let i = 0; i < 520; i++) many.push(row('09/05/2026', 'Cá nhân', 'Tiền ăn', 1000));
  const be = makeBackend(many), app = makeApp(be);
  const { d, rows } = allYears(be);
  eq('6. totalIncome = tổng thu nhập cả 3 năm', d.totalIncome, 10000000);
  eq('6. getRows scope=all trả toàn bộ lịch sử', rows.length, many.length);
  const nam = { d: be({ action: 'getStats', month: '', year: '2024' }), rows: be({ action: 'getRows', month: '', year: '2024' }).rows };
  const ca = cats(blocks(app.render(nam.d, '', '2024', nam.rows)).caNhan);
  const legacy = ca.find(x => x.name === 'Legacy');
  check('6. hạng mục Legacy ở dòng cũ nhất vẫn hiện', !!legacy, ca.map(x => x.name));
  if (legacy) { eq('6. tiền Legacy', legacy.money, 700000); eq('6. ·N Legacy', legacy.count, 1); }
  eq('6. cả năm 2024: Legacy = 100% tổng chi', legacy && legacy.badge, '100%');

  // đối chứng: cách CŨ (limit=500, không cờ scope) đánh rơi đúng dòng cũ nhất
  const cu = be({ action: 'getRows', limit: '500' }).rows;
  eq('6. [đối chứng] cách cũ chỉ lấy 500 dòng', cu.length, 500);
  check('6. [đối chứng] cách cũ NUỐT MẤT Legacy', !cu.some(r => r.subcategory === 'Legacy'));
  // đối chứng: getStats không cờ → rơi về năm hiện tại (hợp đồng cũ, giữ cho caller cũ)
  const nay = be({ action: 'getStats', month: '', year: '' });
  check('6. [đối chứng] getStats không cờ vẫn mặc định năm hiện tại',
        nay.year === String(new Date().getFullYear()), nay.year);
}

// ============ 7. NHẤT QUÁN + SỔ TRÊN MÁY ============
{
  const be = makeBackend(F_KY), app = makeApp(be);
  const { d, rows } = period(be, '08', '2026');
  const b = blocks(app.render(d, '08', '2026', rows));
  for (const [ten, blk] of [['Cá nhân', b.caNhan], ['Cho mượn', b.choMuon]]) {
    const list = cats(blk);
    list.forEach(c => eq(`7. ${ten}/${c.name}: tiền = tổng dòng detail`, c.money, c.detail.reduce((s, x) => s + x, 0)));
    if (ten === 'Cho mượn') eq(`7. ${ten}: header = tổng hạng mục đang hiện`, headerMoney(blk), list.reduce((s, c) => s + c.money, 0));
    list.forEach(c => eq(`7. ${ten}/${c.name}: ·N = số dòng detail`, c.count, c.detail.length));
  }

  // Màn Thống kê vẽ từ sổ trên máy phải Y HỆT màn vẽ từ số Google tính (cùng kỳ, cùng dữ liệu)
  const many = F_KY.concat([row('10/07/2026', 'Thu nhập', 'Lương', 8000000), row('11/07/2026', 'Cá nhân', 'Tiền ăn', 900000),
                            row('05/02/2024', 'Cá nhân', 'Legacy', 700000)]);
  const be2 = makeBackend(many);
  for (const [y, m] of [['2026', '08'], ['2026', ''], ['2024', '']]) {
    const a = makeApp(be2);
    const local = await a.loadStats(y, m);
    const ref = a.render(be2({ action: 'getStats', month: m, year: y }), m, y, be2({ action: 'getRows', month: m, year: y }).rows);
    eq(`7. màn Thống kê ${m || '--'}/${y}: sổ trên máy == số Google`, local === ref, true);
    eq(`7. ${m || '--'}/${y}: 1 lệnh đọc cả sổ + 1 lệnh đọc dự toán`,
       a.net.calls.map(c => c.action + ':' + (c.scope || '')).sort(), ['getBudget:', 'getRows:all']);
  }

  // Mở lại app KHÔNG có mạng: sổ đã lưu trên máy vẽ ra y hệt, không phải đợi Google
  const app2 = makeApp(be2);
  const fresh = await app2.loadStats('2026', '08');
  const app3 = makeApp(be2);
  app2.store.forEach((v, k) => app3.store.set(k, v));
  app3.run('S.book = bookLoad()');
  app3.net.offline = true;
  eq('7. mở lại offline: vẽ từ sổ đã lưu == bản vừa tải', await app3.loadStats('2026', '08'), fresh);
  eq('7. vừa đồng bộ < 30s: chuyển màn KHÔNG tải lại sổ', app3.net.calls.filter(c => c.action === 'getRows').length, 0);

  // Sổ lưu từ lâu + mất mạng → vẫn vẽ số cũ, và dòng "cập nhật" nói thật là chưa đồng bộ được
  app3.run('S.book.at = Date.now() - 3600e3');
  const stale = await app3.loadStats('2026', '08');
  eq('7. sổ cũ + mất mạng: vẫn vẽ đủ màn', stale, fresh);
  check('7. sổ cũ + mất mạng: báo "Chưa đồng bộ được"', app3.els.get('debt-updated').textContent.includes('Chưa đồng bộ'),
        app3.els.get('debt-updated').textContent);

  // Chưa từng có sổ + mất mạng → báo lỗi, KHÔNG vẽ thẻ tổng trơ trọi
  const app4 = makeApp(be2);
  app4.net.offline = true;
  const none = await app4.loadStats('2026', '08');
  check('7. chưa có sổ + mất mạng → báo lỗi, không vẽ nửa vời',
        none.includes('Không tải được thống kê') && !none.includes('Chi tiêu cá nhân'), none.slice(0, 120));
}

// ============ 8. TIẾT KIỆM GIỮ NGUYÊN, CÔNG NỢ RỜI MÀN ============
{
  const be = makeBackend(F_KY), app = makeApp(be);
  const { d, rows } = period(be, '08', '2026');
  const html = app.render(d, '08', '2026', rows);
  // Chi = byPerson[OWNER] = mọi dòng của chủ app trừ Thu nhập (5tr cá nhân + 3tr cho mượn) → (10 − 8)/10 = 20%.
  eq('8. Tiết kiệm không đổi công thức', savePct(html), '20');
  check('8. không còn khối Công nợ cần thu, so tháng trước, chi TB/ngày', !/Công nợ cần thu|so tháng trước|Chi TB/.test(html));
}

// ============ 9. LỆNH GỘP = ĐÚNG Y CÁC LỆNH LẺ ============
{
  const many = F_KY.concat([
    row('10/07/2026', 'Thu nhập', 'Lương', 8000000),
    row('11/07/2026', 'Cá nhân',  'Tiền ăn', 900000),
    row('12/12/2025', 'Cá nhân',  'Nhà', 3000000),
    row('03/01/2026', 'Cho mượn/ Ứng', 'Cty', 400000, { name: 'A. Hải', collected: true, collectedDate: '05/01/2026' })
  ]);
  const be = makeBackend(many);
  const strip = (o) => { const x = Object.assign({}, o); delete x.success; return x; };

  const h = be({ action: 'getHome', month: '08', year: '2026' });
  eq('9. getHome.rows == getRows(08/2026)', h.rows, be({ action: 'getRows', month: '08', year: '2026' }).rows);
  eq('9. getHome.balance == getBalance', h.balance, strip(be({ action: 'getBalance' })));

  const b = be({ action: 'getStatsBundle', month: '08', year: '2026' });
  eq('9. bundle.stats == getStats(08/2026)', b.stats, strip(be({ action: 'getStats', month: '08', year: '2026' })));
  const pv = strip(be({ action: 'getStats', month: '07', year: '2026' })); delete pv.scope;
  eq('9. bundle.prev == getStats tháng trước (07/2026)', b.prev, pv);
  eq('9. bundle.rows == getRows(08/2026)', b.rows, be({ action: 'getRows', month: '08', year: '2026' }).rows);
  eq('9. bundle.debts == getDebts', b.debts, strip(be({ action: 'getDebts' })));

  const j = be({ action: 'getStatsBundle', month: '01', year: '2026' });
  eq('9. tháng 01 → tháng trước là 12/2025', [j.prev.month, j.prev.year, j.prev.byCategory], ['12', '2025', { 'Nhà': 3000000 }]);

  const a = be({ action: 'getStatsBundle', scope: 'all' });
  eq('9. bundle scope=all.stats == getStats scope=all', a.stats, strip(be({ action: 'getStats', scope: 'all' })));
  eq('9. bundle scope=all.rows == getRows scope=all', a.rows, be({ action: 'getRows', scope: 'all' }).rows);
  eq('9. bundle scope=all không có tháng trước', a.prev, null);
}

// ============ 10. TRANG CHỦ VẼ TỪ SỔ TRÊN MÁY ============
{
  const now = new Date(), mm = String(now.getMonth() + 1).padStart(2, '0'), yy = String(now.getFullYear());
  const today = String(now.getDate()).padStart(2, '0') + '/' + mm + '/' + yy;
  const cfg = [['so_du_ban_dau', 2000000], ['tu_ngay', '01/01/2020']];
  const be = makeBackend([row('01/01/2019', 'Cá nhân', 'Cũ', 999999),   // trước ngày bắt đầu → không tính
                          row(today, 'Thu nhập', 'Lương', 5000000),
                          row(today, 'Cá nhân', 'Tiền ăn', 45000, { detail: 'phở' }),
                          row(today, 'Cho mượn/ Ứng', 'Cty', 300000, { name: 'A. Hải' })], cfg);

  const app = makeApp(be);
  app.run('initMonthTabs(); S.screen = "home"; applyConfig(__in)', be({ action: 'getConfig' }));
  await app.run('loadHome()');
  eq('10. trang chủ: 1 lệnh đọc cả sổ', app.net.calls.map(c => c.action + ':' + (c.scope || '')), ['getRows:all']);
  check('10. danh sách có khoản phở', app.els.get('tx-list').innerHTML.includes('phở'));
  const bal = be({ action: 'getBalance' }).balance;
  eq('10. số dư tính trên máy == getBalance của Google', app.els.get('card-total').textContent, (bal < 0 ? '-' : '') + app.run('fmt(__in)', bal));
  check('10. có dòng "Cập nhật HH:MM"', /Cập nhật \d{2}:\d{2}/.test(app.els.get('home-updated').textContent), app.els.get('home-updated').textContent);

  app.net.calls.length = 0;
  await app.run('loadHome()'); await app.run('loadDebts()');
  eq('10. qua lại màn trong 30s: không hỏi Google thêm lần nào', app.net.calls.length, 0);

  // Xóa trên máy phải y như Sheet: dòng bị xóa biến mất, các dòng dưới lùi số dòng
  const idx = app.run('S.book.rows.map(r => r.rowIndex)');
  app.run('bookDeleteRows(3, 1)');
  eq('10. bookDeleteRows(3,1): còn 3 dòng, số dòng dồn lên như Sheet',
     app.run('S.book.rows.map(r => r.rowIndex + ":" + r.subcategory)'), ['4:Cty', '3:Tiền ăn', '2:Cũ']);
  eq('10. [đối chứng] trước khi xóa có 4 dòng 5..2', idx, [5, 4, 3, 2]);
}

// ============ 11. LƯU NỀN: FORM ĐÓNG NGAY, LỖI THÌ BÁO RÕ, KHÔNG GHI TRÙNG ============
{
  const rows = [];
  const be = makeBackend(rows);
  const now = new Date();
  const today = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();
  // backend giả giữ lệnh ghi lại cho tới khi test thả ra → thấy được khoảnh khắc "đang lưu"
  let release, fail = false, writes = 0;
  const slow = (params) => {
    if (params.action !== 'addRow') return be(params);
    writes++;
    return new Promise((res) => { release = () => {
      if (fail) return res({ success: false, error: 'Mất mạng' });
      rows.push(row(today, 'Cá nhân', '', Number(params.amount), { detail: params.detail }));
      res({ success: true, rowIndex: rows.length + 1, subcategory: '' });
    }; });
  };
  const app = makeApp(be);
  // fetch giả mặc định gọi backend đồng bộ; thay bằng bản chờ được backend chậm
  app.ctx.fetch = async (u) => {
    const url = new URL(u); const params = {}; url.searchParams.forEach((v, k) => (params[k] = v));
    app.net.calls.push(params);
    const json = await slow(params);
    return { ok: true, status: 200, json: async () => json };
  };
  app.run("initMonthTabs(); OWNER='Khoa'; S.selectedPerson0='Khoa'; S.kind0='chi'; S.amts[0]='45000'; document.getElementById('dt0').value='bún bò'");
  const done = app.run('submit0()');
  await new Promise(r => setTimeout(r, 0));
  const list = () => app.els.get('tx-list').innerHTML;
  check('11. chưa đợi backend: khoản mới đã hiện "Đang lưu…"', list().includes('bún bò') && list().includes('Đang lưu'), list().slice(0, 200));
  eq('11. form đã reset ngay (số tiền về 0)', app.run('S.amts[0]'), '0');
  release(); await done; await new Promise(r => setTimeout(r, 0));
  check('11. xong: hết chữ "Đang lưu", khoản thật từ Sheet hiện ra', !list().includes('Đang lưu') && list().includes('bún bò'), list().slice(0, 200));
  eq('11. xong: Sheet có đúng 1 dòng', rows.length, 1);
  eq('11. xong: nút Hoàn tác biết dòng vừa ghi', app.run('S.lastRowIndex'), 2);

  fail = true;
  app.run("S.selectedPerson0='Khoa'; S.amts[0]='30000'; document.getElementById('dt0').value='trà đá'");
  const done2 = app.run('submit0()');
  await new Promise(r => setTimeout(r, 0));
  release(); await done2;
  eq('11. lỗi: lệnh ghi KHÔNG tự thử lại (chống ghi trùng)', writes, 2);
  const toast = app.els.get('toast').textContent;
  check('11. lỗi: báo rõ khoản nào chưa lưu', toast.includes('trà đá') && toast.includes('30.000') && toast.includes('Mất mạng'), toast);
  await new Promise(r => setTimeout(r, 0));
  check('11. lỗi: dòng "Đang lưu" biến mất, không để khoản ma', !list().includes('trà đá'), list().slice(0, 200));
}

// ============ 12. TÍNH TRÊN MÁY == GOOGLE TÍNH (lệch 1 đồng là đỏ) ============
{
  const strip = (o) => { const x = Object.assign({}, o); ['success', 'month', 'year', 'scope'].forEach(k => delete x[k]); return x; };
  const soSanh = (ten, data, cfg) => {
    const be = makeBackend(data, cfg), app = makeApp(be);
    const book = be({ action: 'getRows', scope: 'all' }).rows;
    const conf = be({ action: 'getConfig' });
    let lech = 0; const lan = [];
    const ky = [['', '']];
    new Set(data.map(r => r[0].slice(6, 10))).forEach(y => { ky.push(['', y]); for (let m = 1; m <= 12; m++) ky.push([String(m).padStart(2, '0'), y]); });
    for (const [m, y] of ky) {
      const scope = !y ? { scope: 'all' } : { month: m, year: y };
      const b = be(Object.assign({ action: 'getStatsBundle' }, scope));
      const L = (code) => app.run(code, { rows: book, m, y });
      if (JSON.stringify(L('localStats(__in.rows, __in.m, __in.y)')) !== JSON.stringify(strip(b.stats))) { lech++; lan.push('stats ' + m + '/' + y); }
      if (JSON.stringify(L('localRows(__in.rows, __in.m, __in.y)')) !== JSON.stringify(b.rows)) { lech++; lan.push('rows ' + m + '/' + y); }
    }
    eq(`12. ${ten}: thống kê + dòng mọi kỳ (${ky.length} kỳ) khớp Google`, lan, []);
    eq(`12. ${ten}: công nợ khớp getDebts`, app.run('localDebts(__in)', book), strip(be({ action: 'getDebts' })));
    eq(`12. ${ten}: số dư khớp getBalance`,
       app.run('localBalance(__in.rows, {startBalance: Number(__in.c.startBalance)||0, startDate: String(__in.c.startDate||"")})', { rows: book, c: conf }),
       strip(be({ action: 'getBalance' })));
  };

  soSanh('sổ mẫu', F_KY.concat([
    row('10/07/2026', 'Thu nhập', 'Lương', 8000000),
    row('12/12/2025', 'Cá nhân', 'Nhà', 3000000),
    row('03/01/2026', 'Cho mượn/ Ứng', 'Cty', 400000, { name: 'A. Hải', collected: true, collectedDate: '05/01/2026' }),
    row('04/01/2026', 'Cho mượn/ Ứng', '', -250000, { name: 'C. Kỳ' })
  ]), [['so_du_ban_dau', 1500000], ['tu_ngay', '01/01/2026']]);

  // Sổ ngẫu nhiên (hạt giống cố định → lần nào chạy cũng cùng dữ liệu): nhiều người, số âm, đã thu/chưa,
  // ngày thu trùng nhau, hạng mục rỗng — những chỗ dễ lệch thứ tự/dấu nhất.
  let seed = 20260925; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const NGUOI = ['Khoa', 'A. Hải', 'C. Kỳ', 'Quan', 'Phi'], LOAI = ['Cá nhân', 'Cho mượn/ Ứng', 'Thu nhập'], HM = ['Tiền ăn', 'Nhà', 'Cty', '', 'Lương'];
  const rand = [];
  for (let i = 0; i < 400; i++) {
    const d = String(1 + rnd(28)).padStart(2, '0') + '/' + String(1 + rnd(12)).padStart(2, '0') + '/' + (2024 + rnd(3));
    const loai = LOAI[rnd(3)], thu = rnd(2) === 1;
    rand.push(row(d, loai, HM[rnd(5)], (rnd(5) === 0 ? -1 : 1) * 1000 * (1 + rnd(900)),
                  { name: NGUOI[rnd(5)], detail: 'k' + i, collected: thu, collectedDate: thu && rnd(3) ? '0' + (1 + rnd(9)) + '/0' + (1 + rnd(9)) + '/2026' : '' }));
  }
  soSanh('400 dòng ngẫu nhiên', rand, [['so_du_ban_dau', 777000], ['tu_ngay', '15/06/2025']]);
  soSanh('không cấu hình số dư', rand.slice(0, 50));
}

// ============ 13. ĐỒNG BỘ CŨ VỀ MUỘN KHÔNG ĐƯỢC ĐÈ BẢN MỚI ============
// Mở màn → lượt đồng bộ A chạy (chậm, mang sổ TRƯỚC khi ghi). Ghi xong → lượt B ép buộc, về nhanh với
// sổ SAU khi ghi. A về muộn nhất → nếu không chặn, khoản vừa ghi biến mất khỏi màn.
{
  const now = new Date();
  const today = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();
  const cu  = makeBackend([row(today, 'Cá nhân', 'Tiền ăn', 10000, { detail: 'cũ' })]);
  const moi = makeBackend([row(today, 'Cá nhân', 'Tiền ăn', 10000, { detail: 'cũ' }), row(today, 'Cá nhân', 'Tiền ăn', 20000, { detail: 'mới ghi' })]);
  const app = makeApp(cu);
  let thaA;
  let lan = 0;
  app.ctx.fetch = async (u) => {
    const url = new URL(u); const params = {}; url.searchParams.forEach((v, k) => (params[k] = v));
    lan++;
    const json = lan === 1 ? await new Promise(r => { thaA = () => r(cu(params)); }) : moi(params);
    return { ok: true, status: 200, json: async () => json };
  };
  app.run('initMonthTabs(); S.screen = "home"');
  const A = app.run('syncBook()');
  await new Promise(r => setTimeout(r, 0));
  await app.run('syncBook(true)');
  thaA(); await A;
  check('13. lượt cũ về muộn KHÔNG đè: sổ vẫn có khoản "mới ghi"',
        app.run('S.book.rows.some(r => r.detail === "mới ghi")') && app.els.get('tx-list').innerHTML.includes('mới ghi'),
        app.run('S.book.rows.map(r => r.detail)'));
}

// ============ 14. SOÁT TĂNG TRƯỞNG 27/09: 3 LỖI ĐÃ SỬA ============
{
  const now = new Date();
  const today = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();

  // (1) App mở từ tháng trước, chạy nền qua ngày mùng 1 → khoản ghi hôm nay vẫn phải hiện ở Trang chủ
  {
    const be = makeBackend([row(today, 'Cá nhân', 'Tiền ăn', 25000, { detail: 'phở mùng 1' })]);
    const app = makeApp(be);
    app.run('S.screen = "home"; S.curMonth = ((new Date().getMonth() + 11) % 12) + 1; S.curYear = new Date().getFullYear() - (new Date().getMonth() === 0 ? 1 : 0)');
    await app.run('loadHome()');
    check('14.1 app kẹt tháng trước → khoản hôm nay VẪN hiện ở Trang chủ', app.els.get('tx-list').innerHTML.includes('phở mùng 1'),
          app.els.get('tx-list').innerHTML.slice(0, 120));
    app.run('S.curMonth = ((new Date().getMonth() + 11) % 12) + 1');
    app.run("S.pending = [{ date: todayVN(), pending: true, name: 'Khoa', category: 'Cá nhân', detail: 'trà sữa', amount: 30000 }]; renderRows()");
    check('14.1 dòng "Đang lưu" của khoản hôm nay cũng hiện dù app đang giữ tháng cũ', app.els.get('tx-list').innerHTML.includes('trà sữa'));
  }

  // (2) Lưu xong nhưng đồng bộ còn treo (Google chậm) → dòng phải ghi "Đã lưu", không còn "Đang lưu"
  {
    const rows = [];
    const be = makeBackend(rows);
    let thaDongBo = null, dongBoLoi = false, daThaLoi = false, giuDongBo = true;
    const app = makeApp(be);
    app.ctx.fetch = async (u) => {
      const url = new URL(u); const params = {}; url.searchParams.forEach((v, k) => (params[k] = v));
      app.net.calls.push(params);
      let json;
      if (params.action === 'addRow') {
        rows.push(row(today, 'Cá nhân', '', Number(params.amount), { detail: params.detail }));
        json = { success: true, rowIndex: rows.length + 1 };
      } else if (params.action === 'getRows' && params.scope === 'all' && giuDongBo && (dongBoLoi || app.run('S.pending.length') > 0)) {
        if (dongBoLoi && daThaLoi) throw new Error('Google 404');   // app tự thử lại → hỏng ngay, không treo
        await new Promise(r => { thaDongBo = r; });   // đồng bộ sau khi ghi: treo tới khi test thả
        if (dongBoLoi) { daThaLoi = true; throw new Error('Google 404'); }
        json = be(params);
      } else json = be(params);
      return { ok: true, status: 200, json: async () => json };
    };
    const list = () => app.els.get('tx-list').innerHTML;
    app.run("initMonthTabs(); OWNER='Khoa'; S.screen='home'; S.selectedPerson0='Khoa'; S.kind0='chi'; S.amts[0]='45000'; document.getElementById('dt0').value='bún chả'");
    const done = app.run('submit0()');
    for (let i = 0; i < 5 && !thaDongBo; i++) await new Promise(r => setTimeout(r, 0));
    check('14.2 Sheet đã nhận, đồng bộ còn treo → dòng ghi "Đã lưu"', list().includes('bún chả') && list().includes('Đã lưu') && !list().includes('Đang lưu'),
          list().slice(0, 300));
    thaDongBo(); await done;
    eq('14.2 đồng bộ xong → khoản hiện đúng 1 lần (dòng tạm đã gỡ)', (list().match(/>bún chả</g) || []).length, 1);
    check('14.2 đồng bộ xong → hết nhãn "Đã lưu · đang đồng bộ"', !list().includes('đang đồng bộ'));

    // Đồng bộ HỎNG sau khi lưu thành công → khoản vẫn nằm trên màn, không biến mất như chưa ghi.
    // Từ 29/09: đã có sổ trên máy (lượt trên) nên khoản vào thẳng sổ như dòng thật, không còn dòng tạm.
    dongBoLoi = true; thaDongBo = null;
    app.run("S.selectedPerson0='Khoa'; S.amts[0]='15000'; document.getElementById('dt0').value='nước mía'");
    const done2 = app.run('submit0()');
    for (let i = 0; i < 5 && !thaDongBo; i++) await new Promise(r => setTimeout(r, 0));
    thaDongBo(); await done2;
    check('14.2 lưu được mà đồng bộ hỏng → khoản vẫn hiện (đã vào sổ trên máy)', list().includes('nước mía') && app.run('S.book.rows.some(r => r.detail === "nước mía")'), list().slice(0, 300));
    dongBoLoi = false; giuDongBo = false;
    await app.run('syncBook(true)');
    eq('14.2 lượt đồng bộ sau thành công → khoản thật thay dòng tạm, không trùng', (list().match(/>nước mía</g) || []).length, 1);
  }

  // (3) Rác bộ nhớ v58/v59 bị dọn, sổ + cache cấu hình giữ nguyên
  {
    const app = makeApp(makeBackend([]));
    const s = app.store;
    s.set('ct_book', '{"rows":[],"at":1}');
    s.set('ct_{"action":"getConfig"}', '{"data":{},"exp":9e15}');
    s.set('ct_{"action":"getRows","scope":"all"}', 'x'.repeat(140000));
    s.set('ct_{"action":"getStatsBundle","month":"08","year":"2026"}', 'y');
    s.set('apiUrl', 'https://fake.local/exec');
    app.run('cleanOldCache()');
    eq('14.3 chỉ còn sổ + cấu hình + URL', [...s.keys()].sort(), ['apiUrl', 'ct_book', 'ct_{"action":"getConfig"}']);
  }
}

// ============ 15. SỬA KHOẢN CŨ + CẦN XEM LẠI + HỌ TRẢ GIÚP (27/09) ============
{
  const now = new Date();
  const today = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();

  // (3) Họ trả giúp: dòng của mình mang hạng mục Cá nhân, dòng nợ mang hạng mục Cho mượn
  {
    const CATS = [['🍜', 'Tiền ăn', 'Cá nhân', 'ăn, cơm, bún, phở'], ['🍚', 'Cơm nước', 'Cho mượn/ Ứng', 'cơm, ăn, bún, phở'],
                  ['🏢', 'Cty', 'Cho mượn/ Ứng', 'cty']];
    const rows = [];
    const be = makeBackend(rows, [], CATS);
    const app = makeApp(be);
    app.run("initMonthTabs(); S.screen='home'; applyConfig(__in)", be({ action: 'getConfig' }));
    app.run("OWNER='Khoa'");
    app.run("S.selectedPerson0='Việt'; setDir('i_owe'); setOweMode('fronted')");
    const chips = app.run('hmList0().map(h => h.name)');
    check('15.3 chọn người khác + Họ trả giúp → chip là hạng mục CÁ NHÂN', chips.includes('Tiền ăn') && !chips.includes('Cơm nước'), chips);
    app.run("setOweMode('cash')");
    check('15.3 đổi sang Vay tiền mặt → chip về nhóm Cho mượn', app.run('hmList0().map(h => h.name)').includes('Cơm nước'));
    app.run("setDir('them_owe')");
    check('15.3 Họ nợ mình → chip nhóm Cho mượn', app.run('hmList0().map(h => h.name)').includes('Cơm nước'));
    eq('15.3 dò chi tiết "bún thập cẩm" trong nhóm Cho mượn → Cơm nước', app.run("(matchHM(HM_CHO_MUON, 'bún thập cẩm') || {}).name"), 'Cơm nước');
    eq('15.3 dò "bún thập cẩm" trong nhóm Cá nhân → Tiền ăn', app.run("(matchHM(HM_CA_NHAN, 'bún thập cẩm') || {}).name"), 'Tiền ăn');

    // Đi trọn đường ghi: frontend → Code.gs thật → Sheet giả. Fake chip DOM không chọn được chip nên
    // gắn getHM trả đúng chip mà hmList0 sẽ bật (Tiền ăn) — phần đang thử là 2 dòng ra Sheet.
    app.run("setDir('i_owe'); setOweMode('fronted'); getHM = () => 'Tiền ăn'; S.kind0='chi'; S.amts[0]='55000'; document.getElementById('dt0').value='bún thập cẩm'");
    await app.run('submit0()');
    eq('15.3 addFronted ghi 2 dòng: Khoa/Cá nhân/Tiền ăn + Việt/Cho mượn/Cơm nước',
       rows.map(r => [r[1], r[2], r[3], r[5]]), [['Khoa', 'Cá nhân', 'Tiền ăn', 55000], ['Việt', 'Cho mượn/ Ứng', 'Cơm nước', -55000]]);

    // Backend: app KHÔNG gửi subDebt (bản app cũ) → backend tự dò bằng từ khóa trong Sheet, không dùng chung
    const rows2 = [];
    const be2 = makeBackend(rows2, [], CATS);
    const res = be2({ action: 'addFronted', person: 'Việt', detail: 'bún', amount: '30000', subcategory: 'Tiền ăn' });
    eq('15.3 backend: không có subDebt → dòng nợ tự dò ra "Cơm nước" (không dùng lại "Tiền ăn")', [res.success, rows2.map(r => r[3])], [true, ['Tiền ăn', 'Cơm nước']]);
  }

  // (2) Cần xem lại: đúng 4 loại dấu hiệu, dòng đúng thì không vào danh sách
  {
    const app = makeApp(makeBackend([]));
    const book = [
      { rowIndex: 9, date: '20/07/2026', name: 'Khoa', category: 'Cá nhân', subcategory: '', detail: 'thiếu', amount: 50000 },
      { rowIndex: 8, date: '19/07/2026', name: 'Khoa', category: 'Cá nhân', subcategory: 'Cơm nước', detail: 'sai nhóm', amount: 55000 },
      { rowIndex: 7, date: '18/07/2026', name: 'Việt', category: 'Cho mượn/ Ứng', subcategory: 'Cơm nước', detail: 'số lạ', amount: -99 },
      { rowIndex: 6, date: '17/07/2026', name: 'Khoa', category: 'Cá nhân', subcategory: 'Không xác định', detail: 'kxđ', amount: 20000 },
      { rowIndex: 5, date: '16/07/2026', name: 'Khoa', category: 'Cá nhân', subcategory: 'Tiền ăn', detail: 'đúng', amount: 40000 },
      { rowIndex: 4, date: '15/07/2026', name: 'Khoa', category: 'Thu nhập', subcategory: 'Lương', detail: 'lương', amount: 9000000 },
      { rowIndex: 3, date: '14/07/2026', name: 'A. Hải', category: 'Cho mượn/ Ứng', subcategory: 'Cty', detail: 'đúng 2', amount: 100000 }
    ];
    const list = app.run('reviewRows(__in).map(x => [x.r.detail, x.why.join(" · ")])', book);
    eq('15.2 Cần xem lại: đúng 4 dòng, đúng lý do, mới nhất trước', list, [
      ['thiếu', 'Thiếu hạng mục'],
      ['sai nhóm', '"Cơm nước" không thuộc Cá nhân'],
      ['số lạ', 'Số tiền -99đ'],
      ['kxđ', 'Không xác định']
    ]);
    const html = app.run('reviewHtml(reviewRows(__in))', book);
    check('15.2 khối có tiêu đề + số dòng', html.includes('Cần xem lại') && html.includes('4 dòng'), html.slice(0, 200));
    eq('15.2 mỗi dòng bấm được → mở bảng sửa', (html.match(/onclick='openTxDetail\(/g) || []).length, 4);
    eq('15.2 sổ sạch → không vẽ khối', app.run('reviewHtml(reviewRows(__in))', book.slice(4)), '');
    // bấm vào dòng → openTxDetail nhận đúng dòng (có rowIndex để sửa)
    const payload = html.match(/onclick='openTxDetail\(([^']*)\)'/)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    eq('15.2 dữ liệu mở bảng sửa đúng dòng', JSON.parse(payload).rowIndex, 9);
  }

  // (1) Khoản trong Thống kê (kể cả tháng cũ) bấm được → mở bảng sửa đúng dòng
  {
    const be = makeBackend([row('03/07/2026', 'Cá nhân', 'Tiền ăn', 30000, { detail: 'phở tháng 7' }), row(today, 'Cá nhân', 'Tiền ăn', 1000)]);
    const app = makeApp(be);
    const html = await app.loadStats('2026', '07');
    const m = html.match(/<div class="stat-detail-row"[^>]*onclick='openTxDetail\(([^']*)\)'>/);
    check('15.1 khoản tháng 7 trong Thống kê có nút mở bảng sửa', !!m);
    if (m) {
      const r = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
      eq('15.1 mở đúng dòng tháng 7 (có số dòng Sheet để sửa)', [r.detail, r.rowIndex], ['phở tháng 7', 2]);
    }
  }
}

// ============ 16. TỐC ĐỘ 29/09: LƯU XONG SỐ ĐỔI NGAY + HẠN CHỜ GOOGLE + MỞ APP BẰNG BẢN LƯU ============
{
  const now = new Date();
  const today = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();
  const soSanh = r => [r.rowIndex, r.date, r.name, r.category, r.subcategory, r.detail, r.amount, r.collected];

  // (1) Có sổ trên máy: ghi xong là dòng thật vào sổ + số dư đổi NGAY, trong khi lượt tải cả sổ còn treo.
  //     Dòng máy tự dựng phải trùng từng trường với dòng Code.gs thật ghi vào Sheet (trừ ngày: Sheet giả
  //     không định dạng ngày).
  {
    const CATS = [['🍜', 'Tiền ăn', 'Cá nhân', 'ăn, bún'], ['🍚', 'Cơm nước', 'Cho mượn/ Ứng', 'bún, cơm'], ['💰', 'Lương', 'Thu nhập', 'lương']];
    const cfg = [['so_du_ban_dau', 1000000], ['tu_ngay', '01/01/2020']];
    const rows = [row(today, 'Cá nhân', 'Tiền ăn', 10000, { detail: 'cũ' })];
    const ngayVN = d => Object.prototype.toString.call(d) === '[object Date]' ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear() : d;
    const be = makeBackend(rows, cfg, CATS, ngayVN);
    const app = makeApp(be);
    app.run("initMonthTabs(); S.screen='home'; applyConfig(__in)", be({ action: 'getConfig' }));
    await app.run('loadHome()');
    let giu = false, tha = [];
    app.ctx.fetch = async (u) => {
      const url = new URL(u); const params = {}; url.searchParams.forEach((v, k) => (params[k] = v));
      app.net.calls.push(params);
      if (giu && params.action === 'getRows') await new Promise(r => tha.push(r));   // Google chậm: đồng bộ treo
      const json = be(params);
      return { ok: true, status: 200, json: async () => json };
    };
    const list = () => app.els.get('tx-list').innerHTML;
    const doi = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setTimeout(r, 0)); };
    const ghi = [
      ['chi của mình', "S.selectedPerson0='Khoa'; setDir('them_owe'); S.kind0='chi'; getHM = () => 'Tiền ăn'; S.amts[0]='45000'; document.getElementById('dt0').value='bún bò'", 'submit0()'],
      ['thu nhập', "setKind('thu'); getHM = () => ''; S.amts[0]='7000000'; document.getElementById('dt0').value='lương tháng 9'", 'submit0()'],
      ['họ trả giúp', "setKind('chi'); S.selectedPerson0='Việt'; setDir('i_owe'); setOweMode('fronted'); getHM = () => 'Tiền ăn'; S.amts[0]='55000'; document.getElementById('dt0').value='bún thập cẩm'", 'submit0()'],
      ['vay tiền mặt', "S.selectedPerson0='Việt'; setDir('i_owe'); setOweMode('cash'); getHM = () => ''; S.amts[0]='200000'; document.getElementById('dt0').value='mượn tạm'", 'submit0()'],
      ['chia bill', "getHM = () => 'Tiền ăn'; S.amts[1]='100000'; document.getElementById('dt1').value='bún chả'; document.querySelectorAll = (q) => q === '#pc1 .chip-on' ? [{dataset:{name:'Khoa'}},{dataset:{name:'Việt'}},{dataset:{name:'Hải'}}] : []", 'submit1()']
    ];
    for (const [ten, chuanBi, lenh] of ghi) {
      const truoc = rows.length;
      giu = true; tha = [];
      app.run(chuanBi);
      const done = app.run(lenh);
      await doi();
      check(`16.1 ${ten}: đồng bộ còn treo mà sổ trên máy đã có dòng mới`, tha.length > 0 && app.run('S.book.rows.length') === rows.length, [tha.length, app.run('S.book.rows.length'), rows.length]);
      const sheet = be({ action: 'getRows', scope: 'all' }).rows.slice(0, rows.length - truoc).map(soSanh);
      eq(`16.1 ${ten}: dòng máy dựng == dòng Code.gs ghi (số dòng, ngày, người, phân loại, hạng mục, chi tiết, tiền, đã thu)`,
         app.run('S.book.rows.slice(0, __in).map(r => [r.rowIndex, r.date, r.name, r.category, r.subcategory, r.detail, r.amount, r.collected])', rows.length - truoc), sheet);
      eq(`16.1 ${ten}: số dư đổi ngay == getBalance của Google`, app.els.get('card-total').textContent,
         (b => (b < 0 ? '-' : '') + app.run('fmt(__in)', b))(be({ action: 'getBalance' }).balance));
      check(`16.1 ${ten}: không còn dòng tạm "Đang lưu"/"Đã lưu"`, app.run('S.pending.length') === 0 && !list().includes('Đang lưu') && !list().includes('Đã lưu'), list().slice(0, 200));
      giu = false; tha.forEach(r => r()); await done;
      eq(`16.1 ${ten}: đồng bộ xong vẫn đúng số dòng (không trùng)`, app.run('S.book.rows.length'), rows.length);
    }

    // Sửa khoản cũ: số đổi ngay theo đúng luật editRow (đổi người → đổi phân loại + đã thu)
    const cu = app.run('S.book.rows.find(r => r.detail === "cũ")');
    app.run("S.curTx = __in; document.getElementById('ed-amount').value = '99000'; document.getElementById('ed-detail').value = 'cũ đã sửa'; document.getElementById('ed-sub').value = 'Cơm nước'; document.getElementById('ed-name').value = 'Việt'", cu);
    giu = true; tha = [];
    await app.run('saveEdit()');
    eq('16.2 lệnh sửa chạy thật tới Sheet (không thì phép so dưới vô nghĩa)', [app.els.get('toast').textContent, rows[0][4], rows[0][1]], ['Đã lưu thay đổi ✓', 'cũ đã sửa', 'Việt']);
    eq('16.2 sửa xong (đồng bộ còn treo): dòng trên máy == dòng Code.gs vừa sửa',
       soSanh(app.run('S.book.rows.find(r => r.rowIndex === __in)', cu.rowIndex)),
       soSanh(be({ action: 'getRows', scope: 'all' }).rows.find(r => r.rowIndex === cu.rowIndex)));
    giu = false; tha.forEach(r => r()); await doi();
  }

  // (2) Hạn chờ: Google treo KHÔNG còn giữ app "đang đồng bộ" mãi. Đồng hồ tua nhanh 1000 lần.
  {
    const app = makeApp(makeBackend([]));
    app.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) / 1000);
    let goi = 0, ghi = 0;
    app.ctx.fetch = (u) => {
      const a = new URL(u).searchParams.get('action');
      if (a === 'getRows') goi++; else ghi++;
      return new Promise(() => {});   // Google không bao giờ trả lời
    };
    const t0 = Date.now();
    // App không tự bỏ cuộc → test ghi "TREO" sau 3s thật thay vì đứng im
    const chan = (p) => Promise.race([p, new Promise(r => setTimeout(() => r('TREO'), 3000))]);
    const loi = await chan(app.run('syncBook(true)').then(() => '', e => e.message));
    check('16.3 đồng bộ treo → bỏ cuộc có lỗi rõ, không treo mãi', /không trả lời/.test(loi), loi);
    eq('16.3 lệnh đọc: 3 lượt (1 + thử lại 2)', goi, 3);
    check('16.3 xong lượt thì nhả khóa đồng bộ (lần sau gọi được lượt mới)', app.run('_syncing') === null && !!app.run('S.syncErr'));
    check('16.3 [tua nhanh] cả chuỗi dưới 2s', Date.now() - t0 < 2000, Date.now() - t0);

    // Đã có sổ (vừa đồng bộ) → màn chủ không báo "Lỗi tải dữ liệu" đè lên toast của lệnh ghi
    app.run("S.book = { rows: [], at: Date.now() }; initMonthTabs(); OWNER='Khoa'; S.selectedPerson0='Khoa'; S.kind0='chi'; S.amts[0]='30000'; document.getElementById('dt0').value='trà đá'");
    eq('16.3 lệnh ghi treo → có kết thúc', await chan(app.run('submit0()').then(() => 'XONG')), 'XONG');
    eq('16.3 lệnh ghi treo → hết hạn, KHÔNG tự thử lại (chống ghi trùng)', ghi, 1);
    const toast = app.els.get('toast').textContent;
    check('16.3 lệnh ghi treo → báo rõ khoản nào + "xem danh sách"', toast.includes('trà đá') && toast.includes('không trả lời') && toast.includes('xem danh sách'), toast);
    check('16.3 lệnh ghi treo → không để dòng "Đang lưu" kẹt', !app.els.get('tx-list').innerHTML.includes('Đang lưu'));
  }

  // (3) Service worker: mạng ì (không báo lỗi, không trả lời) mà máy có bản lưu → trả bản lưu NGAY.
  {
    const SW_SRC = readFileSync(join(ROOT, 'pwa', 'sw.js'), 'utf8');
    const kho = new Map();
    const cache = { put: async (req, res) => { kho.set(req.url, res); }, addAll: async () => {} };
    let mang = () => new Promise(() => {});   // lie-fi
    const nghe = {};
    const sw = vm.createContext({
      URL, console, Promise,
      self: { addEventListener: (ten, fn) => { nghe[ten] = fn; }, skipWaiting() {}, clients: { claim() {} } },
      caches: { open: async () => cache, keys: async () => [], delete: async () => true,
                match: async (req, opt) => kho.get(opt && opt.ignoreSearch ? req.url.split('?')[0] : req.url) },
      fetch: (req) => mang(req)
    });
    vm.runInContext(SW_SRC, sw);
    const phat = (url, mode = 'no-cors') => {
      let tra = null; const cho = [];
      nghe.fetch({ request: { url, mode, method: 'GET' }, respondWith: (p) => { tra = p; }, waitUntil: (p) => cho.push(p) });
      return tra;
    };
    const hetGio = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('TREO'), ms))]);
    kho.set('https://x.github.io/app-chi-tieu/', 'BẢN LƯU');
    eq('16.4 mở app, mạng ì → trả bản lưu ngay', await hetGio(phat('https://x.github.io/app-chi-tieu/?source=pwa', 'navigate'), 200), 'BẢN LƯU');
    kho.set('https://fonts.googleapis.com/css2?family=A', 'FONT LƯU');
    eq('16.4 font Google, mạng ì → trả bản lưu ngay (font chặn vẽ trang)', await hetGio(phat('https://fonts.googleapis.com/css2?family=A'), 200), 'FONT LƯU');
    eq('16.4 gọi Apps Script → service worker không chen vào', phat('https://script.google.com/macros/s/x/exec?action=getRows'), null);
    mang = async (req) => ({ ok: true, clone() { return 'BẢN MỚI ' + req.url; } });
    await hetGio(phat('https://x.github.io/app-chi-tieu/', 'navigate'), 200); await new Promise(r => setTimeout(r, 0));
    eq('16.4 mạng tốt → tải bản mới ở nền cho lần mở sau', kho.get('https://x.github.io/app-chi-tieu/'), 'BẢN MỚI https://x.github.io/app-chi-tieu/');
    // Thật: <link> font không crossorigin → phản hồi opaque (ok=false, status 0). Phải vẫn được lưu.
    kho.clear();
    mang = async (req) => ({ ok: false, status: 0, type: 'opaque', clone() { return 'FONT MỚI'; } });
    await hetGio(phat('https://fonts.googleapis.com/css2?family=B'), 200); await new Promise(r => setTimeout(r, 0));
    eq('16.4 font Google trả opaque → vẫn vào bản lưu', kho.get('https://fonts.googleapis.com/css2?family=B'), 'FONT MỚI');
    mang = async (req) => ({ ok: true, clone() { return 'BẢN MỚI ' + req.url; } });
    kho.clear();
    const lanDau = await hetGio(phat('https://x.github.io/app-chi-tieu/', 'navigate'), 200);
    check('16.4 chưa có bản lưu → đi mạng như thường', lanDau && lanDau.ok === true, lanDau);
  }
}

// ============ 17. DỰ TOÁN (01/01/2027) ============
{
  const sleep = () => new Promise(r => setTimeout(r, 0));
  const HOM_NAY = "{ const D = Date; Date = class extends D { constructor(...a) { a.length ? super(...a) : super(2027, 0, 15, 9); } }; }";
  const cats = [['🍜','Tiền ăn','Cá nhân',''], ['💳','Trả nợ','Cá nhân',''], ['📚',"Học 'tập' <b>",'Cá nhân',''], ['💵','Lương','Thu nhập','']];
  const so = [];
  // 7 tháng trọn 06→12/2026: tháng 6 nằm NGOÀI cửa sổ 6 tháng (số to để lộ nếu tính nhầm)
  so.push(row('01/06/2026','Cá nhân','Tiền ăn',90000000));
  ['07','08','09','10','11','12'].forEach((m, i) => {
    so.push(row(`05/${m}/2026`,'Cá nhân','Tiền ăn',2000000 + i * 200000));   // TB = 2.500.000
    so.push(row(`01/${m}/2026`,'Thu nhập','Lương',10000000));
  });
  so.push(row('20/11/2026','Cá nhân','Trả nợ',10500000));                    // 1/6 tháng → hiếm
  so.push(row('20/12/2026','Cá nhân','',600000));                             // thiếu hạng mục
  so.push(row('10/01/2027','Cá nhân','Tiền ăn',700000));
  so.push(row('11/01/2027','Cá nhân','',50000));
  so.push(row('12/01/2027','Cho mượn/ Ứng','Khác',300000,{ name: 'Quan' }));
  const cfg = [['so_du_ban_dau', 100000000], ['tu_ngay', '01/06/2026']];
  const be = makeBackend(so, cfg, cats);
  const soTruoc = JSON.stringify(so);
  const app = makeApp(be);
  app.run(HOM_NAY);
  app.run('applyConfig(__in)', be({ action: 'getConfig' }));
  app.run("S.screen = 'budget'");
  await app.run('loadBudget()');
  const man = () => app.els.get('budget-content').innerHTML;
  const J = (code) => JSON.parse(app.run(`JSON.stringify(${code})`));

  const sg = J("budSuggest(S.book.rows, '2027-01', '2027-01')");
  eq('17.1 trung bình đúng 6 tháng trọn, không lẫn tháng này/tháng 6', [sg.n, sg.c['Tiền ăn'].value], [6, 2500000]);
  eq('17.1 khoản hiếm để 0, vẫn nhớ tổng', [sg.c['Trả nợ'].rare, sg.c['Trả nợ'].value, sg.c['Trả nợ'].total], [true, 0, 10500000]);
  check('17.1 khoản thiếu hạng mục không thành dòng điền sẵn', !('' in sg.c));
  eq('17.1 dự toán tháng xa vẫn chỉ dựa tháng đã qua', J("budSuggest(S.book.rows, '2027-05', '2027-01')").c['Tiền ăn'].value, 2500000);

  // Tính tay: 100tr + 60tr lương − 90tr − 15tr ăn − 10,5tr nợ − 0,6tr − 0,7tr − 0,05tr − 0,3tr cho mượn
  const DU = 42850000;
  const nam = (y = 2027) => J(`budYearData(S.book.rows, S.cfg, ${y}, '2027-01')`);
  const khop = (cols) => cols.every((x, i) => x.dau === undefined || (x.dau + x.thu - x.chi === x.cuoi && (!i || cols[i-1].cuoi === undefined || cols[i-1].cuoi === x.dau)));
  eq('17.2 số dư neo = backend', be({ action: 'getBalance' }).balance, DU);
  let n27 = nam(), n26 = nam(2026);
  const SO = DU + 300000;   // bảng dự toán không tính công nợ: ví + 300k đang cho mượn
  eq('17.2 tồn đầu T1 = thu − chi theo sổ, gỡ lại 750k đã chi trong tháng', n27[0].dau, SO + 750000);
  eq('17.2 tồn cuối T1 = tồn đầu + đúng số kế hoạch, không trộn số đã chi', n27[0].cuoi, SO + 750000 + 7500000);
  eq('17.2 T2, T12 nối tiếp trọn dự toán', [n27[1].cuoi, n27[11].cuoi], [n27[0].cuoi + 7500000, n27[0].cuoi + 11 * 7500000]);
  check('17.2 mọi cột: đầu + thu − chi = cuối, cuối = đầu tháng sau', khop(n27) && khop(n26) && n27.length === 12);
  eq('17.2 năm cũ: T12/2026 nối vào T1/2027; tồn đầu T6 = đúng số dư ban đầu', [n26[11].cuoi, n26[5].dau], [n27[0].dau, 100000000]);
  eq('17.2 tháng chưa có sổ để trống', [n26[0].kind, n26[0].dau === undefined], ['none', true]);
  const vuot = J("(() => { const b = S.budget; S.budget = { months: { '2027-01': { c: { 'Tiền ăn': 500000 }, t: {} } }, dirty: {}, ver: 0 }; const x = budYearData(S.book.rows, S.cfg, 2027, '2027-01')[0]; S.budget = b; return x; })()");
  eq('17.2 chi vượt dự toán → vẫn hiện số kế hoạch, tô đỏ', [vuot.c['Tiền ăn'], vuot.over['Tiền ăn'], vuot.cuoi], [500000, true, SO + 750000 - 500000]);
  check('17.3 bảng có đủ khối + báo tồn đang nối từ sổ', ['Tồn đầu tháng','Tổng thu','Tổng chi','Tồn cuối tháng','T12','Cả năm','đang nối từ sổ'].every(t => man().includes(t)), man().slice(0, 300));

  // Gõ thẳng vào ô
  const pick = (ten, key) => app.run(`budPick(S.budRows.findIndex(r => r.name === __in.ten), __in.key)`, { ten, key });
  const go = (chuoi) => [...chuoi].forEach(c => app.run('budKeyIn(__in)', c));
  const tab = () => be.budgetRows() || [];
  pick('Tiền ăn', '2027-01');
  app.run('budClose()');
  eq('17.4 bấm vào ô rồi thoát, không gõ → không sửa gì', [J('S.budget.months'), J('S.budget.dirty')], [{}, {}]);
  pick('Tiền ăn', '2027-01'); go('3000');
  eq('17.4 đang gõ thì chưa ghi', J('S.budget.months'), {});
  app.run('budStep(1, 0)');
  eq('17.4 Enter: ghi 3.000.000 và xuống ô dưới', [app.run("S.budget.months['2027-01'].c['Tiền ăn']"), app.run('S.budSel.name')], [3000000, 'Trả nợ']);
  eq('17.4 cột tạm tính được chốt cùng lúc, lương giữ nguyên', app.run("S.budget.months['2027-01'].t['Lương']"), 10000000);
  eq('17.4 tồn cả năm nhảy theo ngay', nam().map(x => x.cuoi), n27.map(x => x.cuoi - 500000));
  go('9'); app.run('budKeyIn("back")'); app.run('budKeyIn("back")');
  eq('17.4 xóa hết số đang gõ → 0, không NaN', app.run('S.budSel.buf'), '');
  app.run('budClose(); ');
  await app.run('budPush()');
  check('17.4 lên Sheet đúng dòng', tab().some(r => r[0] === '2027-01' && r[1] === 'Cá nhân' && r[2] === 'Tiền ăn' && r[3] === 3000000), tab());
  eq('17.4 lưu xong hết dấu "chưa lên Sheet"', J('S.budget.dirty'), {});
  check('17.4 tên hạng mục lạ không vỡ bảng', !man().includes('<b>'));

  // Điền tới tháng 12
  pick('Trả nợ', '2027-10'); go('1500'); app.run('budFillYear(); budClose()');
  eq('17.5 điền từ T10: đúng T10–T12, không lan sang tháng trước/năm sau',
     [Object.keys(J('S.budget.months')).sort(), nam().map(x => x.c['Trả nợ'] || 0).slice(8), nam(2028)[0].c['Trả nợ']],
     [['2027-01','2027-10','2027-11','2027-12'], [0, 1500000, 1500000, 1500000], 0]);
  await app.run('budPush()');
  eq('17.5 cả 3 tháng lên Sheet', tab().filter(r => r[2] === 'Trả nợ' && r[3] === 1500000).map(r => r[0]), ['2027-10','2027-11','2027-12']);
  const n2 = tab().filter(r => r[0] !== '2027-01').length;
  be({ action: 'saveBudget', month: '2027-01', items: JSON.stringify([['c','Tiền ăn',1000000]]) });
  eq('17.5 lưu lại tháng 1 thay trọn tháng 1, tháng khác còn nguyên', [tab().filter(r => r[0] === '2027-01').length, tab().length], [1, n2 + 1]);   // n2 đã gồm dòng tiêu đề
  await app.run('budSync()');
  eq('17.5 máy nhận số sửa từ Sheet', J("S.budget.months['2027-01']"), { c: { 'Tiền ăn': 1000000 }, t: {} });

  // Tồn đầu tự đặt: bảng tách khỏi ví
  const DAU = 'Tồn đầu tháng', goc = nam();
  pick(DAU, '2027-01'); go('5000'); app.run('budClose()');
  let tu = nam();
  eq('17.9 đặt tồn đầu T1 = 5tr, cả năm chạy từ đó', [tu[0].dau, tu[11].cuoi - goc[11].cuoi], [5000000, 5000000 - goc[0].dau]);
  check('17.9 cột vẫn cộng khớp + hết dòng nối từ sổ', khop(tu) && !man().includes('đang nối từ sổ'));
  eq('17.9 năm cũ và năm sau: năm cũ giữ nguyên, năm sau nối tiếp', [nam(2026)[11].cuoi, nam(2028)[0].dau], [goc[0].dau, tu[11].cuoi]);
  eq('17.9 số dư ví đổi thì dự toán đứng yên', J("(() => { const c = S.cfg; S.cfg = Object.assign({}, c, { startBalance: 1, balance: 1 }); const x = budYearData(S.book.rows, S.cfg, 2027, '2027-01')[0].dau; S.cfg = c; return x; })()"), 5000000);
  await app.run('budPush()');
  check('17.9 lên Sheet thành dòng riêng, không lẫn vào Thu', tab().some(r => r[0] === '2027-01' && r[1] === 'Tồn đầu' && r[3] === 5000000) && tu[0].thu === goc[0].thu, tab());
  await app.run('budSync()');
  eq('17.9 tải lại từ Sheet còn nguyên', nam().map(x => x.cuoi), tu.map(x => x.cuoi));
  pick('Tiền ăn', '2027-01'); go('1100'); app.run('budClose()');
  eq('17.9 sửa ô khác không làm mất tồn đầu', [nam()[0].dau, nam()[0].c['Tiền ăn']], [5000000, 1100000]);
  app.run('budUndo()');
  pick(DAU, '2027-06'); go('0'); app.run('budClose()');
  eq('17.9 đặt lại giữa năm, số 0 là 0; tháng trước không đổi', [nam()[5].dau, nam()[4].cuoi === tu[4].cuoi, nam()[6].dau === nam()[5].cuoi], [0, true, true]);
  app.run('budUndo()');
  eq('17.9 hoàn tác tồn đầu', nam()[5].dau, tu[5].dau);
  pick(DAU, '2027-01'); for (let i = 0; i < 4; i++) app.run('budKeyIn("back")'); app.run('budClose()');
  eq('17.9 xóa trống → về tính tự động', [nam().map(x => x.cuoi), nam()[0].moc === undefined], [goc.map(x => x.cuoi), true]);
  await app.run('budPush()');
  check('17.9 xóa trống cũng bỏ dòng trên Sheet', !tab().some(r => r[1] === 'Tồn đầu'), tab());

  // Hoàn tác trả đúng số cũ của mọi tháng bị đụng, không đụng tháng khác
  const truoc = J('S.budget.months');
  pick('Tiền ăn', '2027-05'); go('1234'); app.run('budFillYear()');
  check('17.5 điền xong đã đổi', JSON.stringify(J('S.budget.months')) !== JSON.stringify(truoc));
  const sau = nam().map(x => x.cuoi);
  app.run('budUndo(); budClose()');
  eq('17.5 hoàn tác: số và tồn như trước khi điền', [J("S.budget.months['2027-12']"), nam().every((x, i) => x.cuoi !== sau[i] || i < 4)], [truoc['2027-12'], true]);
  await app.run('budPush()');
  check('17.5 hoàn tác cũng lên Sheet', !tab().some(r => r[3] === 1234000));

  // Đi giữa các ô
  pick('Tiền ăn', '2027-01'); app.run('budStep(0, -1)');
  eq('17.6 không lùi được vào tháng đã qua', app.run('S.budSel.key'), '2027-01');
  pick('Lương', '2027-12'); app.run('budStep(0, 1)');
  eq('17.6 không chạy quá tháng 12', app.run('S.budSel.key'), '2027-12');
  app.run("budPick(S.budRows.map(r => !!r.name).lastIndexOf(true), '2027-03'); budStep(1, 0)");
  eq('17.6 hết cột → đầu cột tháng sau, bỏ qua dòng chưa chọn hạng mục', [app.run('S.budSel.key'), app.run('S.budSel.name')], ['2027-04', 'Lương']);

  // Đồng bộ nền về trong lúc đang gõ → không mất số đang gõ
  pick('Tiền ăn', '2027-04'); go('27');
  await app.run('budSync()');
  eq('17.6 đồng bộ nền không xóa số đang gõ', app.run('S.budSel.buf'), '27');
  app.run('budClose()');

  // Mất mạng → giữ trên máy, mở lại app vẫn còn, có mạng thì tự lên
  app.net.offline = true;
  pick('Tiền ăn', '2027-03'); go('7000'); app.run('budClose()');
  await app.run('budPush().catch(() => {})');
  check('17.7 mất mạng → màn nói chưa lên Sheet', man().includes('chưa lên Sheet') && man().includes('Thử lại'));
  app.run('cleanOldCache(); S.budget = budLoad()');
  eq('17.7 mở lại app vẫn còn số', app.run("S.budget.months['2027-03'].c['Tiền ăn']"), 7000000);
  app.net.offline = false;
  await app.run('budSync()');
  check('17.7 có mạng → tự lên Sheet, hết cảnh báo', tab().some(r => r[0] === '2027-03' && r[3] === 7000000) && !man().includes('Thử lại'));

  // Backend cũ chưa dán Code.gs mới
  const cu = makeApp((p) => /Budget$/.test(p.action) ? { success: false, error: 'Unknown action: ' + p.action } : be(p));
  cu.run(HOM_NAY); cu.run('applyConfig(__in)', be({ action: 'getConfig' })); cu.run("S.screen = 'budget'");
  await cu.run('loadBudget()');
  check('17.8 Apps Script bản cũ → nói đúng việc cần làm, bảng vẫn tính được', cu.els.get('budget-content').innerHTML.includes('dán lại Code.gs') && cu.els.get('budget-content').innerHTML.includes('Tồn cuối tháng'));

  // Backend từ chối dữ liệu hỏng
  const xau = [{ month: '2027-13', items: '[["c","A",1]]' }, { month: '2027-01', items: '[]' }, { month: '2027-01', items: '[["x","A",1]]' }, { month: '2027-01', items: '[["c","A",-5]]' }, { month: '2027-01', items: '[["c","A","abc"]]' }];
  const t0 = JSON.stringify(tab());
  eq('17.8 dữ liệu hỏng bị từ chối', xau.map(x => be(Object.assign({ action: 'saveBudget' }, x)).success), xau.map(() => false));
  eq('17.8 từ chối thì tab giữ nguyên', JSON.stringify(tab()), t0);
  eq('17.9 SỔ GIAO DỊCH không đổi một ô nào sau mọi thao tác dự toán', JSON.stringify(so), soTruoc);

  app.run('budMove(-1)');
  check('17.10 bảng năm cũ sạch NaN/undefined, không có ô sửa', !/NaN|undefined|Infinity|budPick/.test(man()));
  const dai = app.net.calls.filter(c => c.action === 'saveBudget').map(c => new URLSearchParams(c).toString().length);
  check('17.11 lệnh lưu đủ ngắn để đi bằng GET (< 6000 ký tự)', Math.max(...dai) < 6000, dai);
  await sleep();
}

// ============ 18. GHI NHANH (01/01/2027) — quickItems chọn khoản nào lên nút ============
{
  const app = makeApp(makeBackend([]));
  const NOW = new Date(2026, 11, 31, 12).getTime();
  const rows = [], p = n => String(n).padStart(2, '0');
  const them = (lan, tuoi, detail, amount, o = {}) => { for (let i = 0; i < lan; i++) { const d = new Date(2026, 11, 31 - tuoi - i);
    rows.push({ rowIndex: rows.length + 2, date: p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(), name: 'Khoa', category: 'Cá nhân', subcategory: 'Tiền ăn', detail, amount, collected: true, ...o }); } };
  const chay = () => { app.ctx.__r = rows; app.ctx.__n = NOW; return app.run("OWNER='Khoa'; quickItems(__r, __n)"); };
  const ten = () => chay().map(x => x.name + ' ' + x.amount);

  eq('18.1 sổ trống → không có nút', ten(), []);
  them(8, 0, 'Cơm', 38000); them(2, 9, 'cơm hqua', 38000); them(10, 80, 'cơm', 30000);
  eq('18.2 giá mới đứng trước giá cũ dù ghi bằng nhau; "hqua" và chữ hoa gộp chung', ten(), ['cơm 38000', 'cơm 30000']);
  [80000, 95000, 120000, 61000].forEach((a, i) => them(1, i, 'bhx', a));
  const bhx = chay().find(x => x.name === 'bhx');
  eq('18.3 mỗi lần một giá → nút chờ gõ số, không đoán giá', bhx && bhx.amount, 0);
  them(5, 1, 'đổ xăng', 50000, { subcategory: 'Đi lại' }); them(3, 1, 'xăng', 50000, { subcategory: 'Đi lại' }); them(1, 0, 'đổ xăng', 50000, { subcategory: 'Tiền ăn' });
  eq('18.4 "xăng" và "đổ xăng" cùng giá → một nút', ten().filter(x => x.includes('xăng')), ['đổ xăng 50000']);
  eq('18.4 hạng mục lấy theo đa số, không theo lần chọn nhầm', chay().find(x => x.name === 'đổ xăng').sub, 'Đi lại');
  const truoc = ten().length;
  them(9, 0, 'ứng cty', 20000, { category: 'Cho mượn/ Ứng', name: 'A. Hải' }); them(9, 0, 'lương', 9000000, { category: 'Thu nhập' });
  them(9, 0, 'lẩu (tổng 300.000 / 3 người)', 100000); them(9, 130, 'quán cũ', 25000); them(2, 0, 'hiếm', 25000); them(9, 0, '', 25000); them(9, -12, 'ngày mai', 25000);
  eq('18.5 bỏ: cho mượn, thu nhập, chia bill, quá 120 ngày, mới 2 lần, trống tên, ngày tương lai', ten().length, truoc);
  for (let i = 0; i < 12; i++) them(4, 0, 'món' + i, 10000 + i * 1000);
  eq('18.6 nhiều nhất 8 nút', chay().length, 8);
}

// ============ 19. THỐNG KÊ MỚI (01/01/2027): so kế hoạch, ngày trống, cả năm ============
{
  const sleep = () => new Promise(r => setTimeout(r, 0)), p2 = n => String(n).padStart(2, '0');
  // Đồng hồ giả: 18/08/2026. Chỉ thay "bây giờ", new Date(a,b,c) vẫn như thật.
  const dongHo = (app, y, m, d) => { app.run(`{ const T = Date, t0 = new T(${y}, ${m - 1}, ${d}, 9).getTime(); globalThis.Date = class extends T { constructor(...a) { a.length ? super(...a) : super(t0); } static now() { return t0; } }; }`); };
  const R = [row('01/06/2026', 'Thu nhập', 'Lương', 8000000), row('02/06/2026', 'Cá nhân', 'Tiền ăn', 2000000),
    row('03/07/2026', 'Cá nhân', 'Tiền ăn', 1000000), row('01/08/2026', 'Thu nhập', 'Lương', 9500000),
    row('05/08/2026', 'Cá nhân', 'Tiền ăn', 2140000), row('06/08/2026', 'Cá nhân', 'Mua sắm', 455000), row('07/08/2026', 'Cá nhân', 'Trọ', 1800000),
    row('08/08/2026', 'Cá nhân', 'Ốm đau', 120000), row('09/08/2026', 'Cá nhân', '', 30000)];
  const KH = { c: { 'Tiền ăn': 3000000, 'Mua sắm': 300000, 'Trọ': 1800000, 'Gym': 250000, 'Trống': 0 }, t: { 'Lương': 9500000 } };
  const mk = (rows, ngay = 18) => { const app = makeApp(makeBackend(rows)); dongHo(app, 2026, 8, ngay); app.run('S.budget.months = __in; S.budSynced = true', { '2026-08': KH, '2026-10': { c: { 'Tiền ăn': 4000000 }, t: {} }, '2026-07': KH }); return app; };

  let app = mk(R), h = await app.loadStats('2026', '08'), ca = cats(blocks(h).caNhan);
  eq('19.1 từng hạng mục so với kế hoạch, xếp theo số lớn', ca.map(x => x.name + '|' + x.money + '|' + x.note),
     ['Tiền ăn|2140000|Còn 860.000', 'Trọ|1800000|Đủ', 'Mua sắm|455000|Vượt 155.000', 'Gym|0|Còn 250.000', 'Ốm đau|120000|Ngoài kế hoạch', 'Chưa chọn hạng mục|30000|Ngoài kế hoạch']);
  eq('19.1 thanh: 71,3% · đủ · vượt kẹp 100', ca.slice(0, 4).map(x => x.width), [71.3, 100, 100, 0]);
  check('19.2 còn được chi = kế hoạch − đã chi (5.350 − 4.545)', /Còn được chi theo kế hoạch<\/b><\/span><span[^>]*>805\.000</.test(h));
  check('19.3 tiền ăn: 860k chia 14 ngày kể cả hôm nay = 61k', h.includes('Tiền ăn khoảng 61.000 mỗi ngày'), h.match(/Tiền ăn khoảng[^<]*/));
  h = await mk(R.concat([row('18/08/2026', 'Cá nhân', 'Tiền ăn', 60000)])).loadStats('2026', '08');
  check('19.3 hôm nay đã ghi ăn → chia 13 ngày còn lại: 800k = 62k', h.includes('Tiền ăn khoảng 62.000 mỗi ngày'), h.match(/Tiền ăn khoảng[^<]*/));
  h = await mk(R.concat([row('31/08/2026', 'Cá nhân', 'Tiền ăn', 60000)]), 31).loadStats('2026', '08');
  check('19.3 ngày cuối tháng đã ăn → không chia cho 0', !/Tiền ăn khoảng|NaN|Infinity/.test(h));
  h = await mk(R.concat([row('10/08/2026', 'Cá nhân', 'Tiền ăn', 2000000)])).loadStats('2026', '08');
  check('19.3 ăn vượt kế hoạch → không bịa số mỗi ngày, báo vượt', !h.includes('Tiền ăn khoảng') && h.includes('Vượt 1.140.000') && /Vượt kế hoạch<\/b><\/span><span[^>]*>1\.195\.000</.test(h));

  h = await app.loadStats('2026', '07');
  check('19.4 tháng cũ: nói Ít hơn kế hoạch, không nói Còn được chi, không có 7 ngày', h.includes('Ít hơn kế hoạch') && !/Còn được chi|mỗi ngày|7 ngày qua/.test(h));
  h = await app.loadStats('2026', '06');
  check('19.5 tháng không lập dự toán → % trên thu nhập, không nhắc kế hoạch', h.includes('% trên thu nhập') && !h.includes('ế hoạch'));
  eq('19.5 ăn 2tr / lương 8tr', cats(blocks(h).caNhan)[0].badge, '25%');
  h = await app.loadStats('2026', '09');
  check('19.5 tháng tới chưa lập → không lấy số tạm tính làm kế hoạch', !h.includes('ế hoạch'));

  const trong = () => app.els.get('st-trong').textContent;
  await app.loadStats('2026', '08'); eq('19.6 tháng này: đếm tới hôm qua (17 ngày, có sổ 01,05..09)', trong(), '11 ngày chưa ghi gì');
  await app.loadStats('2026', '06'); eq('19.6 tháng cũ: đếm trọn tháng', trong(), '28 ngày chưa ghi gì');
  await app.loadStats('2026', '10'); eq('19.6 tháng tới: không báo', trong(), '');
  await app.loadStats('2026', ''); eq('19.6 xem cả năm: không báo', trong(), '');
  const muon = makeApp(makeBackend([row('20/07/2026', 'Cá nhân', 'Tiền ăn', 1000)])); dongHo(muon, 2026, 8, 18); await muon.loadStats('2026', '07');
  eq('19.6 tháng đầu dùng sổ: không tính ngày trước khi bắt đầu', muon.els.get('st-trong').textContent, '11 ngày chưa ghi gì');

  h = await app.loadStats('2026', '');
  const cot = [...h.matchAll(/aria-label="(Tháng \d+: [^"]*)"/g)].map(x => x[1]);
  eq('19.7 đủ 12 cột', cot.length, 12);
  eq('19.7 tháng qua + tháng này = số thật; tháng tới = kế hoạch; chưa lập = trống', [5, 6, 7, 8, 9].map(i => cot[i]),
     ['Tháng 6: thu 8.000.000, chi 2.000.000', 'Tháng 7: thu 0, chi 1.000.000', 'Tháng 8: thu 9.500.000, chi 4.545.000', 'Tháng 9: thu 0, chi 0', 'Tháng 10: thu 0, chi 4.000.000']);
  check('19.7 tháng tới vẽ nét đứt, có chú thích', (h.match(/border:1\.5px dashed #8A5BFF/g) || []).length === 1 && h.includes('>Kế hoạch<'));
  check('19.7 trung bình chỉ tính tháng đã trọn (2tr + 1tr) / 2', h.includes('Trung bình 1.500.000/tháng'), h.match(/Trung bình[^<]*/));
  check('19.7 tổng năm không cộng kế hoạch', h.includes('7.545.000') && !h.includes('11.545.000'));
  check('19.7 mặc định chọn tháng này, có nút nhảy vào', h.includes("stOpen('2026-08')"));
  app.run("stPick('2026-06')"); check('19.7 bấm cột T6 → nút nhảy vào T6', app.html().includes("stOpen('2026-06')"));
  app.run("stOpen('2026-06')"); await sleep();
  eq('19.8 nhảy vào tháng', [app.els.get('stats-month').value, app.els.get('st-label').textContent], ['06', 'Tháng 6/2026']);
  eq('19.8 tháng đầu sổ: nút lùi khóa, nút tới mở', [app.els.get('st-prev').disabled, app.els.get('st-next').disabled], [true, false]);
  app.run("stMode('nam')"); await sleep(); app.run("stMode('thang')"); await sleep();
  eq('19.8 sang Cả năm rồi về: đúng tháng đang xem', app.els.get('st-label').textContent, 'Tháng 6/2026');
  app.run("stOpen('2026-12')"); await sleep(); eq('19.8 tháng 12 là cuối', app.els.get('st-next').disabled, true);
  app.run('S.budget.months["2027-03"] = S.budget.months["2026-10"]; stMove(1)'); await sleep();
  eq('19.8 đã lập dự toán năm sau → đi tiếp qua năm', app.els.get('st-label').textContent, 'Tháng 1/2027');
  const la = mk([row('05/08/2026', 'Cá nhân', "<img onerror=x> 'A'", 50000)]); const hl = await la.loadStats('2026', '08') + await la.loadStats('2026', '');
  check('19.9 tên lạ không thành thẻ', !hl.includes('<img'));
  const dauNam = mk([row('03/07/2026', 'Cá nhân', 'Tiền ăn', 1000000)]); const hd = await dauNam.loadStats('2026', '');
  check('19.7 tháng này chưa ghi gì vẫn là tháng được chọn sẵn', hd.includes("stOpen('2026-08')"));
  check('19.7 số 0 không mang dấu', !/[+−]0</.test(await dauNam.loadStats('2026', '08')));
  const rong = makeApp(makeBackend([])); const hr = await rong.loadStats('2026', '') + await rong.loadStats('2026', '08');
  check('19.9 sổ trống: không NaN/Infinity/undefined', !/NaN|Infinity|undefined/.test(hr), hr.slice(0, 200));
}

// ============ KẾT ============
console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`);
if (fails.length) { console.log('\nTRƯỢT:'); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(1); }
console.log('TẤT CẢ ĐẠT');
