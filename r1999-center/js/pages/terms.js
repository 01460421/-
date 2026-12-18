// 術語詞典：技能與心相文字裡的【狀態】。
import { esc, enc, head, empty, artUrl } from '../lib/ui.js';

export default {
  game: true,
  render({ G, q }) {
    const s = (q.get('q') || '').trim();
    const who = {};
    Object.entries(G.heroes).forEach(([n, h]) => h.skills.forEach(k => (k.desc + k.low).replace(/【([^】]{1,14})】/g, (m, t) => { (who[t] = who[t] || new Set()).add(n); })));
    const L = Object.entries(G.terms).filter(([t, d]) => !s || t.includes(s) || d.includes(s)).sort((a, b) => (who[b[0]] ? who[b[0]].size : 0) - (who[a[0]] ? who[a[0]].size : 0));
    return `${head('術語詞典', `<span class="lede">術語是技能說明裡的暗語；逐條註解，免得望文生義。</span>技能與心相說明裡出現的 ${Object.keys(G.terms).length} 個【狀態】與術語。技能頁裡的【詞】也可以直接點開看說明。`)}
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋術語" aria-label="搜尋術語"><span class="count">${L.length} 個</span></div>
${L.length ? `<dl class="terms">${L.map(([t, d]) => { const w = who[t] ? [...who[t]] : []; return `<div class="term${s && t === s ? ' hit' : ''}"><dt>【${esc(t)}】</dt><dd>${esc(d)}${w.length ? `<div class="term-who">${w.slice(0, 12).map(n => `<a href="#/c/${enc(n)}?tab=skill" title="${esc(n)}">${artUrl(n, 'icon/thumbnails') ? `<img src="${artUrl(n, 'icon/thumbnails')}" alt="${esc(n)}" loading="lazy">` : esc(n)}</a>`).join('')}${w.length > 12 ? `<small>等 ${w.length} 位</small>` : ''}</div>` : ''}</dd></div>`; }).join('')}</dl>` : empty('沒有符合的術語')}`;
  },
};
