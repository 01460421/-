import { ART_ID } from './artmap.js';
// 共用的小元件：全部回傳 HTML 字串，資料一律經過 esc。
import { status, dur, fmtSpan, md } from './time.js';
import { KIND, CAT } from './data.js';

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const enc = encodeURIComponent;
export const uniq = a => [...new Set(a)];
export const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';

const AFF_EN = { 星: 'star', 木: 'plant', 岩: 'mineral', 獸: 'beast', 靈: 'spirit', 智: 'intellect' };
export const KB = 'https://windbow27.github.io/kornblume/images/arcanists';
/** 靈感徽章：遊戲內的靈感旗幟圖示（GitHub 的 Kornblume）；圖示載不到時退回單字色塊 */
export const aff = (a, big) => { const x = a && a.length ? a : null; const ok = x && [...x].every(k => AFF_EN[k]); return `<span class="aff a-${x ? x[0] : 'x'}${big ? ' big' : ''}${ok ? ' has-i' : ''}" title="${x ? '靈感：' + x.split('').join('＆') : '公告沒有標示靈感'}">${ok ? [...x].map(k => `<img class="afi" src="${KB}/misc/${AFF_EN[k]}.webp" alt="" decoding="async">`).join('') : ''}<b>${x ? x[0] : '?'}</b></span>`; };
export const affLogo = a => a && AFF_EN[a[0]] ? `${KB}/misc/logo-${AFF_EN[a[0]]}.webp` : '';
export const stars = r => r ? `<span class="stars" aria-label="${r} 星">${'★'.repeat(r)}</span>` : '';
/** 角色圖（GitHub windbow27/kornblume 的 GitHub Pages 站）：icon 方形頭像、icon/thumbnails 小頭像、i0 直式卡面、i2 大立繪 */
export const artUrl = (n, kind = 'i0') => ART_ID[n] ? `${KB}/${kind}/${ART_ID[n]}.webp` : '';
export const chip = (D, n, extra = '', r) => { const c = D.CHR[n], av = artUrl(n, 'icon/thumbnails'); return `<a class="ch${extra}${av ? ' has-av' : ''}" href="#/c/${enc(n)}">${av ? `<img class="av" src="${av}" alt="" loading="lazy" decoding="async">` : ''}${aff(c && c.a)}${r ? `<span class="r">${r}★</span>` : ''}${esc(n)}</a>`; };
export const verLink = (D, v) => D.VER[v] ? `<a href="#/v/${enc(v)}">${esc(v)}${D.VER[v].name && !/聯動|公測/.test(D.VER[v].name) ? '「' + esc(D.VER[v].name) + '」' : ''}</a>` : esc(v);
export const kindTag = k => `<span class="tag k-${k}">${KIND[k] || esc(k)}</span>`;
export const catTag = c => `<span class="tag">${CAT[c] || esc(c)}</span>`;
export const stTag = st => st === 'live' ? '<span class="tag live">進行中</span>' : st === 'soon' ? '<span class="tag soon">即將開始</span>' : '';
export function leftTag(sp, now) {
  const st = status(sp, now);
  if (st === 'live') return sp.e ? `<span class="left">剩 ${dur(sp.e - now)}</span>` : '<span class="left ok">常駐</span>';
  if (st === 'soon') return `<span class="left ok">${dur(sp.s - now)}後</span>`;
  if (st === 'done') return '<span class="left mute">已結束</span>';
  return '';
}
export const bar = (sp, now) => sp && sp.e && now >= sp.s && now <= sp.e ? `<div class="bar" aria-hidden="true"><i style="width:${((now - sp.s) / (sp.e - sp.s) * 100).toFixed(1)}%"></i></div>` : '';
export const evTitle = e => esc(e.name) + (e.sub ? `<span class="muted small">・${esc(e.sub)}</span>` : '');

