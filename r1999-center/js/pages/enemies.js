// 敵人檔案：主線出現過的敵人、說明文字與出現的關卡。
import { esc, head, empty, aff, filterChip } from '../lib/ui.js';

const AFFS = ['星', '木', '岩', '獸', '靈', '智'];

export default {
  needs: ['story'],
  render({ X, q }) {
    const all = X.story.enemies;
    const kw = (q.get('q') || '').trim(), a = q.get('a') || '', boss = q.get('b') === '1';
    const L = all.filter(e => (!a || e.a === a) && (!boss || e.boss) && (!kw || e.n.includes(kw) || e.d.includes(kw) || (e.en || '').toLowerCase().includes(kw.toLowerCase())));
    return `${head('敵人檔案', `主線出現過的 ${all.length} 種敵人（首領 ${all.filter(e => e.boss).length} 種）：靈感、遊戲內的說明文字，以及在哪幾關出現。`)}
<div class="filters">${filterChip('a', '', '全部靈感', a)}${AFFS.map(x => filterChip('a', x, aff(x) + ' ' + x, a, all.filter(e => e.a === x).length)).join('')}${filterChip('b', '1', '只看首領', boss ? '1' : '')}</div>
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(kw)}" placeholder="搜尋敵人名稱或說明" aria-label="搜尋敵人"><span class="count">${L.length} 種</span></div>
${L.length ? `<div class="foe-grid">${L.map(e => `<article class="foe-card${e.boss ? ' boss' : ''}">
  <h3>${aff(e.a)}<span>${esc(e.n)}</span>${e.boss ? '<em>首領</em>' : ''}</h3>${e.en ? `<p class="en">${esc(e.en)}</p>` : ''}
  ${e.d ? `<p class="foe-d">${esc(e.d)}</p>` : ''}
  <div class="foe-at"><small>出現在</small>${e.at.slice(0, 8).map(([c, s, l]) => `<a href="#/story?ch=${c}&s=${s}">${esc(l)}</a>`).join('')}${e.at.length > 8 ? `<small>等 ${e.at.length} 關</small>` : ''}</div>
</article>`).join('')}</div>` : empty('找不到符合的敵人')}
<p class="small muted">說明文字取自國服的遊戲設定表，用 OpenCC 轉成繁體。同名敵人在不同關卡可能有不同等級與技能，這裡只收一次。</p>`;
  },
};
