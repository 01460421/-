// 司辰資源中心：路由、側欄、搜尋、時鐘與全站的事件處理。頁面在 js/pages/，進頁才載入。
import { ico } from './lib/icons.js';
import { load, curVer, KIND } from './lib/data.js';
import { store } from './lib/store.js';
import { clock, dur, ymd } from './lib/time.js';
import { esc, enc, setTerms } from './lib/ui.js';

export const VERSION = '0.9.4';

/* 頁面：id → [名稱, 說明, 圖示, 模組]。說明同時是「功能介紹」頁與搜尋的內容。 */
export const PAGES = {
  home:     ['首頁', '目前版本與下一版倒數、進行中與即將開放的卡池、活動、最新公告', '', 'home'],
  news:     ['官方公告', '台版官網的每一則公告：依類別、年份、關鍵字篩選，連到官網原文；還沒整理進來的新公告會即時標出', '', 'news'],
  calendar: ['活動日曆', '甘特時間軸：版本內的主線、活動、卡池、福利與點唱機，今天的位置，未來版本的預測卡池檔期', '', 'calendar'],
  events:   ['活動列表', '每一版「版本活動一覽」拆出來的活動：時間、開啟條件、獎勵、包含的小活動', '', 'events'],
  banners:  ['卡池列表', '每一個徵集：主打六星與同池五星、自選範圍、限定與復刻、剩餘時間；可依類型與靈感篩選', '', 'banners'],
  forecast: ['版本預測', '照過去的更新節奏預測未來四個版本的開始日，逐期回測的命中率與誤差，以及預測的卡池檔期', '', 'forecast'],
  plan:     ['存雨滴規劃', '填目前的雨滴、獨一律、墊抽與收入，推算到每一個未來卡池能抽幾抽，勾想抽的池看夠不夠', '', 'plan'],
  pity:     ['保底計算', '依官方機率與保底規則算出抽到 UP 的機率曲線：墊了幾抽、是否大保底、要幾抽才有五成或九成', '', 'pity'],
  story:    ['主線關卡', '每一章的每一關：年份、介紹、活性消耗、出場敵人與等級、掉落；可以跨章搜尋關名、敵人與掉落', '', 'story'],
  enemies:  ['敵人檔案', '主線出現過的敵人：靈感、首領、遊戲內的說明文字，以及在哪幾關出現', '', 'enemies'],
  items:    ['道具圖鑑', '養成材料與貨幣的說明、用途、稀有度與取得關卡（主線困難與一般關卡、合成、鑑定），以及哪些角色會用到', '', 'items'],
  music:    ['留聲機', '遊戲裡留聲機收錄的唱片：依專輯瀏覽，每一首的介紹、角色評語、長度，並連到官方原聲聆聽', '', 'music'],
  terms:    ['術語詞典', '技能與心相說明裡的【狀態】與術語：每一個詞的效果，以及哪些角色的技能會用到它', '', 'terms'],
  materials: ['養成規劃', '勾選角色和目標洞悉、共鳴等級，算出總共要多少材料與利齒子兒，並列出每種材料的用途', '', 'materials'],
  gachasim: ['抽卡模擬', '照官方機率模型模擬單抽與十連，記錄出貨、墊抽與歪的次數；可用種子重現同一串結果', '', 'gachasim'],
  chars:    ['角色圖鑑', '每位角色的星級、靈感、台版登場版本、上過的卡池與衣著；可依最久沒上卡池排序', '', 'chars'],
  psychubes: ['心相圖鑑', '全部心相的星級、效果（一階到五階）、推薦角色、典藏插畫與文本；可依星級與效果搜尋', '', 'psychubes'],
  gallery:  ['美術館', '每位角色的全部衣著卡面、頭像與 Live2D 背景，依角色、靈感或衣著種類瀏覽', '', 'gallery'],
  outfits:  ['衣著圖鑑', '各版衣著上新的衣著、角色、系列與售價', '', 'outfits'],
  packs:    ['禮包圖鑑', '櫃員機禮包的售價、限購、內容與上架時間，可依價位與內容搜尋', '', 'packs'],
  versions: ['版本總覽', '台版從公測到現在的每一個版本：開始日、長度、新角色、新心相、維護補償與活動數', '', 'versions'],
  box:      ['我的手提箱', '登記持有的角色（等級、洞悉、共鳴、塑造、衣著）與心相（增幅）；預設值、未來視、分享網址與匯出圖片', '', 'box'],
  teams:    ['編隊室', '最多八支隊伍、三位上場加替補與心相；即時分析靈感克制、傷害類型、技能定位、估算數值，以及適合挑戰的主線首領', '', 'teams'],
  boxstat:  ['箱子診斷', '手提箱的完整分析：收集率、靈感與星級分布、養成深度、六星估算投入、材料缺口、心相契合、靈感應對與首領對策、還沒有的六星', '', 'boxstat'],
  codes:    ['兌換碼', '台服、日服、國際服目前可用的兌換碼：一鍵複製、標記已兌換、上次來之後新增的會標「新」，跨服通用的碼會註明', '', 'codes'],
  favs:     ['我的收藏', '星號收藏的角色與卡池，加上它們現在的狀態與下一次可能出現的時間', '', 'favs'],
  settings: ['設定', '顯示版本與深淺色、首頁區塊、側欄、資料備份與還原', '', 'settings'],
  whatsnew: ['功能介紹', '本站所有功能一覽：依分類瀏覽或搜尋，點了直接前往', '', 'whatsnew'],
  status:   ['系統狀態', '資料的更新時間、官網連線與即時公告服務是否正常', '', 'status'],
  // 子頁（不在側欄）
  share: ['分享的手提箱', '', '', 'share'],
  e: ['活動詳情', '', '', 'event'], c: ['角色詳情', '', '', 'char'], v: ['版本詳情', '', '', 'version'], p: ['心相詳情', '', '', 'psychube'], i: ['道具詳情', '', '', 'item'],
};
// 頁首的英文小標（1920 年代刊物式的欄目名），只是裝飾，螢幕閱讀器略過。
const KICK = { box: 'The Suitcase', teams: 'Ensemble', boxstat: 'Diagnosis', codes: 'Redemption', story: 'The Chronicle', enemies: 'Rogues Gallery', music: 'Phonograph', items: 'Inventory', terms: 'Glossary', psychubes: 'Psychubes', gallery: 'The Gallery', materials: 'Workshop', home: 'The Chronograph', news: 'Bulletin', calendar: 'Almanac', events: 'Programme', banners: 'Summoning', forecast: 'Forecast', plan: 'Ledger', pity: 'Pity Reckoner', gachasim: 'Simulation', chars: 'Dramatis Personae', outfits: 'Wardrobe', packs: 'Tariff', versions: 'Editions', favs: 'Keepsakes', settings: 'Preferences', whatsnew: 'Prospectus', updates: 'Addenda', status: 'Telegraph', about: 'Colophon', e: 'Programme', c: 'Dramatis Personae', v: 'Editions' };
const ROMAN = n => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((o, [v, r]) => { while (n >= v) { o += r; n -= v; } return o; }, '');
export const NAV = [
  ['主頁', ['home']],
  ['即時資訊', ['news', 'calendar', 'events', 'banners', 'codes']],
  ['司辰的手提箱', ['box', 'teams', 'boxstat']],
  ['預測與規劃', ['forecast', 'plan', 'pity', 'gachasim', 'materials']],
  ['圖鑑', ['chars', 'psychubes', 'story', 'enemies', 'gallery', 'music', 'items', 'terms', 'outfits', 'packs', 'versions']],
  ['我的', ['favs', 'settings']],
  ['關於本站', ['whatsnew', 'status']],
];
const PARENT = { share: 'box', e: 'events', c: 'chars', v: 'versions', p: 'psychubes', i: 'items' };
const BNAV = [['home', '首頁'], ['calendar', '日曆'], ['banners', '卡池'], ['plan', '規劃']];
const SKINS = [['classic', '原版'], ['literary', '文青版'], ['storm', '暴雨版']];

