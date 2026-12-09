// node --test tests/：純函式的測試（機率、時間、預測、規劃、搜尋），不需要瀏覽器。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODEL, p6At, sixDist, expectedPerSix, upCdf, quantile, meanFromCdf, simulate, rngFrom } from '../js/lib/gacha.js';
import { pointMs, spanOf, status, dur, addDays, weekday, daysBetween } from '../js/lib/time.js';
import { forecast, snapThu, bannerPhases } from '../js/lib/forecast.js';
import { project, pullsOf, encodePlan, decodePlan, INCOME } from '../js/lib/plan.js';
import { index, curVer, BGROUP } from '../js/lib/data.js';

const load = n => JSON.parse(readFileSync(new URL('../data/' + n + '.json', import.meta.url)));
const D = index(Object.fromEntries(['meta', 'vers', 'posts', 'events', 'chars', 'outfits', 'packs'].map(n => [n, load(n)])));

test('六星機率：基礎、軟保底、天井', () => {
  assert.equal(p6At(1), 0.015); assert.equal(p6At(60), 0.015);
  assert.ok(Math.abs(p6At(61) - 0.04) < 1e-12); assert.ok(Math.abs(p6At(69) - 0.24) < 1e-12); assert.equal(p6At(70), 1);
  const d = sixDist(); assert.ok(Math.abs(d.reduce((s, x) => s + x, 0) - 1) < 1e-12);
  assert.ok(Math.abs(expectedPerSix() - 42.39) < 0.01, '平均 42.39 抽（綜合 2.36%）');
});
test('UP：50% 加大保底，最多 140 抽，平均約 63.6', () => {
  const c = upCdf({ maxPulls: 160 });
  assert.equal(quantile(c, 1 - 1e-9), 140);
  assert.ok(Math.abs(meanFromCdf(c) - 63.58) < 0.05);
  assert.ok(c.every((x, i) => i === 0 || x >= c[i - 1] - 1e-12), 'CDF 單調遞增');
  const g = upCdf({ guaranteed: true, maxPulls: 80 }); assert.equal(quantile(g, 1 - 1e-9), 70, '大保底中最多 70 抽');
  const p = upCdf({ pity: 69, guaranteed: true, maxPulls: 5 }); assert.equal(p[1], 1, '墊 69 抽＋大保底，下一抽必出 UP');
  const s = upCdf({ spark: 200, maxPulls: 210 }); assert.ok(s[200] > 0.999999);
  const two = upCdf({ k: 2, maxPulls: 300 }); assert.equal(quantile(two, 1 - 1e-9), 280);
});
test('模擬：大量抽卡的六星比例接近 2.36%，種子可重現', () => {
  const a = simulate(200000, {}, rngFrom(7)), n6 = a.pulls.filter(p => p.r === 6).length / 200000;
  assert.ok(Math.abs(n6 - 0.0236) < 0.002, '六星比例 ' + n6);
  assert.ok(a.pulls.every((p, i) => p.r !== 6 || p.at <= 70));
  const b = simulate(50, {}, rngFrom(3)), c = simulate(50, {}, rngFrom(3));
  assert.deepEqual(b, c);
  const f = simulate(10, { fresh: true }, () => 0.99); assert.equal(f.pulls[9].r, 5, '前 10 抽保底五星');
});
test('時間：台北時間、版本更新後、結束到那一分鐘', () => {
  const v = { maint: { ed: '2026-11-05', e: '10:00' } };
  assert.equal(pointMs({ d: '2026-11-05', after: true }, v), Date.parse('2026-11-05T10:00:00+08:00'));
  assert.equal(pointMs({ d: '2026-11-26', t: '04:59' }, v, true), Date.parse('2026-11-26T04:59:59+08:00'));
  const sp = spanOf({ spans: [{ s: { d: '2026-11-05', after: true }, e: { d: '2026-11-26', t: '04:59' } }] }, v);
  assert.equal(status(sp, Date.parse('2026-11-10T00:00:00+08:00')), 'live');
  assert.equal(status(sp, Date.parse('2026-11-27T00:00:00+08:00')), 'done');
  assert.equal(status(spanOf({ spans: [{ s: { d: '2026-11-05' }, e: null }] }), Date.parse('2030-01-01')), 'live', '沒有結束時間＝常駐');
  assert.equal(dur(3 * 864e5 + 5), '3 天'); assert.equal(dur(90 * 60e3), '1 小時');
  assert.equal(weekday('2026-12-17'), 4); assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(daysBetween('2026-11-05', '2026-12-17'), 42);
});
test('預測：移到星期四、回測不偷看答案、往後推四版', () => {
  assert.equal(snapThu('2026-12-18'), '2026-12-17'); assert.equal(snapThu('2026-12-15'), '2026-12-17'); assert.equal(snapThu('2026-12-17'), '2026-12-17');
  const fc = forecast(D.vers);
  assert.equal(fc.next.length, 4);
  fc.next.forEach(n => assert.equal(weekday(n.date), 4));
  assert.ok(fc.next[0].date > D.vers[D.vers.length - 1].date);
  // 回測：拿掉未來的版本，前面幾期的預測不應該改變（只用過去的資料）
  const cut = forecast(D.vers.slice(0, 20));
  cut.backtest.forEach((b, i) => assert.equal(b.guess, fc.backtest[i].guess));
  assert.ok(fc.hit7 > 0.5, '一週內命中率 ' + fc.hit7);
  const ph = bannerPhases(D.vers, D.banners, e => { const s = D.span(e); return s && s.raw ? s.raw.s.d : null; });
  assert.ok(ph.mid >= 14 && ph.mid <= 28, '換池日 ' + ph.mid);
});
test('規劃：收入推算、扣抽、分享連結', () => {
  const now = Date.parse('2026-12-09T12:00:00+08:00');
  const r = project({ now, stock: { rain: 1800, tickets: 5 }, inc: { daily: 180, weekly: 0, perVersion: 0, monthCard: 0, ticketsPerVersion: 0 }, card: false,
    pools: [{ id: 'a', s: now, e: now + 10 * 864e5, wish: 10 }, { id: 'b', s: now + 10 * 864e5, e: now + 20 * 864e5, wish: 'up' }] });
  assert.equal(pullsOf(1800, 5), 15);
  assert.equal(r.rows[0].avail, 15 + 9, '10 天每天 1 抽（減去結束前 1 小時）');
  assert.equal(r.rows[0].spend, 10);
  assert.ok(r.rows[1].prob > 0 && r.rows[1].prob < 1);
  const q = encodePlan({ rain: 100, w: ['a~up', 'b~10'], card: 0 });
  assert.deepEqual(decodePlan(q), { rain: '100', w: 'a~up.b~10', card: '0' });
  const perVer = (42 * INCOME.daily + 6 * INCOME.weekly + INCOME.perVersion) / 180 + INCOME.ticketsPerVersion;
  assert.ok(perVer > 55 && perVer < 100, '預設收入每版約 ' + perVer.toFixed(0) + ' 抽');
});
test('資料：索引、目前版本、卡池分類', () => {
  assert.ok(D.vers.length >= 30 && D.banners.length >= 100 && D.chars.length >= 100);
  const { cur, next } = curVer(D, Date.parse('2026-12-09T12:00:00+08:00'));
  assert.equal(cur.id, '3.9'); assert.equal(next.id, '4.0');
  assert.ok(D.banners.every(b => b.ver in D.VER));
  assert.ok(D.chars.every(c => c.first in D.VER));
  assert.ok(Object.values(BGROUP).some(f => D.banners.filter(b => f(b.btype || '')).length > 10));
  for (const e of D.events) { const sp = D.span(e); if (sp && sp.e) assert.ok(sp.e > sp.s, e.id + ' 結束早於開始'); }
});
