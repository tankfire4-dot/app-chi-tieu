// Đo mắt thật màn Dự toán bằng Chromium (cách chạy như stats.browser.js). Ảnh ra tests/anh-qa/budget-*.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'anh-qa'); fs.mkdirSync(OUT, { recursive: true });
const PAGE = 'file:///' + path.join(__dirname, '..', 'pwa', 'index.html').split(path.sep).join('/');
let pass = 0; const fails = [];
const check = (n, c, got) => { c ? pass++ : fails.push(n + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); };

async function thu(browser, w) {
  const page = await browser.newPage({ viewport: { width: w, height: 780 }, deviceScaleFactor: 2 });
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
      if (a === 'saveBudget') { window.__luu.push(u.length); budget = JSON.parse(q.get('items')).map(x => ({ month: q.get('month'), type: x[0] === 'c' ? 'Cá nhân' : 'Thu nhập', name: x[1], amount: x[2] })); }
      return { ok: true, status: 200, json: async () => Object.assign({ success: true }, d) }; };
    localStorage.setItem('apiUrl', 'https://fixture.local/exec');
  });
  await page.goto(PAGE);
  await page.waitForSelector('#splash', { state: 'detached' });
  await page.click('#nav-budget');
  await page.waitForSelector('#bud-end');
  const tran = () => page.evaluate(() => [...document.querySelectorAll('#s-budget *, #nav *, #bs-budget *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + .5 || r.left < -.5); }).map(e => e.className || e.tagName).slice(0, 5));
  const shot = n => page.screenshot({ path: path.join(OUT, `budget-${w}-${n}.png`) });
  check(w + ': tồn mặc định che', await page.$eval('#bud-end', e => getComputedStyle(e).fontSize) === '0px');
  await page.click('#bud-eye');
  check(w + ': bấm là hiện', await page.$eval('#bud-end', e => getComputedStyle(e).fontSize) !== '0px');
  check(w + ': màn không tràn ngang', !(await tran()).length, await tran());
  await page.waitForTimeout(250); await shot('1-chua-lap');
  await page.click('text=/Lập dự toán tháng/');
  await page.waitForTimeout(400);
  check(w + ': tấm sửa không tràn', !(await tran()).length, await tran());
  const o = page.locator('#bud-rows input').first(); await o.fill('3000');
  check(w + ': gõ 3000 thành 3.000', await o.inputValue() === '3.000');
  check(w + ': nút Lưu nằm trong màn', await page.$eval('#bs-budget .grad-btn', e => e.getBoundingClientRect().bottom <= innerHeight));
  await shot('2-sua');
  await page.click('text="Lưu dự toán"'); await page.waitForSelector('text=/Sửa dự toán tháng/');
  await page.waitForTimeout(3200); await shot('3-da-lap');
  await page.evaluate(() => { document.getElementById('s-budget').scrollTop = 99999; }); await page.waitForTimeout(150); await shot('4-cuoi');
  const cuoi = await page.evaluate(() => [document.getElementById('budget-content').lastElementChild.getBoundingClientRect().bottom, document.getElementById('nav').getBoundingClientRect().top]);
  check(w + ': khối cuối không bị thanh dưới che', cuoi[0] <= cuoi[1], cuoi);
  await page.click('#bud-next'); check(w + ': sang tháng sau được', await page.locator('text=/Lập dự toán tháng/').count() === 1);
  check(w + ': không lỗi trang', !loi.length, loi);
  await page.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([320, 393].map(w => thu(browser, w)));
  await browser.close();
  console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
