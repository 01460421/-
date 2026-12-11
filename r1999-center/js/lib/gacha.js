// 徵集（抽卡）的機率模型：保底、UP 機率、大保底、兌換（spark）。
// 數值集中在 MODEL；精確分布用動態規劃算，不靠模擬。
export const MODEL = {
  cost: 180,            // 每抽的雨滴
  base6: 0.015,         // 六星基礎機率
  base5: 0.085,         // 五星基礎機率
  softStart: 60,        // 連續 60 抽沒出六星，第 61 抽起機率上升：第 61 抽 4%，之後每抽 +2.5%
  softStep: 0.025,      // 每抽增加的六星機率（第 61 抽 = 1.5% + 2.5% = 4%）
  base4: 0.40, base3: 0.45, base2: 0.05,
  hard: 70,             // 第幾抽必定六星
  upRate: 0.5,          // 出六星時是 UP 角色的機率（單 UP 限定池）
  upRate2: 0.7,         // 雙 UP 池：出六星時是兩位 UP 之一的機率（台版公告原文）
  guarantee: true,      // 歪了之後，下一個六星必定是 UP
  spark: 0,             // 幾抽可以直接兌換 UP 角色（0 = 沒有）；巡遊、週年、度朔等「限定徵集」是 200（每抽給 1 個兌換道具）
  first10: true,        // 每個卡池的前 10 抽必出至少一個五星以上
  src: [],              // 來源，由 data 載入時填
};

/** 第 n 抽（距上一個六星已經 n-1 抽沒出）出六星的機率。 */
export function p6At(n, m = MODEL) {
  if (n >= m.hard) return 1;
  if (n <= m.softStart) return m.base6;
  return Math.min(1, m.base6 + (n - m.softStart) * m.softStep);
}

/** 一次出六星所需抽數的分布：dist[n] = 剛好第 n 抽出六星的機率。 */
export function sixDist(m = MODEL) {
  const d = [0]; let alive = 1;
  for (let n = 1; n <= m.hard; n++) { const p = p6At(n, m); d.push(alive * p); alive *= 1 - p; }
  return d;
}
export function expectedPerSix(m = MODEL) { return sixDist(m).reduce((s, p, n) => s + p * n, 0); }

/**
 * 從目前狀態出發，抽 N 抽之內拿到至少 k 個 UP 六星的機率曲線。
 * opt: {pity: 已經墊了幾抽, guaranteed: 下一個六星是否必定 UP, upRate, maxPulls, k, spark, sparkHave}
 * 回傳 cdf[N]（N = 0..maxPulls）。兌換：累計 spark 抽數就可以換一個 UP（換到 k 個為止）。
 */
export function upCdf(opt = {}, m = MODEL) {
  const k = opt.k || 1, max = opt.maxPulls || 400, up = opt.upRate != null ? opt.upRate : m.upRate;
  const spark = opt.spark != null ? opt.spark : m.spark, have = opt.sparkHave || 0;
  // 狀態：pity（0..hard-1）× 保底旗標 × 已得 UP 數（0..k）
  const H = m.hard, P = new Float64Array(H * 2 * (k + 1));
  const idx = (c, g, j) => (j * 2 + g) * H + c;
  P[idx(Math.min(opt.pity || 0, H - 1), opt.guaranteed ? 1 : 0, 0)] = 1;
  const cdf = [k === 0 ? 1 : 0];
  for (let n = 1; n <= max; n++) {
    const Q = new Float64Array(P.length);
    for (let j = 0; j <= k; j++) for (let g = 0; g < 2; g++) for (let c = 0; c < H; c++) {
      const pr = P[idx(c, g, j)]; if (!pr) continue;
      if (j === k) { Q[idx(0, 0, k)] += pr; continue; }
      const p = p6At(c + 1, m);
      // 沒出六星
      if (p < 1) Q[idx(c + 1, g, j)] += pr * (1 - p);
      // 出六星
      const pu = g ? 1 : up;
      Q[idx(0, 0, j + 1)] += pr * p * pu;
      if (pu < 1) Q[idx(0, m.guarantee ? 1 : 0, j)] += pr * p * (1 - pu);
    }
    P.set(Q);
    let got = 0; for (let g = 0; g < 2; g++) for (let c = 0; c < H; c++) got += P[idx(c, g, k)];
    // 兌換：抽滿 spark 的倍數時，可以把沒抽到的那一個換掉
    if (spark > 0) {
      const sparks = Math.floor((n + have) / spark);
      if (sparks >= 1) got = sparkAdjust(P, idx, H, k, sparks);
    }
    cdf.push(Math.min(1, got));
  }
  return cdf;
}
function sparkAdjust(P, idx, H, k, sparks) {
  // 已得 j 個、再換 sparks 個 → 至少 k 個
  let got = 0;
  for (let j = 0; j <= k; j++) if (j + sparks >= k) for (let g = 0; g < 2; g++) for (let c = 0; c < H; c++) got += P[idx(c, g, j)];
  return got;
}
/** cdf 的分位數：要抽幾抽才有 q 的機率達成。 */
export const quantile = (cdf, q) => { const i = cdf.findIndex(x => x >= q); return i < 0 ? null : i; };
export const meanFromCdf = cdf => { let s = 0; for (let n = 1; n < cdf.length; n++) s += 1 - cdf[n - 1]; return s; };

/** 模擬：給定亂數來源，抽 N 抽，回傳每一抽的結果。供抽卡模擬器使用。 */
export function simulate(N, state = {}, rng = Math.random, m = MODEL, upRate) {
  let pity = state.pity || 0, g = !!state.guaranteed, sparkPts = state.spark || 0;
  const out = [], u = upRate != null ? upRate : m.upRate;
  for (let i = 0; i < N; i++) {
    pity++; sparkPts++;
    const p = p6At(pity, m), r = rng();
    let rar;
    const rest = 1 - m.base6 - m.base5, r2 = rng();
    if (r < p) rar = 6; else if (r < p + m.base5) rar = 5; else rar = r2 < m.base4 / rest ? 4 : r2 < (m.base4 + m.base3) / rest ? 3 : 2;
    // 前 10 抽保底五星：第 10 抽還沒出五星以上就改成五星
    // done：這個卡池已經抽過幾抽；had5：那幾抽裡出過五星以上沒有。單抽十次和一次十連的保底要一樣。
    const done = state.done != null ? state.done : state.fresh ? 0 : 99;
    if (m.first10 && done + i === 9 && !state.had5 && !out.some(x => x.r >= 5) && rar < 5) rar = 5;
    let isUp = false;
    if (rar === 6) { isUp = g || rng() < u; g = !isUp && m.guarantee; out.push({ r: 6, up: isUp, at: pity }); pity = 0; }
    else out.push({ r: rar });
  }
  return { pulls: out, state: { pity, guaranteed: g, spark: sparkPts } };
}

/** 可重現的亂數（mulberry32），測試與分享連結用。 */
export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
