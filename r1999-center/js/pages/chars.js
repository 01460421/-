import { AFF } from '../lib/data.js';
import { DAY, status } from '../lib/time.js';
import { esc, enc, aff, stars, filterChip, head, empty } from '../lib/ui.js';

export function charStats(D, c) {
  const bs = (c.banners || []).map(b => ({ ...b, e: D.EVT[b.id] })).filter(b => b.e).map(b => ({ ...b, sp: D.span(b.e) })).sort((a, b) => ((a.sp || {}).s || 0) - ((b.sp || {}).s || 0));
  const leads = bs.filter(b => b.lead);
  const last = leads.length ? leads[leads.length - 1] : bs[bs.length - 1];
  return { bs, leads, last };
}
export default {
  render({ D, q, now, store }) {
    const r = q.get('r') || '', a = q.get('a') || '', ty = q.get('t') || '', sort = q.get('s') || 'new', s = (q.get('q') || '').trim();
    let L = D.chars.filter(c => (!r || String(c.r) === r) && (!a || (a === 'x' ? !c.a : (c.a || '').includes(a))) && (!ty || (ty === 'ltd' ? c.ltd : ty === 'pool' ? c.pool : ty === 'fav' ? store.isFav('c', c.n) : true)) && (!s || c.n.includes(s)));
    const st = new Map(L.map(c => [c.n, charStats(D, c)]));
    const lastMs = c => { const x = st.get(c.n).last; return x && x.sp ? x.sp.s : 0; };
    const sorts = { new: (x, y) => (D.VIDX[y.first] - D.VIDX[x.first]) || (y.r - x.r), old: (x, y) => (D.VIDX[x.first] - D.VIDX[y.first]) || (y.r - x.r), last: (x, y) => lastMs(x) - lastMs(y), count: (x, y) => st.get(y.n).leads.length - st.get(x.n).leads.length };
    L = L.slice().sort(sorts[sort] || sorts.new);
    const card = c => {
      const { leads, last } = st.get(c.n), ago = last && last.sp ? Math.floor((now - last.sp.s) / DAY) : null, fav = store.isFav('c', c.n);
      const liveNow = st.get(c.n).bs.some(b => status(b.sp, now) === 'live');
      return `<div class="card cc">${aff(c.a, true)}<div><h3><a href="#/c/${enc(c.n)}">${esc(c.n)}</a></h3>${stars(c.r)}</div>
<div class="meta">${liveNow ? '<span class="tag live">卡池中</span>' : ''}${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<span>${esc(c.first)} ${c.how === 'launch' ? '開服' : '登場'}</span>${c.r >= 5 ? `<span>${leads.length ? '主打 ' + leads.length + ' 次' : c.banners.length ? '同池 ' + c.banners.length + ' 次' : '沒上過限時卡池'}</span>` : ''}${ago != null && !liveNow ? `<span>${ago >= 0 ? '上次 ' + ago + ' 天前' : '即將登場'}</span>` : ''}<button class="star" type="button" data-fav="c:${esc(c.n)}" aria-pressed="${fav}" aria-label="收藏${esc(c.n)}">${fav ? '★' : '☆'}</button></div></div>`;
    };
    return `${head('角色圖鑑', '從維護公告的「新增角色」與每個卡池整理出來。靈感取自公告的括號標示；公測就有的六星從常駐池的自選範圍推定。')}
<div class="filters" role="group" aria-label="星級">${filterChip('r', '', '全部星級', r, D.chars.length)}${[6, 5, 4, 3].map(x => filterChip('r', String(x), x + ' 星', r, D.chars.filter(c => c.r === x).length)).join('')}</div>
<div class="filters" role="group" aria-label="靈感">${filterChip('a', '', '全部靈感', a)}${AFF.map(x => filterChip('a', x, aff(x) + ' ' + x, a)).join('')}${D.chars.some(c => !c.a) ? filterChip('a', 'x', '未標示', a) : ''}</div>
<div class="filters">${filterChip('t', '', '全部', ty)}${filterChip('t', 'ltd', '限定', ty)}${filterChip('t', 'pool', '常駐池', ty)}${filterChip('t', 'fav', '★ 收藏', ty)}
  <select class="field" data-q="s" aria-label="排序"><option value="new"${sort === 'new' ? ' selected' : ''}>新登場在前</option><option value="old"${sort === 'old' ? ' selected' : ''}>早登場在前</option><option value="last"${sort === 'last' ? ' selected' : ''}>最久沒上卡池在前</option><option value="count"${sort === 'count' ? ' selected' : ''}>主打次數多在前</option></select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋角色" aria-label="搜尋角色"><span class="count">${L.length} 位</span></div>
<div class="grid g3">${L.map(card).join('') || empty('沒有符合的角色')}</div>`;
  },
};
