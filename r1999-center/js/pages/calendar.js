import { KIND, KORDER, curVer } from '../lib/data.js';
import { DAY, isoDay, dayStart, tpe, status, fmtSpan, ymd, addDays } from '../lib/time.js';
import { forecast, bannerPhases } from '../lib/forecast.js';
import { esc, enc, head, filterChip, empty } from '../lib/ui.js';

export default {
  render({ D, q, now }) {
    const { cur, next } = curVer(D, now);
    const k = q.get('k') || '', pred = q.get('pred') !== '0';
    const def = next ? cur.id + ',' + next.id : cur.id;
    const vsel = q.get('v') || def;
    const vs = vsel === 'all' ? D.vers.map(v => v.id) : vsel.split(',');
    let items = D.events.filter(e => vs.includes(e.ver) && e.kind !== 'shop' && (!k || e.kind === k)).map(e => ({ e, sp: D.span(e) })).filter(x => x.sp && x.sp.s != null);
    // 預測的卡池檔期：最後一個已知版本之後的版本，每版前後兩段
    let predBars = [];
    if (pred && (!k || k === 'banner') && (vsel === def || vsel === 'all')) {
      const fc = forecast(D.vers), ph = bannerPhases(D.vers, D.banners, e => { const s = D.span(e); return s && s.raw ? s.raw.s.d : null; });
      const last = D.vers[D.vers.length - 1];
      const starts = [last.date, ...fc.next.map(n => n.date)];
      fc.next.slice(0, vsel === 'all' ? 4 : 1).forEach((n, i) => {
        const vs0 = starts[i + 1], ve = starts[i + 2] || addDays(vs0, 42), mid = addDays(vs0, ph.mid);
        predBars.push({ name: `預測：第 ${i + 1} 個未來版本・前半卡池`, s: dayStart(vs0) + 10 * 3600e3, e: dayStart(mid) + 5 * 3600e3 - 1, tip: `約 ${ymd(vs0)} – ${ymd(mid)}（誤差約 ±${Math.round(Math.max(7, fc.p80) * Math.sqrt(n.n))} 天）` });
        predBars.push({ name: `預測：後半卡池`, s: dayStart(mid) + 5 * 3600e3, e: dayStart(ve) + 5 * 3600e3 - 1, tip: `約 ${ymd(mid)} – ${ymd(ve)}` });
      });
    }
    const kinds = KORDER.filter(x => x !== 'shop' && D.events.some(e => vs.includes(e.ver) && e.kind === x));
    const opts = [[def, next ? `目前與下一版（${cur.id}＋${next.id}）` : `目前（${cur.id}）`], ...D.vers.slice().reverse().map(v => [v.id, `${v.id}「${v.name}」`]), ['all', '全部版本（較寬）']];
    return `${head('活動日曆', '<span class="lede">一個版本攤平在案上，便是一幅長卷；何時起，何時迄，雨落之前，尚可從容。</span>每一版「版本活動一覽」裡有時間的內容排成時間軸。時間是台北時間，「版本更新後」以維護結束計算；斜線條是照過去節奏<a href="#/forecast">預測</a>的卡池檔期。')}
<div class="filters">
  <select class="field" data-q="v" aria-label="範圍">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === vsel ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" id="pred" ${pred ? 'checked' : ''}> 顯示預測檔期</label>
  <span class="count">${items.length} 項</span>
</div>
<div class="filters" role="group" aria-label="類型">${filterChip('k', '', '全部', k)}${kinds.map(x => filterChip('k', x, KIND[x], k, D.events.filter(e => vs.includes(e.ver) && e.kind === x).length)).join('')}</div>
${gantt(items, predBars, now)}`;
  },
  mount(ctx, el) {
    const cb = el.querySelector('#pred');
    if (cb) cb.addEventListener('change', () => ctx.setQ('pred', cb.checked ? '' : '0'));
    const gw = el.querySelector('#gw'), td = gw && gw.querySelector('.g-today');
    if (gw && td) gw.scrollLeft = Math.max(0, td.offsetLeft - gw.clientWidth / 3);
  },
};

