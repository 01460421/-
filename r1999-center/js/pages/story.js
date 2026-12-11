// 主線關卡：每一章的每一關，介紹、年份、活性、出場敵人、掉落。
import { esc, enc, head, empty, aff } from '../lib/ui.js';

const TW_LATER = { '14TH': '台版 12/17 開放', '14SP': '台版 12/17 開放' };
const enemyChip = e => `<a class="foe${e.b ? ' boss' : ''}" href="#/enemies?q=${enc(e.n)}">${aff(e.a)}<span>${esc(e.n)}</span><small>Lv.${e.lv}</small>${e.b ? '<em>首領</em>' : ''}</a>`;

export default {
  needs: ['story'],
  render({ X, q }) {
    const S = X.story, C = S.chapters;
    const kw = (q.get('q') || '').trim();
    const cur = C.find(c => String(c.id) === q.get('ch')) || C[0];
    const hit = s => !kw || s.n.includes(kw) || s.d.includes(kw) || s.e.some(e => e.n.includes(kw)) || s.dr.some(d => d.n.includes(kw));
    const list = kw ? C.flatMap(c => c.s.filter(hit).map(s => [c, s])) : cur.s.map(s => [cur, s]);
    const stage = ([c, s]) => `<article class="stage${s.k === 'story' ? ' plain' : ''}" id="st-${s.id}">
  <div class="stage-no"><b>${esc(s.no)}</b>${s.y ? `<small>${esc(s.y)}</small>` : ''}</div>
  <div class="stage-b">
    <h3>${esc(s.n)}${s.k === 'story' ? '<span class="tag">劇情</span>' : '<span class="tag k-battle">戰鬥</span>'}${s.c ? `<span class="cost">活性 ${s.c}</span>` : ''}${kw ? `<a class="small" href="#/story?ch=${c.id}">${esc(c.no)}「${esc(c.n)}」</a>` : ''}</h3>
    ${s.d ? `<p>${esc(s.d)}</p>` : ''}
    ${s.e.length ? `<div class="foes">${s.e.map(enemyChip).join('')}</div>` : ''}
    ${s.dr.length ? `<div class="drops"><small>掉落</small>${s.dr.map(d => `<a href="#/i/${enc(d.id)}">${esc(d.n)}</a>`).join('')}</div>` : ''}
  </div></article>`;
    return `${head('主線關卡', `<span class="lede">故事從一場倒流的雨說起；一章一個年代，一關一枚腳印。</span>共 ${C.length} 章、${C.reduce((n, c) => n + c.s.length, 0)} 關。每一關的年份、介紹、活性消耗、出場敵人與掉落。`)}
<div class="chap-tabs" role="tablist">${C.map(c => `<button type="button" class="chap${c === cur && !kw ? ' on' : ''}" data-k="ch" data-v="${c.id}" data-sticky><b>${esc(c.no)}</b><span>${esc(c.n)}</span></button>`).join('')}</div>
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(kw)}" placeholder="搜尋關名、敵人、掉落" aria-label="搜尋關卡"><span class="count">${list.length} 關</span></div>
${kw ? '' : `<header class="chap-h"><small>${esc(cur.no)}${cur.y ? ' · ' + esc(cur.y) : ''}</small><h2>${esc(cur.n)}</h2>${cur.en ? `<p class="en">${esc(cur.en)}</p>` : ''}${TW_LATER[cur.no] ? `<p class="note">${TW_LATER[cur.no]}。以下是國服內容，有劇透。</p>` : ''}</header>`}
${list.length ? `<div class="stages">${list.map(stage).join('')}</div>` : empty('找不到符合的關卡')}
<p class="small muted">國服資料，名稱與數值可能與台版不同。敵人等級為一般難度。</p>`;
  },
  mount({ q }) {
    const s = q.get('s'); const el = s && document.getElementById('st-' + s);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('hit'); }
  },
};
