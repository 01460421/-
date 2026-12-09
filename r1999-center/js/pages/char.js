import { status, fmtSpan, ymd, DAY } from '../lib/time.js';
import { esc, enc, aff, stars, chip, verLink, stTag, evRow, sec, pic, artUrl, affLogo } from '../lib/ui.js';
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
    let arts = (leads.length ? leads : bs).filter(b => b.e.img).slice().reverse();
    if (!arts.length) { const seen = new Set(); arts = ofs.filter(o => o.img && !seen.has(o.img) && seen.add(o.img)).slice().reverse().map(o => ({ e: { id: '', img: o.img, name: '衣著「' + o.name + '」', ver: o.ver } })); }
    return `<div class="crumb small"><a href="#/chars">角色圖鑑</a></div>
<header class="page-h"><div style="display:flex;gap:14px;align-items:center">${artUrl(c.n, 'icon') ? `<img class="cav a-${c.a ? c.a[0] : 'x'}" src="${artUrl(c.n, 'icon')}" alt="" decoding="async">` : aff(c.a, true)}<div><h1>${esc(c.n)}</h1><p>${stars(c.r)} ${c.a ? aff(c.a) + ' 靈感：' + c.a.split('').join('＆') : '官方公告沒有標示靈感'}</p></div></div>
<div class="meta">${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<button class="star" type="button" data-fav="c:${esc(c.n)}" aria-pressed="${fav}" aria-label="收藏">${fav ? '★' : '☆'}</button></div></header>
${artUrl(c.n, 'i2') ? `<figure class="lihui a-${c.a ? c.a[0] : 'x'}"><img src="${artUrl(c.n, 'i2')}" alt="${esc(c.n)}的立繪" decoding="async" fetchpriority="high">${affLogo(c.a) ? `<img class="alogo" src="${affLogo(c.a)}" alt="靈感：${esc(c.a)}" decoding="async">` : ''}<figcaption>${esc(c.n)}・角色立繪<span>圖片來自 GitHub 上的社群工具站 Kornblume</span></figcaption></figure>` : ''}
${arts.length ? `<figure class="keyart">${pic(arts[0].e.img, c.n + '・' + arts[0].e.name)}<figcaption>${esc(arts[0].e.name)}・官方${arts[0].e.id ? '卡池宣傳圖' : '公告配圖'}</figcaption></figure>` : ''}
<div class="card"><dl class="dl">
  <dt>台版登場</dt><dd>${verLink(D, c.first)}　${ymd(D.VER[c.first].date)}<span class="muted small">${c.how === 'launch' ? '（公測就有；由常駐池的自選範圍推定）' : newIn ? '（維護公告的新增角色）' : '（第一次出現在卡池）'}</span></dd>
  <dt>限時卡池</dt><dd>${bs.length ? `主打 ${leads.length} 次、同池 ${bs.length - leads.length} 次` : '沒有出現在限時卡池的主打或同池名單'}</dd>
  ${lastLead && lastLead.sp ? `<dt>上次主打</dt><dd>${Math.floor((now - lastLead.sp.s) / DAY)} 天前（${esc(lastLead.e.name)}）${gapDays.length ? `<span class="muted small">　歷次間隔 ${gapDays.join('、')} 天</span>` : ''}</dd>` : ''}
</dl></div>
${bs.length ? sec('卡池紀錄', `<ol class="tl">${bs.slice().reverse().map(b => `<li class="${b.lead ? 'lead' : ''}"><a href="#/e/${enc(b.e.id)}"><b>${esc(b.e.name)}</b></a> <span class="tag k-banner">${esc(b.e.btype)}</span> ${stTag(status(b.sp, now))}<div class="when">${verLink(D, b.e.ver)}・${esc(fmtSpan(b.sp && b.sp.raw, true))}</div><div class="chs">${(b.e.chars || []).filter(x => x.n !== c.n).map(x => chip(D, x.n, '', x.r)).join('')}</div></li>`).join('')}</ol>`, '實心圓點＝主打') : ''}
${arts.length > 1 ? sec(arts[0].e.id ? '歷次卡池宣傳圖' : '衣著公告配圖', `<div class="gallery">${arts.map(b => `<a href="${b.e.id ? '#/e/' + enc(b.e.id) : '#/v/' + enc(b.e.ver)}">${pic(b.e.img, b.e.name)}<span class="small">${esc(b.e.ver)}・${esc(b.e.name)}</span></a>`).join('')}</div>`, arts.length + ' 張') : ''}
${ofs.length ? sec('衣著', outfitTable(D, ofs)) : ''}
${evs.length ? sec('相關活動', `<div class="list">${evs.map(e => evRow(D, e, now)).join('')}</div>`) : ''}`;
  },
};
