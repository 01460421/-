import { MODEL } from '../lib/gacha.js';
import { INCOME, project, pullsOf, encodePlan, decodePlan } from '../lib/plan.js';
import { forecast, bannerPhases } from '../lib/forecast.js';
import { upCount, isLimited } from '../lib/data.js';
import { status, ymd, md, addDays, dayStart, isoDay, DAY } from '../lib/time.js';
import { esc, enc, head, sec, pct, lineChart, chip } from '../lib/ui.js';

const DEF = () => ({ rain: 0, tickets: 0, pity: 0, g: 0, card: 0, inc: { ...INCOME }, wish: {}, custom: [], over: {} });
/** 卡池類型：決定 UP 機率與有沒有 200 抽兌換。 */
const TYPES = [['single', '單 UP'], ['double', '雙 UP'], ['ltd', '限定（200 抽可兌換）']];
const typeOf = t => (TYPES.some(([k]) => k === t) ? t : 'single');
const rateOf = t => ({ upRate: t === 'double' ? MODEL.upRate2 : MODEL.upRate, spark: t === 'ltd' ? 200 : 0 });
const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(dayStart(d));
/** 自訂卡池與預測檔期的改動都可能來自分享連結或舊資料，一律先清過。 */
function cleanCustom(list) {
  return (Array.isArray(list) ? list : []).slice(0, 20).map(x => Array.isArray(x) ? { id: x[0], name: x[1], s: x[2], e: x[3], type: x[4] } : x)
    .filter(x => x && /^c[a-z0-9]{1,12}$/.test(x.id || '') && isDay(x.s))
    .map(x => ({ id: x.id, name: String(x.name || '').trim().slice(0, 30) || '自訂卡池', s: x.s, e: isDay(x.e) && x.e >= x.s ? x.e : x.s, type: typeOf(x.type) }));
}
function cleanOver(o) {
  const out = {};
  Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 40).forEach(([k, v]) => { if (/^v\d+[ab]$/.test(k) && v) out[k] = { name: String(v.name || '').trim().slice(0, 30), type: typeOf(v.type) }; });
  return out;
}
const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };
/** 分享連結裡的規劃：只讀出來給人看，不寫進儲存。願望用「,」分隔（卡池編號本身有句點），舊連結的「.」也認。 */
function fromShare(s) {
  const o = decodePlan(s), P = DEF();
  ['rain', 'tickets', 'pity', 'g', 'card'].forEach(k => { if (o[k] != null) P[k] = Math.max(0, Number(o[k]) || 0); });
  const w = o.w || '';
  (w.includes(',') || !/\.[^~.]*\./.test(w) ? w.split(w.includes(',') ? ',' : '.') : w.split(/\.(?=[^~]*~)/)).forEach(x => { const i = x.lastIndexOf('~'); if (i > 0) P.wish[x.slice(0, i)] = x.slice(i + 1); });
  P.custom = cleanCustom(parse(o.c, [])); P.over = cleanOver(parse(o.o, {}));
  return P;
}
const shareQS = P => encodePlan({ rain: P.rain, tickets: P.tickets, pity: P.pity, g: P.g, card: P.card, w: Object.entries(P.wish).filter(([, v]) => v).map(([k, v]) => k + '~' + v).join(','),
  c: (P.custom || []).length ? JSON.stringify(P.custom.map(x => [x.id, x.name, x.s, x.e, x.type])) : '', o: Object.keys(P.over || {}).length ? JSON.stringify(P.over) : '' });
const WISH = [['', '不抽'], ['10', '10 抽'], ['50', '50 抽'], ['c', '自訂抽數'], ['up', '抽到 UP'], ['140', '抽滿保底 140']];
/** 自訂抽數存成 n30 這樣的字串，才不會和預設的 10、50、140 混在一起。 */
const wishNum = w => (/^n?\d+$/.test(w) ? Number(w.replace('n', '')) : w);

