// 本機儲存：設定、收藏、規劃。全部包 try/catch，私密模式或封鎖儲存時照常運作（只是記不住）。
const KEY = 'r1999c-v1';
const DEF = { skin: 'literary', skinPicked: false, theme: 'auto', favs: [], plan: null, sim: null, navClosed: [], imgs: true, home: { hide: [] }, seen: {}, lastVisit: 0 };
let mem = null;
const fresh = () => JSON.parse(JSON.stringify(DEF));
/** 只留認得的欄位型別：陣列要是陣列、物件要是物件，其餘型別不合就用預設值；不認得的欄位（手提箱、編隊等）原樣保留。 */
function clean(o) {
  const out = fresh();
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  for (const [k, v] of Object.entries(o)) {
    if (!(k in DEF)) { out[k] = v; continue; }
    const d = DEF[k];
    if (Array.isArray(d)) { if (Array.isArray(v)) out[k] = v.filter(x => typeof x === 'string'); }
    else if (d === null) { if (v === null || (typeof v === 'object' && !Array.isArray(v))) out[k] = v; }
    else if (typeof d === 'object') { if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = { ...d, ...v }; }
    else if (typeof v === typeof d) out[k] = v;
  }
  return out;
}
function read() {
  if (mem) return mem;
  try { mem = clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { mem = fresh(); }
  if (!mem.skinPicked) mem.skin = 'literary';
  return mem;
}
function write() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 私密模式 */ } }
const subs = new Set();

export const store = {
  get: k => read()[k],
  set(k, v) { read()[k] = v; write(); subs.forEach(f => f(k, v)); },
  on: f => { subs.add(f); return () => subs.delete(f); },
  isFav: (type, id) => read().favs.includes(type + ':' + id),
  toggleFav(type, id) {
    const s = read(), key = type + ':' + id, i = s.favs.indexOf(key);
    if (i < 0) s.favs.push(key); else s.favs.splice(i, 1);
    write(); subs.forEach(f => f('favs', s.favs));
    return i < 0;
  },
  favs: type => read().favs.filter(x => x.startsWith(type + ':')).map(x => x.slice(type.length + 1)),
  exportAll: () => JSON.stringify({ app: 'r1999-center', at: new Date().toISOString(), data: read() }, null, 1),
  importAll(text) {
    const j = JSON.parse(text);
    if (!j || j.app !== 'r1999-center' || !j.data || typeof j.data !== 'object' || Array.isArray(j.data)) throw new Error('這不是司辰資源中心的備份檔');
    mem = clean(j.data); write(); subs.forEach(f => f('*'));
  },
  reset() { mem = fresh(); write(); subs.forEach(f => f('*')); },
};
