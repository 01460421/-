import { status, fmtSpan, spanOf } from '../lib/time.js';
import { esc, uniq, verLink, filterChip, head, empty } from '../lib/ui.js';

export function packTable(D, L, now) {
  if (!L.length) return empty('沒有禮包資料');
  return `<div class="tbl"><table><thead><tr><th>版本</th><th>禮包</th><th class="num">售價</th><th>內容</th><th>上架時間</th></tr></thead><tbody>${L.map(p => {
    const sp = p.span ? spanOf({ spans: [p.span] }, D.VER[p.ver]) : null, st = status(sp, now);
    return `<tr class="${st === 'live' ? 'cur' : ''}"><td class="nowrap">${verLink(D, p.ver)}</td><td><b>${esc(p.name)}</b>${st === 'live' ? ' <span class="tag live">販售中</span>' : st === 'soon' ? ' <span class="tag soon">即將上架</span>' : ''}${p.limit ? `<div class="small muted">${esc(p.limit.replace(/^※?(該|此)禮包/, ''))}</div>` : ''}</td><td class="num">${p.usd ? 'US$' + p.usd.toFixed(2) : esc(p.price || '—')}</td><td class="small">${esc(p.items || '')}</td><td class="small nowrap">${esc(p.span ? fmtSpan(p.span, true) : '')}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
const PRICE = { '': () => true, a: x => x > 0 && x <= 4.99, b: x => x > 4.99 && x < 20, c: x => x >= 20 };
export const usdOf = p => p.usd || (p.price && parseFloat(String(p.price).replace(/[^\d.]/g, ''))) || 0;
export default {
  render({ D, q, now }) {
    const v = q.get('v') || '', pr = q.get('p') || '', s = (q.get('q') || '').trim(), live = q.get('live') || '';
    const vers = uniq(D.packs.map(p => p.ver));
    const L = D.packs.filter(p => (!v || p.ver === v) && (PRICE[pr] || PRICE[''])(usdOf(p)) && (!s || (p.name + (p.items || '')).includes(s)) && (!live || status(p.span ? spanOf({ spans: [p.span] }, D.VER[p.ver]) : null, now) === 'live')).slice().reverse();
    return `${head('禮包圖鑑', '<span class="lede">櫃員機吞吐之間，樣樣有價；值與不值，先把帳列清楚。</span>各版「櫃員機新品上架」公告列出的禮包：售價、限購次數、內容與上架時間。早期版本的公告沒有逐項列出禮包。')}
<div class="filters">
  <select class="field" data-q="v" aria-label="版本"><option value="">全部版本</option>${vers.slice().reverse().map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}「${esc(D.VER[x].name)}」</option>`).join('')}</select>
  ${filterChip('live', '', '全部', live)}${filterChip('live', '1', '販售中', live)}
</div>
<div class="filters">${filterChip('p', '', '全部價位', pr)}${filterChip('p', 'a', 'US$4.99 以下', pr)}${filterChip('p', 'b', 'US$5–19.99', pr)}${filterChip('p', 'c', 'US$20 以上', pr)}
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋禮包或內容" aria-label="搜尋禮包"><span class="count">${L.length} 個</span></div>
${packTable(D, L, now)}`;
  },
};
