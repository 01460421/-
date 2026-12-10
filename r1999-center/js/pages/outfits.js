import { fmtSpan } from '../lib/time.js';
import { esc, chip, verLink, head, empty, pic } from '../lib/ui.js';

export function outfitTable(D, L) {
  if (!L.length) return empty('沒有衣著資料');
  return `<div class="tbl"><table><thead><tr><th>版本</th><th class="thc"></th><th>衣著</th><th>角色</th><th>系列</th><th class="num">售價</th><th>上架時間</th></tr></thead><tbody>${L.map(o => `<tr><td class="nowrap">${verLink(D, o.ver)}${o.kind === '返場' ? ' <span class="tag">返場</span>' : ''}</td><td class="thc">${o.img ? pic(o.img, '', 'mini') : ''}</td><td><b>${esc(o.name)}</b></td><td>${D.CHR[o.char] ? chip(D, o.char) : esc(o.char)}</td><td>${esc(o.series || '')}</td><td class="num">${o.usd ? 'US$' + o.usd.toFixed(2) : '—'}</td><td class="small nowrap">${esc(o.span ? fmtSpan(o.span, true) : '')}</td></tr>`).join('')}</tbody></table></div>`;
}
export default {
  render({ D, q }) {
    const s = (q.get('q') || '').trim();
    const L = D.outfits.filter(o => !s || (o.name + o.char + (o.series || '')).includes(s)).slice().reverse();
    return `${head('衣著圖鑑', '<span class="lede">櫥窗裡的新衣按季上架，明碼標價；看與不看，買與不買，都由你。</span>各版「衣著上新」與「衣著風尚」公告列出的衣著。售價是公告寫的美元價；有些公告只寫系列沒寫價格。')}
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋衣著、角色或系列" aria-label="搜尋衣著"><span class="count">${L.length} 件</span></div>
${outfitTable(D, L)}`;
  },
};
