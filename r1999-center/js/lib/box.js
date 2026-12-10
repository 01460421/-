// 司辰的手提箱：持有角色、心相、編隊的資料模型，分享碼，以及給「箱子診斷」與「編隊室」用的分析。
// 全部是純函式（除了 ws 的讀寫），方便測試；資料只存在本機，分享碼也只放在網址裡。
import { expectedPerSix, MODEL } from './gacha.js';

export const ADV = { 獸: '木', 木: '星', 星: '岩', 岩: '獸', 靈: '智', 智: '靈' }; // 攻方 → 被克制的一方
export const AFFS = ['星', '木', '岩', '獸', '靈', '智'];
export const TEAM_MAX = 8, TEAM_DEF = 4, NAME_MAX = 12, ID_MAX = 20;
export const TWIN = { hero: '雙生舞伶', a: 1571, b: 1572 }; // 雙生舞伶可以同時裝「藝術原子能」與「科學編舞法」

/* ---------- 角色表與成長上限 ---------- */
export const verNum = v => { const [a, b] = String(v || '0').split('.').map(Number); return (a || 0) * 100 + (b || 0); };
/** 角色名單：遊戲資料裡有的角色 × 台版登場資訊。future = 台版還沒開放。 */
export function roster(G, D, curV) {
  const cv = verNum(curV);
  return Object.entries(G.heroes).map(([n, h]) => {
    const c = D.CHR[n] || null;
    return { n, h, c, r: h.r, a: h.aff, dmg: h.dmg, gid: h.gid, en: h.en || '', first: c ? c.first : '', future: !c || verNum(c.first) > cv };
  }).sort((x, y) => y.r - x.r || verNum(y.first || '99') - verNum(x.first || '99') || x.n.localeCompare(y.n, 'zh-Hant'));
}
export const maxIns = h => Math.max(...h.stats.map(s => s.ins));
export const capOf = (h, ins) => Math.max(...h.stats.filter(s => s.ins === ins).map(s => s.lv), 1);
export const maxRes = h => h.reson.length ? h.reson[h.reson.length - 1].lv : 1;
export const skinIdx = (h, i) => Math.max(0, Math.min(h.skins.length - 1, i | 0));

/** 估算基礎數值（不含共鳴、心相、塑造）：資料只有每個洞悉的滿級數值，中間用線性內插。 */
const STAT_KEYS = ['hp', 'atk', 'def', 'mdef'];
export function statAt(h, ins, lv) {
  const row = (i, l) => h.stats.find(s => s.ins === i && s.lv === l);
  const cap = capOf(h, ins);
  lv = Math.max(1, Math.min(cap, lv | 0));
  let lo, hi, t;
  if (ins === 0) { lo = row(0, 1); hi = row(0, cap); t = cap > 1 ? (lv - 1) / (cap - 1) : 1; }
  else { lo = row(ins - 1, capOf(h, ins - 1)); hi = row(ins, cap); t = cap > 1 ? (lv - 1) / (cap - 1) : 1; }
  if (!lo || !hi) return Object.fromEntries(STAT_KEYS.map(k => [k, 0]));
  return Object.fromEntries(STAT_KEYS.map(k => [k, Math.round(lo[k] + (hi[k] - lo[k]) * t)]));
}

