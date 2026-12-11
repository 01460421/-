// 時間：全站一律以台北時間（UTC+8）計算，和台版伺服器一致。純函式，node 與瀏覽器都能用。
export const TZ = 8 * 3600e3;
export const DAY = 864e5;
export const WD = '日一二三四五六';

export const tpe = ms => new Date(ms + TZ);
export const isoDay = ms => tpe(ms).toISOString().slice(0, 10);
export const dayStart = iso => Date.parse(iso + 'T00:00:00+08:00');
export const addDays = (iso, n) => isoDay(dayStart(iso) + n * DAY);
export const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY);
export const weekday = iso => new Date(dayStart(iso) + TZ).getUTCDay();

/** 公告的時間點 {d, t?, after?} → 毫秒。「版本更新後」用那一版維護結束的時間，不知道就當 10:00；結束時間算到那一分鐘的最後一秒。 */
export function pointMs(p, verObj, end) {
  if (!p) return null;
  let t = p.t;
  if (p.after) t = verObj && verObj.maint && verObj.maint.ed === p.d ? verObj.maint.e : '10:00';
  if (!t) t = end ? '23:59' : '00:00';
  return Date.parse(p.d + 'T' + t + ':' + (end ? '59' : '00') + '+08:00');
}

/** 一筆活動（或任何有 spans/span 的東西）合併成一段 {s, e, raw}；e 為 null 代表沒有結束時間（常駐）。 */
export function spanOf(item, verObj) {
  const sp = item.spans || (item.span ? [item.span] : []);
  if (!sp.length) return null;
  let s = null, e = null, open = false, raw = sp[0], rawE = null;
  for (const x of sp) {
    const a = pointMs(x.s, verObj), b = x.e ? pointMs(x.e, verObj, true) : null;
    if (a != null && (s == null || a < s)) { s = a; raw = x; }
    if (b == null) open = true; else if (e == null || b > e) { e = b; rawE = x; }
  }
  // 分成好幾段的活動：顯示的日期和倒數都用「最早開始到最晚結束」，兩邊才對得上。
  if (sp.length > 1 && rawE && rawE !== raw) raw = { ...raw, e: open ? null : rawE.e };
  return { s, e: open && e == null ? null : e, raw, parts: sp.length };
}

export const status = (sp, now) => !sp || sp.s == null ? 'na' : now < sp.s ? 'soon' : sp.e != null && now > sp.e ? 'done' : 'live';

export function dur(ms) {
  if (ms <= 0) return '0 分鐘';
  const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600e3);
  if (d >= 3) return d + ' 天';
  if (d >= 1) return d + ' 天' + (h ? ' ' + h + ' 小時' : '');
  if (h >= 1) return h + ' 小時';
  return Math.max(1, Math.ceil(ms / 60e3)) + ' 分鐘';
}

export function fmtPoint(p, withYear) {
  if (!p) return '';
  const [y, m, d] = p.d.split('-').map(Number);
  const ds = (withYear ? y + '/' : '') + m + '/' + d;
  return p.after ? ds + ' 版本更新後' : p.t ? ds + ' ' + p.t : ds;
}
export function fmtSpan(x, withYear) {
  if (!x) return '';
  const yr = withYear || (x.s && x.e && x.s.d.slice(0, 4) !== x.e.d.slice(0, 4));
  return fmtPoint(x.s, yr) + (x.e ? ' – ' + fmtPoint(x.e, yr) : ' 起');
}
export const ymd = iso => { const [y, m, d] = iso.split('-').map(Number); return `${y}/${m}/${d}`; };
export const md = iso => { const [, m, d] = iso.split('-').map(Number); return `${m}/${d}`; };
export function clock(ms) {
  const d = tpe(ms);
  return { md: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, wd: WD[d.getUTCDay()], hm: String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') };
}
