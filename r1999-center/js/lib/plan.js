// 存雨滴規劃：把收入推到每一個未來卡池，算每池能抽幾抽、想抽的池夠不夠。
import { DAY, dayStart, daysBetween } from './time.js';
import { MODEL, upCdf, quantile } from './gacha.js';

/** 收入的預設值（每日、每週、每版本），使用者可以改；數字的依據寫在 about。 */
export const INCOME = {
  daily: 90,             // 每日任務 90 純雨滴
  weekly: 100 + 490,     // 每週任務 100；人工夢遊（每月 1、16 日重置，700）與深眠域（每月，700）折算每週約 490
  perVersion: 2400,      // 每版本的活動、主線、簽到禮與維護補償，社群統計大約 2,000–3,000，取中間
  monthCard: 100,        // 月卡：每日 90 純雨滴＋每月一次 300 粹雨滴，折算每日約 100
  ticketsPerVersion: 12, // 每版本的獨一律（簽到、典當鋪等），社群統計大約 10–20 張
};

/**
 * 推算時間軸。
 * now: 毫秒；stock: {rain, tickets, pity, guaranteed}；inc: 收入；card: 是否有月卡
 * pools: [{id, name, s, e, wish: 0|'up'|'up2'|數字, upRate, spark}] 依開始時間排序
 * versions: 未來版本開始日的毫秒陣列（用來發每版本收入）
 */
export function project({ now, stock, inc, card, pools, versions = [], m = MODEL }) {
  let rain = stock.rain || 0, tickets = stock.tickets || 0, pity = stock.pity || 0, g = !!stock.guaranteed;
  let t = now, verIdx = 0;
  const rows = [], curve = [{ t: now, pulls: pullsOf(rain, tickets, m) }];
  const vlist = versions.filter(v => v > now).sort((a, b) => a - b);
  const earn = until => {
    if (until <= t) return;
    const days = (until - t) / DAY;
    rain += days * (inc.daily + (card ? inc.monthCard : 0)) + days / 7 * inc.weekly;
    while (verIdx < vlist.length && vlist[verIdx] <= until) { rain += inc.perVersion; tickets += inc.ticketsPerVersion; verIdx++; }
    t = until;
  };
  // 依「實際去抽的時間」（卡池結束前一小時）排序，先結束的池先扣
  const atOf = p => Math.max(now, p.e != null ? p.e - 3600e3 : p.s);
  for (const p of pools.slice().sort((a, b) => atOf(a) - atOf(b))) {
    const at = atOf(p);
    earn(at);
    const avail = pullsOf(rain, tickets, m);
    let spend = 0, prob = null, need = null;
    if (p.wish) {
      const k = p.wish === 'up2' ? 2 : 1;
      if (typeof p.wish === 'number') spend = Math.min(avail, p.wish);
      else {
        const cdf = upCdf({ pity, guaranteed: g, k, upRate: p.upRate, spark: p.spark, maxPulls: 2 * k * m.hard + 10 }, m);
        need = { p50: quantile(cdf, 0.5), p90: quantile(cdf, 0.9), max: quantile(cdf, 0.99999) };
        prob = cdf[Math.min(avail, cdf.length - 1)];
        spend = Math.min(avail, need.p50);  // 規劃時用中位數扣
      }
      // 扣除：先用券再用雨滴
      const fromT = Math.min(tickets, spend); tickets -= fromT; rain -= (spend - fromT) * m.cost;
      // 墊抽：用中位數抽完的話，下一池保守地當作重新開始
      if (spend) { pity = 0; g = false; }
    }
    rows.push({ ...p, at, avail, spend, prob, need, left: pullsOf(rain, tickets, m), rainLeft: Math.round(rain), short: p.wish && prob != null ? prob < 0.5 : false });
    curve.push({ t: at, pulls: avail }, { t: at, pulls: pullsOf(rain, tickets, m) });
  }
  return { rows, curve };
}
export const pullsOf = (rain, tickets, m = MODEL) => Math.floor(Math.max(0, rain) / m.cost) + Math.max(0, Math.floor(tickets));

/** 分享連結：把輸入值編進 hash（短而可讀）。 */
export function encodePlan(o) {
  return Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false).map(([k, v]) => k + '=' + encodeURIComponent(Array.isArray(v) ? v.join('.') : v)).join('&');
}
export function decodePlan(s) {
  const o = {};
  for (const kv of (s || '').split('&')) { const [k, v] = kv.split('='); if (k) o[k] = decodeURIComponent(v || ''); }
  return o;
}
export { dayStart, daysBetween };
