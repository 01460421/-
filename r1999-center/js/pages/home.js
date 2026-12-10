import { ico } from '../lib/icons.js';
import { curVer } from '../lib/data.js';
import { status, DAY, ymd } from '../lib/time.js';
import { esc, enc, bannerCard, evRow, postRow, sec, empty, artUrl } from '../lib/ui.js';

const p2 = n => String(n).padStart(2, '0');
const cdHtml = ms => { ms = Math.max(0, ms); const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600e3), m = Math.floor(ms % 3600e3 / 60e3), s = Math.floor(ms % 60e3 / 1e3); return [[d, '天'], [p2(h), '時'], [p2(m), '分'], [p2(s), '秒']].map(([v, u]) => `<span><b>${v}</b><small>${u}</small></span>`).join('<i></i>'); };

export default {
  render({ D, now, store }) {
    const { cur, next } = curVer(D, now);
    const cs = D.verStart(cur), ns = next ? D.verStart(next) : null;
    const day = Math.floor((now - cs) / DAY) + 1, total = next ? Math.round((ns - cs) / DAY) : null;
    const all = D.events.map(e => ({ e, sp: D.span(e) })).filter(x => x.sp);
    const liveB = all.filter(x => x.e.kind === 'banner' && status(x.sp, now) === 'live').sort((a, b) => (a.sp.e || 9e15) - (b.sp.e || 9e15));
    const soonB = all.filter(x => x.e.kind === 'banner' && status(x.sp, now) === 'soon' && x.sp.s - now < 45 * DAY).sort((a, b) => a.sp.s - b.sp.s);
    const ending = all.filter(x => !['banner', 'outfit', 'shop', 'system', 'story'].includes(x.e.kind) && status(x.sp, now) === 'live' && x.sp.e).sort((a, b) => a.sp.e - b.sp.e);
    const soonE = all.filter(x => x.e.kind !== 'banner' && x.e.kind !== 'shop' && status(x.sp, now) === 'soon' && x.sp.s - now < 30 * DAY).sort((a, b) => a.sp.s - b.sp.s);
    const favC = store.favs('c').map(n => D.CHR[n]).filter(Boolean);
    const left = ns ? ns - now : 0;
    const art = (liveB.find(x => x.e.img) || all.filter(x => x.e.img && x.e.ver === cur.id).sort((a, b) => a.sp.s - b.sp.s)[0] || {}).e;
    const leadB = liveB.find(x => (x.e.chars || []).some(c => artUrl(c.n, 'i2'))) || soonB.find(x => (x.e.chars || []).some(c => artUrl(c.n, 'i2')));
    const lead = leadB ? leadB.e.chars.filter(c => artUrl(c.n, 'i2')).sort((a, b) => b.r - a.r)[0].n : '';
    const tick = [...liveB, ...ending].slice(0, 14);
    return `
<section class="cover${art ? ' has-art' : ''}">
  ${art ? `<div class="cv-bg" aria-hidden="true"><img src="${esc(art.img)}" alt="" decoding="async" referrerpolicy="no-referrer"></div>` : ''}
  <div class="cv-sun" aria-hidden="true"></div>
  <div class="cv-rain" aria-hidden="true"></div>
  ${lead && artUrl(lead, 'i2') ? `<a class="cv-fig" href="#/c/${enc(lead)}" aria-label="${esc(lead)}"><img src="${artUrl(lead, 'i2')}" alt="${esc(lead)}的立繪" decoding="async" fetchpriority="high"><span class="cv-plate"><em>Now Summoning</em><b>${esc(lead)}</b></span></a>` : ''}
  <div class="cv-main">
    <div class="cv-k"><span>Reverse : 1999</span><i></i><span>台版・現在的版本</span></div>
    <div class="cv-no" aria-hidden="true">${esc(cur.id)}</div>
    <h1><span class="sr">${esc(cur.id)}</span>${esc(cur.name)}</h1>
    <div class="cv-fl" aria-hidden="true"></div>
    <p class="cv-p">${ymd(cur.date)} 開始，今天是第 <b>${day}</b> 天${total ? `，這一版共 <b>${total}</b> 天` : ''}。</p>
    ${total ? `<div class="bar"><i style="width:${Math.min(100, (now - cs) / (ns - cs) * 100).toFixed(1)}%"></i></div>` : ''}
    <div class="cv-act"><a class="btn" href="#/v/${enc(cur.id)}">這一版的全部內容</a><a class="btn ghost" href="#/calendar">活動日曆</a></div>
  </div>
  <aside class="cv-next">
    <div class="cv-k"><span>Next</span><i></i><span>下一個版本</span></div>
    ${next ? `<h2><em>${esc(next.id)}</em>${esc(next.name)}</h2>
    <p>${ymd(next.date)} 版本更新後${next.guess ? '。維護公告還沒貼出，時間暫估 10:00' : ''}</p>
    <div class="cv-cd" id="cv-cd" data-t="${ns}" role="timer" aria-label="距離下一個版本">${cdHtml(left)}</div>
    <p class="cv-ln"><a href="#/v/${enc(next.id)}">${esc(next.id)} 的活動一覽 ›</a><a href="#/forecast">之後的版本預測 ›</a></p>` : `<p>官方還沒公布。</p><p class="cv-ln"><a href="#/forecast">看版本預測 ›</a></p>`}
  </aside>
  ${tick.length ? `<div class="cv-strip" aria-label="正在進行"><div class="cv-run">${[0, 1].map(k => `<span${k ? ' aria-hidden="true"' : ''}>${tick.map(x => `<a href="#/e/${enc(x.e.id)}"${k ? ' tabindex="-1"' : ''}><i></i>${esc(x.e.name)}<small>${x.sp.e ? '剩 ' + Math.max(0, Math.ceil((x.sp.e - now) / DAY)) + ' 天' : '常駐'}</small></a>`).join('')}</span>`).join('')}</div></div>` : ''}
</section>
<div class="grid g4 medals">
  <a class="stat" href="#/news"><b>${D.posts.length}</b><span>則官方公告</span></a>
  <a class="stat" href="#/banners"><b>${D.banners.length}</b><span>個卡池</span></a>
  <a class="stat" href="#/chars"><b>${D.chars.length}</b><span>位角色</span></a>
  <a class="stat" href="#/events"><b>${D.events.length}</b><span>項活動與內容</span></a>
</div>
${sec('進行中的卡池', liveB.length ? `<div class="grid g2">${liveB.map(x => bannerCard(D, x.e, now, store)).join('')}</div>` : empty('現在沒有限時卡池'), '<a href="#/banners">全部卡池 ›</a>')}
${soonB.length ? sec('即將開放的卡池', `<div class="grid g2">${soonB.map(x => bannerCard(D, x.e, now, store)).join('')}</div>`, '<a href="#/plan">存雨滴規劃 ›</a>') : ''}
${sec('快結束的活動', ending.length ? `<div class="list">${ending.slice(0, 10).map(x => evRow(D, x.e, now, x.sp)).join('')}</div>` : empty('現在沒有限時活動'), '<a href="#/calendar">日曆 ›</a>')}
${soonE.length ? sec('即將開始', `<div class="list">${soonE.slice(0, 10).map(x => evRow(D, x.e, now, x.sp)).join('')}</div>${soonE.length > 10 ? `<p class="small"><a href="#/events?st=soon">還有 ${soonE.length - 10} 項 ›</a></p>` : ''}`, '三十天內') : ''}
${favC.length ? sec('我收藏的角色', `<div class="list">${favC.map(c => favRow(D, c, now)).join('')}</div>`, '<a href="#/favs">我的收藏 ›</a>') : ''}
${sec('最新官方公告', `<div class="list" id="home-news">${D.posts.slice(0, 6).map(p => postRow(D, p)).join('')}</div>`, '<a href="#/news">全部公告 ›</a>')}
${sec('工具', `<div class="grid g4">
  <a class="stat" href="#/plan"><b>${ico('plan')}</b><span>存雨滴規劃：每一池能抽幾抽</span></a>
  <a class="stat" href="#/pity"><b>${ico('pity')}</b><span>保底計算：要幾抽才抽得到</span></a>
  <a class="stat" href="#/gachasim"><b>${ico('gachasim')}</b><span>抽卡模擬</span></a>
  <a class="stat" href="#/forecast"><b>${ico('forecast')}</b><span>版本預測與回測</span></a></div>`)}`;
  },
  mount({ D, live }) {
    const cd = document.getElementById('cv-cd');
    if (cd) { const t = +cd.dataset.t, iv = setInterval(() => { if (!cd.isConnected) return clearInterval(iv); cd.innerHTML = cdHtml(t - Date.now()); }, 1000); }
    live().then(items => {
      const box = document.getElementById('home-news');
      const fresh = items.filter(i => !D.POST[i.slug]);
      if (box && fresh.length) box.insertAdjacentHTML('afterbegin', fresh.slice(0, 5).map(p => postRow(D, { ...p, isNew: 1, ex: '剛在官網貼出，本站還沒整理進資料' })).join(''));
    });
  },
};
export function favRow(D, c, now) {
  const bs = (c.banners || []).map(b => D.EVT[b.id]).filter(Boolean).map(e => ({ e, sp: D.span(e) })).filter(x => x.sp);
  const liveB = bs.find(x => status(x.sp, now) === 'live'), soon = bs.find(x => status(x.sp, now) === 'soon');
  const last = bs.filter(x => x.sp.s <= now).sort((a, b) => b.sp.s - a.sp.s)[0];
  const st = liveB ? `<span class="tag live">卡池進行中</span>` : soon ? `<span class="tag soon">即將有卡池</span>` : last ? `<span class="small muted">上次卡池 ${Math.floor((now - last.sp.s) / DAY)} 天前</span>` : '<span class="small muted">沒上過限時卡池</span>';
  return `<a class="row" href="#/c/${enc(c.n)}"><span class="d">${c.r ? c.r + '★' : ''} ${esc(c.a || '')}</span><span class="t"><b>${esc(c.n)}</b><span class="ex">${esc(c.first)} 登場${liveB ? '・' + esc(liveB.e.name) : soon ? '・' + esc(soon.e.name) : ''}</span></span><span class="r">${st}</span></a>`;
}
