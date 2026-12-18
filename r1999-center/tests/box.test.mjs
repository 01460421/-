// 手提箱的模型、分享碼與分析，以及兌換碼解析。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as B from '../js/lib/box.js';
import { index, curVer } from '../js/lib/data.js';

const load = n => JSON.parse(readFileSync(new URL('../data/' + n + '.json', import.meta.url)));
const D = index(Object.fromEntries(['meta', 'vers', 'posts', 'events', 'chars', 'outfits', 'packs'].map(n => [n, load(n)])));
const G = load('game'); G.EQ = Object.fromEntries(G.equips.map(e => [e.id, e]));
const R = B.roster(G, D, curVer(D, Date.parse('2026-12-10T12:00:00+08:00')).cur.id);

test('角色名單與成長上限', () => {
  assert.ok(R.length >= 100);
  const six = G.heroes['6'];
  assert.equal(B.maxIns(six), 3); assert.equal(B.capOf(six, 3), 60); assert.equal(B.maxRes(six), 15);
  const st = B.statAt(six, 3, 60), top = six.stats.find(s => s.ins === 3);
  assert.equal(st.atk, top.atk);
  assert.equal(B.statAt(six, 0, 1).atk, six.stats[0].atk);
  // 台版 4.0 角色在 12/10 還沒開放
  assert.ok(R.find(x => x.n === '德雷克').future);
  assert.ok(!R.find(x => x.n === '6').future);
});

test('預設值與清理', () => {
  const h = G.heroes['6'];
  assert.deepEqual(B.fresh(h, B.DEF_SET), { lv: 60, i: 3, r: 10, p: 0, s: 1 });
  const three = Object.values(G.heroes).find(x => x.r === 3);
  assert.equal(B.fresh(three, B.DEF_SET).i, B.maxIns(three));
  const p = B.sanitize({ id: 'x'.repeat(40), ch: { 6: { i: 9, lv: 99, r: 99, p: 9, s: 99 }, 不存在: { i: 1 } }, eq: { 1501: 9, 9999: 1 }, teams: [{ n: '一二三四五六七八九十十一十二十三', m: [{ c: '6', e: 1501 }, { c: '6' }] }] }, G);
  assert.equal(p.id.length, B.ID_MAX);
  assert.deepEqual(p.ch['6'], { i: 3, lv: 60, r: 15, p: 5, s: h.skins.length - 1 });
  assert.ok(!p.ch['不存在']); assert.equal(p.eq[1501], 5); assert.ok(!p.eq[9999]);
  assert.equal([...p.teams[0].n].length <= B.NAME_MAX, true);
  assert.equal(p.teams[0].m[1].c, null, '同一隊不能重複');
});

test('分享碼來回不失真', async () => {
  const p = B.blank(); p.id = '司辰'; p.ch['6'] = { lv: 50, i: 2, r: 9, p: 1, s: 2 }; p.ch['蘇芙比'] = B.fresh(G.heroes['蘇芙比']);
  p.eq[1501] = 3; p.teams[0].m[0] = { c: '6', e: 1501, e2: null }; p.teams[0].n = '主力';
  const code = await B.encode(p, G);
  assert.match(code, /^S[01]\.[A-Za-z0-9_-]+$/);
  const back = await B.decode(code, G);
  assert.deepEqual(back.ch, p.ch); assert.deepEqual(back.eq, p.eq); assert.equal(back.id, '司辰');
  assert.equal(back.teams[0].n, '主力'); assert.equal(back.teams[0].m[0].c, '6'); assert.equal(back.teams[0].m[0].e, 1501);
  await assert.rejects(() => B.decode('bad', G));
});

test('分析與隊伍報告', () => {
  const p = B.blank();
  for (const n of ['6', '蘇芙比', 'X', '37']) if (G.heroes[n]) p.ch[n] = B.fresh(G.heroes[n]);
  const A = B.analyze(G, R, p);
  assert.equal(A.owned.length, Object.keys(p.ch).length);
  assert.ok(A.pulls6 > 0);
  assert.equal(Object.values(A.ins).reduce((s, v) => s + v, 0), A.owned.length);
  const gap = B.materialGap(G, { ch: { 6: { i: 0, lv: 1, r: 1, p: 0, s: 0 } } }, { ins: 'max', res: 10, only: 'all' });
  assert.equal(gap.length, 3 + 9);
  const t = { n: 't', m: [{ c: '6' }, { c: '蘇芙比' }, { c: null }, { c: null }] };
  const r = B.teamReport(G, p, t, [{ n: '假首領', a: B.ADV[G.heroes['蘇芙比'].aff] }]);
  assert.ok(r.atk > 0); assert.ok(r.notes.some(([, s]) => /空位/.test(s)));
  assert.equal(r.best[0].n, '假首領');
  assert.ok(B.roles(G.heroes['6']).includes('輸出'));
});

test('兌換碼解析', () => {
  const require = createRequire(import.meta.url);
  const { parse } = require('../api/codes.js');
  const html = `<div class="c-article__content"><div>全服兌換碼最終測試日：12/4</div><table><tr><td colspan=3><b>台</b><b>服</b></td></tr><tr><td></td><td>更新日</td><td>兌換期限</td></tr><tr><td>JWQH4D3V</td><td>12/7</td><td>*週一補給福利<br>12/7~12/13</td></tr><tr><td>TOGETHER</td><td>11/6</td><td></td></tr></table><table><tr><td>國際服</td></tr><tr><td>1999GIFT</td><td>-</td><td></td></tr></table></div></article>`;
  const d = parse(html);
  assert.equal(d.tested, '12/4');
  assert.deepEqual(d.servers.tw.map(x => x.code), ['JWQH4D3V', 'TOGETHER']);
  assert.equal(d.servers.tw[0].note, '*週一補給福利 12/7~12/13');
  assert.equal(d.servers.gl[0].date, '');
});
