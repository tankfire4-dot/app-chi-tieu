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
  const nut = await page.$$eval('#s-budget .bud-arrow', e => e.map(x => x.getBoundingClientRect().width));
  check(w + ': nút đổi năm đủ to để bấm', nut.every(x => x >= 34), nut);
  await shot('1-bang');
  await page.click('#bud-prev'); check(w + ': sang năm cũ, không có ô sửa', await page.locator('#bud-month').textContent() === 'Năm ' + (new Date().getFullYear() - 1) && await page.locator('#bud-table td.ed').count() === 0);
  check(w + ': năm cũ mở ra thấy ngay tháng có sổ', await page.evaluate(() => { const b = document.getElementById('bud-table').getBoundingClientRect(), e = document.querySelector('#bud-table th[onclick]').getBoundingClientRect(); return e.left >= b.left + document.querySelector('#bud-table th').offsetWidth - 1 && e.right <= b.right + 1; }));
  await shot('5-nam-cu'); await page.click('#bud-next');
  const may = w >= 768;
  if (may) check(w + ': thấy trọn 12 tháng + cả năm, không phải vuốt', await page.evaluate(() => { const t = document.getElementById('bud-table'); return t.scrollWidth <= t.clientWidth + 1; }));
  const so = async t => { if (may) await page.keyboard.type(t); else for (const c of t) await page.locator('.bud-keys').getByText(c, { exact: true }).click(); };
  const dauT = () => page.$$eval('#bud-table tr.r-dau td.ed', e => e[0].textContent);
  await page.locator('#bud-table tr.r-dau td.ed').first().click(); await so('5000');
  check(w + ': gõ tồn đầu, không có nút kéo/điền', (await o()).chu === '5.000' && !await page.locator('.bud-grip').count() && !await page.locator('#bud-fill').isVisible());
  await shot('7-ton-dau');
  if (may) await page.keyboard.press('Enter'); else await page.locator('.bud-keys').getByText('Tiếp ↓').click();
  check(w + ': tồn đầu đã đặt, xuống ô Lương', await dauT() === '5.000' && (await o()).ten === 'Lương', await o());
  if (may) await page.keyboard.press('Escape'); else await page.locator('.bud-keys').getByText('Xong').click();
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
  // Kéo góc ô: máy tính bằng chuột, điện thoại bằng cảm ứng thật của Chromium
  const hang = () => page.$$eval('#bud-table td.sel', e => [...e[0].parentNode.querySelectorAll('td.ed')].map(x => x.textContent));
  const cdp = await page.context().newCDPSession(page);
  const keo = async (x1, cho, thoat) => {
    const g = await page.locator('.bud-grip').boundingBox(), x = g.x + g.width / 2, y = g.y + g.height / 2;
    const cham = (type, px) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y }] });
    if (may) { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move((x + x1) / 2, y); await page.mouse.move(x1, y); }
    else { await cham('touchStart', x); await cham('touchMove', (x + x1) / 2); await cham('touchMove', x1); }
    await page.waitForTimeout(cho); if (cho > 100) await shot('6-dang-keo');
    if (thoat) await page.keyboard.press('Escape');
    if (may) await page.mouse.up(); else await cham('touchEnd');
    await page.waitForTimeout(60);
  };
  const go4 = async () => { if (may) await page.keyboard.type('4000'); else for (const c of ['4', '000']) await page.locator('.bud-keys').getByText(c, { exact: true }).click(); };
  const oX = i => page.$$eval('#bud-table td.sel', (e, i) => { const b = [...e[0].parentNode.querySelectorAll('td.ed')][i].getBoundingClientRect(); return b.left + b.width / 2; }, i);
  const con = 13 - m, deu = (so, n) => Array.from({ length: con }, (_, i) => i < n ? so : '3.600');
  check(w + ': nút kéo không bị hàng Tồn cuối che', await page.evaluate(() => { const g = document.querySelector('.bud-grip').getBoundingClientRect(); const e = document.elementFromPoint(g.left + g.width / 2, g.bottom - 1); return !!e && e.className === 'bud-grip'; }));
  if (con >= 3) {
    await go4(); await keo(await oX(1), 120);
    check(w + ': kéo sang 1 tháng → đúng 2 ô, các tháng khác giữ nguyên', JSON.stringify(await hang()) === JSON.stringify(deu('4.000', 2)), await hang());
    check(w + ': kéo xong vẫn giữ ô đang chọn', (await o()) && (await o()).ten === 'Tiền ăn');
    if (may) await page.keyboard.press('Control+z'); else await page.click('#bud-undo');
    check(w + ': hoàn tác trả lại đủ', JSON.stringify(await hang()) === JSON.stringify(deu('', 0)), await hang());
    await go4(); await keo(may ? await oX(con - 1) : w - 12, may ? 120 : 1800);
    check(w + ': kéo tới tháng 12 (điện thoại tự cuộn)', JSON.stringify(await hang()) === JSON.stringify(deu('4.000', con)), await hang());
    await page.click('#bud-undo');
    check(w + ': hoàn tác một lần cho cả lượt kéo', JSON.stringify(await hang()) === JSON.stringify(deu('', 0)), await hang());
    await page.evaluate(() => { document.getElementById('bud-table').scrollLeft = 0; });
    await keo(await oX(1), 50, true);
    check(w + ': Esc giữa chừng thì không đổi gì', JSON.stringify(await hang()) === JSON.stringify(deu('', 0)), await hang());
  }
  if (may && con >= 3) {
    const g = await page.locator('.bud-grip').boundingBox(), x = await oX(1);
    await page.keyboard.type('4000'); await page.mouse.move(g.x + 5, g.y + 5); await page.mouse.down(); await page.mouse.move(x, 60); await page.mouse.up(); await page.waitForTimeout(60);
    check(w + ': thả chuột lệch ra ngoài bảng vẫn chép và giữ ô đang chọn', await o() && JSON.stringify(await hang()) === JSON.stringify(deu('4.000', 2)));
    if (!await o()) await page.locator('#bud-table tr', { hasText: 'Tiền ăn' }).locator('td.now').click();
    await page.click('#bud-undo');
  }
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
  check(w + ': bấm tên tháng → Thống kê đúng tháng đó', await page.locator('#s-stats').isVisible() && await page.locator('#st-label').textContent() === 'Tháng ' + m + '/' + now.getFullYear());
  await page.click('#nav-budget'); await page.waitForSelector('#bud-table th.now'); await page.waitForTimeout(300);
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
