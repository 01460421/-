import { isLimited, upCount } from '../lib/data.js';
import { status, fmtSpan } from '../lib/time.js';
import { esc, enc, chip, verLink, kindTag, stTag, leftTag, bar, pic, sec } from '../lib/ui.js';
import { packTable } from './packs.js';
import { outfitTable } from './outfits.js';

export default {
  render({ D, arg, now, store }) {
    const e = D.EVT[arg];
    if (!e) return '';
    const sp = D.span(e), st = status(sp, now), cs = e.chars || [], top = Math.max(0, ...cs.map(c => c.r));
    const p = D.POST[e.src], fav = store.isFav('b', e.id);
    const ups = upCount(e);
    return `<div class="crumb small"><a href="#/${e.kind === 'banner' ? 'banners' : 'events'}">${e.kind === 'banner' ? '卡池列表' : '活動列表'}</a> › ${verLink(D, e.ver)}</div>
<header class="page-h"><div><h1>${esc(e.name)}</h1>${e.sub ? `<p>${esc(e.sub)}</p>` : ''}</div><div class="meta">${stTag(st)}${kindTag(e.kind)}${e.btype ? `<span class="tag">${esc(e.btype)}</span>` : ''}${e.kind === 'banner' ? `<button class="star" type="button" data-fav="b:${esc(e.id)}" aria-pressed="${fav}" aria-label="收藏">${fav ? '★' : '☆'}</button>` : ''}</div></header>
${e.img ? `<figure class="keyart">${pic(e.img, e.name + ' 官方宣傳圖')}<figcaption>官方公告配圖</figcaption></figure>` : ''}
<div class="card"><dl class="dl">
  <dt>版本</dt><dd>${verLink(D, e.ver)}</dd>
  ${(e.spans || []).map(x => `<dt>${esc(x.k)}</dt><dd>${esc(fmtSpan(x, true))}</dd>`).join('') || '<dt>時間</dt><dd class="muted">公告沒有寫時間（通常是版本更新後常駐開放）</dd>'}
  ${sp ? `<dt>狀態</dt><dd>${leftTag(sp, now)}${bar(sp, now)}</dd>` : ''}
  ${e.cond ? `<dt>開啟條件</dt><dd>${esc(e.cond)}</dd>` : ''}
  ${cs.length ? `<dt>機率提升</dt><dd><div class="chs" style="margin:0">${cs.map(c => chip(D, c.n, c.r === top ? ' lead' : '', c.r)).join('')}</div></dd>` : ''}
  ${e.new4 ? `<dt>新增四星</dt><dd><div class="chs" style="margin:0">${e.new4.map(n => chip(D, n)).join('')}</div></dd>` : ''}
  ${e.choose ? `<dt>自選範圍</dt><dd>${e.choose.length > 1 ? `<div class="chs" style="margin:0">${e.choose.map(n => chip(D, n)).join('')}</div>` : esc(e.choose[0])}</dd>` : ''}
  ${e.pick ? `<dt>可邀請角色</dt><dd><div class="chs" style="margin:0">${e.pick.map(n => chip(D, n)).join('')}</div></dd>` : ''}
  ${e.boost ? `<dt>增幅角色</dt><dd><div class="chs" style="margin:0">${e.boost.map(n => chip(D, n)).join('')}</div></dd>` : ''}
  ${e.desc ? `<dt>說明摘錄</dt><dd>${esc(e.desc)}</dd>` : ''}
  ${e.rewards ? `<dt>獎勵</dt><dd><div class="chs" style="margin:0">${e.rewards.map(r => `<span class="tag">${esc(r)}</span>`).join('')}</div></dd>` : ''}
  ${e.subs ? `<dt>包含</dt><dd>${e.subs.map(s => `<div>${esc(s.name)}${s.span ? `<span class="muted small">　${esc(fmtSpan(s.span))}</span>` : ''}</div>`).join('')}</dd>` : ''}
  <dt>出處</dt><dd><a href="${esc(D.src(e.src))}" target="_blank" rel="noopener">↗ ${esc(p ? p.title : '官網公告')}</a>${p ? `<span class="muted small">（${esc(p.date)}）</span>` : ''}</dd>
</dl></div>
${e.kind === 'banner' && ups ? `<p style="margin-top:14px"><a class="btn ghost" href="#/pity?up=${ups >= 2 ? 2 : 1}${isLimited(e) ? '' : ''}">算算這個池要抽幾抽 ›</a> <a class="btn ghost" href="#/gachasim?b=${enc(e.id)}">用這個池模擬抽卡 ›</a></p>` : ''}
${e.kind === 'shop' ? `<section class="sec"><div class="sec-h"><h2>這一版的櫃員機禮包</h2></div>${packTable(D, D.packs.filter(x => x.ver === e.ver && x.src === e.src), now)}</section>` : ''}
${e.kind === 'outfit' ? `<section class="sec"><div class="sec-h"><h2>衣著</h2></div>${outfitTable(D, D.outfits.filter(x => x.ver === e.ver && x.src === e.src))}</section>` : ''}
${e.imgs && e.imgs.length ? sec('公告裡的其他配圖', `<div class="gallery">${e.imgs.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${pic(u, e.name + ' 配圖 ' + (i + 1))}</a>`).join('')}</div>`, e.imgs.length + ' 張') : ''}
<p class="note" style="margin-top:16px">本站只摘錄公告的第一句說明與條列的事實；完整規則、機率與注意事項以官網原公告與遊戲內說明為準。</p>`;
  },
};
