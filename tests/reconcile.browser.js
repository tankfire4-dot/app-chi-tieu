// Đối soát: ghi bù + nhắc lần cuối, bấm thật trên Chromium. Ảnh ra tests/anh-qa/reconcile-*.png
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
    const rows = [], p = n => String(n).padStart(2, '0');
    const ngay = t => { const d = new Date(); d.setDate(d.getDate() - t); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(); };
    window.__them = (tuoi, detail, amount) => rows.push({ rowIndex: rows.length + 2, date: ngay(tuoi), name: 'Khoa', category: 'Cá nhân', subcategory: 'Tiền ăn', detail, amount, collected: true, collectedDate: '' });
    window.__them(3, 'cơm', 100000);
    window.__ghi = []; window.__cham = null; window.__hong = false;
    window.fetch = async u => { const q = new URL(u).searchParams, a = q.get('action'); let d = {};
      if (a === 'getRows') d = { rows: rows.slice().reverse(), scope: 'all' };
      if (a === 'getConfig') d = { owner: 'Khoa', people: [{ name: 'Khoa' }], categories: [{ name: 'Tiền ăn', emoji: '🍜', type: 'Cá nhân', keys: [] }, { name: 'Không xác định', emoji: '❓', type: 'Cá nhân', keys: [] }], startBalance: 3100000, startDate: '01/01/2020' };
      if (a === 'addRow') { window.__ghi.push(Object.fromEntries(q)); if (window.__cham) await window.__cham; if (window.__hong) return { ok: false, status: 500 };
        window.__them(0, q.get('detail'), +q.get('amount')); rows[rows.length - 1].subcategory = q.get('subcategory'); d = { rowIndex: rows.length + 1, subcategory: q.get('subcategory') }; }
      if (a === 'deleteRow') rows.splice(+q.get('rowIndex') - 2, 1);
      return { ok: true, status: 200, json: async () => Object.assign({ success: true }, d) }; };
    localStorage.setItem('apiUrl', 'https://fixture.local/exec');
  });
  const vao = async () => { await page.goto(PAGE); await page.waitForSelector('#splash', { state: 'detached' }); await page.waitForFunction(() => S.book && S.bookBalance !== undefined && !_syncing); };
  const nhac = () => page.locator('#rec-last').textContent(), kq = () => page.locator('#rec-result').textContent(), ghi = () => page.evaluate(() => window.__ghi);
  const mo = async (mat, nh) => { await page.evaluate(() => openReconcile()); await page.fill('#rec-cash', String(mat)); await page.fill('#rec-bank', String(nh)); };
  const nut = page.locator('#rec-result button');
  await vao();
  check(w + ': chưa đối soát thì nói thẳng', await nhac() === 'Chưa đối soát lần nào', await nhac());

  await mo(500000, 2600000);
  check(w + ': dư tiền → chỉ báo, không có nút bù', (await kq()).includes('NHIỀU hơn') && await nut.count() === 0, await kq());
  await page.fill('#rec-bank', '2223000');
  check(w + ': thiếu → nút ghi đúng số lệch', await nut.textContent() === 'Ghi bù 277.000', await kq());
  check(w + ': chỉ lệch thôi thì chưa tính là đã đối soát', await nhac() === 'Chưa đối soát lần nào');
  await page.waitForTimeout(450); await page.screenshot({ path: path.join(OUT, `reconcile-${w}-lech.png`) });

  // sổ đổi lúc đang mở màn: số trên nút phải theo sổ mới, số cũ không ghi được
  await page.evaluate(async () => { window.__them(0, 'bún', 77000); await syncBook(true); });
  check(w + ': sổ vừa đổi → tính lại tại chỗ', await nut.textContent() === 'Ghi bù 200.000', await kq());
  await page.evaluate(() => recFill(277000));
  check(w + ': số cũ bị từ chối', (await ghi()).length === 0, await ghi());

  // lưu chậm: bấm hai lần chỉ ghi một, mở lại lúc đang lưu không ra lệch giả
  await page.evaluate(() => { window.__cham = new Promise(r => window.__tha = r); });
  await page.evaluate(() => { const b = document.querySelector('#rec-result button'); b.click(); b.click(); });
  check(w + ': bấm hai lần → một khoản', (await ghi()).length === 1, await ghi());
  let g = (await ghi())[0];
  check(w + ': khoản bù đúng người, hạng mục, số', g.name === 'Khoa' && g.subcategory === 'Không xác định' && g.amount === '200000' && g.detail === 'ghi bù đối soát', g);
  await mo(500000, 2223000);
  check(w + ': đang lưu → chưa so, không có nút bù', (await kq()).includes('Đang lưu') && await nut.count() === 0, await kq());
  await page.evaluate(() => { window.__cham = null; window.__tha(); }); await page.waitForFunction(() => !S.pending.length && !_syncing);
  check(w + ': lưu xong → tự báo khớp', (await kq()).includes('khớp'), await kq());
  check(w + ': nhắc đổi thành hôm nay', await nhac() === 'Đối soát lần cuối: hôm nay', await nhac());

  // hoàn tác khoản bù, bỏ luôn dấu khớp → ngày lùi lại
  await page.evaluate(() => closeBs('bs-rec')); await page.evaluate(() => { localStorage.removeItem('ct_doisoat'); drawRecLast(); });
  check(w + ': riêng khoản bù trong sổ cũng đủ tính ngày', await nhac() === 'Đối soát lần cuối: hôm nay', await nhac());
  await page.evaluate(() => doUndo()); await page.waitForFunction(() => S.bookBalance === 2923000 && !_syncing);
  check(w + ': hoàn tác khoản bù → không còn tính là đã đối soát', await nhac() === 'Chưa đối soát lần nào', await nhac());
  await page.evaluate(() => window.__hong = true); await mo(500000, 2223000); await nut.click(); await page.waitForFunction(() => !S.pending.length);
  check(w + ': lưu hỏng → không tính là đã đối soát, số dư không đổi', await nhac() === 'Chưa đối soát lần nào' && await page.evaluate(() => S.bookBalance) === 2923000, await nhac());

  await mo(500000, 2423000);
  check(w + ': khớp ngay, không cần bù → tính là đã đối soát', (await kq()).includes('khớp') && await nhac() === 'Đối soát lần cuối: hôm nay', [await kq(), await nhac()]);
  await page.evaluate(() => closeBs('bs-rec'));

  // dòng nhắc theo ngày, và sống qua lần mở app sau
  const dat = t => page.evaluate(t => { const d = new Date(); d.setDate(d.getDate() - t); localStorage.setItem('ct_doisoat', d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')); drawRecLast(); }, t);
  const mau = () => page.evaluate(() => document.getElementById('rec-last').style.color);
  await dat(1); check(w + ': hôm qua', (await nhac()).endsWith('hôm qua'));
  await dat(7); const m7 = await mau(); await dat(12); check(w + ': 12 ngày, đổi màu sau một tuần', (await nhac()).endsWith('12 ngày trước') && await mau() !== m7, [await nhac(), m7]);
  await vao(); check(w + ': mở lại app vẫn nhớ', (await nhac()).endsWith('12 ngày trước'), await nhac());
  await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, `reconcile-${w}-nhac.png`) });
  const r = await page.evaluate(() => { const a = document.getElementById('rec-last').getBoundingClientRect(); return a.left >= 0 && a.right <= innerWidth; });
  check(w + ': dòng nhắc nằm trong màn', r);
  check(w + ': khoản bù không lên nút ghi nhanh', await page.evaluate(() => { const x = [1, 2, 3, 4, 5].map(a => ({ name: 'Khoa', category: 'Cá nhân', date: todayVN(), detail: 'ghi bù đối soát', amount: a * 1000 })); return quickItems(x, Date.now()).length === 0; }));
  check(w + ': không lỗi JS', !loi.length, loi);
  await page.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([thu(b, 393, 850), thu(b, 320, 640), thu(b, 1366, 800)]);
  await b.close(); console.log(`ĐẠT ${pass} · TRƯỢT ${fails.length}`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
