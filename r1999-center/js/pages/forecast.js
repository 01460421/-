import { forecast, RULES, bannerPhases } from '../lib/forecast.js';
import { ymd, md, addDays, dayStart, isoDay } from '../lib/time.js';
import { esc, head, sec, pct, lineChart } from '../lib/ui.js';

const away = ms => ms <= 0 ? '已開始' : Math.ceil(ms / 864e5) + ' 天';
export default {
  render({ D, now }) {
    const fc = forecast(D.vers);
    const ph = bannerPhases(D.vers, D.banners, e => { const s = D.span(e); return s && s.raw ? s.raw.s.d : null; });
    const rname = id => (RULES.find(r => r.id === id) || {}).name || id;
    const last = D.vers[D.vers.length - 1];
    const scored = fc.backtest.filter(b => b.scored);
    // 圖：每一期的誤差
    const pts = scored.map((b, i) => [i, b.err]);
    const maxE = Math.max(14, ...scored.map(b => Math.abs(b.err)));
    const chart = lineChart({ w: 720, h: 180, xMin: 0, xMax: Math.max(1, pts.length - 1), yMin: -maxE, yMax: maxE, series: [{ pts, cls: 'ln' }], yTicks: [[-maxE, '-' + maxE + ' 天'], [0, '0'], [maxE, '+' + maxE + ' 天']], xTicks: scored.filter((b, i) => i % 4 === 0).map(b => [scored.indexOf(b), b.id]) });
    const starts = [last.date, ...fc.next.map(n => n.date)];
    return `${head('版本預測', `<span class="lede">暴雨有期，版本亦有期；舊曆翻得夠多，下一頁的日子便隱約可辨。</span>台版幾乎都在星期四更新，一版多半五週或六週。每一期只用它之前的資料，從 ${RULES.length} 條規則裡挑當時最準的一條，猜下一版的開始日，再和實際日期比對。命中率就是這樣一期一期算出來的。`)}
<div class="card"><div class="kpi">
  <div><b>${pct(fc.hit0)}</b><span>猜中確切日期</span></div>
  <div><b>${pct(fc.hit7)}</b><span>誤差在一週以內</span></div>
  <div><b>±${fc.p80} 天</b><span>八成的誤差在這之內</span></div>
  <div><b>${esc(rname(fc.best))}</b><span>目前最準的規則</span></div>
</div></div>
${sec('接下來的版本', `<div class="tbl"><table><thead><tr><th>版本</th><th>預測開始</th><th>可能範圍</th><th>預測的卡池檔期</th><th>距今</th></tr></thead><tbody>
<tr><td><b>${esc(last.id)}「${esc(last.name)}」</b></td><td class="num">${ymd(last.date)}</td><td><span class="tag ${last.guess ? '' : 'live'}">${last.guess ? '官方活動一覽已公布' : '官方已公布'}</span></td><td class="small">前半 ${md(last.date)} 起，後半約 ${md(addDays(last.date, ph.mid))} 起</td><td class="num">${away(dayStart(last.date) - now)}</td></tr>
${fc.next.map((n, i) => `<tr><td>第 ${n.n} 個未來版本<span class="tag pred">預測</span></td><td class="num"><b>${ymd(n.date)}</b>（四）</td><td class="small num">${md(n.lo)} – ${md(n.hi)}</td><td class="small">前半 ${md(n.date)} 起，後半約 ${md(addDays(n.date, ph.mid))} 起，到 ${md(starts[i + 2] || addDays(n.date, 42))}</td><td class="num">${away(dayStart(n.date) - now)}</td></tr>`).join('')}
</tbody></table></div>
<p class="small muted">卡池多半在版本第 ${ph.mid} 天換檔，所以每版分前後兩段。越遠的版本誤差越大。官方公告後改用公告日期。</p>`)}
${sec('各規則的回測成績', `<div class="tbl"><table><thead><tr><th>規則</th><th class="num">平均誤差</th><th></th></tr></thead><tbody>${RULES.map(r => `<tr class="${r.id === fc.best ? 'cur' : ''}"><td>${esc(r.name)}</td><td class="num">${fc.score[r.id] == null ? '—' : fc.score[r.id].toFixed(1) + ' 天'}</td><td>${r.id === fc.best ? '<span class="tag live">採用</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`, '聯動版本長度不規則，不計分')}
${sec('逐期回測', `<div class="card">${chart}<p class="small muted">每一期預測和實際的差距（正＝猜得太晚、負＝猜得太早）。</p></div>
<div class="tbl" style="margin-top:12px"><table><thead><tr><th>版本</th><th>實際開始</th><th>當時的預測</th><th class="num">誤差</th><th>用的規則</th></tr></thead><tbody>${fc.backtest.slice().reverse().map(b => `<tr><td>${esc(b.id)}${b.scored ? '' : ' <span class="tag">不計分</span>'}</td><td class="num">${ymd(b.actual)}</td><td class="num">${ymd(b.guess)}</td><td class="num ${b.err === 0 ? 'pill-ok' : Math.abs(b.err) <= 7 ? 'pill-mid' : 'pill-bad'}">${b.err > 0 ? '+' : ''}${b.err} 天</td><td class="small">${esc(rname(b.rule))}</td></tr>`).join('')}</tbody></table></div>`)}
${sec('版本長度的分布', `<div class="chs">${Object.entries(fc.gaps.reduce((o, g) => { o[g] = (o[g] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<span class="tag">${g} 天 × ${n}</span>`).join('')}</div>`)}`;
  },
};
