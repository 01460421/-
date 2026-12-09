// 本機儲存：設定、收藏、規劃。全部包 try/catch，私密模式或封鎖儲存時照常運作（只是記不住）。
const KEY = 'r1999c-v1';
const DEF = { skin: 'classic', theme: 'auto', favs: [], plan: null, sim: null, navClosed: [], imgs: true, home: { hide: [] }, seen: {}, lastVisit: 0 };
let mem = null;
function read() {
  if (mem) return mem;
  try { mem = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { mem = { ...DEF }; }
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
    if (!j || j.app !== 'r1999-center' || typeof j.data !== 'object') throw new Error('不是本站的備份檔');
    mem = { ...DEF, ...j.data }; write(); subs.forEach(f => f('*'));
  },
  reset() { mem = { ...DEF }; write(); subs.forEach(f => f('*')); },
};
