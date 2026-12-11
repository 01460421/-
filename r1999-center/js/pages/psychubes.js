// 心相圖鑑：星級、效果、推薦角色；搜尋名稱、技能名或效果文字。
import { esc, head, empty, filterChip, eqIcon, eqArt, rareStars, skillText } from '../lib/ui.js';

export function recBy(G) {
  const m = {};
  Object.entries(G.heroes).forEach(([n, h]) => h.rec.forEach(id => (m[id] = m[id] || []).push(n)));
  return m;
}
export default {
  game: true,
  render({ G, q }) {
    const r = q.get('r') || '', s = (q.get('q') || '').trim(), view = q.get('view') || 'card';
    const L = G.equips.filter(e => (!r || String(e.rare + 1) === r) && (!s || (e.name + e.en + e.skill + e.eff).includes(s))).slice().sort((a, b) => b.rare - a.rare || b.id - a.id);
    const RB = recBy(G);
    const cnt = x => G.equips.filter(e => e.rare + 1 === x).length;
    return `${head('心相圖鑑', '<span class="lede">心相，是心事凝成的器物；佩在身上，舊日便有了重量。</span>每一個心相的星級、效果與典藏插畫。效果顯示一階，括號是五階（滿階）；點進去可以看完整文本與推薦角色。')}
<div class="filters" role="group" aria-label="星級">${filterChip('r', '', '全部', r, G.equips.length)}${[6, 5, 4, 3, 2].filter(cnt).map(x => filterChip('r', String(x), x + ' 星', r, cnt(x))).join('')}</div>
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋心相或效果" aria-label="搜尋心相"><span class="count">${L.length} 個</span>${filterChip('view', 'card', '插畫', view)}${filterChip('view', 'list', '列表', view)}</div>
${!L.length ? empty('沒有符合的心相') : view === 'list' ? `<div class="tbl"><table><thead><tr><th class="thc"></th><th>心相</th><th>星級</th><th>技能</th><th>效果（一階）</th><th>推薦</th></tr></thead><tbody>${L.map(e => `<tr><td class="thc"><img class="eq-ico" src="${eqIcon(e)}" alt="" loading="lazy"></td><td><a href="#/p/${e.id}"><b>${esc(e.name)}</b></a><div class="muted small">${esc(e.en)}</div></td><td class="nowrap">${rareStars(e.rare)}</td><td class="nowrap">${esc(e.skill)}</td><td class="small">${skillText(e.eff1 || e.eff)}</td><td class="small">${(RB[e.id] || []).length || ''}</td></tr>`).join('')}</tbody></table></div>`
  : `<div class="eq-grid">${L.map(e => `<a class="eqc r${e.rare}" href="#/p/${e.id}"><span class="eqc-art"><img src="${eqArt(e, 1)}" alt="" loading="lazy" decoding="async"></span><span class="eqc-b"><span class="eqc-h"><b>${esc(e.name)}</b>${rareStars(e.rare)}</span><small class="muted">${esc(e.skill)}</small><span class="eqc-eff">${skillText(e.eff1 || e.eff)}</span>${(RB[e.id] || []).length ? `<small class="muted">${RB[e.id].length} 位角色推薦</small>` : ''}</span></a>`).join('')}</div>`}`;
  },
};