/** 未來卡池：資料裡還沒結束、有六星 UP 的卡池，加上預測版本的前後半檔期。 */
export function futurePools(D, now) {
  const real = D.banners.filter(e => upCount(e) && (status(D.span(e), now) === 'live' || status(D.span(e), now) === 'soon'))
    .map(e => { const sp = D.span(e); return { id: e.id, name: e.name, sub: (e.chars || []).filter(c => c.r === 6).map(c => c.n).join('、'), s: sp.s, e: sp.e, ver: e.ver, upRate: upCount(e) >= 2 ? MODEL.upRate2 : MODEL.upRate, spark: isLimited(e) && /巡遊|週年|度朔/.test(e.btype || '') ? 200 : 0, real: true, ltd: isLimited(e) }; });
  const fc = forecast(D.vers), ph = bannerPhases(D.vers, D.banners, e => { const s = D.span(e); return s && s.raw ? s.raw.s.d : null; });
  const last = D.vers[D.vers.length - 1], starts = [last.date, ...fc.next.map(n => n.date)];
  const pred = [];
  fc.next.forEach((n, i) => {
    const a = n.date, mid = addDays(a, ph.mid), b = starts[i + 2] || addDays(a, 42);
    pred.push({ id: 'v' + (D.vers.length + n.n) + 'a', name: `第 ${n.n} 個未來版本・前半`, sub: '預測檔期，角色未公布', s: dayStart(a) + 10 * 3600e3, e: dayStart(mid) + 5 * 3600e3 - 1, upRate: MODEL.upRate, spark: 0, verStart: dayStart(a) });
    pred.push({ id: 'v' + (D.vers.length + n.n) + 'b', name: `第 ${n.n} 個未來版本・後半`, sub: '預測檔期，角色未公布', s: dayStart(mid) + 5 * 3600e3, e: dayStart(b) + 5 * 3600e3 - 1, upRate: MODEL.upRate, spark: 0 });
  });
  const vstarts = [D.verStart(last), ...fc.next.map(n => dayStart(n.date) + 10 * 3600e3)];
  return { pools: real.concat(pred).sort((a, b) => a.s - b.s), vstarts };
}

