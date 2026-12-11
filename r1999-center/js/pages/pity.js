import { MODEL, upCdf, quantile, meanFromCdf, sixDist, expectedPerSix, p6At } from '../lib/gacha.js';
import { esc, head, sec, pct, lineChart, filterChip } from '../lib/ui.js';

export default {
  render({ q }) {
    const pity = Math.max(0, Math.min(69, parseInt(q.get('pity') || '0', 10) || 0));
    const g = q.get('g') === '1', k = Math.max(1, Math.min(6, parseInt(q.get('k') || '1', 10) || 1));
    const up = q.get('up') === '2' ? 2 : 1, spark = q.get('spark') === '1';
    const have = Math.max(0, parseInt(q.get('have') || '0', 10) || 0);
    const upRate = up === 2 ? MODEL.upRate2 : MODEL.upRate;
    const max = Math.max(200, k * 2 * MODEL.hard + 10);
    const cdf = upCdf({ pity, guaranteed: g, k, upRate, spark: spark ? 200 : 0, sparkHave: spark ? Math.min(199, have) : 0, maxPulls: max });
    const qs = [0.25, 0.5, 0.75, 0.9, 0.99].map(x => [x, quantile(cdf, x)]);
    const worst = quantile(cdf, 1 - 1e-9);
    const chart = lineChart({ w: 720, h: 220, xMin: 0, xMax: max, yMin: 0, yMax: 1, series: [{ pts: cdf.map((p, n) => [n, p]), cls: 'ln' }], yTicks: [[0, '0%'], [0.5, '50%'], [1, '100%']], xTicks: [0, 70, 140, 210, 280, 350, 420].filter(x => x <= max).map(x => [x, x + ' 抽']), marks: [{ x: qs[1][1] }, { x: qs[3][1], cls: 'ok' }] });
    const dist = sixDist(), maxD = Math.max(...dist);
    const distChart = lineChart({ w: 720, h: 150, xMin: 1, xMax: 70, yMin: 0, yMax: maxD, series: [{ pts: dist.slice(1).map((p, i) => [i + 1, p]), cls: 'ar', area: true }], xTicks: [1, 10, 20, 30, 40, 50, 60, 70].map(x => [x, x]), yTicks: [[0, '0'], [maxD, pct(maxD, 0)]] });
    const num = (key, val, lab, min, mx) => `<label>${lab}<input class="field" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-q="${key}" value="${val}" aria-describedby="rng-${key}"><small id="rng-${key}" class="muted">${min}–${mx}</small></label>`;
    return `${head('保底計算', '<span class="lede">機率不說話，卻從不失約；把抽數畫成一條曲線，僥倖與安穩各佔幾分，心裡便有了數。</span>照官方的機率和保底規則，直接算出每一抽抽到 UP 的機率，不是跑模擬。填你現在墊了幾抽、上一個六星有沒有歪。')}
<div class="card"><div class="form">
  ${num('pity', pity, '目前已墊抽數（距上一個六星）', 0, 69)}
  ${num('k', k, '想抽到幾個 UP', 1, 6)}
  ${spark ? num('have', have, '手上已有的兌換道具（個）', 0, 199) : ''}
</div>
<div class="filters" style="margin-top:12px">${filterChip('up', '1', '單 UP 池（50%）', String(up))}${filterChip('up', '2', '雙 UP／自選池（70%）', String(up))}
  ${filterChip('g', '', '上一個六星沒歪', g ? '1' : '')}${filterChip('g', '1', '上一個六星歪了（大保底）', g ? '1' : '')}
  ${filterChip('spark', '', '沒有兌換', spark ? '1' : '')}${filterChip('spark', '1', '限定徵集：200 抽可兌換', spark ? '1' : '')}</div></div>
<div class="card" style="margin-top:12px"><div class="kpi">
  ${qs.map(([x, n]) => `<div><b>${n == null ? '—' : n}</b><span>${pct(x)} 的機率在這之內</span></div>`).join('')}
  <div><b>${meanFromCdf(cdf).toFixed(1)}</b><span>平均抽數</span></div>
  <div><b>${worst}</b><span>最壞情況</span></div>
  <div><b>${Math.round(meanFromCdf(cdf) * MODEL.cost).toLocaleString()}</b><span>平均需要的雨滴</span></div>
</div></div>
${sec('抽到的機率', `<div class="card">${chart}<p class="small muted">紅色虛線＝五成，綠色虛線＝九成。</p></div>`)}
${sec('對照表', `<div class="tbl"><table><thead><tr><th class="num">抽數</th><th class="num">雨滴</th><th class="num">達成機率</th></tr></thead><tbody>${[10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 250, 280].filter(n => n <= max).map(n => `<tr><td class="num">${n}</td><td class="num">${(n * MODEL.cost).toLocaleString()}</td><td class="num">${pct(cdf[n], 1)}</td></tr>`).join('')}</tbody></table></div>`)}
${sec('規則', `<div class="card"><ul style="margin:0;padding-left:18px">
<li>六星基礎機率 ${pct(MODEL.base6, 1)}，五星 ${pct(MODEL.base5, 1)}。連續 ${MODEL.softStart} 抽沒有六星，第 ${MODEL.softStart + 1} 抽起是 ${pct(p6At(MODEL.softStart + 1), 0)}，之後每抽再加 ${pct(MODEL.softStep, 1)}；第 ${MODEL.hard} 抽必出六星。平均 ${expectedPerSix().toFixed(2)} 抽出一個六星（綜合機率 ${pct(1 / expectedPerSix(), 2)}）。</li>
<li>單 UP 限定池：出六星時 50% 是 UP，歪了的話下一個六星必定是 UP，所以最多 ${2 * MODEL.hard} 抽。雙 UP 與自選池：70% 是 UP 之一。</li>
<li>同類型的限時卡池共用墊抽數；常駐池、聯動池與特殊卡池各算各的，有些會在卡池結束時清空。實際以遊戲內的機率公示為準。</li>
<li>週年、度朔、巡遊等「限定徵集」每抽給一個兌換道具，200 個可以在限定商店換 UP 角色；卡池結束時沒用完的會失效。</li>
</ul></div>`)}
${sec('單次出六星需要的抽數分布', `<div class="card">${distChart}<p class="small muted">前 60 抽每抽 1.5%，第 61 抽起逐抽提高，第 70 抽必出。</p></div>`)}`;
  },
};