const $ = s => document.querySelector(s);
const view = $('#view');
let D = null, LIVE = null, G = null, GP = null;
/* 遊戲資料（技能、心相、材料、衣著）約 1 MB，只在需要的頁面才載入。 */
export function loadGame() {
  if (!GP) GP = fetch('data/game.json?v=' + VERSION).then(r => { if (!r.ok) throw new Error('game ' + r.status); return r.json(); }).then(j => {
    j.EQ = Object.fromEntries(j.equips.map(e => [e.id, e])); setTerms(j.terms); G = j;
    IDX.push(...Object.entries(j.terms).map(([t, d]) => ({ ty: '術語', t, s: d, h: '#/terms?q=' + enc(t), w: 1 })));
    IDX.push(...j.equips.map(e => ({ ty: '心相', t: e.name, s: (e.rare + 1) + ' 星・' + e.skill + '・' + e.eff.slice(0, 40), h: '#/p/' + e.id, w: 0 })));
    // 角色的英文名也找得到
    IDX.forEach(x => { if (x.ty === '角色' && j.heroes[x.t] && j.heroes[x.t].en && !x.en) { x.en = 1; x.s += '・' + j.heroes[x.t].en; } });
    return j;
  }).catch(e => { GP = null; throw e; });
  return GP;
}
/* 其他大檔（語音、道具）：頁面用 needs: ['voice'] 宣告。 */
const X = {}, XP = {};
export function loadX(n) {
  if (!XP[n]) XP[n] = fetch(`data/${n}.json?v=` + VERSION).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); }).then(j => (X[n] = j)).catch(e => { XP[n] = null; throw e; });
  return XP[n];
}
const mods = {};

