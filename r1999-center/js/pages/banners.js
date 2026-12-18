import { AFF, BGROUP } from '../lib/data.js';
import { status, ymd } from '../lib/time.js';
import { esc, aff, verLink, bannerCard, filterChip, head, empty } from '../lib/ui.js';

export default {
  render({ D, q, now, store }) {
    const g = q.get('g') || '', a = q.get('a') || '', st = q.get('st') || '', s = (q.get('q') || '').trim();
    const all = D.banners;
    const topAff = e => { const cs = e.chars || []; const t = Math.max(0, ...cs.map(c => c.r)); return cs.filter(c => c.r === t).map(c => c.a || '').join(''); };
    const L = all.filter(e => (!g || BGROUP[g](e.btype || '')) && (!a || topAff(e).includes(a)) && (!st || status(D.span(e), now) === st) && (!s || (e.name + (e.chars || []).map(c => c.n).join(' ') + (e.choose || []).join(' ')).includes(s)))
      .sort((x, y) => ((D.span(y) || {}).s || 0) - ((D.span(x) || {}).s || 0));
    const byVer = [];
    L.forEach(e => { const last = byVer[byVer.length - 1]; if (last && last.v === e.ver) last.L.push(e); else byVer.push({ v: e.ver, L: [e] }); });
    return `${head('卡池列表', '<span class="lede">徵集，是與機率對坐的一局：有人一擲而中，有人候到保底，方才等到那個名字。</span>每一版「版本活動一覽」列出的徵集：時間、主打六星與同池五星、自選範圍。點角色看他上過的所有卡池；☆ 可以收藏。')}
<div class="filters" role="group" aria-label="卡池類型">${filterChip('g', '', '全部', g, all.length)}${Object.keys(BGROUP).map(k => filterChip('g', k, k, g, all.filter(e => BGROUP[k](e.btype || '')).length)).join('')}</div>
<div class="filters" role="group" aria-label="狀態">${filterChip('st', '', '全部狀態', st)}${filterChip('st', 'live', '進行中', st)}${filterChip('st', 'soon', '即將開放', st)}</div>
<div class="filters" role="group" aria-label="主打靈感">${filterChip('a', '', '全部靈感', a)}${AFF.map(x => filterChip('a', x, aff(x) + ' ' + x, a)).join('')}
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋卡池或角色" aria-label="搜尋卡池或角色"><span class="count">${L.length} 個</span></div>
${byVer.map(gp => `<section class="sec"><div class="sec-h"><h2>${verLink(D, gp.v)}</h2><span>${ymd(D.VER[gp.v].date)}</span></div><div class="grid g2">${gp.L.map(e => bannerCard(D, e, now, store)).join('')}</div></section>`).join('') || empty('沒有符合的卡池')}`;
  },
};