export function gantt(items, predBars, now) {
  if (!items.length && !predBars.length) return empty('這個範圍沒有可以排上時間軸的活動');
  const ends = items.map(x => x.sp.e || x.sp.s + 14 * DAY).concat(predBars.map(p => p.e));
  const s0 = Math.min(...items.map(x => x.sp.s).concat(predBars.map(p => p.s))), e0 = Math.max(...ends);
  const from = dayStart(isoDay(s0)), to = dayStart(isoDay(e0)) + DAY;
  const days = Math.round((to - from) / DAY), px = days > 240 ? 8 : days > 110 ? 15 : 26, W = days * px;
  const x = m => (m - from) / DAY * px;
  let headH = '';
  for (let i = 0; i < days; i++) {
    const d = tpe(from + i * DAY), dd = d.getUTCDate(), m1 = dd === 1 || i === 0, step = px >= 26 ? 1 : px >= 15 ? 7 : 0;
    const nearM = !m1 && step > 1 && (dd <= 3 || (() => { const n = tpe(from + (i + 2) * DAY).getUTCDate(); return n <= 2 && i + 2 < days; })());
    if (m1 || (step && i % step === 0 && !nearM)) headH += `<span class="g-tick${m1 ? ' m' : ''}" style="left:${i * px}px">${m1 ? (d.getUTCMonth() + 1) + '月 ' : ''}${px >= 15 || m1 ? dd : ''}</span>`;
  }
  const groups = KORDER.map(k => [k, items.filter(i => i.e.kind === k)]).filter(g => g[1].length);
  const pack = L => { const rows = []; L.sort((a, b) => a.s - b.s).forEach(it => { let r = rows.find(r => r.end + DAY / 4 <= it.s); if (!r) { r = { end: 0, list: [] }; rows.push(r); } r.list.push(it); r.end = it.end || to; }); return rows; };
  const barHtml = (it, cls, href, label, tip) => { const a = Math.max(0, x(it.s)), b = Math.min(W, x(it.end || to)); return `<a class="g-bar ${cls}" ${href ? `href="${href}"` : 'tabindex="-1"'} style="left:${a.toFixed(1)}px;width:${Math.max(px, b - a).toFixed(1)}px" title="${esc(tip)}"><span>${esc(label)}</span></a>`; };
  let body = groups.map(([k, L]) => `<div class="g-group"><span class="gl">${KIND[k]}（${L.length}）</span>${pack(L.map(i => ({ ...i, s: i.sp.s, end: i.sp.e }))).map(r => `<div class="g-row">${r.list.map(it => barHtml(it, `k-${k}${it.end ? '' : ' open'}${status(it.sp, now) === 'done' ? ' done' : ''}`, '#/e/' + enc(it.e.id), it.e.name, it.e.name + (it.e.sub ? '・' + it.e.sub : '') + '｜' + fmtSpan(it.sp.raw))).join('')}</div>`).join('')}</div>`).join('');
  if (predBars.length) body += `<div class="g-group"><span class="gl">預測檔期</span>${pack(predBars.map(p => ({ ...p, end: p.e }))).map(r => `<div class="g-row">${r.list.map(p => barHtml(p, 'pred', '#/forecast', p.name, p.name + '｜' + p.tip)).join('')}</div>`).join('')}</div>`;
  const today = now >= from && now <= to ? `<div class="g-today" style="left:${x(now).toFixed(1)}px"></div>` : '';
  return `<div class="gantt-wrap" id="gw"><div class="gantt" style="width:${W}px"><div class="g-head">${headH}</div><div class="g-body">${today}${body}</div></div></div>
<div class="legend"><span><i style="background:color-mix(in srgb,var(--accent) 26%,var(--card));border-color:var(--accent)"></i>卡池</span><span><i style="background:color-mix(in srgb,var(--rain) 22%,var(--card));border-color:var(--rain)"></i>主線・活動正篇</span><span><i style="background:color-mix(in srgb,var(--ok) 18%,var(--card));border-color:var(--ok)"></i>限時活動</span><span><i style="background:color-mix(in srgb,var(--a-spirit) 16%,var(--card));border-color:var(--a-spirit)"></i>福利・簽到・點唱機</span><span><i style="border-style:dashed;border-color:var(--accent)"></i>預測</span><span>金線＝現在</span></div>`;
}
