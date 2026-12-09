import { status, fmtSpan, ymd, DAY } from '../lib/time.js';
import { esc, enc, aff, stars, chip, verLink, stTag, evRow, sec } from '../lib/ui.js';
import { charStats } from './chars.js';
import { outfitTable } from './outfits.js';

export default {
  render({ D, arg, now, store }) {
    const c = D.CHR[arg];
    if (!c) return '';
    const { bs, leads } = charStats(D, c), fav = store.isFav('c', c.n);
    const ofs = D.outfits.filter(o => o.char === c.n);
    const evs = D.events.filter(e => !['banner', 'outfit', 'shop'].includes(e.kind) && (e.name.startsWith(c.n + '·') || e.name.startsWith(c.n + '・') || (e.pick || []).includes(c.n) || (e.boost || []).includes(c.n)));
    const newIn = D.vers.find(v => v.new && v.new.chars.some(x => x[1] === c.n));
    const gaps = leads.map(b => b.sp && b.sp.s).filter(Boolean);
    const gapDays = gaps.slice(1).map((t, i) => Math.round((t - gaps[i]) / DAY));
    const lastLead = leads[leads.length - 1];
    return `<div class="crumb small"><a href="#/chars">角色圖鑑</a></div>
<header class="page-h"><div style="display:flex;gap:14px;align-items:center">${aff(c.a, true)}<div><h1>${esc(c.n)}</h1><p>${stars(c.r)} ${c.a ? '靈感：' + c.a.split('').join('＆') : '官方公告沒有標示靈感'}</p></div></div>
<div class="meta">${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<button class="star" type="button" data-fav="c:${esc(c.n)}" aria-pressed="${fav}" aria-label="收藏">${fav ? '★' : '☆'}</button></div></header>
<div class="card"><dl class="dl">
  <dt>台版登場</dt><dd>${verLink(D, c.first)}　${ymd(D.VER[c.first].date)}<span class="muted small">${c.how === 'launch' ? '（公測就有；由常駐池的自選範圍推定）' : newIn ? '（維護公告的新增角色）' : '（第一次出現在卡池）'}</span></dd>
  <dt>限時卡池</dt><dd>${bs.length ? `主打 ${leads.length} 次、同池 ${bs.length - leads.length} 次` : '沒有出現在限時卡池的主打或同池名單'}</dd>
  ${lastLead && lastLead.sp ? `<dt>上次主打</dt><dd>${Math.floor((now - lastLead.sp.s) / DAY)} 天前（${esc(lastLead.e.name)}）${gapDays.length ? `<span class="muted small">　歷次間隔 ${gapDays.join('、')} 天</span>` : ''}</dd>` : ''}
</dl></div>
${bs.length ? sec('卡池紀錄', `<ol class="tl">${bs.slice().reverse().map(b => `<li class="${b.lead ? 'lead' : ''}"><a href="#/e/${enc(b.e.id)}"><b>${esc(b.e.name)}</b></a> <span class="tag k-banner">${esc(b.e.btype)}</span> ${stTag(status(b.sp, now))}<div class="when">${verLink(D, b.e.ver)}・${esc(fmtSpan(b.sp && b.sp.raw, true))}</div><div class="chs">${(b.e.chars || []).filter(x => x.n !== c.n).map(x => chip(D, x.n, '', x.r)).join('')}</div></li>`).join('')}</ol>`, '實心圓點＝主打') : ''}
${ofs.length ? sec('衣著', outfitTable(D, ofs)) : ''}
${evs.length ? sec('相關活動', `<div class="list">${evs.map(e => evRow(D, e, now)).join('')}</div>`) : ''}`;
  },
};
