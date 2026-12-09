// 道具圖鑑：養成材料與貨幣。
import { esc, head, empty, filterChip, itemImg } from '../lib/ui.js';

export const RCOL = ['', '#8d9496', '#5f8f61', '#4f79a8', '#8a62b8', '#c7922f', '#c2563f'];
export const itemTile = it => `<a class="itm r${it.r}" href="#/i/${esc(it.id)}"><span class="itm-i">${it.img ? `<img src="${itemImg(it)}" alt="" loading="lazy" decoding="async">` : ''}</span><b>${esc(it.n)}</b></a>`;
export default {
  needs: ['items'],
  render({ X, q }) {
    const I = X.items, k = q.get('k') || 'mat', r = q.get('r') || '', s = (q.get('q') || '').trim();
    const base = I.filter(it => k === 'all' || (k === 'mat' ? it.mat : k === 'cur' ? it.st === 'cur' : !it.mat && it.st !== 'cur'));
    const L = base.filter(it => (!r || String(it.r) === r) && (!s || (it.n + it.use + it.desc).includes(s))).sort((a, b) => b.r - a.r || String(a.id).localeCompare(String(b.id), 'en', { numeric: true }));
    const rs = [...new Set(base.map(it => it.r))].filter(Boolean).sort((a, b) => b - a);
    return `${head('道具圖鑑', '遊戲裡的養成材料、貨幣與其他道具：說明、用途，以及可以在哪些關卡取得。')}
<div class="filters">${filterChip('k', 'mat', '養成材料', k, I.filter(x => x.mat).length)}${filterChip('k', 'cur', '貨幣', k, I.filter(x => x.st === 'cur').length)}${filterChip('k', 'other', '其他道具', k)}${filterChip('k', 'all', '全部', k, I.length)}</div>
<div class="filters">${filterChip('r', '', '全部稀有度', r)}${rs.map(x => filterChip('r', String(x), '★'.repeat(x), r)).join('')}<input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋道具名稱或說明" aria-label="搜尋道具"><span class="count">${L.length} 個</span></div>
${L.length ? `<div class="itm-grid">${L.map(itemTile).join('')}</div>` : empty('沒有符合的道具')}
<p class="muted small">道具資料取自 GitHub 上的 re1999-data（國服設定表，OpenCC 轉繁體），圖示取自 Reverse-1999-CN-Asset。</p>`;
  },
};
