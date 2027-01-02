// Màn Thống kê: bấm thật trên Chromium, đồng hồ giả 18/08/2026. Ảnh ra tests/anh-qa/tk-*.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'anh-qa'); fs.mkdirSync(OUT, { recursive: true });
const PAGE = 'file:///' + path.join(__dirname, '..', 'pwa', 'index.html').split(path.sep).join('/');
let pass = 0; const fails = [];
const check = (n, c, got) => { c ? pass++ : fails.push(n + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); };

async function thu(browser, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const loi = []; page.on('pageerror', e => loi.push(e.message));
  await page.clock.setFixedTime(new Date(2026, 7, 18, 9));
  await page.addInitScript(() => {
    const rows = [], p = n => String(n).padStart(2, '0');
    const a = (m, d, category, subcategory, amount, detail = '', name = 'Khoa') => rows.push({ rowIndex: rows.length + 2, date: p(d) + '/' + p(m) + '/2026', name, category, subcategory, detail, amount: amount * 1000, collected: name === 'Khoa', collectedDate: '' });
    for (let m = 1; m < 8; m++) { a(m, 1, 'Thu nhập', 'Lương', m === 2 ? 22000 : 10000 + m * 100); a(m, 3, 'Cá nhân', 'Tiền ăn', 2500 + m * 50); a(m, 4, 'Cá nhân', 'Tiền trọ/ điện nước', 1800); a(m, 6, 'Cá nhân', 'Gửi về', m === 2 ? 15000 : 3000); a(m, 9, 'Cá nhân', 'Học tập/ Phát triển bản thân', 900); }
    a(8, 1, 'Thu nhập', 'Lương', 9500); [[2, 320], [5, 45], [12, 85], [14, 240], [15, 60], [16, 155], [18, 95], [3, 1140]].forEach(x => a(8, x[0], 'Cá nhân', 'Tiền ăn', x[1], 'cơm trưa văn phòng'));
    a(8, 3, 'Cá nhân', 'Tiền trọ/ điện nước', 1800, 'trọ'); a(8, 7, 'Cá nhân', 'Học tập/ Phát triển bản thân', 620, 'sách'); a(8, 8, 'Cá nhân', 'Mua sắm, đồ dùng', 455, 'giày'); a(8, 9, 'Cá nhân', 'Ốm đau, y tế', 120, 'thuốc');
    a(8, 10, 'Cho mượn/ Ứng', 'Cty', 820, 'nước văn phòng', 'A. Hải');
    const budget = []; for (let m = 8; m <= 12; m++) { const b = (type, name, amount) => budget.push({ month: '2026-' + p(m), type, name, amount: amount * 1000 });
      b('Thu nhập', 'Lương', 9500); b('Cá nhân', 'Tiền ăn', 3000); b('Cá nhân', 'Tiền trọ/ điện nước', 1800); b('Cá nhân', 'Học tập/ Phát triển bản thân', 900); b('Cá nhân', 'Mua sắm, đồ dùng', 300); b('Cá nhân', 'Gym, thể thao, TPBS', 250); if (m === 11) b('Cá nhân', 'Trả nợ', 10500); }
    window.__goi = []; window.fetch = async u => { const q = new URL(u).searchParams.get('action'); window.__goi.push(Object.fromEntries(new URL(u).searchParams)); return { ok: true, status: 200, json: async () => Object.assign({ success: true },
      q === 'getRows' ? { rows: rows.slice().reverse(), scope: 'all' } : q === 'getConfig' ? { owner: 'Khoa', people: [], categories: [], startBalance: 3000000, startDate: '01/01/2026' } : q === 'getBudget' ? { budget } : {}) }; };
    localStorage.setItem('apiUrl', 'https://fixture.local/exec');
  });
  await page.goto(PAGE); await page.waitForSelector('#splash', { state: 'detached' }); await page.waitForFunction(() => S.book && S.cfg);
  await page.click('#nav-stats'); await page.waitForFunction(() => S.budSynced && !_syncing); await page.waitForTimeout(800);
  const nhan = () => page.locator('#st-label').textContent(), chu = () => page.locator('#stats-content').innerText();
  const tran = () => page.evaluate(() => ({ trang: document.documentElement.scrollWidth <= innerWidth, tran: [...document.querySelectorAll('#s-stats *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + .5 || r.left < -.5); }).length,
    de: [...document.querySelectorAll('#stats-content .stat-cat-head, #stats-content .grid > div, #s-stats .justify-between')].filter(e => e.scrollWidth > e.clientWidth + 1).length }));
  const chup = async n => { if (w < 768) { const cao = await page.evaluate(() => document.getElementById('s-stats').scrollHeight); await page.setViewportSize({ width: w, height: cao }); await page.waitForTimeout(250); }
    await page.screenshot({ path: path.join(OUT, `tk-${w}-${n}.png`) }); await page.setViewportSize({ width: w, height: h }); };

  check(w + ': mở ra là tháng này', await nhan() === 'Tháng 8/2026', await nhan());
  let t = await chu();
  check(w + ': chưa vào Dự toán vẫn so được với kế hoạch', t.includes('Chi tiêu so với kế hoạch') && t.includes('Vượt 155.000') && t.includes('Ngoài kế hoạch') && t.includes('Chưa chi'), t.slice(0, 300));
  check(w + ': ngày chưa ghi (17 ngày, trống 4 6 11 13 17)', await page.locator('#st-trong').textContent() === '5 ngày chưa ghi gì', await page.locator('#st-trong').textContent());
  let k = await tran(); check(w + ': xem tháng không tràn, chữ không đè', k.trang && !k.tran && !k.de, k);
  const o = await page.$$eval('#s-stats .bud-arrow, .st-pill', e => e.map(x => { const r = x.getBoundingClientRect(); return [r.width, r.height]; }));
  check(w + ': nút đủ to để bấm', o.every(x => x[0] >= 34 && x[1] >= 30), o);
  await page.click('.stat-cat[data-k="ca:Tiền ăn"] .stat-cat-head');
  check(w + ': bấm hạng mục → xổ từng khoản', await page.locator('.stat-cat[data-k="ca:Tiền ăn"] .stat-detail-row').first().isVisible());
  await chup('thang');
  await page.evaluate(() => drawStats()); check(w + ': vẽ lại cùng tháng → vẫn mở', await page.locator('.stat-cat[data-k="ca:Tiền ăn"].open').count() === 1);
  await page.locator('.stat-cat[data-k="ca:Tiền ăn"] .stat-detail-row').first().click(); check(w + ': bấm khoản → mở bảng sửa', await page.locator('#bs-tx.open').count() === 1);
  await page.evaluate(() => closeBs('bs-tx')); await page.waitForTimeout(450);

  await page.click('#st-nam'); await page.waitForTimeout(700);
  check(w + ': sang cả năm', await nhan() === 'Năm 2026' && (await chu()).includes('Tiền đi đâu cả năm'));
  check(w + ': sang kỳ khác → hạng mục đang mở gập lại', await page.locator('.stat-cat.open').count() === 0);
  k = await tran(); check(w + ': cả năm không tràn, chữ không đè', k.trang && !k.tran && !k.de, k);
  const c = await page.$$eval('.st-col', e => e.map(x => { const b = [...x.querySelectorAll('b')].map(y => y.getBoundingClientRect()), s = x.querySelector('small').getBoundingClientRect(), r = x.getBoundingClientRect(); return { rong: r.width, cao: Math.max(...b.map(y => y.height)), khung: r.height, be: Math.min(...b.map(y => y.width)), nhan: s.top >= r.bottom - 1 }; }));
  check(w + ': 12 cột, không cột nào vượt khung, nhãn nằm dưới', c.length === 12 && c.every(x => x.cao > 0 && x.cao <= x.khung && x.be >= 5 && x.nhan), c);
  await chup('nam');
  await page.locator('.st-col').nth(1).click(); check(w + ': bấm cột T2 → đọc đúng số', /Tháng 2\s+Thu 22\.000\.000 · Chi 20\.300\.000/.test(await chu()), (await chu()).slice(0, 260));
  await page.click('#st-open'); check(w + ': Xem tháng → vào T2', await nhan() === 'Tháng 2/2026');
  check(w + ': T2 không lập dự toán → % trên thu nhập', (await chu()).includes('% trên thu nhập') && !(await chu()).includes('ế hoạch'));
  await page.click('#st-prev'); check(w + ': lùi tới tháng đầu sổ thì khóa', await nhan() === 'Tháng 1/2026' && await page.locator('#st-prev').isDisabled());
  await page.click('#nav-budget'); await page.waitForSelector('#bud-table th.now'); await page.locator('#bud-table th.now').click();
  check(w + ': từ bảng Dự toán bấm T8 → Thống kê T8', await page.locator('#s-stats').isVisible() && await nhan() === 'Tháng 8/2026');
  await page.evaluate(() => showAdd(0)); await page.waitForTimeout(400);
  check(w + ': màn ghi không còn khối khoản hay ghi, vẫn đủ ô số tiền', !(await page.locator('#s-add').innerText()).toLowerCase().includes('khoản hay ghi') && await page.locator('#kind-chi').isVisible() && await page.locator('#btn0').count() === 1);
  await page.click('#kind-thu'); check(w + ': đổi sang Thu nhập', await page.locator('#btn0').textContent() === 'Ghi thu nhập'); await page.click('#kind-chi');
  await page.screenshot({ path: path.join(OUT, `ghi-${w}.png`) });
  await page.evaluate(() => { selectPerson0([...document.querySelectorAll('#pc0 .chip')].find(c => c.dataset.name === OWNER)); document.getElementById('dt0').value = 'bún bò'; autoHM(0); });
  for (const so of ['4', '5', '000']) await page.locator('#tpanel0').getByText(so, { exact: true }).first().click();
  await page.click('#btn0'); await page.waitForTimeout(600);
  const gui = await page.evaluate(() => window.__goi.filter(x => !/^get/.test(x.action)));
  check(w + ': gõ 45.000, bấm Ghi lại → gửi đúng 1 khoản', gui.length === 1 && +gui[0].amount === 45000 && gui[0].detail === 'bún bò', gui.map(x => ({ ...x, token: undefined })));
  check(w + ': không lỗi JS', !loi.length, loi);
  await page.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([thu(b, 393, 850), thu(b, 320, 640), thu(b, 1366, 900)]);
  await b.close(); console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
