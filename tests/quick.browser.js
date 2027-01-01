// Ghi nhanh: bấm thật trên Chromium (cách chạy như budget.browser.js). Ảnh ra tests/anh-qa/quick-*.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'anh-qa'); fs.mkdirSync(OUT, { recursive: true });
const PAGE = 'file:///' + path.join(__dirname, '..', 'pwa', 'index.html').split(path.sep).join('/');
let pass = 0; const fails = [];
const check = (n, c, got) => { c ? pass++ : fails.push(n + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); };

async function thu(browser, w, h, trong) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const loi = []; page.on('pageerror', e => loi.push(e.message));
  await page.addInitScript(trong => {
    const rows = [], p = n => String(n).padStart(2, '0');
    const add = (lan, sub, detail, amount) => { for (let i = 0; i < lan; i++) { const d = new Date(); d.setDate(d.getDate() - i * 2);
      rows.push({ rowIndex: 0, date: p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(), name: 'Khoa', category: 'Cá nhân', subcategory: sub, detail, amount, collected: true, collectedDate: '' }); } };
    if (!trong) { add(19, 'Tiền ăn', 'cơm', 38000); [80, 95, 120, 61, 143, 72].forEach((a, i) => add(1, 'Tiền ăn', 'bhx', a * 1000)); add(9, 'Đi lại, đổ xăng', 'đổ xăng', 50000);
      add(6, 'Tiền trọ/ điện nước', 'giặt đồ', 25000); add(5, 'Tiền ăn', 'bánh canh cá lóc', 30000); add(4, 'Tiền ăn', 'bún cá', 40000); add(4, 'Tiền ăn', "bún 'O' <b>Huế</b>", 35500); add(3, 'Tiền ăn', 'sinh tố', 20000); }
    rows.forEach((r, i) => r.rowIndex = i + 2);
    window.__them = (detail, amount) => rows.push({ rowIndex: rows.length + 2, date: todayVN(), name: 'Khoa', category: 'Cá nhân', subcategory: 'Tiền ăn', detail, amount, collected: true, collectedDate: '' });
    window.__ghi = []; window.__xoa = [];
    window.fetch = async u => { const q = new URL(u).searchParams, a = q.get('action'); let d = {};
      if (a === 'getRows') d = { rows: rows.slice().reverse(), scope: 'all' };
      if (a === 'getConfig') d = { owner: 'Khoa', people: [{ name: 'Khoa' }, { name: 'Quan' }], categories: [], startBalance: 3000000, startDate: '01/01/2020' };
      if (a === 'addRow') { window.__ghi.push(Object.fromEntries(q)); rows.push({ rowIndex: rows.length + 2, date: todayVN(), name: q.get('name'), category: 'Cá nhân', subcategory: q.get('subcategory'), detail: q.get('detail'), amount: +q.get('amount'), collected: true, collectedDate: '' }); d = { rowIndex: rows.length + 1, subcategory: q.get('subcategory') }; }
      if (a === 'deleteRow') { window.__xoa.push(Object.fromEntries(q)); rows.splice(+q.get('rowIndex') - 2, 1); }
      return { ok: true, status: 200, json: async () => Object.assign({ success: true }, d) }; };
    localStorage.setItem('apiUrl', 'https://fixture.local/exec');
  }, trong);
  await page.goto(PAGE); await page.waitForSelector('#splash', { state: 'detached' }); await page.waitForFunction(() => S.book && S.cfg);
  const mo = () => page.evaluate(() => showAdd(0)), ghi = () => page.evaluate(() => window.__ghi);
  const nut = t => page.locator('.qk', { hasText: t }).first();
  await mo();
  if (trong) { check(w + ': sổ trống → không chiếm chỗ', !await page.locator('#quick0').isVisible()); await page.close(); return; }
  await page.waitForTimeout(250); await page.screenshot({ path: path.join(OUT, `quick-${w}.png`) });
  const k = await page.$$eval('.qk', e => e.map(x => { const r = x.getBoundingClientRect(); return [r.left, r.right, r.width, r.height]; }));
  check(w + ': đủ 8 nút, trong màn, đủ to để bấm', k.length === 8 && k.every(r => r[0] >= 0 && r[1] <= w && r[2] >= 60 && r[3] >= 44), k);
  check(w + ': tên có dấu < \' hiện thành chữ, không thành thẻ', await page.locator('.qk b b, .qk span b').count() === 0 && await nut('<b>huế</b>').count() === 1);
  check(w + ': giá lẻ hiện đủ', (await nut('<b>huế</b>').textContent()).includes('35.500'));

  await nut('Cơm').click(); await page.waitForFunction(() => window.__ghi.length === 1);
  let g = (await ghi())[0];
  check(w + ': bấm Cơm → ghi đúng một khoản', g.name === 'Khoa' && g.detail === 'cơm' && g.amount === '38000' && g.subcategory === 'Tiền ăn', g);
  check(w + ': ghi xong về Trang chủ', await page.locator('#s-home').isVisible());
  await page.waitForFunction(() => S.lastRowIndex && !S.pending.length);
  const vua = await page.evaluate(() => S.lastRowIndex);
  check(w + ': nút hoàn tác hiện trong màn', await page.locator('#undo-btn').isVisible());
  await page.click('#undo-btn'); await page.waitForFunction(() => window.__xoa.length === 1);
  const x = await page.evaluate(() => window.__xoa[0]);
  check(w + ': hoàn tác xóa đúng dòng vừa ghi', +x.rowIndex === vua && x.verifyAmount === '38000' && x.count === '1', x);

  await mo(); await nut('Bhx').click();
  let f = await page.evaluate(() => ({ dt: document.getElementById('dt0').value, hm: getHM('hm0'), man: S.screen }));
  check(w + ': khoản không cố định giá → chỉ điền sẵn', f.dt === 'bhx' && f.hm === 'Tiền ăn' && f.man === 'add' && (await ghi()).length === 1, f);
  await page.evaluate(() => { nk(0, '9'); nk(0, '000'); });
  await nut('Đổ xăng').click();
  f = await page.evaluate(() => ({ dt: document.getElementById('dt0').value, amt: S.amts[0], hm: getHM('hm0') }));
  check(w + ': đang gõ số → giữ số đã gõ, không tự ghi', f.dt === 'đổ xăng' && f.amt === '9000' && f.hm === 'Đi lại, đổ xăng' && (await ghi()).length === 1, f);
  await page.evaluate(() => submit0()); await page.waitForFunction(() => window.__ghi.length === 2);
  g = (await ghi())[1]; check(w + ': bấm Ghi lại → lấy số đã gõ', g.amount === '9000' && g.detail === 'đổ xăng', g);

  await mo(); await page.evaluate(() => selectPerson0([...document.querySelectorAll('#pc0 .chip')].find(c => c.dataset.name === 'Quan')));
  await nut('Giặt đồ').click(); await page.waitForFunction(() => window.__ghi.length === 3);
  g = (await ghi())[2]; check(w + ': đang chọn người khác → vẫn ghi cho mình', g.name === 'Khoa' && g.subcategory === 'Tiền trọ/ điện nước', g);
  await mo(); await page.click('#kind-thu'); check(w + ': tab Thu nhập → ẩn nút', !await page.locator('#quick0').isVisible());
  await page.click('#kind-chi'); check(w + ': về Chi tiêu → hiện lại', await page.locator('#quick0').isVisible());
  const ds = () => page.$$eval('.qk', e => e.map(n => n.textContent).join('|')), a = await ds();
  await page.evaluate(async () => { for (let i = 0; i < 30; i++) window.__them('món mới', 11000); await syncBook(true); }); check(w + ': đồng bộ về khi đang mở màn ghi → nút không nhảy chỗ', await ds() === a);
  await mo(); check(w + ': mở lại màn ghi → nút theo sổ mới', (await ds()).startsWith('Món mới11k'), await ds());
  check(w + ': không lỗi JS', !loi.length, loi);
  await page.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([thu(b, 393, 850), thu(b, 320, 640), thu(b, 1366, 800), thu(b, 393, 850, true)]);
  await b.close(); console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