/* ---------- 個人資料 ---------- */
export const emptyTeam = i => ({ n: '第 ' + '一二三四五六七八'[i] + ' 隊', m: [0, 1, 2, 3].map(() => ({ c: null, e: null, e2: null })) });
export const DEF_SET = { ins: 'max', lv: 'max', res: 10, por: 0, skin: 'ins' };
export function blank() {
  return { v: 1, id: '', ch: {}, eq: {}, teams: Array.from({ length: TEAM_DEF }, (_, i) => emptyTeam(i)), def: { ...DEF_SET }, eqAll: false, art: 'ins', future: false };
}
/** 依「預設值」算出一位角色剛持有時的設定。 */
export function fresh(h, def = DEF_SET) {
  const mi = maxIns(h);
  const ins = def.ins === 'max' ? mi : Math.min(mi, +def.ins || 0);
  const lv = def.lv === 'max' ? capOf(h, ins) : Math.min(capOf(h, ins), Math.max(1, +def.lv || 1));
  const res = Math.min(maxRes(h), Math.max(1, +def.res || 1));
  const por = Math.min(5, Math.max(0, +def.por || 0));
  const s = def.skin === 'ins' && ins >= 2 && h.skins.length > 1 ? 1 : 0;
  return { lv, i: ins, r: res, p: por, s };
}
/** 清理：不認得的角色與心相拿掉，數字夾到合法範圍。分享碼與本機資料都會先過這一關。 */
export function sanitize(p, G) {
  const o = blank();
  if (!p || typeof p !== 'object') return o;
  o.id = String(p.id || '').slice(0, ID_MAX);
  o.eqAll = !!p.eqAll; o.future = !!p.future; o.art = p.art === 'base' ? 'base' : 'ins';
  if (p.def && typeof p.def === 'object') {
    const d = p.def;
    o.def = { ins: d.ins === 'max' ? 'max' : Math.min(3, Math.max(0, +d.ins || 0)), lv: d.lv === 'max' ? 'max' : Math.min(60, Math.max(1, +d.lv || 1)), res: Math.min(15, Math.max(1, +d.res || 1)), por: Math.min(5, Math.max(0, +d.por || 0)), skin: d.skin === 'base' ? 'base' : 'ins' };
  }
  for (const [n, c] of Object.entries(p.ch || {})) {
    const h = G.heroes[n]; if (!h || !c) continue;
    const i = Math.min(maxIns(h), Math.max(0, c.i | 0));
    o.ch[n] = { i, lv: Math.min(capOf(h, i), Math.max(1, c.lv | 0)), r: Math.min(maxRes(h), Math.max(1, c.r | 0)), p: Math.min(5, Math.max(0, c.p | 0)), s: skinIdx(h, c.s) };
  }
  for (const [id, a] of Object.entries(p.eq || {})) if (G.EQ[id]) o.eq[id] = Math.min(5, Math.max(1, a | 0));
  if (Array.isArray(p.teams) && p.teams.length) {
    o.teams = p.teams.slice(0, TEAM_MAX).map((t, ti) => {
      const base = emptyTeam(ti);
      if (!t) return base;
      base.n = String(t.n == null ? base.n : t.n).slice(0, NAME_MAX);
      const seen = new Set();
      base.m = [0, 1, 2, 3].map(k => {
        const m = (t.m || [])[k] || {};
        const c = m.c && G.heroes[m.c] && !seen.has(m.c) ? m.c : null; if (c) seen.add(c);
        const e = m.e && G.EQ[m.e] ? +m.e : null;
        const e2 = c === TWIN.hero && m.e2 && G.EQ[m.e2] ? +m.e2 : null;
        return { c, e: c ? e : null, e2: c ? e2 : null };
      });
      return base;
    });
  }
  return o;
}

/* ---------- 工作區：自己的資料，或正在預覽的分享 ---------- */
const PKEY = 'r1999c-preview';
export function ws(store, G) {
  let prev = null;
  try { const raw = sessionStorage.getItem(PKEY); if (raw) prev = JSON.parse(raw); } catch (e) { /* 封鎖儲存 */ }
  if (prev && prev.p) return { p: sanitize(prev.p, G), preview: true, at: prev.at || 0 };
  return { p: sanitize(store.get('box'), G), preview: false };
}
export function save(store, w) {
  if (w.preview) { try { sessionStorage.setItem(PKEY, JSON.stringify({ p: w.p, at: w.at || Date.now() })); } catch (e) { /* 無法暫存 */ } }
  else store.set('box', w.p);
}
export function startPreview(p) { try { sessionStorage.setItem(PKEY, JSON.stringify({ p, at: Date.now() })); return true; } catch (e) { return false; } }
export function endPreview() { try { sessionStorage.removeItem(PKEY); } catch (e) { /* 無 */ } }

