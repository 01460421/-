import { CAT } from '../lib/data.js';
import { esc, uniq, postRow, filterChip, head, empty } from '../lib/ui.js';

export default {
  render({ D, q }) {
    const c = q.get('c') || '', y = q.get('y') || '', s = (q.get('q') || '').trim();
    const years = uniq(D.posts.map(p => p.date.slice(0, 4))).sort().reverse();
    const cnt = k => D.posts.filter(p => p.cat === k).length;
    const words = s.split(/\s+/).filter(Boolean);
    const L = D.posts.filter(p => (!c || p.cat === c) && (!y || p.date.startsWith(y)) && words.every(w => (p.title + p.ex).includes(w)));
    return `${head('官方公告', '<span class="lede">公告是遠方拍來的電報：字句簡短，日期分明，一則一則，都是下一場雨的消息。</span>台版官網的每一則公告，標題連到官網原文。版本活動一覽與維護公告另外整理成<a href="#/versions">版本頁</a>；官網已貼出、本站尚未整理的公告標「新」。')}
<div class="filters" role="group" aria-label="類別">${filterChip('c', '', '全部', c, D.posts.length)}${Object.keys(CAT).filter(cnt).map(k => filterChip('c', k, CAT[k], c, cnt(k))).join('')}</div>
<div class="filters">
  <select class="field" data-q="y" aria-label="年份"><option value="">全部年份</option>${years.map(v => `<option${v === y ? ' selected' : ''}>${v}</option>`).join('')}</select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋標題與摘要" aria-label="搜尋公告">
  <span class="count">${L.length} 則</span>
</div>
<div class="list" id="news-list">${L.map(p => postRow(D, p, p.ver && ['roundup', 'maint', 'devnote'].includes(p.cat) ? ` <a class="small" href="#/v/${encodeURIComponent(p.ver)}">${esc(p.ver)} 版本頁</a>` : '')).join('') || empty('沒有符合的公告')}</div>`;
  },
  mount({ D, q, live }) {
    if (q.toString()) return;
    live().then(items => {
      const box = document.getElementById('news-list'), fresh = items.filter(i => !D.POST[i.slug]);
      if (box && fresh.length) box.insertAdjacentHTML('afterbegin', fresh.map(p => postRow(D, { ...p, isNew: 1, ex: '剛在官網貼出，本站還沒整理進資料' })).join(''));
    });
  },
};
