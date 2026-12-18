// 心相詳情：四張典藏插畫、一階與五階效果、文本、推薦角色。
import { esc, enc, sec, chip, eqIcon, eqArt, rareStars, skillText } from '../lib/ui.js';
import { recBy } from './psychubes.js';

export default {
  game: true,
  render({ D, G, arg }) {
    const e = G.EQ[+arg];
    if (!e) return '';
    const rb = recBy(G)[e.id] || [];
    const sib = G.equips.filter(x => x.rare === e.rare && x.id !== e.id && x.skill === e.skill);
    return `<div class="crumb small"><a href="#/psychubes">心相圖鑑</a></div>
<header class="page-h eq-h"><div style="display:flex;gap:16px;align-items:center"><img class="eq-big r${e.rare}" src="${eqIcon(e)}" alt="" decoding="async"><div><h1>${esc(e.name)}</h1><p>${esc(e.en)}　${rareStars(e.rare)}</p></div></div></header>
<figure class="eq-hero"><img src="${eqArt(e, 1)}" alt="${esc(e.name)} 典藏插畫" decoding="async" fetchpriority="high"></figure>
${e.arts.length > 1 ? `<div class="eq-arts">${e.arts.slice(1).map(n => `<figure><img src="${eqArt(e, n)}" alt="${esc(e.name)} 插畫細節 ${n}" loading="lazy" decoding="async"></figure>`).join('')}</div>` : ''}
<div class="card eq-skill"><h3>${esc(e.skill)}</h3>
  <dl class="dl"><dt>一階</dt><dd>${skillText(e.eff1 || e.eff)}</dd>${e.eff1 && e.eff1 !== e.eff ? `<dt>五階</dt><dd>${skillText(e.eff)}</dd>` : ''}</dl></div>
${e.story ? sec('心相文本', `<blockquote class="verse">${esc(e.story).replace(/\n/g, '<br>')}</blockquote>`) : ''}
${rb.length ? sec('推薦這個心相的角色', `<div class="chs">${rb.map(n => D.CHR[n] ? chip(D, n) : `<span class="ch">${esc(n)}</span>`).join('')}</div>`, '遊戲內的推薦') : ''}
${sib.length ? sec('同一技能的心相', `<div class="chs">${sib.map(x => `<a class="ch" href="#/p/${x.id}">${esc(x.name)}</a>`).join('')}</div>`) : ''}`;
  },
};
