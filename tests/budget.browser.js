// Đo mắt thật màn Dự toán bằng Chromium (cách chạy như stats.browser.js). Ảnh ra tests/anh-qa/budget-*.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'anh-qa'); fs.mkdirSync(OUT, { recursive: true });
const PAGE = 'file:///' + path.join(__dirname, '..', 'pwa', 'index.html').split(path.sep).join('/');
let pass = 0; const fails = [];
const check = (n, c, got) => { c ? pass++ : fails.push(n + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); };

async function thu(browser, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const loi = []; page.on('pageerror', e => loi.push(e.message));
  await page.addInitScript(() => {
    const now = new Date(), rows = [], p = n => String(n).padStart(2, '0');
    const add = (back, category, subcategory, amount, name = 'Khoa') => { const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
      rows.push({ rowIndex: rows.length + 2, date: '01/' + p(d.getMonth() + 1) + '/' + d.getFullYear(), name, category, subcategory, detail: '', amount, collected: name === 'Khoa', collectedDate: '' }); };
    for (let b = 6; b; b--) { add(b, 'Thu nhập', 'Lương', 12000000); add(b, 'Cá nhân', 'Tiền ăn', 3100000); add(b, 'Cá nhân', 'Tiền trọ/ điện nước', 1800000);
      add(b, 'Cá nhân', 'Học tập/ Phát triển bản thân', 1000000); add(b, 'Cá nhân', 'Đi lại, đổ xăng', 350000); }
    add(2, 'Cá nhân', 'Trả nợ', 9000000);
    add(0, 'Cá nhân', 'Tiền ăn', 800000); add(0, 'Cá nhân', 'Đi lại, đổ xăng', 500000); add(0, 'Cá nhân', '', 45000); add(0, 'Cho mượn/ Ứng', 'Cty', 400000, 'A. Hải');
    window.__luu = []; let budget = [];
    window.fetch = async u => { const q = new URL(u).searchParams, a = q.get('action'); let d = {};
      if (a === 'getRows') d = { rows: rows.slice().reverse(), scope: 'all' };
      if (a === 'getConfig') d = { owner: 'Khoa', people: [], categories: [], startBalance: 3000000, startDate: '01/01/2020' };
      if (a === 'getBudget') d = { budget };
      if (a === 'saveBudget') { window.__luu.push(u.length); budget = budget.filter(x => x.month !== q.get('month')).concat(JSON.parse(q.get('items')).map(x => ({ month: q.get('month'), type: x[0] === 'c' ? 'Cá nhân' : 'Thu nhập', name: x[1], amount: x[2] }))); }
      return { ok: true, status: 200, json: async () => Object.assign({ success: true }, d) }; };
    localStorage.setItem('apiUrl', 'https://fixture.local/exec');
  });
  await page.goto(PAGE);
  await page.waitForSelector('#splash', { state: 'detached' });
  await page.click('#nav-budget');
  await page.waitForSelector('#bud-table th.now');
  await page.waitForTimeout(400);
  const shot = n => page.screenshot({ path: path.join(OUT, `budget-${w}-${n}.png`) });
  const now = new Date(), m = now.getMonth() + 1;
  const o = () => page.evaluate(() => { const s = document.querySelector('#bud-table td.sel'); if (!s) return null;
    const b = document.getElementById('bud-table').getBoundingClientRect(), e = s.getBoundingClientRect(), c = document.querySelector('#bud-table th').offsetWidth;
    return { chu: s.textContent, thay: e.left >= b.left + c - 1 && e.right <= b.right + 1 && e.top >= b.top + 40 && e.bottom <= b.bottom - 30, khoa: S.budSel.key, ten: S.budSel.name }; });
  const khung = () => page.evaluate(() => { const t = document.getElementById('bud-table').getBoundingClientRect(), n = document.getElementById('nav').getBoundingClientRect(), p = document.getElementById('bud-pad').getBoundingClientRect();
    return { trai: t.left >= 0 && t.right <= innerWidth, cao: t.height, day: t.bottom <= (n.height ? n.top : p.top) + 1, pad: p.bottom <= innerHeight + 1, truot: document.documentElement.scrollWidth <= innerWidth }; });
  let k = await khung();
  check(w + ': bảng nằm trong màn, không bị thanh dưới che', k.trai && k.day && k.truot, k);
  const nut = await page.$$eval('.bud-arrow', e => e.map(x => x.getBoundingClientRect().width));
  check(w + ': nút đổi năm đủ to để bấm', nut.every(x => x >= 34), nut);
  await shot('1-bang');
  await page.click('#bud-prev'); check(w + ': sang năm cũ, không có ô sửa', await page.locator('#bud-month').textContent() === 'Năm ' + (new Date().getFullYear() - 1) && await page.locator('#bud-table td.ed').count() === 0);
  check(w + ': năm cũ mở ra thấy ngay tháng có sổ', await page.evaluate(() => { const b = document.getElementById('bud-table').getBoundingClientRect(), e = document.querySelector('#bud-table th[onclick]').getBoundingClientRect(); return e.left >= b.left + document.querySelector('#bud-table th').offsetWidth - 1 && e.right <= b.right + 1; }));
  await shot('5-nam-cu'); await page.click('#bud-next');
  const may = w >= 768;
  if (may) check(w + ': thấy trọn 12 tháng + cả năm, không phải vuốt', await page.evaluate(() => { const t = document.getElementById('bud-table'); return t.scrollWidth <= t.clientWidth + 1; }));
  await page.locator('#bud-table tr', { hasText: 'Tiền ăn' }).locator('td.now').click();
  let s = await o(); check(w + ': bấm ô là chọn, ô không bị che', s && s.thay && s.ten === 'Tiền ăn', s);
  k = await khung(); check(w + ': bàn phím/thanh gõ nằm trong màn, bảng còn đủ cao', k.pad && k.day && k.cao > 200, k);
  check(w + ': phím số trên màn chỉ hiện ở điện thoại', await page.locator('.bud-keys').isVisible() === !may);
  const tonT12 = () => page.$eval('#bud-table tr.r-cuoi td:nth-child(13)', e => parseInt(e.textContent.replace(/\./g, '').replace('−', '-')));
  const t0 = await tonT12();
  if (may) await page.keyboard.type('3600'); else for (const c of ['3', '6', '00']) await page.locator('.bud-keys').getByText(c, { exact: true }).click();
  check(w + ': gõ 3600 hiện 3.600', (await o()).chu === '3.600', await o());
  await shot('2-dang-go');
  await page.click('#bud-fill');
  check(w + ': điền tới T12 → tồn T12 giảm đúng 500 × số tháng', t0 - await tonT12() === 500 * (13 - m), [t0, await tonT12()]);
  if (may) { await page.keyboard.press('Enter'); s = await o(); check(w + ': Enter xuống dòng', s && s.ten !== 'Tiền ăn', s);
    await page.keyboard.press('Escape'); check(w + ': Esc thoát ô', await o() === null); }
  else { for (let i = 0; i < 14; i++) await page.locator('.bud-keys').getByText('Tiếp ↓').click(); s = await o(); check(w + ': Tiếp ↓ nhiều lần, ô vẫn nhìn thấy', s && s.thay, s);
    await page.locator('.bud-keys').getByText('Tiếp →').click(); s = await o(); check(w + ': Tiếp → ô vẫn nhìn thấy', s && s.thay, s);
    await page.locator('.bud-keys').getByText('Xong').click(); }
  check(w + ': xong thì thanh dưới hiện lại', await page.locator('#nav').isVisible());
  await page.waitForTimeout(2200);
  check(w + ': tự lưu đủ các tháng, không cần nút Lưu', await page.evaluate(() => window.__luu.length) >= 13 - m && await page.evaluate(() => !Object.keys(S.budget.dirty).length));
  await page.waitForTimeout(1000); await shot('3-xong');
  await page.click('#bud-table th.now'); await page.waitForTimeout(400); await shot('4-chi-tiet');
  check(w + ': bấm tên tháng mở chi tiết', await page.getByText('Đã chi 800.000 / 3.600.000').isVisible());
  await page.click('#bs-budget button');
  await page.waitForTimeout(350); await page.click('#nav-home'); check(w + ': về trang chủ bình thường', await page.locator('#s-home').isVisible() && !await page.locator('#s-budget').isVisible());
  check(w + ': không lỗi trang', !loi.length, loi);
  await page.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([[320, 640], [393, 850], [1366, 768]].map(([w, h]) => thu(browser, w, h)));
  await browser.close();
  console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