/* ---------- 路由 ---------- */
export function parse(hash = location.hash) {
  // 先切開路徑與查詢字串再解碼：查詢字串交給 URLSearchParams，路徑解不開（網址被截斷）就照原樣用。
  const raw = hash.replace(/^#\/?/, ''), i = raw.indexOf('?');
  let path = i < 0 ? raw : raw.slice(0, i); const qs = i < 0 ? '' : raw.slice(i + 1);
  try { path = decodeURIComponent(path); } catch { /* 留著原樣 */ }
  const parts = path.split('/').filter(Boolean);
  return { page: parts[0] || 'home', arg: parts.slice(1).join('/'), q: new URLSearchParams(qs) };
}
export function go(page, arg, q) {
  const qs = q && q.toString();
  location.hash = '#/' + (page === 'home' ? '' : page) + (arg ? '/' + enc(arg) : '') + (qs ? '?' + qs : '');
}
function setQ(k, v) {
  const r = parse();
  if (v === '' || v == null) r.q.delete(k); else r.q.set(k, v);
  history.replaceState(null, '', '#/' + (r.page === 'home' ? '' : r.page) + (r.arg ? '/' + enc(r.arg) : '') + (r.q.toString() ? '?' + r.q : ''));
  render(true);
}

let renderSeq = 0, lastKey = '';
const cssq = v => String(v).replace(/["\\]/g, '\\$&');
function focusSel(el) {
  const d = el.dataset || {};
  if (d.q) return `[data-q="${cssq(d.q)}"]`;
  if (d.p) return `[data-p="${cssq(d.p)}"]`;
  if (d.k) return `[data-k="${cssq(d.k)}"][data-v="${cssq(d.v || '')}"]`;
  if (d.tab) return `[data-tab="${cssq(d.tab)}"]`;
  if (el.id) return '#' + CSS.escape(el.id);
  return '';
}
async function render(keepScroll) {
  const r = parse(), seq = ++renderSeq;
  const meta = PAGES[r.page];
  const key = r.page + '/' + r.arg;
  if (!meta) { view.innerHTML = notFound(); paintNav(r.page); return; }
  try {
    const m = mods[meta[3]] || (mods[meta[3]] = (await import(`./pages/${meta[3]}.js?v=${VERSION}`)).default);
    if (seq !== renderSeq) return;
    const needs = (typeof m.needs === 'function' ? m.needs(r) : m.needs || []).filter(n => !X[n]);
    if ((m.game && !G) || needs.length) {
      view.innerHTML = '<div class="loading" role="status"><i></i>正在載入遊戲資料……</div>';
      await Promise.all([m.game ? loadGame() : null, ...needs.map(loadX)]); if (seq !== renderSeq) return;
    }
    const ctx = { X, G, D, q: r.q, arg: r.arg, page: r.page, now: Date.now(), store, setQ, go, live: liveNews, PAGES, NAV, applySkin };
    // 重畫前記下焦點、游標與展開的折疊區，重畫後還原；鍵盤操作與打字才不會被打斷。
    const same = key === lastKey, ae = document.activeElement;
    const fsel = same && ae && view.contains(ae) ? focusSel(ae) : '';
    const caret = fsel && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    const opened = same ? [...view.querySelectorAll('details')].map(d => d.open) : [];
    const html = m.render(ctx);
    view.innerHTML = html || notFound();
    if (key !== lastKey && !keepScroll) window.scrollTo(0, 0);
    if (opened.length) view.querySelectorAll('details').forEach((d, i) => { if (opened[i]) d.open = true; });
    if (m.mount) m.mount(ctx, view);
    if (fsel) { const el = view.querySelector(fsel); if (el) { el.focus({ preventScroll: true }); if (caret && el.setSelectionRange) { try { el.setSelectionRange(caret[0], caret[1]); } catch { /* 這種欄位不能設游標 */ } } } }
    const ph = view.querySelector('.page-h h1');
    if (ph && KICK[r.page]) { const i = Object.keys(PAGES).indexOf(r.page) + 1; ph.insertAdjacentHTML('beforebegin', `<span class="kicker" aria-hidden="true">${i && i < 40 ? `<em>Nº ${ROMAN(i)}</em>` : ''}${KICK[r.page]}</span>`); }
    const h1 = view.querySelector('h1');
    document.title = (r.page === 'home' ? '' : (h1 ? h1.textContent.trim() + '｜' : '')) + '司辰資源中心｜重返未來：1999 台版';
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="empty"><b>這一頁載入失敗</b><p>${esc(err.message)}。重新整理通常就會好；一直失敗的話，請到<a href="#/status">系統狀態</a>看看。</p></div>`;
  }
  paintNav(r.page);
  if (key !== lastKey && !keepScroll) view.focus({ preventScroll: true });
  lastKey = key;
  document.body.classList.remove('nav-open');
}
const notFound = () => '<div class="empty"><b>這一頁不存在</b><p>可能是網址打錯了，或是資料已經更新。<a href="#/">回到首頁</a></p></div>';

/* ---------- 側欄 ---------- */
function paintNav(page) {
  const cur = PARENT[page] || page, closed = store.get('navClosed') || [];
  $('#nav').innerHTML = NAV.map(([label, ids]) => `<div class="nav-g${closed.includes(label) ? ' closed' : ''}"><button type="button" data-navg="${esc(label)}" aria-expanded="${!closed.includes(label)}">${esc(label)}</button>${ids.map(id => `<a href="#/${id === 'home' ? '' : id}"${id === cur ? ' aria-current="page"' : ''}>${ico(id)}${esc(PAGES[id][0])}${id === 'favs' && store.get('favs').length ? `<span class="nb">${store.get('favs').length}</span>` : ''}</a>`).join('')}</div>`).join('');
  $('#bnav').innerHTML = BNAV.map(([id, n]) => `<a href="#/${id === 'home' ? '' : id}"${id === cur ? ' aria-current="page"' : ''}>${ico(id)}${n}</a>`).join('') + `<button type="button" data-act="menu">${ico('menu')}更多</button>`;
  const grp = NAV.find(g => g[1].includes(cur));
  document.documentElement.dataset.hue = ({ '即時資訊': 'rain', '司辰的手提箱': 'wine', '預測與規劃': 'amethyst', '圖鑑': 'emerald', '我的': 'bronze', '關於本站': 'bronze' })[grp && grp[0]] || 'gold';
  $('#crumb').innerHTML = (grp && grp[0] !== '主頁' ? esc(grp[0]) + ' › ' : '') + `<b>${esc((PAGES[page] || PAGES.home)[0])}</b>`;
}

/* ---------- 時鐘：台北時間、目前版本、下一版倒數 ---------- */
function tick() {
  if (!D) return;
  const now = Date.now(), c = clock(now), { cur, next } = curVer(D, now);
  const ns = next ? D.verStart(next) : null;
  $('#clock').innerHTML = `<span>台北 <b>${c.md}（${c.wd}）${c.hm}</b></span><span class="cv">版本 <b>${esc(cur.id)}</b></span>${next ? `<span class="cd">${esc(next.id)} <b>${ns > now ? dur(ns - now) : '更新中'}</b></span>` : ''}`;
}

/* ---------- 官網即時公告（/api/news，失敗就只用整理好的資料） ---------- */
function liveNews() {
  if (!LIVE) LIVE = fetch('/api/news', { headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).then(j => j && Array.isArray(j.items) ? j.items : []).catch(() => []);
  return LIVE;
}

/* ---------- 搜尋 ---------- */
let IDX = [];
function buildIndex() {
  IDX = [
    ...Object.entries(PAGES).filter(([, p]) => p[1]).map(([id, p]) => ({ ty: '頁面', t: p[0], s: p[1], h: '#/' + (id === 'home' ? '' : id), w: -2 })),
    ...D.vers.map(v => ({ ty: '版本', t: v.id + ' ' + v.name, s: ymd(v.date) + ' 開始', h: '#/v/' + enc(v.id), w: -1 })),
    ...D.chars.map(c => ({ ty: '角色', t: c.n, s: (c.r ? c.r + ' 星' : '') + (c.a ? '・' + c.a : '') + '・' + c.first + ' 登場', h: '#/c/' + enc(c.n), w: -1 })),
    ...D.events.map(e => ({ ty: KIND[e.kind] || '活動', t: e.name + (e.sub ? '・' + e.sub : ''), s: e.ver + (e.chars ? '・' + e.chars.map(c => c.n).join('、') : '') + (e.rewards ? '・' + e.rewards.slice(0, 3).join('、') : ''), h: '#/e/' + enc(e.id), w: 0 })),
    ...D.outfits.map(o => ({ ty: '衣著', t: o.name, s: o.char + (o.series ? '・' + o.series : '') + '・' + o.ver, h: '#/outfits?q=' + enc(o.name), w: 0 })),
    ...D.packs.map(p => ({ ty: '禮包', t: p.name, s: p.ver + (p.usd ? '・US$' + p.usd : '') + '・' + (p.items || '').slice(0, 40), h: '#/packs?v=' + enc(p.ver) + '&q=' + enc(p.name), w: 0 })),
    ...D.posts.map(p => ({ ty: '公告', t: p.title, s: p.date, h: D.src(p.slug), ext: 1, w: 1 })),
  ];
}
export function searchIn(idx, s, limit = 50) {
  s = s.trim().toLowerCase(); if (!s) return [];
  const words = s.split(/\s+/);
  const hits = [];
  for (const x of idx) {
    const hay = (x.t + ' ' + x.s).toLowerCase();
    if (!words.every(w => hay.includes(w))) continue;
    const i = x.t.toLowerCase().indexOf(words[0]);
    hits.push({ x, sc: (i === 0 ? 0 : i > 0 ? 1 : 3) + x.w + x.t.length / 100 });
  }
  return hits.sort((a, b) => a.sc - b.sc).slice(0, limit).map(h => h.x);
}
const dlg = $('#search'), qi = $('#q'), qr = $('#qr');
let sel = 0;
function doSearch() {
  const s = qi.value.trim();
  if (!s) { qr.innerHTML = '<li class="muted small" style="padding:10px">輸入名字來找：角色（中英文）、卡池、活動、心相、道具、關卡、敵人、曲目、公告或頁面。可以用空白分開多個關鍵字。</li>'; return; }
  const words = s.split(/\s+/), mk = str => { let h = esc(str); words.forEach(w => { h = h.split(esc(w)).join(`<mark>${esc(w)}</mark>`); }); return h; };
  sel = 0;
  qr.innerHTML = searchIn(IDX, s).map((x, i) => `<li><a href="${esc(x.h)}"${x.ext ? ' target="_blank" rel="noopener"' : ''} class="${i === 0 ? 'on' : ''}"><span class="ty">${esc(x.ty)}</span><span>${mk(x.t)}<span class="sub">${mk(x.s)}</span></span></a></li>`).join('') || '<li class="muted small" style="padding:10px">找不到。</li>';
}
/* 道具、主線關卡、敵人、曲目：打開搜尋時才載入，載完補進索引。 */
let IDX2 = null;
function loadIndex2() {
  if (!IDX2) IDX2 = Promise.all([loadX('items'), loadX('story'), loadX('music')]).then(([I, S, M]) => {
    const items = Array.isArray(I) ? I : I.items || Object.values(I);
    IDX.push(...items.filter(x => x && x.n).map(x => ({ ty: '道具', t: x.n, s: (x.use || x.desc || '').slice(0, 44), h: '#/i/' + x.id, w: 1 })));
    S.chapters.forEach(c => c.s.forEach(st => IDX.push({ ty: '關卡', t: st.no + '「' + st.n + '」', s: c.n + (st.e && st.e.length ? '・' + st.e.map(e => e.n).join('、') : '') + (st.d ? '・' + st.d.slice(0, 24) : ''), h: '#/story?ch=' + c.id + '&s=' + st.id, w: 1 })));
    IDX.push(...S.enemies.map(e => ({ ty: e.boss ? '首領' : '敵人', t: e.n, s: (e.a ? e.a + '・' : '') + (e.en || '') + '・出現在 ' + e.at.length + ' 關', h: '#/enemies?q=' + enc(e.n), w: 1 })));
    IDX.push(...M.tracks.map(t => ({ ty: '曲目', t: t.n, s: [t.en, t.a, t.who].filter(Boolean).join('・'), h: '#/music?t=' + t.id, w: 1 })));
  }).catch(() => { IDX2 = null; });
  return IDX2;
}
function openSearch() { loadGame().then(() => { if (dlg.open && qi.value.trim()) doSearch(); }).catch(() => {}); loadIndex2().then(() => { if (dlg.open && qi.value.trim()) doSearch(); }); if (!dlg.open) { dlg.showModal(); qi.value = ''; doSearch(); qi.focus(); } }

/* ---------- 全站事件 ---------- */
function bind() {
  window.addEventListener('hashchange', () => render());
  // 官方圖床偶爾失效：壞圖直接收起來，不留破圖框
  document.addEventListener('error', ev => { const t = ev.target; if (t && t.tagName === 'IMG') { if (t.matches('.afi, .av, .cav')) { t.classList.add('img-err'); return; } const b = t.closest('.pic, .hero-art'); (b || t).classList.add('img-err'); const h = t.closest('.has-art, .has-th'); if (h) h.classList.remove('has-art', 'has-th'); } }, true);
  document.addEventListener('click', ev => {
    const t = ev.target;
    const act = t.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'menu') document.body.classList.toggle('nav-open');
      if (a === 'search') openSearch();
      if (a === 'skin') { const i = SKINS.findIndex(s => s[0] === (store.get('skin') || 'classic')); applySkin(SKINS[(i + 1) % SKINS.length][0]); render(true); }
      return;
    }
    if (document.body.classList.contains('nav-open') && !t.closest('#side')) { document.body.classList.remove('nav-open'); return; }
    const g = t.closest('[data-navg]');
    if (g) { const l = g.dataset.navg, c = store.get('navClosed') || []; store.set('navClosed', c.includes(l) ? c.filter(x => x !== l) : c.concat(l)); paintNav(parse().page); return; }
    const fav = t.closest('[data-fav]');
    if (fav) { const [ty, ...id] = fav.dataset.fav.split(':'); store.toggleFav(ty, id.join(':')); render(true); return; }
    const tb = t.closest('button[data-tab]');
    if (tb && view.contains(tb)) { setQ('tab', tb.dataset.tab === (tb.parentElement.dataset.def || 'all') ? '' : tb.dataset.tab); return; }
    const k = t.closest('button[data-k]');
    if (k && view.contains(k)) setQ(k.dataset.k, k.getAttribute('aria-pressed') === 'true' && !k.dataset.sticky ? '' : k.dataset.v);
  });
  let tmr;
  view.addEventListener('input', ev => {
    const el = ev.target.closest('[data-q]'); if (!el) return;
    clearTimeout(tmr);
    tmr = setTimeout(() => setQ(el.dataset.q, el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value.trim()), el.tagName === 'SELECT' || el.type === 'checkbox' ? 0 : 300);
  });
  qi.addEventListener('input', doSearch);
  qi.addEventListener('keydown', ev => {
    const as = [...qr.querySelectorAll('a')];
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!as.length) return; as[sel] && as[sel].classList.remove('on'); sel = (sel + (ev.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as[sel].classList.add('on'); as[sel].scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'Enter') { ev.preventDefault(); const a = as[sel]; if (a) { if (a.target) window.open(a.href, '_blank', 'noopener'); else location.hash = a.getAttribute('href'); dlg.close(); } }
  });
  qr.addEventListener('click', ev => { if (ev.target.closest('a')) dlg.close(); });
  dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
  document.addEventListener('keydown', ev => {
    if ((ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); openSearch(); }
    if (ev.key === 'Escape') document.body.classList.remove('nav-open');
  });
}
export function applySkin(skin, theme) {
  const r = document.documentElement;
  if (skin) { store.set('skin', skin); store.set('skinPicked', true); if (skin === 'classic') delete r.dataset.skin; else r.dataset.skin = skin; }
  if (theme) { store.set('theme', theme); if (theme === 'auto') delete r.dataset.theme; else r.dataset.theme = theme; }
  r.classList.toggle('noimg', store.get('imgs') === false);
  const s = SKINS.find(x => x[0] === (store.get('skin') || 'classic'));
  $('#skin-lbl').textContent = s ? s[1] : '原版';
}
export { SKINS };

/* ---------- 啟動 ---------- */
(async function boot() {
  bind(); applySkin();
  try { D = await load('data/', VERSION); }
  catch (err) { view.innerHTML = `<div class="empty"><b>資料載入失敗</b><p>${esc(err.message)}。請重新整理；一直失敗的話可能是網路或本站暫時有問題。</p></div>`; return; }
  buildIndex(); tick(); setInterval(tick, 30e3);
  $('#foot-meta').textContent = `資料整理於 ${D.meta.built}（台北時間），共 ${D.meta.posts} 則公告，最新一則 ${D.meta.newest}。網站版本 ${VERSION}。`;
  $('#side-foot').innerHTML = `資料 ${esc(D.meta.built)}<br>網站 v${VERSION}`;
  store.set('lastVisit', Date.now());
  await render();
  window.__center = { D, store, parse, searchIn: s => searchIn(IDX, s), VERSION };
})();

/* 卡片上的游標柔光：把游標位置寫成 --mx、--my，樣式在 lux.css。 */
if (matchMedia('(hover: hover)').matches) document.addEventListener('pointermove', e => {
  const c = e.target.closest && e.target.closest('.card, .bcard, .cc');
  if (!c) return; const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}, { passive: true });
