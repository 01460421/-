// 逛過每一頁：沒有錯誤、有內容、沒有超出畫面寬度。用法：node tools/smoke.cjs [網址]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

function serve() {
  return new Promise(ok => {
    const s = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u.startsWith('/api/')) { res.writeHead(404); return res.end('{}'); }
      let f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, () => ok(s));
  });
}

(async () => {
  let base = process.argv[2], srv;
  if (!base) { srv = await serve(); base = 'http://127.0.0.1:' + srv.address().port + '/'; }
  global.window = globalThis;
  for (const f of ['meta', 'vers', 'events', 'chars']) require(path.join(ROOT, 'assets/data', f + '.js'));
  const D = globalThis.D;
  const ban = D.events.find(e => e.kind === 'banner' && e.ver === D.vers.at(-2).id);
  const shop = D.events.find(e => e.kind === 'shop');
  const routes = ['', 'news', 'news?c=maint', 'news?q=%E7%B6%AD%E8%AD%B7', 'events', 'events?view=list', 'events?v=all', 'events?k=banner&v=all', 'banners', 'banners?g=%E9%99%90%E5%AE%9A', 'chars', 'chars?r=6&s=last', 'outfits', 'packs', 'packs?p=c', 'versions', 'about',
    'e/' + encodeURIComponent(ban.id), 'e/' + encodeURIComponent(shop.id), 'c/' + encodeURIComponent(ban.chars[0].n), 'c/' + encodeURIComponent(D.chars[0].n), 'v/1.0', 'v/S01', 'v/' + D.vers.at(-1).id, 'nope', 'e/zzz'];
  const b = await chromium.launch();
  let fail = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { fail++; console.log('✗', msg); } };
  for (const [label, opt] of [['桌機', { viewport: { width: 1280, height: 860 } }], ['手機', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opt), p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/api\/news|404/.test(m.text())) errs.push(m.text()); });
    await p.route('**/api/**', r => r.request().method() === 'GET' ? r.continue() : r.abort());
    await p.goto(base + '#/');
    await p.waitForSelector('main .hero');
    for (const r of routes) {
      await p.evaluate(h => { location.hash = h; }, '#/' + r);
      await p.waitForTimeout(120);
      const st = await p.evaluate(() => ({ len: document.querySelector('main').innerText.length, over: document.documentElement.scrollWidth - innerWidth, title: document.title, h1: (document.querySelector('main h1, main h2') || {}).textContent }));
      check(st.len > (r === "nope" || r === "e/zzz" ? 15 : 30), `${label} #/${r} 內容太少`);
      check(st.over <= 1, `${label} #/${r} 超出寬度 ${st.over}px`);
      if (label === '桌機') console.log(`  #/${r} → ${st.h1 || ''}｜${st.len} 字`);
    }
    // 篩選按鈕與搜尋框
    await p.evaluate(() => { location.hash = '#/chars'; });
    await p.waitForTimeout(100);
    const before = await p.locator('.cc').count();
    await p.locator('button.chip[data-k="r"][data-v="6"]').click();
    await p.waitForTimeout(150);
    const after = await p.locator('.cc').count();
    check(after > 0 && after < before, `${label} 星級篩選沒有作用 ${before}→${after}`);
    await p.locator('input[data-q="q"]').fill(D.chars.find(c => c.r === 6).n.slice(0, 2));
    await p.waitForTimeout(500);
    check(await p.locator('input[data-q="q"]').evaluate(el => el === document.activeElement), `${label} 搜尋框打字後失去焦點`);
    // 全站搜尋
    await p.keyboard.press('Escape');
    await p.locator('[data-act="search"]').click();
    await p.locator('#q').fill(ban.chars[0].n);
    check(await p.locator('#qr a').count() > 0, `${label} 全站搜尋沒有結果`);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(150);
    check(/#\/c\//.test(p.url()), `${label} 搜尋按 Enter 沒有到角色頁（${p.url()}）`);
    // 深色
    await p.locator('[data-act="theme"]').click();
    check(!!(await p.evaluate(() => document.documentElement.dataset.theme)), `${label} 深淺色切換沒有作用`);
    // 時間軸捲到今天
    await p.evaluate(() => { location.hash = '#/events'; });
    await p.waitForTimeout(150);
    check(await p.locator('.g-bar').count() > 5, `${label} 時間軸沒有活動`);
    if (label === '手機') await p.screenshot({ path: process.env.SHOT_DIR ? path.join(process.env.SHOT_DIR, 'phone-events.png') : '/dev/null' }).catch(() => {});
    check(errs.length === 0, `${label} 錯誤：${errs.slice(0, 3).join(' / ')}`);
    await ctx.close();
  }
  await b.close();
  if (srv) srv.close();
  console.log(fail ? `${fail}/${n} 項失敗` : `${n} 項全部通過`);
  process.exit(fail ? 1 : 0);
})();
