// 養成規劃：多位角色的洞悉、共鳴目標 → 材料總量。規劃存在本機。
import { esc, enc, head, empty, sec, artUrl, itemIcon } from '../lib/ui.js';
import { matCell, sumMats } from './char.js';

const get = store => { const p = store.get('mats'); return p && Array.isArray(p.list) ? p : { list: [] }; };
const range = (rows, from, to) => rows.filter(r => r.lv > from && r.lv <= to);
export default {
  game: true,
  render({ D, G, store }) {
    const P = get(store);
    const names = Object.keys(G.heroes).filter(n => G.heroes[n].insight.length).sort((a, b) => ((D.CHR[b] || {}).r || 0) - ((D.CHR[a] || {}).r || 0) || a.localeCompare(b, 'zh-Hant'));
    const rows = P.list.filter(x => G.heroes[x.n]);
    const need = [];
    rows.forEach(x => { const h = G.heroes[x.n]; need.push(...range(h.insight, x.i0, x.i1), ...range(h.reson, x.r0, x.r1)); });
    const tot = sumMats(need);
    const maxR = n => { const r = G.heroes[n].reson; return r.length ? r[r.length - 1].lv : 0; };
    const sel = (k, i, v, max, lbl) => `<label><span>${lbl}</span><select class="field" data-m="${i}:${k}">${Array.from({ length: max + 1 }, (_, n) => `<option${n === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
    return `${head('養成規劃', '加入想養的角色，設定洞悉與共鳴的「目前」和「目標」，下面會算出總共需要的材料。規劃只存在這台裝置。')}
<div class="filters"><select class="field" id="m-add" aria-label="加入角色"><option value="">＋ 加入角色…</option>${names.filter(n => !rows.some(x => x.n === n)).map(n => `<option>${esc(n)}</option>`).join('')}</select>${rows.length ? '<button class="btn" type="button" id="m-clear">清空</button>' : ''}</div>
${rows.length ? `<div class="plan-rows">${rows.map((x, i) => `<div class="card prow"><a class="prow-av" href="#/c/${enc(x.n)}?tab=grow">${artUrl(x.n, 'icon') ? `<img src="${artUrl(x.n, 'icon')}" alt="" loading="lazy">` : ''}<b>${esc(x.n)}</b></a>
  <div class="prow-f">${sel('i0', i, x.i0, 3, '洞悉 目前')}${sel('i1', i, x.i1, 3, '目標')}${maxR(x.n) ? sel('r0', i, x.r0, maxR(x.n), '共鳴 目前') + sel('r1', i, x.r1, maxR(x.n), '目標') : ''}</div>
  <button class="btn ghost" type="button" data-rm="${i}" aria-label="移除 ${esc(x.n)}">×</button></div>`).join('')}</div>
${sec('總共需要', tot.length ? `<div class="mats big">${tot.map(matCell).join('')}</div>` : '<p class="muted">目前的設定不需要材料。</p>', `${rows.length} 位角色`)}` : empty('還沒有加入角色', '從上面的選單加入角色，預設目標是洞悉三、共鳴 10。')}
<p class="muted small">材料表來自 Kornblume（GitHub），共鳴 1 級不需要材料。數字不含升級（等級）所需的經驗與利齒子兒。</p>`;
  },
  mount({ G, store }, el) {
    const P = get(store), save = () => { store.set('mats', P); window.dispatchEvent(new HashChangeEvent('hashchange')); };
    const add = el.querySelector('#m-add');
    if (add) add.addEventListener('change', () => { if (!add.value) return; const r = G.heroes[add.value].reson; P.list.push({ n: add.value, i0: 0, i1: 3, r0: 1, r1: Math.min(10, r.length ? r[r.length - 1].lv : 0) }); save(); });
    el.querySelectorAll('[data-m]').forEach(s => s.addEventListener('change', () => { const [i, k] = s.dataset.m.split(':'); const x = P.list[+i]; x[k] = +s.value; if (k === 'i0' && x.i1 < x.i0) x.i1 = x.i0; if (k === 'r0' && x.r1 < x.r0) x.r1 = x.r0; save(); }));
    el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { P.list.splice(+b.dataset.rm, 1); save(); }));
    const c = el.querySelector('#m-clear'); if (c) c.addEventListener('click', () => { if (confirm('清空整個養成規劃？')) { P.list = []; save(); } });
  },
};
