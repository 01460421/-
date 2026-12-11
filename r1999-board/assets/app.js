/* 司辰布告欄：把官網公告整理出來的資料（window.D）排成可以查的頁面。
   全部時間都以台北時間（UTC+8）計算，和台版伺服器一致。 */
(() => {
  'use strict';
  const D = window.D;
  const main = document.getElementById('main');
  const SITE = D.meta.site;
  const TZ = 8 * 3600e3, DAY = 864e5;
  const AFF = ['星', '木', '岩', '獸', '靈', '智'];
  const KIND = { banner: '卡池', story: '主線', main: '活動正篇', event: '限時活動', rerun: '重映・返場', cycle: '週期玩法', gift: '福利', login: '簽到', pass: '吼吼點唱機', system: '系統', outfit: '衣著', shop: '櫃員機' };
  const KORDER = ['story', 'main', 'event', 'rerun', 'banner', 'cycle', 'gift', 'login', 'pass', 'system', 'outfit', 'shop'];
  const CAT = { roundup: '版本活動一覽', maint: '維護公告', devnote: '製作組播報', issue: '異常說明', guide: '指南與規範', launch: '開服', event: '活動' };
  const WD = '日一二三四五六';

  /* ---------- 小工具 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const by = (k, dir = 1) => (a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0);
  const uniq = a => [...new Set(a)];
  const store = { get(k, d) { try { const v = localStorage.getItem('sc-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sc-' + k, JSON.stringify(v)); } catch (e) { /* 私密模式 */ } } };
  const now = () => Date.now();
  const tpe = ms => new Date(ms + TZ);
  const iso = ms => tpe(ms).toISOString().slice(0, 10);
  const VER = Object.fromEntries(D.vers.map(v => [v.id, v]));
  const VIDX = Object.fromEntries(D.vers.map((v, i) => [v.id, i]));
  const EVT = Object.fromEntries(D.events.map(e => [e.id, e]));
  const CHR = Object.fromEntries(D.chars.map(c => [c.n, c]));
  const src = slug => SITE + slug + '.html';

  /* 時間點 {d, t, after} → 毫秒。「版本更新後」用那一版維護結束的時間（不知道就當 10:00）。結束時間算到那一分鐘的最後一秒。 */
  function ms(p, ver, end) {
    if (!p) return null;
    let t = p.t;
    if (p.after) { const v = VER[ver]; t = v && v.maint && v.maint.ed === p.d ? v.maint.e : '10:00'; }
    if (!t) t = end ? '23:59' : '00:00';
    return Date.parse(p.d + 'T' + t + ':' + (end ? '59' : '00') + '+08:00');
  }
  function span(e) {
    const sp = e.spans || e.span && [e.span] || [];
    if (!sp.length) return null;
    let s = null, en = null, open = false, sp0 = sp[0];
    for (const x of sp) {
      const a = ms(x.s, e.ver), b = x.e ? ms(x.e, e.ver, true) : null;
      if (a != null && (s == null || a < s)) { s = a; sp0 = x; }
      if (b == null) open = true; else if (en == null || b > en) en = b;
    }
    return { s, e: open && !en ? null : en, raw: sp0, all: sp };
  }
  const status = (sp, t = now()) => !sp || sp.s == null ? 'na' : t < sp.s ? 'soon' : sp.e && t > sp.e ? 'done' : 'live';
  function fd(p, withYear) {
    if (!p) return '';
    const [y, m, d] = p.d.split('-').map(Number);
    const ds = (withYear ? y + '/' : '') + m + '/' + d;
    return p.after ? ds + ' 版本更新後' : p.t ? ds + ' ' + p.t : ds;
  }
  function fspan(x, withYear) {
    if (!x) return '';
    const yr = withYear || (x.s && x.e && x.s.d.slice(0, 4) !== x.e.d.slice(0, 4));
    return fd(x.s, yr) + (x.e ? ' – ' + fd(x.e, yr) : ' 起');
  }
  function dur(msLeft) {
    const d = Math.floor(msLeft / DAY), h = Math.floor(msLeft % DAY / 3600e3);
    return d >= 1 ? d + ' 天' + (d < 3 && h ? ' ' + h + ' 小時' : '') : h >= 1 ? h + ' 小時' : Math.max(1, Math.ceil(msLeft / 60e3)) + ' 分鐘';
  }
  function leftTag(sp, t = now()) {
    const st = status(sp, t);
    if (st === 'live') return sp.e ? `<span class="left">剩 ${dur(sp.e - t)}</span>` : '<span class="left ok">常駐開放</span>';
    if (st === 'soon') return `<span class="left ok">${dur(sp.s - t)}後開始</span>`;
    if (st === 'done') return '<span class="left mute">已結束</span>';
    return '';
  }
  const stTag = st => st === 'live' ? '<span class="tag live">進行中</span>' : st === 'soon' ? '<span class="tag soon">即將開始</span>' : '';
  const progress = (sp, t = now()) => sp && sp.e && t >= sp.s && t <= sp.e ? `<div class="bar" aria-hidden="true"><i style="width:${((t - sp.s) / (sp.e - sp.s) * 100).toFixed(1)}%"></i></div>` : '';
  const ymd = s => { const [y, m, d] = s.split('-').map(Number); return `${y}/${m}/${d}`; };
  const md = s => { const [, m, d] = s.split('-').map(Number); return `${m}/${d}`; };
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

  const affChip = (a, big) => { const x = a && a.length ? a : null; return `<span class="aff a-${x ? x[0] : 'x'}" title="${x ? '靈感：' + x.split('').join('＆') : '官方公告沒有標示靈感'}"${big ? ' style="width:34px;height:34px;font-size:16px"' : ''}>${x ? x[0] : '?'}</span>`; };
  const stars = r => r ? `<span class="stars" aria-label="${r} 星">${'★'.repeat(r)}</span>` : '';
  const chLink = (n, extra = '', r) => { const c = CHR[n]; return `<a class="ch${extra}" href="#/c/${enc(n)}">${affChip(c && c.a)}${r ? `<span class="r">${r}★</span>` : ''}${esc(n)}</a>`; };
  const verLink = v => VER[v] ? `<a href="#/v/${enc(v)}">${esc(v)}${VER[v].name && !/聯動|公測/.test(VER[v].name) ? '「' + esc(VER[v].name) + '」' : ''}</a>` : esc(v);
  const verShort = v => VER[v] ? (v === 'S01' ? 'S01 刺客教條' : v === 'S02' ? 'S02 原子之心' : v) : v;
  const kindTag = k => `<span class="tag k-${k}">${KIND[k] || k}</span>`;
  const evTitle = e => esc(e.name) + (e.sub ? `<span class="muted small">・${esc(e.sub)}</span>` : '');

  /* 目前版本：開始日 ≤ 今天的最後一版；下一版：開始日在今天之後的第一版 */
  function curVer(t = now()) {
    let cur = D.vers[0], next = null;
    for (const v of D.vers) { const s = ms({ d: v.date, after: true }, v.id); if (s <= t) cur = v; else if (!next) next = v; }
    return { cur, next };
  }

  /* 官網最新公告（經由 /api/news 轉一手；失敗就只用整理好的資料） */
  let LIVE = null;
  function live() {
    if (LIVE) return LIVE;
    LIVE = fetch('/api/news', { headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).then(j => j && Array.isArray(j.items) ? j.items : []).catch(() => []);
    return LIVE;
  }
  const KNOWN = new Set(D.posts.map(p => p.slug));

  /* ---------- 頁面 ---------- */
  const V = {};

  V.home = () => {
    const t = now(), { cur, next } = curVer(t);
    const cs = ms({ d: cur.date, after: true }, cur.id), ns = next ? ms({ d: next.date, after: true }, next.id) : null;
    const day = Math.floor((t - cs) / DAY) + 1, total = next ? Math.round((ns - cs) / DAY) : null;
    const withSp = D.events.map(e => ({ e, sp: span(e) })).filter(x => x.sp);
    const liveB = withSp.filter(x => x.e.kind === 'banner' && status(x.sp, t) === 'live').sort((a, b) => (a.sp.e || 9e15) - (b.sp.e || 9e15));
    const liveE = withSp.filter(x => !['banner', 'outfit', 'shop', 'system', 'story'].includes(x.e.kind) && status(x.sp, t) === 'live' && x.sp.e).sort((a, b) => a.sp.e - b.sp.e);
    const soon = withSp.filter(x => status(x.sp, t) === 'soon' && x.sp.s - t < 30 * DAY && !['shop'].includes(x.e.kind)).sort((a, b) => a.sp.s - b.sp.s);
    const soonB = soon.filter(x => x.e.kind === 'banner'), soonE = soon.filter(x => x.e.kind !== 'banner');
    const latest = D.posts.slice(0, 6);
    return `
<section class="hero pin">
  <div>
    <div class="k">現在的版本</div>
    <h1>${esc(cur.id)}「${esc(cur.name)}」</h1>
    <p>${ymd(cur.date)} 開始・今天是第 ${day} 天${total ? `，這一版共 ${total} 天` : ''}${cur.tag ? `・${esc(cur.tag)}` : ''}</p>
    ${total ? `<div class="bar"><i style="width:${Math.min(100, (t - cs) / (ns - cs) * 100).toFixed(1)}%"></i></div>` : ''}
    <p style="margin-top:10px"><a href="#/v/${enc(cur.id)}">這一版的活動、卡池與禮包 ›</a></p>
  </div>
  ${next ? `<div class="next">
    <div class="k">下一個版本</div>
    <h2 style="color:#fff">${esc(next.id)}「${esc(next.name)}」</h2>
    <p>${ymd(next.date)} 版本更新後${next.guess ? '（日期取自活動一覽，維護公告還沒貼出）' : ''}</p>
    <div class="big" style="margin-top:8px">${ns > t ? Math.floor((ns - t) / DAY) : 0}<small style="font-size:16px"> 天 ${ns > t ? Math.floor((ns - t) % DAY / 3600e3) : 0} 小時</small></div>
    <p style="margin-top:6px"><a href="#/v/${enc(next.id)}">先看 ${esc(next.id)} 的活動一覽 ›</a></p>
  </div>` : ''}
</section>
<div class="stat-row">
  <a class="stat" href="#/news"><b>${D.posts.length}</b><span>則官方公告</span></a>
  <a class="stat" href="#/versions"><b>${D.vers.length}</b><span>個版本</span></a>
  <a class="stat" href="#/events"><b>${D.events.length}</b><span>項活動與內容</span></a>
  <a class="stat" href="#/banners"><b>${D.events.filter(e => e.kind === 'banner').length}</b><span>個卡池</span></a>
  <a class="stat" href="#/chars"><b>${D.chars.length}</b><span>位角色</span></a>
  <a class="stat" href="#/packs"><b>${D.packs.length}</b><span>個禮包</span></a>
</div>
<section class="sec"><div class="sec-h"><h2>進行中的卡池</h2><a href="#/banners">全部卡池 ›</a></div>
  ${liveB.length ? `<div class="grid g2">${liveB.map(x => bannerCard(x.e, x.sp, t)).join('')}</div>` : '<div class="empty">現在沒有限時卡池。</div>'}
</section>
${soonB.length ? `<section class="sec"><div class="sec-h"><h2>即將開放的卡池</h2><small>三十天內</small></div><div class="grid g2">${soonB.map(x => bannerCard(x.e, x.sp, t)).join('')}</div></section>` : ''}
<section class="sec"><div class="sec-h"><h2>進行中的活動</h2><a href="#/events">時間軸 ›</a></div>
  ${liveE.length ? `<div class="list">${liveE.map(x => evRow(x.e, x.sp, t)).join('')}</div>` : '<div class="empty">現在沒有限時活動。</div>'}
</section>
${soonE.length ? `<section class="sec"><div class="sec-h"><h2>即將開始</h2><small>三十天內・${soonE.length} 項</small></div><div class="list">${soonE.slice(0, 14).map(x => evRow(x.e, x.sp, t)).join('')}</div>${soonE.length > 14 ? `<p class="small" style="margin-top:8px"><a href="#/events">還有 ${soonE.length - 14} 項，看時間軸 ›</a></p>` : ''}</section>` : ''}
<section class="sec"><div class="sec-h"><h2>最新官方公告</h2><a href="#/news">全部公告 ›</a></div>
  <div class="list" id="home-news">${latest.map(postRow).join('')}</div>
</section>`;
  };
  V.home.after = () => {
    live().then(items => {
      const fresh = items.filter(i => !KNOWN.has(i.slug));
      const box = document.getElementById('home-news');
      if (box && fresh.length) box.insertAdjacentHTML('afterbegin', fresh.slice(0, 5).map(livePostRow).join(''));
    });
  };

  function bannerCard(e, sp, t = now()) {
    sp = sp || span(e);
    const st = status(sp, t), cs = e.chars || [], top = Math.max(0, ...cs.map(c => c.r));
    return `<article class="card pin">
  <div class="meta">${stTag(st)}<span class="tag k-banner">${esc(e.btype || '卡池')}</span>${/限定/.test(e.btype) ? '<span class="tag ltd">限定</span>' : ''}<span>${verLink(e.ver)}</span></div>
  <h3 style="margin-top:6px"><a href="#/e/${enc(e.id)}">${esc(e.name)}</a></h3>
  <div class="when">${esc(fspan(sp && sp.raw))} ${sp ? leftTag(sp, t) : ''}</div>
  ${progress(sp, t)}
  ${cs.length ? `<div class="chs" style="margin-top:10px">${cs.map(c => chLink(c.n, c.r === top ? ' lead' : '', c.r)).join('')}</div>` : ''}
  ${e.choose ? `<details style="margin-top:8px"><summary class="small">自選範圍（${e.choose.length > 1 ? e.choose.length + ' 位' : '見說明'}）</summary><div class="chs" style="margin-top:6px">${e.choose.length > 1 ? e.choose.map(n => chLink(n)).join('') : `<span class="small muted">${esc(e.choose[0])}</span>`}</div></details>` : ''}
</article>`;
  }
  function evRow(e, sp, t = now()) {
    sp = sp || span(e);
    return `<a class="row" href="#/e/${enc(e.id)}"><span class="d">${esc(sp && sp.raw ? md(sp.raw.s.d) : '')}${sp && sp.raw && sp.raw.e ? ' – ' + md(sp.raw.e.d) : ''}</span><span class="t"><b>${evTitle(e)}</b><span class="ex">${esc(e.desc || (e.rewards || []).slice(0, 4).join('、'))}</span></span><span class="r">${kindTag(e.kind)}${sp ? leftTag(sp, t) : ''}</span></a>`;
  }
  function postRow(p) {
    const internal = p.ver && (p.cat === 'roundup' || p.cat === 'maint' || p.cat === 'devnote') ? ` <a class="small" href="#/v/${enc(p.ver)}">${esc(p.ver)} 版本頁</a>` : '';
    return `<div class="row"><span class="d">${esc(p.date)}</span><span class="t"><a href="${esc(src(p.slug))}" target="_blank" rel="noopener"><b>${esc(p.title)}</b></a>${internal}<span class="ex">${esc(p.ex)}</span></span><span class="r"><span class="tag">${CAT[p.cat] || p.kind}</span></span></div>`;
  }
  function livePostRow(p) {
    return `<div class="row"><span class="d">${esc(p.date)}</span><span class="t"><a href="${esc(src(p.slug))}" target="_blank" rel="noopener"><b>${esc(p.title)}</b></a><span class="ex">剛在官網貼出，本站還沒整理進資料庫</span></span><span class="r"><span class="tag new">新</span></span></div>`;
  }

  /* 公告 */
  V.news = (q) => {
    const c = q.get('c') || '', y = q.get('y') || '', s = (q.get('q') || '').trim();
    const years = uniq(D.posts.map(p => p.date.slice(0, 4))).sort().reverse();
    const cnt = k => D.posts.filter(p => p.cat === k).length;
    const L = D.posts.filter(p => (!c || p.cat === c) && (!y || p.date.startsWith(y)) && (!s || (p.title + p.ex).includes(s)));
    return `<div class="page-h"><div><h1>官方公告</h1><p>台版官網的每一則公告。標題連到官網原文；版本活動一覽與維護公告另外整理成版本頁。</p></div></div>
<div class="filters" role="group" aria-label="類別">
  ${chip('news', 'c', '', '全部', c, D.posts.length)}
  ${Object.keys(CAT).filter(cnt).map(k => chip('news', 'c', k, CAT[k], c, cnt(k))).join('')}
</div>
<div class="filters">
  <select class="field" data-q="y" aria-label="年份"><option value="">全部年份</option>${years.map(v => `<option${v === y ? ' selected' : ''}>${v}</option>`).join('')}</select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋標題" aria-label="搜尋公告標題">
  <span class="count">${L.length} 則</span>
</div>
<div class="list" id="news-list">${L.map(postRow).join('') || '<div class="empty">沒有符合的公告。</div>'}</div>`;
  };
  V.news.after = (q) => {
    if (q.get('c') || q.get('y') || q.get('q')) return;
    live().then(items => {
      const fresh = items.filter(i => !KNOWN.has(i.slug));
      const box = document.getElementById('news-list');
      if (box && fresh.length) box.insertAdjacentHTML('afterbegin', fresh.map(livePostRow).join(''));
    });
  };
  function chip(route, key, val, label, cur, n) {
    return `<button class="chip" type="button" data-route="${route}" data-k="${key}" data-v="${esc(val)}" aria-pressed="${cur === val}">${esc(label)}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
  }

  /* 活動：時間軸與列表 */
  V.events = (q) => {
    const t = now(), { cur, next } = curVer(t);
    const view = q.get('view') || 'gantt', k = q.get('k') || '', s = (q.get('q') || '').trim();
    const vsel = q.get('v') || (next ? cur.id + ',' + next.id : cur.id);
    const vs = vsel === 'all' ? D.vers.map(v => v.id) : vsel.split(',');
    const pool = D.events.filter(e => vs.includes(e.ver) && (!k || e.kind === k) && (!s || (e.name + (e.sub || '') + (e.rewards || []).join('') + (e.chars || []).map(c => c.n).join('')).includes(s)));
    const kinds = KORDER.filter(x => D.events.some(e => vs.includes(e.ver) && e.kind === x));
    const opts = [[next ? cur.id + ',' + next.id : cur.id, next ? `目前與下一版（${cur.id}＋${next.id}）` : `目前（${cur.id}）`], ...D.vers.slice().reverse().map(v => [v.id, `${v.id}「${v.name}」`]), ['all', '全部版本']];
    return `<div class="page-h"><div><h1>活動</h1><p>從每一版的「版本活動一覽」拆出來的活動、卡池、福利與系統。時間是台北時間，「版本更新後」以維護結束的時間計算。</p></div>
<div class="seg" role="group" aria-label="檢視方式"><button type="button" data-route="events" data-k="view" data-v="gantt" aria-pressed="${view === 'gantt'}">時間軸</button><button type="button" data-route="events" data-k="view" data-v="list" aria-pressed="${view === 'list'}">列表</button></div></div>
<div class="filters">
  <select class="field" data-q="v" aria-label="版本">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === vsel ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋活動、獎勵、角色" aria-label="搜尋活動">
  <span class="count">${pool.length} 項</span>
</div>
<div class="filters" role="group" aria-label="類型">${chip('events', 'k', '', '全部', k)}${kinds.map(x => chip('events', 'k', x, KIND[x], k, D.events.filter(e => vs.includes(e.ver) && e.kind === x).length)).join('')}</div>
${view === 'gantt' ? gantt(pool, t) : evList(pool, t)}`;
  };
  function evList(pool, t) {
    if (!pool.length) return '<div class="empty">沒有符合的活動。</div>';
    const rows = pool.map(e => ({ e, sp: span(e) })).sort((a, b) => (b.sp ? b.sp.s : 0) - (a.sp ? a.sp.s : 0));
    return `<div class="list">${rows.map(x => evRow(x.e, x.sp, t)).join('')}</div>`;
  }
  function gantt(pool, t) {
    const items = pool.map(e => ({ e, sp: span(e) })).filter(x => x.sp && x.sp.s != null && !['shop'].includes(x.e.kind));
    if (!items.length) return '<div class="empty">這個範圍沒有可以排上時間軸的活動。</div>';
    const s0 = Math.min(...items.map(x => x.sp.s)), e0 = Math.max(...items.map(x => x.sp.e || x.sp.s + 14 * DAY));
    const from = Date.parse(iso(s0) + 'T00:00:00+08:00'), to = Date.parse(iso(e0) + 'T00:00:00+08:00') + DAY;
    const days = Math.round((to - from) / DAY), px = days > 200 ? 9 : days > 100 ? 16 : 26, W = days * px;
    const x = m => ((m - from) / DAY * px);
    let head = '';
    for (let i = 0; i < days; i++) {
      const d = tpe(from + i * DAY), dd = d.getUTCDate(), m1 = dd === 1, step = px >= 26 ? 1 : px >= 16 ? 7 : 0;
      if (m1 || (step && (i % step === 0)) || i === 0) head += `<span class="g-tick${m1 || i === 0 ? ' m' : ''}" style="left:${i * px}px">${m1 || i === 0 ? (d.getUTCMonth() + 1) + '月' : ''}${px >= 16 || m1 || i === 0 ? (m1 || i === 0 ? ' ' : '') + dd : ''}</span>`;
    }
    const groups = KORDER.map(k => [k, items.filter(i => i.e.kind === k)]).filter(g => g[1].length);
    const body = groups.map(([k, L]) => {
      // 同一類的活動，時間不重疊就擠進同一列
      const rows = [];
      L.sort((a, b) => a.sp.s - b.sp.s).forEach(it => {
        const end = it.sp.e || to;
        let r = rows.find(r => r.end + DAY / 4 <= it.sp.s);
        if (!r) { r = { end: 0, list: [] }; rows.push(r); }
        r.list.push(it); r.end = end;
      });
      return `<div class="g-group"><span class="gl">${KIND[k]}（${L.length}）</span>${rows.map(r => `<div class="g-row">${r.list.map(it => {
        const a = Math.max(0, x(it.sp.s)), b = Math.min(W, x(it.sp.e || to)), st = status(it.sp, t);
        return `<a class="g-bar k-${k}${it.sp.e ? '' : ' open'}${st === 'done' ? ' done' : ''}" href="#/e/${enc(it.e.id)}" style="left:${a.toFixed(1)}px;width:${Math.max(px, b - a).toFixed(1)}px" title="${esc(it.e.name + (it.e.sub ? '・' + it.e.sub : '') + '｜' + fspan(it.sp.raw))}"><span>${esc(it.e.name)}</span></a>`;
      }).join('')}</div>`).join('')}</div>`;
    }).join('');
    const today = t >= from && t <= to ? `<div class="g-today" style="left:${x(t).toFixed(1)}px"></div>` : '';
    return `<div class="gantt-wrap" id="gw"><div class="gantt" style="width:${W}px"><div class="g-head">${head}</div><div class="g-body">${today}${body}</div></div></div>
<div class="legend"><span><i style="background:color-mix(in srgb,var(--brass) 28%,var(--paper));border-color:var(--brass)"></i>卡池</span><span><i style="background:color-mix(in srgb,var(--rain) 24%,var(--paper));border-color:var(--rain)"></i>主線與活動正篇</span><span><i style="background:color-mix(in srgb,var(--ok) 20%,var(--paper));border-color:var(--ok)"></i>限時活動</span><span><i style="background:color-mix(in srgb,var(--a-spirit) 18%,var(--paper));border-color:var(--a-spirit)"></i>福利・簽到・點唱機</span><span>右端虛線＝沒有結束時間（常駐）</span><span>紅線＝今天</span></div>`;
  }
  V.events.after = () => {
    const gw = document.getElementById('gw'), td = gw && gw.querySelector('.g-today');
    if (gw && td) gw.scrollLeft = Math.max(0, td.offsetLeft - gw.clientWidth / 3);
  };

  /* 單一活動 */
  V.e = (q, id) => {
    const e = EVT[id];
    if (!e) return notFound();
    const sp = span(e), st = status(sp), t = now();
    const cs = e.chars || [], top = Math.max(0, ...cs.map(c => c.r));
    const p = D.posts.find(x => x.slug === e.src);
    return `<div class="crumb"><a href="#/events">活動</a> › ${verLink(e.ver)}</div>
<div class="page-h"><div><h1>${esc(e.name)}</h1>${e.sub ? `<p>${esc(e.sub)}</p>` : ''}</div><div class="meta">${stTag(st)}${kindTag(e.kind)}${e.btype ? `<span class="tag">${esc(e.btype)}</span>` : ''}</div></div>
<div class="card">
<dl class="dl">
  <dt>版本</dt><dd>${verLink(e.ver)}</dd>
  ${(e.spans || []).map(x => `<dt>${esc(x.k)}</dt><dd>${esc(fspan(x, true))}</dd>`).join('') || '<dt>時間</dt><dd class="muted">公告沒有寫時間（通常是版本更新後常駐開放）</dd>'}
  ${sp ? `<dt>狀態</dt><dd>${leftTag(sp, t)}${progress(sp, t)}</dd>` : ''}
  ${e.cond ? `<dt>開啟條件</dt><dd>${esc(e.cond)}</dd>` : ''}
  ${cs.length ? `<dt>機率提升</dt><dd><div class="chs">${cs.map(c => chLink(c.n, c.r === top ? ' lead' : '', c.r)).join('')}</div></dd>` : ''}
  ${e.new4 ? `<dt>新增四星</dt><dd><div class="chs">${e.new4.map(n => chLink(n)).join('')}</div></dd>` : ''}
  ${e.choose ? `<dt>自選範圍</dt><dd>${e.choose.length > 1 ? `<div class="chs">${e.choose.map(n => chLink(n)).join('')}</div>` : esc(e.choose[0])}</dd>` : ''}
  ${e.pick ? `<dt>可邀請角色</dt><dd><div class="chs">${e.pick.map(n => chLink(n)).join('')}</div></dd>` : ''}
  ${e.boost ? `<dt>增幅角色</dt><dd><div class="chs">${e.boost.map(n => chLink(n)).join('')}</div></dd>` : ''}
  ${e.desc ? `<dt>說明摘錄</dt><dd>${esc(e.desc)}</dd>` : ''}
  ${e.rewards ? `<dt>獎勵</dt><dd><div class="rewards">${e.rewards.map(r => `<span class="tag">${esc(r)}</span>`).join('')}</div></dd>` : ''}
  ${e.subs ? `<dt>包含</dt><dd>${e.subs.map(s => `<div>${esc(s.name)}${s.span ? `<span class="muted small">　${esc(fspan(s.span))}</span>` : ''}</div>`).join('')}</dd>` : ''}
  <dt>出處</dt><dd><a class="src" href="${esc(src(e.src))}" target="_blank" rel="noopener">${esc(p ? p.title : '官網公告')}</a>${p ? `<span class="muted small">（${esc(p.date)}）</span>` : ''}</dd>
</dl></div>
${e.kind === 'shop' ? `<section class="sec"><div class="sec-h"><h2>這一版的櫃員機禮包</h2><a href="#/packs?v=${enc(e.ver)}">在禮包頁看 ›</a></div>${packTable(D.packs.filter(x => x.ver === e.ver && x.src === e.src))}</section>` : ''}
${e.kind === 'outfit' ? `<section class="sec"><div class="sec-h"><h2>衣著</h2></div>${outfitTable(D.outfits.filter(x => x.ver === e.ver && x.src === e.src))}</section>` : ''}
<p class="note" style="margin-top:16px">本站只摘錄公告的第一句說明與條列的事實；完整的規則、機率與注意事項以官網原公告與遊戲內說明為準。</p>`;
  };

  /* 卡池 */
  const BGROUP = { '限定': b => /限定/.test(b), '活動': b => /活動徵集|限時角色/.test(b), '自選・企盼': b => /限時徵集|限時活動/.test(b), '聯動': b => /聯動/.test(b), '其他': b => /輪換|新手|常駐/.test(b) };
  V.banners = (q) => {
    const g = q.get('g') || '', a = q.get('a') || '', s = (q.get('q') || '').trim(), t = now();
    const all = D.events.filter(e => e.kind === 'banner').map(e => ({ e, sp: span(e) }));
    const L = all.filter(({ e }) => (!g || BGROUP[g](e.btype || '')) && (!a || (e.chars || []).some(c => c.r === Math.max(...e.chars.map(x => x.r)) && c.a.includes(a))) && (!s || (e.name + (e.chars || []).map(c => c.n).join(' ') + (e.choose || []).join(' ')).includes(s)))
      .sort((x, y) => (y.sp ? y.sp.s : 0) - (x.sp ? x.sp.s : 0));
    const byVer = [];
    L.forEach(x => { const last = byVer[byVer.length - 1]; if (last && last.v === x.e.ver) last.L.push(x); else byVer.push({ v: x.e.ver, L: [x] }); });
    return `<div class="page-h"><div><h1>卡池</h1><p>每一版「版本活動一覽」列出的徵集：時間、主打的六星與同池的五星、自選範圍。點角色看他上過的所有卡池。</p></div></div>
<div class="filters" role="group" aria-label="卡池類型">${chip('banners', 'g', '', '全部', g, all.length)}${Object.keys(BGROUP).map(k => chip('banners', 'g', k, k, g, all.filter(x => BGROUP[k](x.e.btype || '')).length)).join('')}</div>
<div class="filters" role="group" aria-label="主打靈感">${chip('banners', 'a', '', '全部靈感', a)}${AFF.map(x => `<button class="chip" type="button" data-route="banners" data-k="a" data-v="${x}" aria-pressed="${a === x}">${affChip(x)} ${x}</button>`).join('')}
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋卡池或角色" aria-label="搜尋卡池或角色"><span class="count">${L.length} 個</span></div>
${byVer.map(gp => `<section class="sec"><div class="sec-h"><h2>${verLink(gp.v)}</h2><small>${ymd(VER[gp.v].date)}</small></div><div class="grid g2">${gp.L.map(x => bannerCard(x.e, x.sp, t)).join('')}</div></section>`).join('') || '<div class="empty">沒有符合的卡池。</div>'}`;
  };

  /* 角色 */
  function charStats(c) {
    const bs = c.banners.map(b => ({ ...b, e: EVT[b.id], sp: span(EVT[b.id]) })).filter(b => b.e).sort((a, b) => (a.sp ? a.sp.s : 0) - (b.sp ? b.sp.s : 0));
    const leads = bs.filter(b => b.lead);
    const last = leads.length ? leads[leads.length - 1] : bs[bs.length - 1];
    return { bs, leads, last };
  }
  V.chars = (q) => {
    const r = q.get('r') || '', a = q.get('a') || '', ty = q.get('t') || '', sort = q.get('s') || 'new', s = (q.get('q') || '').trim(), t = now();
    let L = D.chars.filter(c => (!r || String(c.r) === r) && (!a || (a === 'x' ? !c.a : (c.a || '').includes(a))) && (!ty || (ty === 'ltd' ? c.ltd : ty === 'pool' ? c.pool : !c.ltd && !c.pool)) && (!s || c.n.includes(s)));
    const st = new Map(L.map(c => [c.n, charStats(c)]));
    const lastMs = c => { const x = st.get(c.n).last; return x && x.sp ? x.sp.s : 0; };
    if (sort === 'new') L = L.slice().sort((x, y) => (VIDX[y.first] - VIDX[x.first]) || (y.r - x.r));
    if (sort === 'old') L = L.slice().sort((x, y) => (VIDX[x.first] - VIDX[y.first]) || (y.r - x.r));
    if (sort === 'last') L = L.slice().sort((x, y) => lastMs(x) - lastMs(y));
    if (sort === 'count') L = L.slice().sort((x, y) => st.get(y.n).leads.length - st.get(x.n).leads.length);
    const card = c => {
      const { leads, last } = st.get(c.n), ago = last && last.sp ? Math.floor((t - last.sp.s) / DAY) : null;
      return `<a class="card cc" href="#/c/${enc(c.n)}">${affChip(c.a, true)}<h3>${esc(c.n)}</h3><div>${stars(c.r)}</div>
<div class="meta">${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<span>${esc(verShort(c.first))} ${c.how === 'launch' ? '開服' : '登場'}</span>${c.r >= 5 ? `<span>${leads.length ? '主打 ' + leads.length + ' 次' : c.banners.length ? '同池 ' + c.banners.length + ' 次' : '沒上過限時卡池'}</span>` : ''}${ago != null ? `<span>${ago >= 0 ? '上次 ' + ago + ' 天前' : '即將登場'}</span>` : ''}</div></a>`;
    };
    return `<div class="page-h"><div><h1>角色</h1><p>從維護公告的「新增角色」與每個卡池整理出來。靈感取自公告的括號標示；公測就有的六星從常駐池的自選範圍推定。</p></div></div>
<div class="filters" role="group" aria-label="星級">${chip('chars', 'r', '', '全部星級', r, D.chars.length)}${[6, 5, 4, 3].map(x => chip('chars', 'r', String(x), x + ' 星', r, D.chars.filter(c => c.r === x).length)).join('')}</div>
<div class="filters" role="group" aria-label="靈感">${chip('chars', 'a', '', '全部靈感', a)}${AFF.map(x => `<button class="chip" type="button" data-route="chars" data-k="a" data-v="${x}" aria-pressed="${a === x}">${affChip(x)} ${x}</button>`).join('')}${D.chars.some(c => !c.a) ? chip('chars', 'a', 'x', '未標示', a) : ''}</div>
<div class="filters">
  ${chip('chars', 't', '', '全部', ty)}${chip('chars', 't', 'ltd', '限定', ty)}${chip('chars', 't', 'pool', '常駐池', ty)}
  <select class="field" data-q="s" aria-label="排序"><option value="new"${sort === 'new' ? ' selected' : ''}>新登場在前</option><option value="old"${sort === 'old' ? ' selected' : ''}>早登場在前</option><option value="last"${sort === 'last' ? ' selected' : ''}>最久沒上卡池在前</option><option value="count"${sort === 'count' ? ' selected' : ''}>主打次數多在前</option></select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋角色" aria-label="搜尋角色"><span class="count">${L.length} 位</span>
</div>
<div class="grid g3">${L.map(card).join('') || '<div class="empty">沒有符合的角色。</div>'}</div>`;
  };
  V.c = (q, name) => {
    const c = CHR[name];
    if (!c) return notFound();
    const { bs, leads } = charStats(c), t = now();
    const ofs = D.outfits.filter(o => o.char === c.n || o.char && o.char.replace(/\s/g, '') === c.n);
    const evs = D.events.filter(e => !['banner', 'outfit', 'shop'].includes(e.kind) && (e.name.startsWith(c.n + '·') || e.name.startsWith(c.n + '・') || (e.pick || []).includes(c.n) || (e.boost || []).includes(c.n)));
    const newIn = D.vers.find(v => v.new && v.new.chars.some(x => x[1] === c.n));
    return `<div class="crumb"><a href="#/chars">角色</a></div>
<div class="page-h"><div style="display:flex;gap:12px;align-items:center">${affChip(c.a, true)}<div><h1>${esc(c.n)}</h1><p>${stars(c.r)} ${c.a ? '靈感：' + c.a.split('').join('＆') : '官方公告沒有標示靈感'}</p></div></div><div class="meta">${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}</div></div>
<div class="card"><dl class="dl">
  <dt>台版登場</dt><dd>${verLink(c.first)}　${ymd(VER[c.first].date)}${c.how === 'launch' ? '<span class="muted small">（公測就有；由常駐池的自選範圍推定）</span>' : newIn ? '<span class="muted small">（維護公告的新增角色）</span>' : '<span class="muted small">（第一次出現在卡池）</span>'}</dd>
  <dt>限時卡池</dt><dd>${leads.length ? `主打 ${leads.length} 次` : ''}${bs.length - leads.length ? `${leads.length ? '，' : ''}同池 ${bs.length - leads.length} 次` : ''}${!bs.length ? '沒有出現在限時卡池的主打或同池名單' : ''}</dd>
</dl></div>
${bs.length ? `<section class="sec"><div class="sec-h"><h2>卡池紀錄</h2><small>實心圓點＝主打</small></div><ol class="tl">${bs.slice().reverse().map(b => `<li class="${b.lead ? 'lead' : ''}"><a href="#/e/${enc(b.e.id)}"><b>${esc(b.e.name)}</b></a> <span class="tag k-banner">${esc(b.e.btype)}</span> ${stTag(status(b.sp, t))}<div class="when">${verLink(b.e.ver)}・${esc(fspan(b.sp && b.sp.raw, true))}</div><div class="chs" style="margin-top:4px">${(b.e.chars || []).filter(x => x.n !== c.n).map(x => chLink(x.n, '', x.r)).join('')}</div></li>`).join('')}</ol></section>` : ''}
${ofs.length ? `<section class="sec"><div class="sec-h"><h2>衣著</h2></div>${outfitTable(ofs)}</section>` : ''}
${evs.length ? `<section class="sec"><div class="sec-h"><h2>相關活動</h2></div><div class="list">${evs.map(e => evRow(e, null, t)).join('')}</div></section>` : ''}`;
  };

  /* 衣著 */
  function outfitTable(L) {
    if (!L.length) return '<div class="empty">沒有衣著資料。</div>';
    return `<div class="tbl-wrap"><table><thead><tr><th>版本</th><th>衣著</th><th>角色</th><th>系列</th><th class="num">售價</th><th>上架時間</th></tr></thead><tbody>${L.map(o => `<tr><td class="nowrap">${verLink(o.ver)}${o.kind === '返場' ? ' <span class="tag">返場</span>' : ''}</td><td><b>${esc(o.name)}</b></td><td>${CHR[o.char] ? chLink(o.char) : esc(o.char)}</td><td>${esc(o.series || '')}</td><td class="num">${o.usd ? 'US$' + o.usd.toFixed(2) : '—'}</td><td class="small nowrap">${esc(o.span ? fspan(o.span, true) : '')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  V.outfits = (q) => {
    const s = (q.get('q') || '').trim();
    const L = D.outfits.filter(o => !s || (o.name + o.char + (o.series || '')).includes(s)).slice().reverse();
    return `<div class="page-h"><div><h1>衣著</h1><p>各版「衣著上新」與「衣著風尚」公告列出的衣著。售價是公告寫的美元價；有些公告只寫系列沒寫價格。</p></div></div>
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋衣著、角色或系列" aria-label="搜尋衣著"><span class="count">${L.length} 件</span></div>
${outfitTable(L)}`;
  };

  /* 禮包 */
  function packTable(L, t = now()) {
    if (!L.length) return '<div class="empty">沒有禮包資料。</div>';
    return `<div class="tbl-wrap"><table><thead><tr><th>版本</th><th>禮包</th><th class="num">售價</th><th>內容</th><th>上架時間</th></tr></thead><tbody>${L.map(p => {
      const sp = p.span ? span({ ver: p.ver, spans: [p.span] }) : null, st = status(sp, t);
      return `<tr class="${st === 'live' ? 'cur' : ''}"><td class="nowrap">${verLink(p.ver)}</td><td><b>${esc(p.name)}</b>${st === 'live' ? ' <span class="tag live">販售中</span>' : st === 'soon' ? ' <span class="tag soon">即將上架</span>' : ''}${p.limit ? `<div class="small muted">${esc(p.limit.replace(/^該禮包/, ''))}</div>` : ''}</td><td class="num">${p.usd ? 'US$' + p.usd.toFixed(2) : esc(p.price || '—')}</td><td class="items">${esc(p.items || '')}</td><td class="small nowrap">${esc(p.span ? fspan(p.span, true) : '')}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  V.packs = (q) => {
    const v = q.get('v') || '', pr = q.get('p') || '', s = (q.get('q') || '').trim();
    const P = { '': () => true, a: x => x <= 4.99, b: x => x > 4.99 && x < 20, c: x => x >= 20 };
    const vers = uniq(D.packs.map(p => p.ver));
    const L = D.packs.filter(p => (!v || p.ver === v) && P[pr](p.usd || 0) && (!s || (p.name + (p.items || '')).includes(s))).slice().reverse();
    return `<div class="page-h"><div><h1>櫃員機禮包</h1><p>各版「櫃員機新品上架」公告列出的禮包：售價、限購次數、內容與上架時間。早期版本的公告沒有逐項列出禮包。</p></div></div>
<div class="filters">
  <select class="field" data-q="v" aria-label="版本"><option value="">全部版本</option>${vers.slice().reverse().map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}「${esc(VER[x].name)}」</option>`).join('')}</select>
  ${chip('packs', 'p', '', '全部價位', pr)}${chip('packs', 'p', 'a', 'US$4.99 以下', pr)}${chip('packs', 'p', 'b', 'US$5–19.99', pr)}${chip('packs', 'p', 'c', 'US$20 以上', pr)}
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋禮包或內容（例如：獨一律）" aria-label="搜尋禮包"><span class="count">${L.length} 個</span>
</div>
${packTable(L)}`;
  };

  /* 版本 */
  V.versions = () => {
    const t = now(), { cur } = curVer(t);
    return `<div class="page-h"><div><h1>版本</h1><p>台版從公測到現在的每一個版本。開始日是更新維護的那一天；點版本看那一版整理好的全部內容。</p></div></div>
<div class="tbl-wrap"><table><thead><tr><th>版本</th><th>名稱</th><th>開始</th><th class="num">天數</th><th>新角色</th><th class="num">活動</th><th class="num">卡池</th></tr></thead><tbody>${D.vers.slice().reverse().map((v, i, arr) => {
      const nx = arr[i - 1], days = nx ? daysBetween(v.date, nx.date) : null;
      const nc = (v.new && v.new.chars) || [];
      const ev = D.events.filter(e => e.ver === v.id);
      return `<tr class="${v.id === cur.id ? 'cur' : ''}"><td class="nowrap"><a href="#/v/${enc(v.id)}"><b>${esc(v.id)}</b></a>${v.id === cur.id ? ' <span class="tag live">現在</span>' : ''}</td><td><a href="#/v/${enc(v.id)}">${esc(v.name)}</a>${v.tag ? `<div class="small muted">${esc(v.tag)}</div>` : ''}</td><td class="nowrap">${ymd(v.date)}${v.guess ? '<span class="muted small">＊</span>' : ''}</td><td class="num">${days != null ? days : '—'}</td><td><div class="chs">${nc.map(([r, n]) => chLink(n, '', r)).join('')}</div></td><td class="num">${ev.length}</td><td class="num">${ev.filter(e => e.kind === 'banner').length}</td></tr>`;
    }).join('')}</tbody></table></div>
<p class="small muted" style="margin-top:8px">＊ 維護公告還沒貼出，日期取自版本活動一覽的「版本更新後」。公測版本沒有維護公告，新角色欄空白。</p>`;
  };
  V.v = (q, id) => {
    const v = VER[id];
    if (!v) return notFound();
    const t = now(), i = VIDX[id], prev = D.vers[i - 1], nx = D.vers[i + 1];
    const ev = D.events.filter(e => e.ver === id);
    const nc = (v.new && v.new.chars) || [], psy = (v.new && v.new.psy) || [], dream = (v.new && v.new.dream) || [];
    const posts = Object.entries(v.posts || {}).map(([k, slug]) => D.posts.find(p => p.slug === slug)).filter(Boolean);
    const groups = KORDER.filter(k => !['banner', 'shop', 'outfit'].includes(k)).map(k => [k, ev.filter(e => e.kind === k)]).filter(g => g[1].length);
    return `<div class="crumb"><a href="#/versions">版本</a>${prev ? ` › <a href="#/v/${enc(prev.id)}">‹ ${esc(prev.id)}</a>` : ''}${nx ? ` ・ <a href="#/v/${enc(nx.id)}">${esc(nx.id)} ›</a>` : ''}</div>
<div class="page-h"><div><h1>${esc(v.id)}「${esc(v.name)}」</h1><p>${v.tag ? esc(v.tag) + '・' : ''}${ymd(v.date)} 開始${nx ? `・到 ${ymd(nx.date)}（${daysBetween(v.date, nx.date)} 天）` : ''}${v.guess ? '・日期取自活動一覽' : ''}</p></div>
<div class="meta"><a class="tag" href="#/events?v=${enc(id)}">時間軸</a></div></div>
<div class="card"><dl class="dl">
  ${v.maint ? `<dt>更新維護</dt><dd>${ymd(v.date)} ${esc(v.maint.s)} – ${v.maint.ed !== v.date ? ymd(v.maint.ed) + ' ' : ''}${esc(v.maint.e)}</dd>` : ''}
  ${nc.length ? `<dt>新角色</dt><dd><div class="chs">${nc.map(([r, n]) => chLink(n, r >= 6 ? ' lead' : '', r)).join('')}</div></dd>` : ''}
  ${psy.length ? `<dt>新心相</dt><dd>${psy.map(([r, n]) => `<span class="tag">${r}★ ${esc(n)}</span>`).join(' ')}</dd>` : ''}
  ${v.comp && v.comp.length ? `<dt>維護補償</dt><dd>${v.comp.map(c => `<div><span class="muted small">${esc(c.k)}</span>　${esc(c.v)}</div>`).join('')}</dd>` : ''}
  ${dream.length ? `<dt>深眠域</dt><dd>${dream.map(d => `<div>${md(d.d)} 起　敵人靈感 ${d.aff.map(a => affChip(a)).join(' ')}</div>`).join('')}</dd>` : ''}
  <dt>官方公告</dt><dd>${posts.map(p => `<div><a class="src" href="${esc(src(p.slug))}" target="_blank" rel="noopener">${esc(p.title)}</a> <span class="muted small">${esc(p.date)}</span></div>`).join('')}</dd>
</dl></div>
${ev.some(e => e.kind === 'banner') ? `<section class="sec"><div class="sec-h"><h2>卡池</h2></div><div class="grid g2">${ev.filter(e => e.kind === 'banner').map(e => bannerCard(e, null, t)).join('')}</div></section>` : ''}
${groups.map(([k, L]) => `<section class="sec"><div class="sec-h"><h2>${KIND[k]}</h2><small>${L.length} 項</small></div><div class="list">${L.map(e => evRow(e, null, t)).join('')}</div></section>`).join('')}
${D.outfits.some(o => o.ver === id) ? `<section class="sec"><div class="sec-h"><h2>衣著</h2></div>${outfitTable(D.outfits.filter(o => o.ver === id))}</section>` : ''}
${D.packs.some(p => p.ver === id) ? `<section class="sec"><div class="sec-h"><h2>櫃員機禮包</h2><small>${D.packs.filter(p => p.ver === id).length} 個</small></div>${packTable(D.packs.filter(p => p.ver === id), t)}</section>` : ''}`;
  };

  V.about = () => `<div class="page-h"><div><h1>關於司辰布告欄</h1><p>一個把官方公告整理成資料庫的非官方同好站。</p></div></div>
<div class="grid g2">
<div class="card"><h2>資料從哪裡來</h2><p style="margin-top:8px">全部來自《重返未來：1999》台版官網（re1999.movergames.com）的公開公告，共 ${D.posts.length} 則，最新一則是 ${esc(D.meta.newest)}。整理程式把「版本活動一覽」拆成一項一項的活動、卡池、衣著與禮包，從「更新維護公告」取出維護時間、新角色、新心相與補償。</p><p style="margin-top:8px">首頁與公告頁會再向官網查一次最新的公告清單：本站還沒整理進來的新公告會標上「新」。</p></div>
<div class="card"><h2>時間怎麼算</h2><p style="margin-top:8px">一律用台北時間（UTC+8）。公告只寫月日，年份依該版本的開始日推算。「版本更新後」以那一版維護公告的結束時間計算；還沒有維護公告的版本暫以 10:00 估算。結束時間是公告寫的那一分鐘（例如 4:59）。</p></div>
<div class="card"><h2>摘錄的範圍</h2><p style="margin-top:8px">本站只保留事實性的條目：名稱、時間、開啟條件、獎勵清單、角色與靈感、價格，以及每段說明的第一句。完整的規則、機率與注意事項請看每一筆附的官網原公告與遊戲內說明。</p></div>
<div class="card"><h2>已知的限制</h2><ul style="margin:8px 0 0;padding-left:18px"><li>角色只收錄公告提到的人：維護公告的「新增角色」、卡池的主打與同池、自選範圍。公測就有的六星是從常駐池的自選範圍推定的。</li><li>${D.chars.filter(c => !c.a).map(c => esc(c.n)).join('、') || '—'} 的靈感，公告裡找不到標示，標成「?」。</li><li>早期版本的公告沒有逐項列出禮包與衣著價格。</li><li>拆解是程式做的，少數公告寫法特殊的段落可能分類不準；有疑問請以原公告為準。</li></ul></div>
<div class="card"><h2>權利聲明</h2><p style="margin-top:8px">《重返未來：1999》的名稱、角色與遊戲內容的權利屬於深藍互動（Bluepoch），台版由魔塊遊戲（Mover Games）代理營運。本站與官方無關，不提供任何遊戲檔案或圖像，也不收集訪客的資料。</p></div>
<div class="card"><h2>這一份資料</h2><p style="margin-top:8px">整理時間：${esc(D.meta.built)}（台北時間）<br>版本 ${D.vers.length} 個・活動 ${D.events.length} 項・卡池 ${D.events.filter(e => e.kind === 'banner').length} 個・角色 ${D.chars.length} 位・衣著 ${D.outfits.length} 件・禮包 ${D.packs.length} 個</p></div>
</div>`;

  const notFound = () => `<div class="empty"><h2>這一頁不存在</h2><p style="margin-top:8px">可能是網址打錯了，或是資料已經更新。<a href="#/">回到首頁</a></p></div>`;

  /* ---------- 路由 ---------- */
  function parse() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'home', arg: parts.slice(1).join('/'), q: new URLSearchParams(qs || '') };
  }
  const NAVOF = { e: 'events', c: 'chars', v: 'versions' };
  function render() {
    const { name, arg, q } = parse();
    const fn = V[name];
    main.innerHTML = fn ? fn(q, arg) : notFound();
    document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', false));
    const nv = document.querySelector(`.nav a[data-nav="${NAVOF[name] || name}"]`);
    if (nv) nv.setAttribute('aria-current', 'page');
    const h1 = main.querySelector('h1');
    document.title = (name === 'home' ? '' : (h1 ? h1.textContent.trim() + '｜' : '')) + '司辰布告欄｜重返未來：1999 台版資料庫';
    if (fn && fn.after) fn.after(q, arg);
  }
  function setQ(k, v) {
    const { name, arg, q } = parse();
    if (v) q.set(k, v); else q.delete(k);
    const qs = q.toString();
    location.hash = '#/' + (name === 'home' ? '' : name) + (arg ? '/' + arg : '') + (qs ? '?' + qs : '');
  }
  let lastRoute = '';
  window.addEventListener('hashchange', () => {
    const r = parse(), key = r.name + '/' + r.arg;
    const focus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.q;
    render();
    if (key !== lastRoute) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    else if (focus) { const el = main.querySelector(`[data-q="${focus}"]`); if (el) { el.focus(); if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length); } }
    lastRoute = key;
  });
  main.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-k]');
    if (b) setQ(b.dataset.k, b.getAttribute('aria-pressed') === 'true' && b.dataset.k !== 'view' ? '' : b.dataset.v);
  });
  let tmr;
  main.addEventListener('input', ev => {
    const el = ev.target.closest('[data-q]');
    if (!el) return;
    clearTimeout(tmr);
    tmr = setTimeout(() => setQ(el.dataset.q, el.value.trim()), el.tagName === 'SELECT' ? 0 : 280);
  });

  /* ---------- 時鐘列 ---------- */
  function clock() {
    const t = now(), d = tpe(t), { cur, next } = curVer(t);
    const hh = String(d.getUTCHours()).padStart(2, '0'), mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ns = next ? ms({ d: next.date, after: true }, next.id) : null;
    document.getElementById('clock').innerHTML = `<span>台北時間 <b>${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[d.getUTCDay()]}）${hh}:${mm}</b></span><span>目前版本 <b>${esc(cur.id)}</b></span>${next ? `<span>${esc(next.id)}「${esc(next.name)}」 <b>${ns - t > 0 ? '還有 ' + dur(ns - t) : '更新中'}</b></span>` : ''}`;
  }

  /* ---------- 搜尋 ---------- */
  const IDX = [
    ...D.vers.map(v => ({ ty: '版本', t: v.id + ' ' + v.name, s: ymd(v.date) + ' 開始', h: '#/v/' + enc(v.id) })),
    ...D.chars.map(c => ({ ty: '角色', t: c.n, s: (c.r ? c.r + ' 星' : '') + (c.a ? '・' + c.a : '') + '・' + c.first + ' 登場', h: '#/c/' + enc(c.n) })),
    ...D.events.map(e => ({ ty: KIND[e.kind] || '活動', t: e.name + (e.sub ? '・' + e.sub : ''), s: e.ver + (e.chars ? '・' + e.chars.map(c => c.n).join('、') : '') + (e.rewards ? '・' + e.rewards.slice(0, 3).join('、') : ''), h: '#/e/' + enc(e.id) })),
    ...D.outfits.map(o => ({ ty: '衣著', t: o.name, s: o.char + (o.series ? '・' + o.series : '') + '・' + o.ver, h: '#/c/' + enc(o.char) })),
    ...D.packs.map(p => ({ ty: '禮包', t: p.name, s: p.ver + (p.usd ? '・US$' + p.usd : '') + '・' + (p.items || '').slice(0, 40), h: '#/packs?v=' + enc(p.ver) + '&q=' + enc(p.name) })),
    ...D.posts.map(p => ({ ty: '公告', t: p.title, s: p.date, h: src(p.slug), ext: 1 })),
  ];
  const dlg = document.getElementById('search'), qi = document.getElementById('q'), qr = document.getElementById('qr');
  let sel = 0;
  function search() {
    const s = qi.value.trim();
    if (!s) { qr.innerHTML = '<li class="muted small" style="padding:10px">輸入角色、活動、卡池、禮包或公告的名字。</li>'; return; }
    const hits = [];
    for (const x of IDX) {
      const i = x.t.indexOf(s), j = i < 0 ? x.s.indexOf(s) : -1;
      if (i < 0 && j < 0) continue;
      hits.push({ x, sc: (i === 0 ? 0 : i > 0 ? 1 : 3) + (x.ty === '角色' || x.ty === '版本' ? -1 : 0) + x.t.length / 100 });
    }
    hits.sort((a, b) => a.sc - b.sc);
    const mk = str => esc(str).split(esc(s)).join(`<mark>${esc(s)}</mark>`);
    sel = 0;
    qr.innerHTML = hits.slice(0, 50).map(({ x }, i) => `<li><a href="${esc(x.h)}"${x.ext ? ' target="_blank" rel="noopener"' : ''} class="${i === 0 ? 'on' : ''}"><span class="ty">${esc(x.ty)}</span><span>${mk(x.t)}<span class="sub">${mk(x.s)}</span></span></a></li>`).join('') || '<li class="muted small" style="padding:10px">找不到。</li>';
  }
  function openSearch() { if (!dlg.open) { dlg.showModal(); qi.value = ''; search(); qi.focus(); } }
  qi.addEventListener('input', search);
  qi.addEventListener('keydown', ev => {
    const as = [...qr.querySelectorAll('a')];
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!as.length) return; as[sel] && as[sel].classList.remove('on'); sel = (sel + (ev.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as[sel].classList.add('on'); as[sel].scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'Enter') { ev.preventDefault(); const a = as[sel]; if (a) { if (a.target) window.open(a.href, '_blank', 'noopener'); else location.hash = a.getAttribute('href'); dlg.close(); } }
  });
  qr.addEventListener('click', ev => { if (ev.target.closest('a')) dlg.close(); });
  dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
  document.addEventListener('keydown', ev => {
    if ((ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); openSearch(); }
  });
  document.querySelector('[data-act="search"]').addEventListener('click', openSearch);
  document.querySelector('[data-act="theme"]').addEventListener('click', () => {
    const root = document.documentElement, dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', root.dataset.theme);
    try { localStorage.setItem('sc-theme', root.dataset.theme); } catch (e) { /* 私密模式 */ }
  });

  document.getElementById('foot-meta').textContent = `資料整理於 ${D.meta.built}（台北時間），共 ${D.posts.length} 則公告，最新一則 ${D.meta.newest}。`;
  clock(); setInterval(clock, 30e3);
  lastRoute = parse().name + '/' + parse().arg;
  render();
  window.__SC = { D, span, status, curVer, ms };
})();