/** 官方公告配圖（直接連到官方圖床，不存進本站）。 */
export const pic = (u, alt = '', cls = '') => u ? `<span class="pic${cls ? ' ' + cls : ''}"><img src="${esc(u)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>` : '';
export function evRow(D, e, now, sp) {
  sp = sp || D.span(e);
  const r = sp && sp.raw;
  return `<a class="row${e.img ? ' has-th' : ''}" href="#/e/${enc(e.id)}"><span class="d">${r ? md(r.s.d) + (r.e ? ' – ' + md(r.e.d) : '') : ''}</span>${e.img ? pic(e.img, '', 'th') : ''}<span class="t"><b>${evTitle(e)}</b><span class="ex">${esc(e.desc || (e.rewards || []).slice(0, 4).join('、'))}</span></span><span class="r">${kindTag(e.kind)}${sp ? leftTag(sp, now) : ''}</span></a>`;
}
export function postRow(D, p, extra = '') {
  return `<div class="row"><span class="d">${esc(p.date)}</span><span class="t"><a href="${esc(D.src(p.slug))}" target="_blank" rel="noopener"><b>${esc(p.title)}</b></a>${extra}<span class="ex">${esc((p.ex || '').replace(/\[圖\]\S*/g, '').trim())}</span></span><span class="r">${p.isNew ? '<span class="tag new">新</span>' : catTag(p.cat)}</span></div>`;
}
export function bannerCard(D, e, now, store) {
  const sp = D.span(e), st = status(sp, now), cs = e.chars || [], top = Math.max(0, ...cs.map(c => c.r));
  const fav = store && store.isFav('b', e.id);
  return `<article class="card pin bcard${e.img ? ' has-art' : ''}">
  ${e.img ? `<a class="bimg" href="#/e/${enc(e.id)}" tabindex="-1">${pic(e.img, e.name + ' 卡池宣傳圖')}</a>` : ''}
  <div class="meta">${stTag(st)}<span class="tag k-banner">${esc(e.btype || '卡池')}</span>${/限定/.test(e.btype) ? '<span class="tag ltd">限定</span>' : ''}<span>${verLink(D, e.ver)}</span>${store ? `<button class="star" type="button" data-fav="b:${esc(e.id)}" aria-pressed="${fav}" aria-label="收藏這個卡池">${fav ? '★' : '☆'}</button>` : ''}</div>
  <h3><a href="#/e/${enc(e.id)}">${esc(e.name)}</a></h3>
  <div class="when">${esc(fmtSpan(sp && sp.raw))} ${sp ? leftTag(sp, now) : ''}</div>
  ${bar(sp, now)}
  ${cs.length ? `<div class="chs">${cs.map(c => chip(D, c.n, c.r === top ? ' lead' : '', c.r)).join('')}</div>` : ''}
  ${e.choose ? `<details><summary class="small">自選範圍（${e.choose.length > 1 ? e.choose.length + ' 位' : '見說明'}）</summary><div class="chs">${e.choose.length > 1 ? e.choose.map(n => chip(D, n)).join('') : `<span class="small muted">${esc(e.choose[0])}</span>`}</div></details>` : ''}
</article>`;
}
export const filterChip = (key, val, label, cur, n) => `<button class="chip" type="button" data-k="${key}" data-v="${esc(val)}" aria-pressed="${cur === val}">${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
export const empty = (t, sub = '') => `<div class="empty"><b>${esc(t)}</b>${sub ? `<p>${sub}</p>` : ''}</div>`;
export const head = (title, desc, right = '') => `<header class="page-h"><div><h1>${esc(title)}</h1>${desc ? `<p>${desc}</p>` : ''}</div>${right ? `<div class="page-r">${right}</div>` : ''}</header>`;
export const sec = (title, body, right = '') => `<section class="sec"><div class="sec-h"><h2>${title}</h2>${right ? `<span>${right}</span>` : ''}</div>${body}</section>`;

/** 簡單的 SVG 折線／面積圖（無外部依賴）。series: [{pts:[[x,y]...], cls}]，回傳 svg 字串 */
export function lineChart({ w = 640, h = 180, series, xMin, xMax, yMin = 0, yMax, xTicks = [], yTicks = [], marks = [] }) {
  const X = x => 58 + (x - xMin) / (xMax - xMin || 1) * (w - 74), Y = y => h - 22 - (y - yMin) / (yMax - yMin || 1) * (h - 34);
  const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="none">
${yTicks.map(t => `<line class="grid" x1="58" x2="${w - 12}" y1="${Y(t[0])}" y2="${Y(t[0])}"/><text class="ax" x="52" y="${Y(t[0]) + 4}" text-anchor="end">${esc(t[1])}</text>`).join('')}
${xTicks.map((t, i) => `<text class="ax" x="${X(t[0])}" y="${h - 6}" text-anchor="${i === 0 && X(t[0]) < 80 ? 'start' : 'middle'}">${esc(t[1])}</text>`).join('')}
${marks.map(mk => `<line class="mark ${mk.cls || ''}" x1="${X(mk.x)}" x2="${X(mk.x)}" y1="8" y2="${h - 22}"/>`).join('')}
${series.map(s => `<path class="${s.cls || 'ln'}" d="${path(s.pts)}${s.area ? `L${X(s.pts[s.pts.length - 1][0])} ${Y(yMin)}L${X(s.pts[0][0])} ${Y(yMin)}Z` : ''}"/>`).join('')}
</svg>`;
}

/* 遊戲素材（GitHub 上的拆包資料，熱連結，不存進 repo）。 */
export const CN = 'https://raw.githubusercontent.com/myssal/Reverse-1999-CN-Asset/0d58a3479ea7ebe8641bd54d010e6701253da4d0/singlebg';
export const KBI = 'https://windbow27.github.io/kornblume/images/items/icon';
export const skinImg = (id, kind = 'store') => kind === 'store' ? `${CN}/store/skin/${id}.png` : kind === 'bg' ? `${CN}/characterskin/live2dbg/${id}.png` : `${CN}/headicon_middle/${id}.png`;
export const sigImg = s => s ? `${CN}/signature/${s}.png` : '';
export const itemIcon = i => `${KBI}/${i}.webp`;
export const eqIcon = e => `${CN}/equipment/icon/${e.icon}.png`;
export const eqArt = (e, n = 1) => `${CN}/handbook/equip/${e.icon}${n}.png`;
export const rareStars = r => `<span class="stars" aria-label="${r + 1} 星">${'★'.repeat(r + 1)}</span>`;
/* 技能說明裡的【狀態】與百分比，標出來比較好讀。 */
let TERMS = {};
export const setTerms = t => { TERMS = t || {}; };
export const termTip = t => TERMS[t] ? ` tabindex="0" data-tip="${esc(TERMS[t])}"` : '';
export const skillText = s => esc(s).replace(/(\d+(?:\.\d+)?%)/g, '<b class="num">$1</b>').replace(/【([^】]{1,14})】/g, (m, t) => `<b class="kw"${termTip(t.replace(/<[^>]+>/g, ''))}>【${t}】</b>`);
export const itemImg = it => it && it.img ? `${CN.replace(/\/singlebg$/, '')}/${it.img}` : '';
/* 分頁：[id, 名稱]；目前分頁從網址 ?tab= 讀。 */
export const tabs = (list, cur) => `<nav class="tabs" role="tablist" data-def="${list[0][0]}">${list.map(([id, n, c]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === cur}">${esc(n)}${c != null ? `<small>${c}</small>` : ''}</button>`).join('')}</nav>`;
