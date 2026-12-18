// 逛過每一頁並操作工具：沒有錯誤、有內容、沒有超出畫面寬度。用法：node tools/smoke.cjs [網址]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function serve() {
  return new Promise(ok => {
    const s = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u.startsWith('/api/')) { res.writeHead(404); return res.end('{}'); }
      const f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, () => ok(s));
  });
}
(async () => {
  let base = process.argv[2], srv;
  if (!base) { srv = await serve(); base = 'http://127.0.0.1:' + srv.address().port + '/'; }
  const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/events.json'))), vers = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vers.json')));
  const ban = ev.find(e => e.kind === 'banner' && e.ver === vers.at(-2).id && e.chars), shop = ev.find(e => e.kind === 'shop'), outfit = ev.find(e => e.kind === 'outfit');
  const E = encodeURIComponent;
  const routes = ['', 'music', 'music?t=2', 'items', 'items?k=cur', 'terms', 'terms?q=%E6%8E%A7%E5%88%B6', 'c/37?tab=stat', 'c/37?tab=voice', 'news', 'news?c=maint', 'calendar', 'calendar?v=all', 'calendar?k=banner', 'events', 'events?st=soon', 'events?v=all&k=gift', 'banners', 'banners?g=%E9%99%90%E5%AE%9A&a=%E6%98%9F', 'forecast', 'plan', 'pity', 'pity?pity=50&g=1&k=2&up=2', 'gachasim', 'chars', 'chars?r=6&s=last', 'outfits', 'packs', 'packs?p=c&live=1', 'versions', 'favs', 'settings', 'whatsnew', 'status', 
    'e/' + E(ban.id), 'e/' + E(shop.id), 'e/' + E(outfit.id), 'c/' + E(ban.chars[0].n), 'v/1.0', 'v/S01', 'v/' + vers.at(-1).id, 'nope', 'e/zzz'];
  const b = await chromium.launch();
  let fail = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { fail++; console.log('✗', msg); } };
  for (const [label, opt] of [['桌機', { viewport: { width: 1280, height: 860 } }], ['手機', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opt), p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.route('**/api/**', r => r.request().method() === 'GET' ? r.continue() : r.abort());
    await p.goto(base + '#/');
    await p.waitForSelector('#view .cover');
    for (const r of routes) {
      await p.evaluate(h => { location.hash = h; }, '#/' + r);
      await p.waitForFunction(() => !document.querySelector('#view').textContent.includes('資料載入中'));
      await p.waitForTimeout(150);
      const st = await p.evaluate(() => ({ len: document.querySelector('#view').innerText.length, over: document.documentElement.scrollWidth - innerWidth, h1: (document.querySelector('#view h1, #view b') || {}).textContent }));
      check(st.len > (/nope|zzz/.test(r) ? 10 : 60), `${label} #/${r} 內容太少（${st.len}）`);
      check(st.over <= 1, `${label} #/${r} 超出寬度 ${st.over}px`);
      if (label === '桌機') console.log(`  #/${r} → ${(st.h1 || '').trim().slice(0, 30)}｜${st.len} 字`);
    }
    // 篩選與搜尋框
    await p.evaluate(() => { location.hash = '#/chars'; }); await p.waitForTimeout(200);
    const before = await p.locator('.cc').count();
    await p.locator('button.chip[data-k="r"][data-v="6"]').click(); await p.waitForTimeout(200);
    const after = await p.locator('.cc').count();
    check(after > 0 && after < before, `${label} 星級篩選沒有作用 ${before}→${after}`);
    await p.locator('input[data-q="q"]').fill('赫'); await p.waitForTimeout(600);
    check(await p.locator('input[data-q="q"]').evaluate(el => el === document.activeElement), `${label} 搜尋框打字後失去焦點`);
    // 收藏
    await p.locator('.cc .star').first().click(); await p.waitForTimeout(150);
    await p.evaluate(() => { location.hash = '#/favs'; }); await p.waitForTimeout(200);
    check(await p.locator('#view .row').count() >= 1, `${label} 收藏沒有出現在我的收藏`);
    // 天井計算：輸入墊抽
    await p.evaluate(() => { location.hash = '#/pity'; }); await p.waitForTimeout(200);
    const k1 = await p.locator('.kpi b').nth(1).textContent();
    await p.locator('input[data-q="pity"]').fill('60'); await p.waitForTimeout(600);
    const k2 = await p.locator('.kpi b').nth(1).textContent();
    check(Number(k2) < Number(k1), `${label} 保底計算沒有隨墊抽更新 ${k1}→${k2}`);
    // 抽卡模擬：十連
    await p.evaluate(() => { location.hash = '#/gachasim'; }); await p.waitForTimeout(200);
    await p.waitForTimeout(800);
    await p.locator('.gs-adv summary').click(); await p.waitForTimeout(100);
    await p.locator('button[data-sim="reset"]').click(); await p.waitForTimeout(300);
    if (!(await p.locator('.gs-adv[open]').count())) { await p.locator('.gs-adv summary').click(); await p.waitForTimeout(100); }
    await p.locator('#sim-seed').fill('42');
    await p.locator('button[data-sim="10"]').click(); await p.waitForTimeout(700);
    check(await p.locator('.summon .gcard').count() === 10, `${label} 十連開場沒有 10 張卡`);
    await p.locator('.summon').click(); await p.waitForTimeout(300); await p.locator('.summon').click(); await p.waitForTimeout(300);
    await p.locator('.sm-ok').click(); await p.waitForTimeout(400);
    check(await p.locator('.summon').count() === 0, `${label} 開場關不掉`);
    check(await p.locator('.gs-result .gcard').count() === 10, `${label} 十連結果沒有 10 張`);
    await p.locator('button[data-sim="up"]').click(); await p.waitForTimeout(600);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('r1999c-v1')).sim.up >= 1), `${label} 抽到 UP 為止沒有抽到 UP`);
    // 存雨滴規劃：輸入雨滴、勾一個池
    await p.evaluate(() => { location.hash = '#/plan'; }); await p.waitForTimeout(300);
    await p.locator('input[data-p="rain"]').fill('18000'); await p.waitForTimeout(800);
    check((await p.locator('#view').innerText()).includes('現在能抽 100'), `${label} 規劃沒有算出 100 抽`);
    await p.locator('select[data-w]').first().selectOption('up'); await p.waitForTimeout(400);
    check(await p.locator('.kpi b').count() >= 1, `${label} 勾了想抽但沒有機率`);
    // 全站搜尋
    await p.keyboard.press('Escape');
    await p.locator('[data-act="search"]').first().click();
    await p.locator('#q').fill(ban.chars[0].n);
    check(await p.locator('#qr a').count() > 0, `${label} 全站搜尋沒有結果`);
    await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    check(/#\/c\//.test(p.url()), `${label} 搜尋按 Enter 沒有到角色頁（${p.url()}）`);
    // 顯示版本
    for (let i = 0; i < 3; i++) { await p.locator('[data-act="skin"]').click(); await p.waitForTimeout(100); }
    check(await p.evaluate(() => document.documentElement.dataset.skin) === 'literary', `${label} 三種版本切一輪沒有回到預設的文青版`);
    await p.locator('[data-act="skin"]').click();
    check(await p.evaluate(() => document.documentElement.dataset.skin) === 'storm', `${label} 切換到暴雨版失敗`);
    await p.locator('[data-act="skin"]').click(); await p.locator('[data-act="skin"]').click();
    await p.evaluate(() => { location.hash = '#/calendar'; }); await p.waitForTimeout(300);
    check(await p.locator('.g-bar').count() > 5, `${label} 日曆沒有活動`);
    check(await p.locator('.g-bar.pred').count() >= 1, `${label} 日曆沒有預測檔期`);
    if (label === '手機') {
      await p.locator('.bnav button[data-act="menu"]').click(); await p.waitForTimeout(300);
      check(await p.evaluate(() => document.body.classList.contains('nav-open')), '手機 選單打不開');
      await p.locator('#side a[href="#/status"]').click(); await p.waitForTimeout(300);
      check(/#\/status/.test(p.url()) && !(await p.evaluate(() => document.body.classList.contains('nav-open'))), '手機 選單點了沒有換頁或沒有關');
    }
    if (process.env.SHOT_DIR) await p.screenshot({ path: path.join(process.env.SHOT_DIR, label + '.png') });
    check(errs.length === 0, `${label} 錯誤：${errs.slice(0, 3).join(' / ')}`);
    await ctx.close();
  }
  await b.close();
  if (srv) srv.close();
  console.log(fail ? `${fail}/${n} 項失敗` : `${n} 項全部通過`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
