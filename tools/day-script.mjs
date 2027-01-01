// Đẩy pwa/Code.gs lên Apps Script ĐANG CHẠY, giữ nguyên link /exec. Chạy: node tools/day-script.mjs [--that]
// Không có --that: chỉ tải bản đang chạy về và cho biết sẽ đổi gì.
// Cần apps-script/.clasp.json + .deploy-id (ngoài git) và clasp đã đăng nhập.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'apps-script');
const run = (c, cwd = DIR) => execSync(c, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 120000 });
const die = m => { console.error('DỪNG: ' + m); process.exit(1); };
const lf = s => s.replace(/\r\n/g, '\n');
const ID = /(var SHEET_ID\s*=\s*")([^"]+)(")/;

if (!fs.existsSync(path.join(DIR, '.clasp.json')) || !fs.existsSync(path.join(DIR, '.deploy-id'))) die('thiếu apps-script/.clasp.json hoặc .deploy-id');
const deploy = fs.readFileSync(path.join(DIR, '.deploy-id'), 'utf8').trim();
fs.readdirSync(DIR).filter(f => /\.(js|gs)$/.test(f)).forEach(f => fs.unlinkSync(path.join(DIR, f)));   // bản tải về lần trước
run('clasp pull');
const main = fs.readdirSync(DIR).filter(f => /\.(js|gs)$/.test(f) && ID.test(fs.readFileSync(path.join(DIR, f), 'utf8')));
if (main.length !== 1) die('không xác định được file chính: ' + main.join(', '));
const file = path.join(DIR, main[0]), live = lf(fs.readFileSync(file, 'utf8')), id = live.match(ID)[2];
if (id.startsWith('PASTE_')) die('bản đang chạy chưa có ID Sheet');

// Bản đang chạy phải trùng một bản từng commit; khác = có người sửa thẳng trên web, không được đè.
const chuan = s => lf(s).replace(ID, '$1X$3').trimEnd();
const cu = run('git log --format=%h -- pwa/Code.gs', ROOT).trim().split('\n').find(h => chuan(run(`git show ${h}:pwa/Code.gs`, ROOT)) === chuan(live));
if (!cu) die('bản đang chạy khác mọi bản trong git, có thể ai đó sửa trên web. So tay: ' + file);
if (run('git status --porcelain -- pwa/Code.gs', ROOT).trim()) die('pwa/Code.gs chưa commit');
const moi = lf(fs.readFileSync(path.join(ROOT, 'pwa/Code.gs'), 'utf8')).replace(ID, (_, a, b, c) => a + id + c);
if (!run('clasp deployments').includes(deploy)) die('không thấy bản triển khai đang dùng');
console.log(`Đang chạy: bản ${cu}. ` + (moi.trimEnd() === live.trimEnd() ? 'Đã trùng bản mới nhất.' : 'Sẽ thay bằng pwa/Code.gs hiện tại.'));
if (!process.argv.includes('--that')) process.exit(0);

const luc = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
fs.mkdirSync(path.join(DIR, 'ban-cu'), { recursive: true });
fs.writeFileSync(path.join(DIR, 'ban-cu', `${luc}-${cu}.txt`), live);
fs.writeFileSync(file, moi);
console.log(run('clasp push -f'));
console.log(run(`clasp deploy -i ${deploy} -d "app-chi-tieu ${luc}"`));
