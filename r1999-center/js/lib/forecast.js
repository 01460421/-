// 版本預測：每一版的開始日照過去的節奏推算。
// 做法和 Sekai Center 的排程預測一樣：每一期只用它「之前」的資料，從幾條候選規則裡挑到那時為止最準的一條去猜，
// 再拿實際日期回測，所以準確度是誠實的（沒有偷看答案）。
import { addDays, daysBetween, weekday } from './time.js';

/** 把日期移到最近的星期四（台版幾乎都在星期四更新）。 */
export function snapThu(iso) {
  const w = weekday(iso), diff = (4 - w + 7) % 7;
  return addDays(iso, diff <= 3 ? diff : diff - 7);
}
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 42; };
const mode = a => { const c = {}; let best = 42, bn = 0; a.forEach(x => { c[x] = (c[x] || 0) + 1; if (c[x] > bn || (c[x] === bn && x > best)) { best = x; bn = c[x]; } }); return best; };
const wk = n => Math.round(n / 7) * 7;

/** 候選規則：每條收「到目前為止的間隔」，回傳下一個間隔（天）。 */
export const RULES = [
  { id: 'last', name: '和上一版一樣長', f: g => g[g.length - 1] },
  { id: 'med6', name: '最近六版的中位數', f: g => wk(median(g.slice(-6))) },
  { id: 'mode8', name: '最近八版最常見的長度', f: g => mode(g.slice(-8).map(wk)) },
  { id: 'six', name: '固定六週（42 天）', f: () => 42 },
];

/**
 * vers: [{id, date}] 依日期排序（含已公布但還沒開始的版本）。
 * 回傳 {backtest:[{id, actual, guess, rule, err}], score:{rule: mae}, best, next:[{n, date, rule, lo, hi}]}
 * 回測從第 minHist 個間隔之後開始；聯動版本（S01、S02）的長度不規則，計入歷史但不單獨評分。
 */
export function forecast(vers, { minHist = 4, ahead = 4, collab = /^S/ } = {}) {
  const dates = vers.map(v => v.date), gaps = [];
  for (let i = 1; i < dates.length; i++) gaps.push(daysBetween(dates[i - 1], dates[i]));
  const err = {}; RULES.forEach(r => { err[r.id] = []; });
  const backtest = [];
  for (let i = minHist; i < gaps.length; i++) {
    const hist = gaps.slice(0, i);
    // 到這一期為止最準的規則
    const pick = bestRule(err);
    const guess = snapThu(addDays(dates[i], pick.f(hist)));
    const actual = dates[i + 1];
    const scored = !collab.test(vers[i].id) && !collab.test(vers[i + 1].id);
    backtest.push({ id: vers[i + 1].id, from: vers[i].id, actual, guess, rule: pick.id, err: daysBetween(actual, guess), scored });
    if (scored) RULES.forEach(r => err[r.id].push(Math.abs(daysBetween(actual, snapThu(addDays(dates[i], r.f(hist)))))));
  }
  const best = bestRule(err);
  const score = Object.fromEntries(RULES.map(r => [r.id, mae(err[r.id])]));
  const scoredRows = backtest.filter(b => b.scored);
  const hit0 = scoredRows.filter(b => b.err === 0).length / (scoredRows.length || 1);
  const hit7 = scoredRows.filter(b => Math.abs(b.err) <= 7).length / (scoredRows.length || 1);
  // 往後推：誤差帶取回測絕對誤差的 80 百分位，越遠越寬
  const absErr = scoredRows.map(b => Math.abs(b.err)).sort((a, b) => a - b);
  const p80 = absErr.length ? absErr[Math.min(absErr.length - 1, Math.floor(absErr.length * 0.8))] : 7;
  const next = []; let g = gaps.slice(), d = dates[dates.length - 1];
  for (let n = 1; n <= ahead; n++) {
    const step = best.f(g);
    d = snapThu(addDays(d, step)); g = g.concat(step);
    const band = Math.max(7, p80) * Math.sqrt(n);
    next.push({ n, date: d, rule: best.id, lo: addDays(d, -Math.round(band)), hi: addDays(d, Math.round(band)) });
  }
  return { backtest, score, best: best.id, hit0, hit7, p80, next, gaps };
}
function mae(a) { return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; }
function bestRule(err) {
  let best = RULES[0], bv = Infinity;
  for (const r of RULES) { const v = mae(err[r.id]); const vv = v == null ? 99 : v; if (vv < bv) { bv = vv; best = r; } }
  return best;
}

/** 版本內的卡池檔期：統計每一版卡池開始日相對版本開始的天數，找出常見的換池日（例如第 21 天）。 */
export function bannerPhases(vers, banners, spanStart) {
  const offs = {};
  for (const b of banners) {
    const v = vers.find(x => x.id === b.ver); if (!v) continue;
    const s = spanStart(b); if (!s) continue;
    const off = daysBetween(v.date, s);
    if (off > 3 && off < 40) offs[off] = (offs[off] || 0) + 1;
  }
  const top = Object.entries(offs).sort((a, b) => b[1] - a[1])[0];
  return { mid: top ? Number(top[0]) : 21, hist: offs };
}
