// 載入 data/*.json 並建立索引。所有頁面共用同一份 D。
import { spanOf, pointMs } from './time.js';

export const KIND = { banner: '卡池', story: '主線', main: '活動正篇', event: '限時活動', rerun: '重映・返場', cycle: '週期玩法', gift: '福利', login: '簽到', pass: '吼吼點唱機', system: '系統', outfit: '衣著', shop: '櫃員機' };
export const KORDER = ['story', 'main', 'event', 'rerun', 'banner', 'cycle', 'gift', 'login', 'pass', 'system', 'outfit', 'shop'];
export const CAT = { roundup: '版本活動一覽', maint: '維護公告', devnote: '製作組播報', issue: '異常說明', guide: '指南與規範', launch: '開服', event: '活動' };
export const AFF = ['星', '木', '岩', '獸', '靈', '智'];

export function index(raw) {
  const D = { ...raw };
  D.VER = Object.fromEntries(D.vers.map(v => [v.id, v]));
  D.VIDX = Object.fromEntries(D.vers.map((v, i) => [v.id, i]));
  D.EVT = Object.fromEntries(D.events.map(e => [e.id, e]));
  D.CHR = Object.fromEntries(D.chars.map(c => [c.n, c]));
  D.POST = Object.fromEntries(D.posts.map(p => [p.slug, p]));
  D.span = e => { if (!e) return null; if (!e._sp) e._sp = spanOf(e, D.VER[e.ver]) || 0; return e._sp || null; };
  D.verStart = v => pointMs({ d: v.date, after: true }, v);
  D.banners = D.events.filter(e => e.kind === 'banner');
  D.src = slug => D.meta.site + slug + '.html';
  return D;
}

export async function load(base = 'data/', stamp = '') {
  const names = ['meta', 'vers', 'posts', 'events', 'chars', 'outfits', 'packs'];
  const got = await Promise.all(names.map(n => fetch(base + n + '.json' + (stamp ? '?v=' + stamp : '')).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); })));
  return index(Object.fromEntries(names.map((n, i) => [n, got[i]])));
}

/** 目前版本與下一版（以版本更新後的時間為準）。 */
export function curVer(D, now) {
  let cur = D.vers[0], next = null;
  for (const v of D.vers) { if (D.verStart(v) <= now) cur = v; else if (!next) next = v; }
  return { cur, next };
}

/** 卡池分類（給篩選用） */
export const BGROUP = {
  '限定': b => /限定/.test(b) && !/復刻/.test(b),
  '復刻': b => /復刻/.test(b),
  '活動池': b => /^活動徵集|限時角色/.test(b),
  '自選・限時': b => /限時徵集|限時活動徵集/.test(b),
  '聯動': b => /聯動/.test(b),
  '常駐・新手': b => /輪換|新手|常駐/.test(b),
};
/** 是否為單 UP 的限定池（用來挑 UP 機率） */
export const isLimited = e => /限定/.test(e.btype || '');
export const upCount = e => { const cs = e.chars || []; const top = Math.max(0, ...cs.map(c => c.r)); return cs.filter(c => c.r === top && top === 6).length; };
