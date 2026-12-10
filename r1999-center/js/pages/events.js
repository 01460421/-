import { KIND, KORDER, curVer } from '../lib/data.js';
import { status } from '../lib/time.js';
import { esc, evRow, filterChip, head, empty } from '../lib/ui.js';

export default {
  render({ D, q, now }) {
    const { cur, next } = curVer(D, now);
    const k = q.get('k') || '', st = q.get('st') || '', s = (q.get('q') || '').trim();
    const def = next ? cur.id + ',' + next.id : cur.id, vsel = q.get('v') || def;
    const vs = vsel === 'all' ? null : vsel.split(',');
    const words = s.split(/\s+/).filter(Boolean);
    const hay = e => e.name + (e.sub || '') + (e.desc || '') + (e.rewards || []).join('') + (e.chars || []).map(c => c.n).join('') + (e.cond || '');
    const pool = D.events.filter(e => (!vs || vs.includes(e.ver)) && (!k || e.kind === k) && words.every(w => hay(e).includes(w)))
      .map(e => ({ e, sp: D.span(e) })).filter(x => !st || status(x.sp, now) === st)
      .sort((a, b) => (b.sp ? b.sp.s : 0) - (a.sp ? a.sp.s : 0));
    const base = D.events.filter(e => !vs || vs.includes(e.ver));
    const opts = [[def, next ? `目前與下一版（${cur.id}＋${next.id}）` : `目前（${cur.id}）`], ...D.vers.slice().reverse().map(v => [v.id, `${v.id}「${v.name}」`]), ['all', '全部版本']];
    return `${head('活動列表', '<span class="lede">一版之中，事有先後，賞有輕重；逐條列下，免得與它錯身。</span>從每一版「版本活動一覽」拆出來的活動、卡池、福利與系統。點一項看時間、條件、獎勵與出處。')}
<div class="filters">
  <select class="field" data-q="v" aria-label="版本">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === vsel ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
  <input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋活動、獎勵、角色" aria-label="搜尋活動">
  <span class="count">${pool.length} 項</span>
</div>
<div class="filters" role="group" aria-label="狀態">${filterChip('st', '', '全部狀態', st)}${filterChip('st', 'live', '進行中', st)}${filterChip('st', 'soon', '即將開始', st)}${filterChip('st', 'done', '已結束', st)}</div>
<div class="filters" role="group" aria-label="類型">${filterChip('k', '', '全部類型', k)}${KORDER.filter(x => base.some(e => e.kind === x)).map(x => filterChip('k', x, KIND[x], k, base.filter(e => e.kind === x).length)).join('')}</div>
${pool.length ? `<div class="list">${pool.slice(0, 400).map(x => evRow(D, x.e, now, x.sp)).join('')}</div>${pool.length > 400 ? '<p class="small muted">只列前 400 項。</p>' : ''}` : empty('沒有符合的活動')}`;
  },
};
