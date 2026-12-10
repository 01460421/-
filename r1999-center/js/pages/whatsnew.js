import { ico } from '../lib/icons.js';
import { esc, head, sec } from '../lib/ui.js';

export default {
  render({ q, PAGES, NAV }) {
    const s = (q.get('q') || '').trim();
    const hit = id => !s || (PAGES[id][0] + PAGES[id][1]).includes(s);
    return `${head('功能介紹', '<span class="lede">一站之內，門類不少；先看目錄，再找門牌。</span>本站所有功能一覽。點卡片直接前往；也可以在任何地方按 / 搜尋。')}
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋功能" aria-label="搜尋功能"></div>
${NAV.map(([label, ids]) => { const L = ids.filter(hit); return L.length ? sec(esc(label), `<div class="grid g3">${L.map(id => `<a class="card stat" href="#/${id === 'home' ? '' : id}"><b style="font-size:20px">${ico(id)} <span style="font-family:var(--font-h);font-size:17px;color:var(--ink)">${esc(PAGES[id][0])}</span></b><span>${esc(PAGES[id][1])}</span></a>`).join('')}</div>`) : ''; }).join('')}`;
  },
};
