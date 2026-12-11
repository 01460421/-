import { AFF } from '../lib/data.js';
import { DAY, status } from '../lib/time.js';
import { esc, enc, aff, stars, filterChip, head, empty, pic, artUrl } from '../lib/ui.js';

export function charStats(D, c) {
  const bs = (c.banners || []).map(b => ({ ...b, e: D.EVT[b.id] })).filter(b => b.e).map(b => ({ ...b, sp: D.span(b.e) })).sort((a, b) => ((a.sp || {}).s || 0) - ((b.sp || {}).s || 0));
  const leads = bs.filter(b => b.lead);
  const last = leads.length ? leads[leads.length - 1] : bs[bs.length - 1];
  return { bs, leads, last };
}
/** 角色圖：最近一次主打卡池的宣傳圖 → 最近一次同池的卡池圖 → 最近一次衣著公告的配圖。 */
export function charArt(D, c, st = charStats(D, c)) {
  const pick = L => { for (let i = L.length - 1; i >= 0; i--) if (L[i].e.img) return L[i]; };
  const b = pick(st.leads) || pick(st.bs);
  if (b) return { img: b.e.img, cap: b.e.name, href: '#/e/' + enc(b.e.id), kind: b.lead ? '主打卡池宣傳圖' : '同池卡池宣傳圖' };
  const o = D.outfits.filter(o => o.char === c.n && o.img).pop();
  return o ? { img: o.img, cap: '衣著「' + o.name + '」', href: '#/v/' + enc(o.ver), kind: '衣著公告配圖' } : null;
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
      const art = charArt(D, c, st.get(c.n)), por = artUrl(c.n, 'i0');
      return `<div class="card cc has-art"><a class="cart${por ? ' por a-' + (c.a ? c.a[0] : 'x') : art ? '' : ' ph'}" href="#/c/${enc(c.n)}" tabindex="-1" aria-hidden="true">${por ? `${art ? `<img class="bg" src="${esc(art.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}<img class="fg" src="${por}" alt="" loading="lazy" decoding="async">` : art ? pic(art.img, '') : `<span>${esc([...c.n.replace(/[《》]/g, '')][0])}</span><small>還沒有這位角色的圖</small>`}</a>${aff(c.a, true)}<div><h3><a href="#/c/${enc(c.n)}">${esc(c.n)}</a></h3>${stars(c.r)}</div>
<div class="meta">${liveNow ? '<span class="tag live">卡池中</span>' : ''}${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<span>${esc(c.first)} ${c.how === 'launch' ? '開服' : '登場'}</span>${c.r >= 5 ? `<span>${leads.length ? '主打 ' + leads.length + ' 次' : c.banners.length ? '同池 ' + c.banners.length + ' 次' : '沒上過限時卡池'}</span>` : ''}${ago != null && !liveNow ? `<span>${ago >= 0 ? '上次 ' + ago + ' 天前' : '即將登場'}</span>` : ''}<button class="star" type="button" data-fav="c:${esc(c.n)}" aria-pressed="${fav}" aria-label="收藏${esc(c.n)}">${fav ? '★' : '☆'}</button></div></div>`;
    };
    return `${head('角色圖鑑', '<span class="lede">神秘學家各有來處：一枚靈感，一段年月，一個不肯被暴雨抹去的名字。</span>從維護公告的「新增角色」與每個卡池整理出來。靈感取自公告的括號標示；公測就有的六星從常駐池的自選範圍推定。')}
<div class="filters" role="group" aria-label="星級">${filterChip('r', '', '全部星級', r, D.chars.length)}${[6, 5, 4, 3].map(x => filterChip('r', String(x), x + ' 星', r, D.chars.filter(c => c.r === x).length)).join('')}</div>
<div class="filters" role="group" aria-label="靈感">${filterChip('a', '', '全部靈感', a)}${AFF.map(x => filterChip('a', x, aff(x) + ' ' + x, a)).join('')}${D.chars.some(c => !c.a) ? filterChip('a', 'x', '未標示', a) : ''}</div>
<div class="filters">${filterChip('t', '', '全部', ty)}${filterChip('t', 'ltd', '限定', ty)}${filterChip('t', 'pool', '常駐池', ty)}${filterChip('t', 'fav', '★ 收藏', ty)}
  <select class="field" data-q="s" aria-label="排序"><option value="new"${sort === 'new' ? ' selected' : ''}>新登場在前</option><option value="old"${sort === 'old' ? ' selected' : ''}>早登場在前</option><option value="last"${sort === 'last' ? ' selected' : ''}>最久沒上卡池在前</option><option value="count"${sort === 'count' ? ' selected' : ''}>主打次數多在前</option></select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋角色" aria-label="搜尋角色"><span class="count">${L.length} 位</span></div>
<div class="grid g3">${L.map(card).join('') || empty('沒有符合的角色')}</div>`;
  },
};