export default {
  render({ D, q, now, store }) {
    const shared = q.get('p') ? fromShare(q.get('p')) : null;
    const P = shared || { ...DEF(), ...(store.get('plan') || {}) }; P.inc = { ...INCOME, ...(P.inc || {}) };
    // 舊版把預測檔期記成 p1a（第幾個未來版本），資料一更新就會錯位；換成絕對的版本序號。
    P.wish = Object.fromEntries(Object.entries(P.wish || {}).map(([k, v]) => { const m = /^p(\d+)([ab])$/.exec(k); return [m ? 'v' + (D.vers.length + Number(m[1])) + m[2] : k, v]; }));
    P.custom = cleanCustom(P.custom); P.over = cleanOver(P.over);
    const fp = futurePools(D, now), vstarts = fp.vstarts, ed = shared ? '' : q.get('ed') || '';
    const pools = fp.pools.map(p => { const o = !p.real && P.over[p.id]; return o ? { ...p, name: o.name || p.name, ...rateOf(o.type), type: o.type, edited: true, ltd: o.type === 'ltd' } : p; })
      .concat(P.custom.map(c => ({ id: c.id, name: c.name, sub: '', s: dayStart(c.s), e: dayStart(c.e) + DAY - 1, ...rateOf(c.type), type: c.type, custom: true, ltd: c.type === 'ltd', ds: c.s, de: c.e })))
      .sort((a, b) => a.s - b.s);
    const wishOf = id => P.wish[id] || '';
    const res = project({ now, stock: { rain: P.rain, tickets: P.tickets, pity: P.pity, guaranteed: !!P.g }, inc: P.inc, card: !!P.card, versions: vstarts,
      pools: pools.map(p => ({ ...p, wish: wishNum(wishOf(p.id)) })) });
    const perVer = Math.round((42 * (P.inc.daily + (P.card ? P.inc.monthCard : 0)) + 6 * P.inc.weekly + P.inc.perVersion) / MODEL.cost + P.inc.ticketsPerVersion);
    const endT = pools.length ? pools[pools.length - 1].e : now + 180 * DAY;
    const maxY = Math.max(20, ...res.curve.map(c => c.pulls));
    const chart = lineChart({ w: 760, h: 200, xMin: now, xMax: endT, yMin: 0, yMax: maxY, series: [{ pts: res.curve.map(c => [c.t, c.pulls]), cls: 'ln' }], yTicks: [[0, '0'], [Math.round(maxY / 2), Math.round(maxY / 2) + ' 抽'], [maxY, maxY + ' 抽']], xTicks: pools.filter((p, i) => i % 2 === 0).map(p => [p.s, md(new Date(p.s + 8 * 3600e3).toISOString().slice(0, 10))]), marks: res.rows.filter(r => r.short).map(r => ({ x: r.at })) });
    const num = (k, v, lab, step = 1) => `<label>${lab}<input class="field" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-p="${k}" value="${v}"></label>`;
    const wanted = res.rows.filter(r => r.wish);
    return `${head('存雨滴規劃', '<span class="lede">雨滴要一滴一滴地存；等的是某個名字出現時，囊中不致羞澀。</span>填你現在的雨滴、獨一律與墊抽，再勾想抽的卡池。收入照預設值（可以改）推算到每個卡池結束前，算出那時能抽幾抽、抽到 UP 的機率，以及抽完還剩多少。')}
${shared ? `<div class="card preview-bar" role="status"><b>這是別人分享的規劃</b><span class="muted small">只是預覽，你自己的規劃沒有變。</span><span class="count"><button class="btn" type="button" data-plan="back">回到我的規劃</button> <button class="btn ghost" type="button" data-plan="adopt">套用到我的規劃</button></span></div>` : ''}
<div class="card"><div class="form">
  ${num('rain', P.rain, '純雨滴＋粹雨滴', 10)}${num('tickets', P.tickets, '獨一律（張）')}${num('pity', P.pity, '目前墊抽（限時池）')}
  <label>上一個六星<select class="field" data-p="g"><option value="0"${P.g ? '' : ' selected'}>沒歪</option><option value="1"${P.g ? ' selected' : ''}>歪了（大保底中）</option></select></label>
  <label>月卡<select class="field" data-p="card"><option value="0"${P.card ? '' : ' selected'}>沒有</option><option value="1"${P.card ? ' selected' : ''}>有（每天約 ${P.inc.monthCard}）</option></select></label>
</div>
<details><summary>收入設定（每個版本約 ${perVer} 抽）</summary><div class="form" style="margin-top:10px">
  ${num('inc.daily', P.inc.daily, '每日任務（雨滴／天）')}${num('inc.weekly', P.inc.weekly, '每週（任務、人工夢遊、深眠域）')}${num('inc.perVersion', P.inc.perVersion, '每版本（活動、主線、簽到、補償）', 10)}${num('inc.monthCard', P.inc.monthCard, '月卡（雨滴／天）')}${num('inc.ticketsPerVersion', P.inc.ticketsPerVersion, '每版本的獨一律（張）')}
</div><p class="small muted">預設值是近期版本的平均，週年版多、一般版少。</p><button class="btn ghost" type="button" data-plan="resetinc">恢復預設收入</button></details>
<div class="filters" style="margin:12px 0 0"><span class="small">現在能抽 <b class="num">${pullsOf(P.rain, P.tickets)}</b> 抽</span><span class="count"><button class="btn ghost" type="button" data-plan="share">複製分享連結</button> <button class="btn ghost" type="button" data-plan="reset">清空</button></span></div></div>
${wanted.length ? `<div class="card" style="margin-top:12px"><div class="kpi">${wanted.map(r => `<div><b class="${r.prob == null ? '' : r.prob >= 0.9 ? 'pill-ok' : r.prob >= 0.5 ? 'pill-mid' : 'pill-bad'}">${r.prob == null ? r.spend + ' 抽' : pct(r.prob)}</b><span>${esc(r.name)}${r.prob == null ? '' : ' 抽到 UP'}</span></div>`).join('')}</div></div>` : ''}
${sec('能抽的抽數', `<div class="card">${chart}<p class="small muted">每個卡池結束前一小時的可用抽數；抽了的池會往下掉（照抽到 UP 的中位數扣）。紅線＝不到五成的池。</p></div>`)}
${sec('每一個未來卡池', `<div class="tbl"><table><thead><tr><th>卡池</th><th>時間</th><th>想抽</th><th class="num">那時能抽</th><th class="num">抽到 UP</th><th class="num">需要（五成／九成）</th><th class="num">抽完剩</th></tr></thead><tbody>${res.rows.map(r => `<tr class="${r.wish ? 'cur' : ''}"><td><b>${r.real ? `<a href="#/e/${enc(r.id)}">${esc(r.name)}</a>` : esc(r.name)}</b>${r.real ? '' : r.custom ? ' <span class="tag pred">自訂</span>' : ' <span class="tag pred">預測</span>'}${r.ltd ? ' <span class="tag ltd">限定</span>' : ''}<div class="small muted">${esc(r.sub || '')}${r.real || shared ? '' : ` <button class="lnk" type="button" data-ed="${esc(r.id)}" aria-expanded="${ed === r.id}">${ed === r.id ? '收起' : '編輯'}</button>`}</div></td><td class="small nowrap">${md(new Date(r.s + 8 * 3600e3).toISOString().slice(0, 10))} – ${r.e ? md(new Date(r.e + 8 * 3600e3).toISOString().slice(0, 10)) : ''}</td><td class="wish-c"><select class="field" data-w="${esc(r.id)}" aria-label="想抽多少">${WISH.map(([v, l]) => `<option value="${v}"${(/^n\d+$/.test(wishOf(r.id)) ? 'c' : wishOf(r.id)) === v ? ' selected' : ''}>${l}</option>`).join('')}</select>${/^n\d+$/.test(wishOf(r.id)) ? `<input class="field wish-n" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-wn="${esc(r.id)}" value="${wishOf(r.id).slice(1)}" aria-label="自訂抽數"><span class="small muted">抽</span>` : ''}</td><td class="num">${r.avail}</td><td class="num">${r.prob == null ? '—' : `<span class="${r.prob >= 0.9 ? 'pill-ok' : r.prob >= 0.5 ? 'pill-mid' : 'pill-bad'}">${pct(r.prob)}</span>`}</td><td class="num">${r.need ? r.need.p50 + '／' + r.need.p90 : '—'}</td><td class="num">${r.wish ? r.left : '—'}</td></tr>${ed === r.id && !r.real ? `<tr class="edrow"><td colspan="7"><div class="form"><label>名稱<input class="field" type="text" maxlength="30" data-e="name" value="${esc(r.name)}"></label><label>類型<select class="field" data-e="type">${TYPES.map(([k, l]) => `<option value="${k}"${(r.type || 'single') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>${r.custom ? `<label>開始<input class="field" type="date" data-e="s" value="${r.ds}"></label><label>結束<input class="field" type="date" data-e="e" value="${r.de}" min="${r.ds}"></label>` : ''}</div><div class="ed-act"><button class="btn" type="button" data-ed="${esc(r.id)}">完成</button> ${r.custom ? '<button class="btn ghost" type="button" data-e="del">刪除這個卡池</button>' : r.edited ? '<button class="btn ghost" type="button" data-e="del">還原成預測</button>' : ''}${r.custom ? '' : '<span class="small muted">預測檔期的日期跟著版本預測走，不能改。</span>'}</div></td></tr>` : ''}`).join('')}</tbody></table></div>
${shared ? '' : '<p><button class="btn ghost" type="button" data-plan="add">新增自訂卡池</button></p>'}
<p class="small muted">機率從你目前的墊抽與大保底算起，之後每池從零算。限定徵集計入 200 抽兌換。預測檔期的角色未公布，可以按「編輯」填上名稱和類型。</p>`)}`;
  },
  mount(ctx, el) {
    const { store } = ctx, shared = ctx.q.get('p');
    if (shared) {
      el.querySelectorAll('[data-p], [data-w], [data-wn], [data-plan="reset"], [data-plan="resetinc"]').forEach(x => { x.disabled = true; });
      el.querySelector('[data-plan="back"]')?.addEventListener('click', () => ctx.setQ('p', ''));
      el.querySelector('[data-plan="adopt"]')?.addEventListener('click', () => { if (confirm('用這份規劃取代你自己的？')) { const P = fromShare(shared); P.inc = { ...INCOME, ...((store.get('plan') || {}).inc || {}) }; store.set('plan', P); ctx.setQ('p', ''); } });
    }
    const get = () => { const P = { ...DEF(), ...(store.get('plan') || {}) }; P.inc = { ...INCOME, ...(P.inc || {}) }; P.wish = { ...(P.wish || {}) }; P.custom = cleanCustom(P.custom); P.over = cleanOver(P.over); return P; };
    const save = P => { store.set('plan', P); if (ctx.q.get('p')) ctx.setQ('p', ''); else ctx.setQ('_', ''); };
    let tmr;
    el.querySelectorAll('[data-p]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const P = get(), k = inp.dataset.p, v = Math.max(0, Number(inp.value) || 0);
        if (k.startsWith('inc.')) P.inc[k.slice(4)] = v; else P[k] = v;
        save(P);
      }, inp.tagName === 'SELECT' ? 0 : 400);
    }));
    el.querySelectorAll('[data-w]').forEach(s => s.addEventListener('change', () => { const P = get(); P.wish[s.dataset.w] = s.value === 'c' ? 'n30' : s.value; save(P); }));
    el.querySelectorAll('[data-wn]').forEach(i => i.addEventListener('change', () => { const P = get(), n = Math.min(999, Math.max(1, Math.floor(Number(i.value)) || 1)); P.wish[i.dataset.wn] = 'n' + n; save(P); }));
    if (!shared) {
      const ed = ctx.q.get('ed') || '';
      el.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => ctx.setQ('ed', ed === b.dataset.ed ? '' : b.dataset.ed)));
      el.querySelectorAll('.edrow [data-e]').forEach(x => x.addEventListener(x.tagName === 'BUTTON' ? 'click' : 'change', () => {
        const P = get(), k = x.dataset.e, c = P.custom.find(y => y.id === ed);
        if (k === 'del') {
          if (c) { if (!confirm('刪除「' + c.name + '」？')) return; P.custom = P.custom.filter(y => y.id !== ed); delete P.wish[ed]; } else delete P.over[ed];
          store.set('plan', P); ctx.setQ('ed', ''); return;
        }
        if (c) { c[k] = x.value; if (k === 's' && c.e < c.s) c.e = c.s; }
        else { const row = x.closest('.edrow'); P.over[ed] = { name: row.querySelector('[data-e="name"]').value, type: row.querySelector('[data-e="type"]').value }; }
        save(P);
      }));
    }
    el.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.plan, P = get();
      if (a === 'reset' && confirm('清空整個規劃？')) { store.set('plan', DEF()); ctx.setQ('_', ''); }
      if (a === 'resetinc') { P.inc = { ...INCOME }; save(P); }
      if (a === 'add') {
        if (P.custom.length >= 20) { alert('自訂卡池最多 20 個。'); return; }
        const id = 'c' + Date.now().toString(36), d = isoDay(ctx.now || Date.now());
        P.custom.push({ id, name: '自訂卡池', s: d, e: addDays(d, 13), type: 'single' });
        store.set('plan', P); ctx.setQ('ed', id);
      }
      if (a === 'share') {
        const qs = shareQS(shared ? fromShare(shared) : P);
        const url = location.origin + location.pathname + '#/plan?p=' + encodeURIComponent(qs);
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { b.textContent = '已複製'; }, () => { prompt('複製這個連結：', url); });
      }
    }));
  },
};