/* ---------- 分享碼：版本前綴 + 壓縮過的精簡陣列 ---------- */
// 格式 S1.<base64url(deflate-raw(JSON))>，瀏覽器不支援壓縮時用 S0.<base64url(JSON)>。
// 陣列：[1, id, [[gid, lv, i, r, p, s]...], [[eqid, amp]...], [[name, [[gid|0, eq|0, eq2|0] ×4]]...], flags]
const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function pipe(bytes, Stream) { const s = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
export function compact(p, G) {
  const gid = n => (G.heroes[n] || {}).gid || 0;
  return [1, p.id,
    Object.entries(p.ch).map(([n, c]) => [gid(n), c.lv, c.i, c.r, c.p, c.s]),
    Object.entries(p.eq).map(([id, a]) => [+id, a]),
    p.teams.map(t => [t.n, t.m.map(m => [m.c ? gid(m.c) : 0, m.e || 0, m.e2 || 0])]),
    (p.eqAll ? 1 : 0) | (p.art === 'base' ? 2 : 0)];
}
export function expand(a, G) {
  if (!Array.isArray(a) || a[0] !== 1) throw new Error('不認得的分享格式');
  const byGid = {}; for (const [n, h] of Object.entries(G.heroes)) byGid[h.gid] = n;
  const ch = {}; for (const [g, lv, i, r, p, s] of a[2] || []) if (byGid[g]) ch[byGid[g]] = { lv, i, r, p, s };
  const eq = {}; for (const [id, amp] of a[3] || []) eq[id] = amp;
  const teams = (a[4] || []).map(([n, ms]) => ({ n, m: (ms || []).map(([g, e, e2]) => ({ c: byGid[g] || null, e: e || null, e2: e2 || null })) }));
  return { id: a[1], ch, eq, teams, eqAll: !!(a[5] & 1), art: a[5] & 2 ? 'base' : 'ins' };
}
export async function encode(p, G) {
  const json = new TextEncoder().encode(JSON.stringify(compact(p, G)));
  if (typeof CompressionStream === 'function') { try { return 'S1.' + b64u(await pipe(json, CompressionStream)); } catch (e) { /* 退回不壓縮 */ } }
  return 'S0.' + b64u(json);
}
export async function decode(code, G) {
  const m = /^S([01])\.([A-Za-z0-9_-]+)$/.exec(String(code || '').trim());
  if (!m) throw new Error('分享碼格式不對');
  let bytes = unb64u(m[2]);
  if (m[1] === '1') { if (typeof DecompressionStream !== 'function') throw new Error('這個瀏覽器不支援解壓縮'); bytes = await pipe(bytes, DecompressionStream); }
  return sanitize(expand(JSON.parse(new TextDecoder().decode(bytes)), G), G);
}

/* ---------- 技能關鍵字：自動判斷定位 ---------- */
const CTRL = /【控制】|石化|冰凍|暈眩|沉睡|魅惑|繳械|禁言|定身|混亂|恐懼|驚懼/;
export function roles(h) {
  const t = new Set(), all = h.skills.map(s => s.desc).join('\n');
  for (const s of h.skills) {
    // 說明常以【狀態】或換行開頭，先拿掉再看第一個詞
    const k = (s.desc.replace(/^(?:\s|【[^】]*】[:：]?)+/, '').match(/^[^，；。]{2,8}/) || [''])[0];
    if (/攻擊/.test(k)) t.add('輸出');
    if (/群體攻擊/.test(k)) t.add('群攻');
    if (/治療/.test(k)) t.add('治療');
    if (/增強/.test(k)) t.add('增益');
    if (/削弱/.test(k)) t.add('削弱');
    if (/反制/.test(k)) t.add('反制');
    if (/吟誦/.test(k)) t.add('吟誦');
  }
  if (/護盾/.test(all)) t.add('護盾');
  if (/治療|(?:回[復覆]|恢復).{0,8}生命/.test(all)) t.add('治療');
  if (!t.has('輸出') && /造成.{0,24}(?:創傷|傷害)/.test(all)) t.add('輸出');
  if (CTRL.test(all)) t.add('控制');
  if (/驅散|淨化/.test(all)) t.add('淨化');
  return [...t];
}
export const ROLE_ORDER = ['輸出', '群攻', '治療', '護盾', '增益', '削弱', '控制', '淨化', '反制', '吟誦'];

/* ---------- 分析 ---------- */
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
/** 一位角色在箱子裡的狀態與估算數值。 */
export function unit(G, n, c) {
  const h = G.heroes[n];
  const st = statAt(h, c.i, c.lv);
  const full = c.i === maxIns(h) && c.lv === capOf(h, c.i) && c.r === maxRes(h);
  return { n, h, c, st, full, roles: roles(h) };
}
/** 箱子整體分析：給「箱子診斷」頁。 */
export function analyze(G, R, p, opt = {}) {
  const owned = R.filter(x => p.ch[x.n]).map(x => ({ ...x, ...unit(G, x.n, p.ch[x.n]) }));
  const pool = R.filter(x => !x.future || p.future);
  const byR = {}; for (const x of pool) { const k = x.r; byR[k] = byR[k] || { own: 0, all: 0 }; byR[k].all++; if (p.ch[x.n]) byR[k].own++; }
  const grid = {}; for (const a of AFFS) { grid[a] = {}; for (const r of [6, 5, 4, 3]) grid[a][r] = { own: 0, all: 0 }; }
  for (const x of pool) { const g = grid[x.a] && grid[x.a][x.r]; if (g) { g.all++; if (p.ch[x.n]) g.own++; } }
  const dmg = {}; for (const x of owned) dmg[x.dmg] = (dmg[x.dmg] || 0) + 1;
  const hist = (f, keys) => { const o = Object.fromEntries(keys.map(k => [k, 0])); owned.forEach(x => { const k = f(x); if (k in o) o[k]++; }); return o; };
  const six = owned.filter(x => x.r === 6);
  const copies6 = six.reduce((s, x) => s + 1 + x.c.p, 0);
  const per6 = expectedPerSix(MODEL);
  // 心相：推薦心相的持有率、沒被任何持有角色推薦的心相
  const recHit = owned.map(x => ({ n: x.n, rec: x.h.rec || [], have: (x.h.rec || []).filter(id => p.eq[id]) }));
  const recUsed = new Set(owned.flatMap(x => x.h.rec || []));
  const eqOwned = Object.keys(p.eq).map(Number);
  // 靈感應對：每一種敵方靈感，箱子裡有幾位克制它的角色，以及估算攻擊最高的三位
  const counter = Object.fromEntries(AFFS.map(a => {
    const c = owned.filter(x => ADV[x.a] === a).sort((x, y) => y.st.atk - x.st.atk);
    return [a, { n: c.length, top: c.slice(0, 4), inv: c.filter(x => x.c.i >= 2).length }];
  }));
  return {
    owned, pool, byR, grid, dmg, six, copies6, per6,
    pulls6: Math.round(copies6 * per6), rain6: Math.round(copies6 * per6 * MODEL.cost),
    ins: hist(x => x.c.i, [0, 1, 2, 3]),
    por: hist(x => x.c.p, [0, 1, 2, 3, 4, 5]),
    res: hist(x => x.c.r >= 15 ? '15' : x.c.r >= 10 ? '10–14' : x.c.r >= 5 ? '5–9' : '1–4', ['1–4', '5–9', '10–14', '15']),
    full: owned.filter(x => x.full).length,
    avgIns: avg(owned.map(x => x.c.i)), avgRes: avg(owned.map(x => x.c.r)),
    topAtk: owned.slice().sort((a, b) => b.st.atk - a.st.atk).slice(0, 10),
    topHp: owned.slice().sort((a, b) => b.st.hp - a.st.hp).slice(0, 10),
    recHit, recMiss: recHit.filter(x => x.rec.length && !x.have.length),
    eqOwned, eqIdle: eqOwned.filter(id => !recUsed.has(id)),
    eqAmp: (() => { const o = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; Object.values(p.eq).forEach(a => { o[a]++; }); return o; })(),
    counter,
    roleCount: Object.fromEntries(ROLE_ORDER.map(k => [k, owned.filter(x => x.roles.includes(k)).length])),
  };
}
/** 材料缺口：持有角色從目前養到目標。target = { ins: 'max'|數字, res: 數字, only: 'six'|'five'|'all' } */
export function materialGap(G, p, target) {
  const rows = [];
  for (const [n, c] of Object.entries(p.ch)) {
    const h = G.heroes[n]; if (!h) continue;
    if (target.only === 'six' && h.r !== 6) continue;
    if (target.only === 'five' && h.r < 5) continue;
    const ti = target.ins === 'max' ? maxIns(h) : Math.min(maxIns(h), +target.ins);
    const tr = Math.min(maxRes(h), +target.res);
    rows.push(...h.insight.filter(r => r.lv > c.i && r.lv <= ti), ...h.reson.filter(r => r.lv > c.r && r.lv <= tr));
  }
  return rows;
}
/** 隊伍分析：給「編隊室」。bosses = 主線首領 [{n, a}]。 */
export function teamReport(G, p, t, bosses = []) {
  const mem = t.m.map((m, k) => m.c && p.ch[m.c] ? { ...unit(G, m.c, p.ch[m.c]), slot: k, e: m.e, e2: m.e2 } : m.c ? { n: m.c, h: G.heroes[m.c], missing: true, slot: k, e: m.e, roles: roles(G.heroes[m.c]) } : null).filter(Boolean);
  const on = mem.filter(x => x.slot < 3);
  const affs = mem.map(x => x.h.aff);
  const vs = Object.fromEntries(AFFS.map(a => [a, { adv: on.filter(x => ADV[x.h.aff] === a).length, dis: on.filter(x => ADV[a] === x.h.aff).length }]));
  const dmg = {}; mem.forEach(x => { dmg[x.h.dmg] = (dmg[x.h.dmg] || 0) + 1; });
  const rl = new Set(mem.flatMap(x => x.roles));
  const sum = k => on.reduce((s, x) => s + (x.st ? x.st[k] : 0), 0);
  const notes = [];
  if (!mem.length) return { mem, empty: true, notes, vs, dmg, rl: [], best: [], worst: [] };
  if (on.length < 3) notes.push(['warn', `上場位置只有 ${on.length} 位，還有 ${3 - on.length} 個空位。`]);
  if (!mem.some(x => x.slot === 3)) notes.push(['info', '替補位置是空的；上場角色倒下時沒有人接手。']);
  mem.filter(x => x.missing).forEach(x => notes.push(['warn', `${x.n} 不在手提箱裡（可能是預覽別人的隊伍，或已取消持有）。`]));
  if (!rl.has('治療') && !rl.has('護盾')) notes.push(['warn', '隊伍裡沒有治療或護盾技能，打久了會吃力。']);
  if (!rl.has('輸出')) notes.push(['warn', '全隊沒有攻擊技能，傷害不足。']);
  if (Object.keys(dmg).length === 1 && mem.length >= 3) notes.push(['info', `全隊都是${Object.keys(dmg)[0]}；遇到對應防禦特別高的敵人時沒有替代。`]);
  const sameAff = affs.filter(a => a === affs[0]).length === affs.length && affs.length >= 3;
  if (sameAff) notes.push(['info', `全隊都是「${affs[0]}」靈感：打「${ADV[affs[0]]}」很順，但碰到克制「${affs[0]}」的敵人會一起吃虧。`]);
  for (const x of mem) {
    if (x.missing) continue;
    const rec = x.h.rec || [];
    if (x.e && rec.length && !rec.includes(x.e)) {
      const better = rec.filter(id => p.eq[id]);
      notes.push(['tip', `${x.n} 裝的「${(G.EQ[x.e] || {}).name}」不是推薦心相${better.length ? `；你持有推薦的「${better.map(id => G.EQ[id].name).join('」「')}」` : ''}。`]);
    } else if (!x.e) {
      const better = rec.filter(id => p.eq[id]);
      notes.push(['tip', `${x.n} 還沒裝心相${better.length ? `，你持有推薦的「${better.map(id => G.EQ[id].name).join('」「')}」` : ''}。`]);
    }
    if (x.c && x.c.i < 2 && x.h.r >= 5) notes.push(['tip', `${x.n} 只有洞悉 ${x.c.i}；洞悉越高，等級上限與固有被動都會提升。`]);
  }
  const score = a => vs[a].adv - vs[a].dis;
  const bs = bosses.map(b => ({ ...b, s: b.a && vs[b.a] ? score(b.a) : 0 }));
  return {
    mem, on, vs, dmg, rl: ROLE_ORDER.filter(k => rl.has(k)), notes,
    atk: sum('atk'), hp: sum('hp'), def: sum('def'), mdef: sum('mdef'),
    avgIns: avg(mem.filter(x => x.c).map(x => x.c.i)), avgRes: avg(mem.filter(x => x.c).map(x => x.c.r)),
    best: bs.filter(b => b.s > 0).sort((x, y) => y.s - x.s).slice(0, 6),
    worst: bs.filter(b => b.s < 0).sort((x, y) => x.s - y.s).slice(0, 6),
  };
}
