import { KIND, KORDER } from '../lib/data.js';
import { ymd, md, daysBetween } from '../lib/time.js';
import { esc, enc, aff, chip, bannerCard, evRow, sec, pic } from '../lib/ui.js';
import { packTable } from './packs.js';
import { outfitTable } from './outfits.js';

export default {
  render({ D, arg, now, store }) {
    const v = D.VER[arg];
    if (!v) return '';
    const i = D.VIDX[arg], prev = D.vers[i - 1], nx = D.vers[i + 1];
    const ev = D.events.filter(e => e.ver === arg);
    const nc = (v.new && v.new.chars) || [], psy = (v.new && v.new.psy) || [], dream = (v.new && v.new.dream) || [];
    const posts = Object.values(v.posts || {}).map(s => D.POST[s]).filter(Boolean);
    const groups = KORDER.filter(k => !['banner', 'shop', 'outfit'].includes(k)).map(k => [k, ev.filter(e => e.kind === k)]).filter(g => g[1].length);
    const pk = D.packs.filter(p => p.ver === arg), of = D.outfits.filter(o => o.ver === arg);
    const key = ev.find(e => e.img && e.kind === 'main') || ev.find(e => e.img && e.kind === 'event') || ev.find(e => e.img);
    return `<div class="crumb small"><a href="#/versions">版本總覽</a>${prev ? ` › <a href="#/v/${enc(prev.id)}">‹ ${esc(prev.id)}</a>` : ''}${nx ? ` ・ <a href="#/v/${enc(nx.id)}">${esc(nx.id)} ›</a>` : ''}</div>
<header class="page-h"><div><h1>${esc(v.id)}「${esc(v.name)}」</h1><p>${v.tag ? esc(v.tag) + '・' : ''}${ymd(v.date)} 開始${nx ? `・到 ${ymd(nx.date)}（${daysBetween(v.date, nx.date)} 天）` : ''}${v.guess ? '・日期取自活動一覽' : ''}</p></div><div class="meta"><a class="tag" href="#/calendar?v=${enc(arg)}">在日曆上看</a></div></header>
${key ? `<figure class="keyart">${pic(key.img, v.id + '「' + v.name + '」' + key.name)}<figcaption><a href="#/e/${enc(key.id)}">${esc(key.name)}</a>・官方公告配圖</figcaption></figure>` : ''}
<div class="card"><dl class="dl">
  ${v.maint ? `<dt>更新維護</dt><dd>${ymd(v.date)} ${esc(v.maint.s)} – ${v.maint.ed !== v.date ? ymd(v.maint.ed) + ' ' : ''}${esc(v.maint.e)}</dd>` : ''}
  ${nc.length ? `<dt>新角色</dt><dd><div class="chs" style="margin:0">${nc.map(([r, n]) => chip(D, n, r >= 6 ? ' lead' : '', r)).join('')}</div></dd>` : ''}
  ${psy.length ? `<dt>新心相</dt><dd><div class="chs" style="margin:0">${psy.map(([r, n]) => `<span class="tag">${r}★ ${esc(n)}</span>`).join('')}</div></dd>` : ''}
  ${v.comp && v.comp.length ? `<dt>維護補償</dt><dd>${v.comp.map(c => `<div><span class="muted small">${esc(c.k)}</span>　${esc(c.v)}</div>`).join('')}</dd>` : ''}
  ${dream.length ? `<dt>深眠域</dt><dd>${dream.map(d => `<div>${md(d.d)} 起　敵人靈感 ${d.aff.map(a => aff(a)).join(' ')}</div>`).join('')}</dd>` : ''}
  <dt>官方公告</dt><dd>${posts.map(p => `<div><a href="${esc(D.src(p.slug))}" target="_blank" rel="noopener">↗ ${esc(p.title)}</a> <span class="muted small">${esc(p.date)}</span></div>`).join('') || '<span class="muted">—</span>'}</dd>
</dl></div>
${ev.some(e => e.kind === 'banner') ? sec('卡池', `<div class="grid g2">${ev.filter(e => e.kind === 'banner').map(e => bannerCard(D, e, now, store)).join('')}</div>`) : ''}
${groups.map(([k, L]) => sec(KIND[k], `<div class="list">${L.map(e => evRow(D, e, now)).join('')}</div>`, L.length + ' 項')).join('')}
${of.length ? sec('衣著', outfitTable(D, of)) : ''}
${pk.length ? sec('櫃員機禮包', packTable(D, pk, now), pk.length + ' 個') : ''}`;
  },
};
