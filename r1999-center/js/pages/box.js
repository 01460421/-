// 我的手提箱：登記持有的角色（等級、洞悉、共鳴、塑造、衣著）與心相（增幅），分享網址、匯出圖片。
// 資料只存在這台裝置；預覽別人的分享時，修改只留在這次預覽。
import { esc, enc, head, empty, filterChip, aff, skinImg, eqIcon, artUrl, rareStars } from '../lib/ui.js';
import { curVer } from '../lib/data.js';
import * as B from '../lib/box.js';

/* 共用：預覽橫幅、分享與匯出對話框（編隊室與箱子診斷也會用） */
export function previewBar(w, R) {
  if (!w.preview) return '';
  const fut = Object.keys(w.p.ch).filter(n => (R.find(x => x.n === n) || {}).future).length;
  return `<div class="bx-prev" role="status"><div><b>正在預覽別人分享的手提箱${w.p.id ? `「${esc(w.p.id)}」` : ''}</b><p>可以直接修改、匯出圖片或再分享出去；這些修改只留在這次預覽，不會動到你自己的資料。${fut ? `<br>分享內容包含 ${fut} 位台版尚未開放的角色（未來視）。` : ''}</p></div>
<div class="bx-prev-a"><button class="btn primary" type="button" data-bx="import">匯入並覆蓋我的資料</button><button class="btn" type="button" data-bx="leave">回到我的資料</button></div></div>`;
}
export function toolsBar() {
  return `<div class="bx-tools"><button class="btn" type="button" data-bx="share">分享網址</button><button class="btn" type="button" data-bx="export">匯出圖片</button></div>`;
}
export const dialogs = () => `<dialog class="sheet" id="bx-dlg" aria-labelledby="bx-dlg-h"><form method="dialog" class="sheet-in"></form></dialog>`;
/** 掛上分享、匯出、預覽按鈕的行為。refresh() 重畫目前的頁。 */
export function wireTools(ctx, el, w, R, refresh) {
  const { G, store, go } = ctx;
  const dlg = el.querySelector('#bx-dlg'), form = dlg && dlg.querySelector('form');
  const open = html => { form.innerHTML = html; dlg.showModal(); };
  el.querySelectorAll('[data-bx]').forEach(b => b.addEventListener('click', async () => {
    const k = b.dataset.bx;
    if (k === 'leave') { B.endPreview(); refresh(); }
    if (k === 'import') { if (confirm('用這份分享覆蓋你自己的手提箱與編隊？原本的資料會被取代。')) { store.set('box', w.p); B.endPreview(); refresh(); } }
    if (k === 'share') {
      open(`<h2 id="bx-dlg-h">分享網址</h2><p class="muted small">網址本身就包含整個手提箱與編隊，不會上傳到任何地方。對方打開時會先進入預覽，不會直接覆蓋他的資料。</p><div class="bx-url"><input class="field" id="bx-url" readonly value="產生中……" aria-label="分享網址"><button class="btn primary" type="button" id="bx-copy">複製</button></div><p class="muted small" id="bx-len"></p><div class="sheet-a"><button class="btn" value="x">關閉</button></div>`);
      try {
        const code = await B.encode(w.p, G), url = location.origin + location.pathname + '#/share?c=' + code;
        const inp = form.querySelector('#bx-url'); inp.value = url; inp.select();
        form.querySelector('#bx-len').textContent = `長度 ${url.length} 個字元。` + (url.length > 2000 ? '有些聊天軟體會截斷過長的網址，可以改用匯出圖片。' : '');
        form.querySelector('#bx-copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = '已複製'; } catch (err) { inp.select(); document.execCommand('copy'); e.target.textContent = '已複製'; } });
      } catch (err) { form.querySelector('#bx-url').value = '產生失敗：' + err.message; }
    }
    if (k === 'export') {
      open(`<h2 id="bx-dlg-h">匯出圖片</h2><p class="muted small">匯出的是你現在正在看的內容${w.preview ? '（目前是別人的分享預覽）' : ''}。圖片寬 1480 像素。</p>
<fieldset class="bx-radio"><legend>範圍</legend><label><input type="radio" name="sc" value="teams">只有編隊</label><label><input type="radio" name="sc" value="pool">只有持有角色與心相</label><label><input type="radio" name="sc" value="both" checked>編隊＋持有</label></fieldset>
<div class="bx-out" id="bx-out"></div><div class="sheet-a"><button class="btn" value="x">關閉</button><button class="btn primary" type="button" id="bx-go">產生圖片</button></div>`);
      form.querySelector('#bx-go').addEventListener('click', async e => {
        const out = form.querySelector('#bx-out'), btn = e.target; btn.disabled = true; out.innerHTML = '<p class="muted">正在載入圖片並繪製……</p>';
        try {
          const { drawCard } = await import('../lib/boximg.js');
          const blob = await drawCard({ G, R, p: w.p, scope: form.querySelector('[name=sc]:checked').value });
          const url = URL.createObjectURL(blob);
          out.innerHTML = `<img src="${url}" alt="匯出的手提箱圖片預覽"><a class="btn primary" download="r1999-手提箱${w.p.id ? '-' + esc(w.p.id) : ''}.png" href="${url}">下載 PNG</a>`;
        } catch (err) { out.innerHTML = `<p class="bad">匯出失敗：${esc(err.message)}</p>`; }
        btn.disabled = false;
      });
    }
  }));
  return { open, dlg, form };
}

export const headOf = (x, c, p) => {
  const h = x.h;
  let i = c ? c.s : 0;
  if (i < 2) i = p.art === 'ins' && (c ? c.i >= 2 : true) && h.skins.length > 1 ? 1 : 0;
  const sk = h.skins[i] || h.skins[0];
  return sk && sk.mid ? skinImg(sk.id, 'mid') : artUrl(x.n, 'icon');
};
const insGlyph = (i, max) => `<span class="ins" aria-label="洞悉 ${i}">${Array.from({ length: max }, (_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</span>`;

export function workspace(ctx) {
  const { G, D, now, store } = ctx;
  const cv = (curVer(D, now).cur || {}).id;
  const R = B.roster(G, D, cv);
  const w = B.ws(store, G);
  return { R, w, cv };
}

export default {
  game: true,
  render(ctx) {
    const { G } = ctx, q = Object.fromEntries(ctx.q);
    const { R, w } = workspace(ctx), p = w.p;
    const tab = q.tab === 'eq' ? 'eq' : 'ch';
    const own = q.own || 'all', kw = (q.q || '').trim().toLowerCase();
    const mode = q.mode === 'por' ? 'por' : 'edit';
    const futN = R.filter(x => x.future).length;
    const base = R.filter(x => !x.future || p.future);
    const nOwn = base.filter(x => p.ch[x.n]).length;
    const top = `${head('我的手提箱', '登記你持有的角色與心相。點一下角色就持有，再點開設定等級、洞悉、共鳴、塑造與衣著；心相點一下持有、再點升增幅。資料只存在這台裝置，可以用網址或圖片分享。')}
${previewBar(w, R)}
<div class="bx-top"><label class="bx-id"><span>ID</span><input class="field" id="bx-id" maxlength="${B.ID_MAX}" value="${esc(p.id)}" placeholder="顯示在匯出圖片最上方（20 字內）" aria-label="ID"></label>
<button class="btn" type="button" id="bx-def">預設值</button>${toolsBar()}</div>
<nav class="tabs" role="tablist"><a role="tab" href="#/box" aria-selected="${tab === 'ch'}">角色 <span class="n">${nOwn}/${base.length}</span></a><a role="tab" href="#/box?tab=eq" aria-selected="${tab === 'eq'}">心相 <span class="n">${Object.keys(p.eq).length}/${G.equips.length}</span></a></nav>`;
    if (tab === 'eq') {
      const rr = q.r ? +q.r : 0;
      const list = G.equips.filter(e => (!rr || e.rare + 1 === rr) && (own === 'all' || (own === 'own') === !!p.eq[e.id]) && (!kw || (e.name + e.en + e.skill + e.eff).toLowerCase().includes(kw))).slice().sort((a, b) => b.rare - a.rare || b.id - a.id);
      return `${top}
<div class="filters"><input class="field" data-q="q" value="${esc(q.q || '')}" placeholder="搜尋心相名稱或效果" aria-label="搜尋心相">
${filterChip('own', 'all', '全部', own)}${filterChip('own', 'own', '持有', own)}${filterChip('own', 'not', '未持有', own)}
${[6, 5, 4, 3, 2].map(r => filterChip('r', String(r), r + '★', q.r || '')).join('')}
<button class="btn ghost" type="button" id="bx-eqall">全部設為持有</button><button class="btn ghost" type="button" id="bx-eqnone">全部取消</button></div>
<p class="muted small">點卡片：持有／增幅＋1（最高 5）。左上「−」降增幅，右上「×」取消持有。增幅 1 不顯示數字。</p>
${list.length ? `<div class="bx-grid eq">${list.map(e => { const a = p.eq[e.id]; return `<div class="bx-card${a ? ' own' : ''}" data-e="${e.id}">
<button class="bx-tap" type="button" data-act="eqtap" aria-label="${esc(e.name)}${a ? `，增幅 ${a}，點一下升增幅` : '，點一下持有'}"><span class="bx-img"><img src="${eqIcon(e)}" alt="" loading="lazy" decoding="async"></span>${a > 1 ? `<span class="bx-amp">${a}</span>` : ''}</button>
${a ? `<button class="bx-mini l" type="button" data-act="eqdown" aria-label="降低 ${esc(e.name)} 的增幅">−</button><button class="bx-mini r" type="button" data-act="equnown" aria-label="取消持有 ${esc(e.name)}">×</button>` : ''}
<a class="bx-n" href="#/p/${e.id}">${esc(e.name)}</a><span class="bx-s">${rareStars(e.rare)}</span></div>`; }).join('')}</div>` : empty('沒有符合的心相')}
${dialogs()}`;
    }
    const a = q.a || '', rr = q.r ? +q.r : 0, dm = q.dmg || '';
    const list = base.filter(x => (!a || x.a === a) && (!rr || x.r === rr) && (!dm || x.dmg === dm) && (own === 'all' || (own === 'own') === !!p.ch[x.n]) && (!kw || (x.n + ' ' + x.en).toLowerCase().includes(kw)));
    return `${top}
<div class="filters"><input class="field" data-q="q" value="${esc(q.q || '')}" placeholder="搜尋角色（中文或英文名）" aria-label="搜尋角色">
${filterChip('own', 'all', '全部', own)}${filterChip('own', 'own', '持有', own)}${filterChip('own', 'not', '未持有', own)}
${[6, 5, 4, 3].map(r => filterChip('r', String(r), r + '★', q.r || '')).join('')}</div>
<div class="filters">${B.AFFS.map(x => filterChip('a', x, aff(x) + x, a)).join('')}${filterChip('dmg', '現實創傷', '現實', dm)}${filterChip('dmg', '精神創傷', '精神', dm)}</div>
<div class="filters bx-modes"><span class="muted small">點擊角色時：</span>${filterChip('mode', 'edit', '開啟設定', mode)}${filterChip('mode', 'por', '升塑造', mode)}
<button class="chip" type="button" id="bx-art" aria-pressed="${p.art === 'ins'}">預設立繪：${p.art === 'ins' ? '洞悉' : '初始'}</button>
<button class="chip" type="button" id="bx-fut" aria-pressed="${p.future}">未來視${futN ? `<span class="n">${futN}</span>` : ''}</button></div>
<p class="muted small">${mode === 'por' ? '升塑造模式：未持有點一下＝持有（0 塑），再點＋1 塑到 5 塑；左上「−」降塑造，0 塑再按就取消持有。' : '點未持有的角色＝依「預設值」持有；點已持有的角色開啟設定。卡片下方的洞悉、共鳴點一下＋1。'}${p.future ? ' 未來視已開啟：顯示台版還沒開放的角色。' : ''}</p>
${list.length ? `<div class="bx-grid">${list.map(x => { const c = p.ch[x.n]; return `<div class="bx-card${c ? ' own' : ''}${x.future ? ' fut' : ''}" data-n="${esc(x.n)}">
<button class="bx-tap" type="button" data-act="tap" aria-label="${esc(x.n)}${c ? `，已持有，${mode === 'por' ? '點一下升塑造' : '點一下開啟設定'}` : '，點一下持有'}"><span class="bx-img a-${x.a}"><img src="${headOf(x, c, p)}" alt="" loading="lazy" decoding="async"></span>${c && c.p ? `<span class="bx-por">塑${c.p}</span>` : ''}${x.future ? '<span class="bx-fut">未開放</span>' : ''}</button>
${c ? `${mode === 'por' ? `<button class="bx-mini l" type="button" data-act="pordown" aria-label="降低 ${esc(x.n)} 的塑造">−</button>` : x.h.skins.length > 1 ? `<button class="bx-mini l sk" type="button" data-act="skin" aria-label="切換 ${esc(x.n)} 的衣著">衣</button>` : ''}<button class="bx-mini r" type="button" data-act="unown" aria-label="取消持有 ${esc(x.n)}">×</button>` : ''}
<span class="bx-n">${aff(x.a)}${esc(x.n)}</span>
${c ? `<span class="bx-q"><span class="lv num">Lv.${c.lv}</span><button type="button" data-act="ins" aria-label="${esc(x.n)} 洞悉 ${c.i}，點一下＋1">${insGlyph(c.i, B.maxIns(x.h))}</button><button type="button" class="res num" data-act="res" aria-label="${esc(x.n)} 共鳴 ${c.r}，點一下＋1">鳴${c.r}</button></span>` : `<span class="bx-s">${'★'.repeat(x.r)}</span>`}</div>`; }).join('')}</div>` : empty('沒有符合的角色')}
${dialogs()}`;
  },
  mount(ctx, el) {
    const { G } = ctx, q = Object.fromEntries(ctx.q);
    const { R, w } = workspace(ctx), p = w.p;
    const keep = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
    const commit = () => { B.save(ctx.store, w); keep(); };
    const T = wireTools(ctx, el, w, R, keep);
    const byN = Object.fromEntries(R.map(x => [x.n, x]));
    const idIn = el.querySelector('#bx-id');
    if (idIn) idIn.addEventListener('change', () => { p.id = idIn.value.slice(0, B.ID_MAX); B.save(ctx.store, w); });
    const tg = (id, f) => { const b = el.querySelector(id); if (b) b.addEventListener('click', f); };
    tg('#bx-art', () => { p.art = p.art === 'ins' ? 'base' : 'ins'; commit(); });
    tg('#bx-fut', () => { p.future = !p.future; commit(); });
    tg('#bx-eqall', () => { if (confirm('把全部心相設為持有（已持有的保留原本的增幅）？之後再把沒有的點掉就好。')) { G.equips.forEach(e => { p.eq[e.id] = p.eq[e.id] || 1; }); p.eqAll = true; commit(); } });
    tg('#bx-eqnone', () => { if (confirm('取消全部心相的持有？')) { p.eq = {}; p.eqAll = false; commit(); } });
    tg('#bx-def', () => editDefaults(T, p, commit));
    el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      const card = b.closest('.bx-card'), act = b.dataset.act;
      if (card.dataset.e) {
        const id = card.dataset.e, a = p.eq[id] || 0;
        if (act === 'eqtap') p.eq[id] = Math.min(5, a + 1);
        if (act === 'eqdown') { if (a > 1) p.eq[id] = a - 1; }
        if (act === 'equnown') delete p.eq[id];
        return commit();
      }
      const n = card.dataset.n, x = byN[n], c = p.ch[n];
      if (act === 'tap') {
        if (!c) { p.ch[n] = q.mode === 'por' ? { ...B.fresh(x.h, p.def), p: 0 } : B.fresh(x.h, p.def); return commit(); }
        if (q.mode === 'por') { c.p = Math.min(5, c.p + 1); return commit(); }
        return editChar(T, x, c, p, commit);
      }
      if (act === 'pordown') { if (c.p > 0) c.p--; else delete p.ch[n]; return commit(); }
      if (act === 'unown') { delete p.ch[n]; return commit(); }
      if (act === 'ins') { if (c.i < B.maxIns(x.h)) { c.i++; c.lv = Math.min(c.lv, B.capOf(x.h, c.i)); } return commit(); }
      if (act === 'res') { if (c.r < B.maxRes(x.h)) c.r++; return commit(); }
      if (act === 'skin') return pickSkin(T, x, c, p, commit);
    }));
  },
};

/* ---------- 對話框：角色設定、衣著、預設值（草稿：按完成才存） ---------- */
const stepper = (k, label, v, min, max, quick = []) => `<div class="stp" data-k="${k}" data-min="${min}" data-max="${max}"><span class="stp-l">${label}</span><button type="button" class="btn" data-d="-1" aria-label="${label}減一">−</button><output class="num">${v}</output><button type="button" class="btn" data-d="1" aria-label="${label}加一">＋</button>${quick.map(([t, val]) => `<button type="button" class="chip" data-set="${val}">${t}</button>`).join('')}</div>`;
function wireSteppers(form, draft, onChange) {
  form.querySelectorAll('.stp').forEach(s => {
    const k = s.dataset.k, out = s.querySelector('output');
    const set = v => { const min = +s.dataset.min, max = +s.dataset.max; draft[k] = v === 'max' ? 'max' : Math.max(min, Math.min(max, v)); out.textContent = draft[k] === 'max' ? '最高' : draft[k]; onChange && onChange(k); };
    s.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => set((draft[k] === 'max' ? +s.dataset.max : +draft[k]) + +b.dataset.d)));
    s.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => set(b.dataset.set === 'max' ? 'max' : +b.dataset.set)));
  });
}
function editChar(T, x, c, p, commit) {
  const h = x.h, d = { ...c };
  const body = () => `<h2 id="bx-dlg-h">${aff(x.a)}${esc(x.n)}</h2><p class="muted small">${'★'.repeat(x.r)}・${esc(x.dmg)}・洞悉上限 ${B.maxIns(h)}・共鳴上限 ${B.maxRes(h)}</p>
<div class="stps">${stepper('i', '洞悉', d.i, 0, B.maxIns(h))}${stepper('lv', '等級', d.lv, 1, B.capOf(h, d.i), [['1', 1], ['最高', B.capOf(h, d.i)]])}${stepper('r', '共鳴', d.r, 1, B.maxRes(h), [['10', Math.min(10, B.maxRes(h))], ['最高', B.maxRes(h)]])}${stepper('p', '塑造', d.p, 0, 5)}</div>
${h.skins.length > 1 ? `<div class="bx-skins" role="radiogroup" aria-label="衣著">${h.skins.map((s, i) => `<button type="button" class="bx-sk${d.s === i ? ' on' : ''}" data-s="${i}" role="radio" aria-checked="${d.s === i}"><img src="${skinImg(s.id, 'mid')}" alt="" loading="lazy"><span>${esc(i === 0 ? '初始' : i === 1 ? '洞悉' : s.name)}</span></button>`).join('')}</div><p class="muted small">衣著選「初始」或「洞悉」時，會跟著「預設立繪」切換顯示。</p>` : ''}
<p class="muted small"><a href="#/c/${enc(x.n)}">角色詳情</a>・<a href="#/c/${enc(x.n)}?tab=grow">養成材料</a></p>
<div class="sheet-a"><button type="button" class="btn bad" id="ed-rm">取消持有</button><span></span><button class="btn" value="x">取消</button><button type="button" class="btn primary" id="ed-ok">完成</button></div>`;
  const render = () => {
    T.form.innerHTML = body();
    wireSteppers(T.form, d, k => { if (k === 'i') { d.lv = Math.min(d.lv, B.capOf(h, d.i)); render(); } });
    T.form.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { d.s = +b.dataset.s; render(); }));
    T.form.querySelector('#ed-ok').addEventListener('click', () => { Object.assign(c, d, { lv: Math.min(d.lv === 'max' ? 99 : d.lv, B.capOf(h, d.i)) }); T.dlg.close(); commit(); });
    T.form.querySelector('#ed-rm').addEventListener('click', () => { delete p.ch[x.n]; T.dlg.close(); commit(); });
  };
  render(); if (!T.dlg.open) T.dlg.showModal();
}
function pickSkin(T, x, c, p, commit) {
  T.open(`<h2 id="bx-dlg-h">${esc(x.n)} 的衣著</h2><div class="bx-skins">${x.h.skins.map((s, i) => `<button type="button" class="bx-sk${c.s === i ? ' on' : ''}" data-s="${i}"><img src="${skinImg(s.id, 'mid')}" alt="" loading="lazy"><span>${esc(i === 0 ? '初始' : i === 1 ? '洞悉' : s.name)}</span></button>`).join('')}</div><div class="sheet-a"><button class="btn" value="x">關閉</button></div>`);
  T.form.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { c.s = +b.dataset.s; T.dlg.close(); commit(); }));
}
function editDefaults(T, p, commit) {
  const d = { ...p.def };
  T.open(`<h2 id="bx-dlg-h">預設值</h2><p class="muted small">點未持有的角色時，會照這裡的設定持有。先把你箱子裡「最多角色的狀態」設成預設，登記起來最快；例如洞悉三、滿級、共鳴 10、零塑。按「完成」才會生效。</p>
<div class="stps">${stepper('ins', '洞悉', d.ins === 'max' ? '最高' : d.ins, 0, 3, [['最高', 'max']])}${stepper('lv', '等級', d.lv === 'max' ? '最高' : d.lv, 1, 60, [['1', 1], ['最高', 'max']])}${stepper('res', '共鳴', d.res, 1, 15, [['5', 5], ['10', 10], ['15', 15]])}${stepper('por', '塑造', d.por, 0, 5)}</div>
<p class="muted small">「最高」會依各角色的星級自動換算（例如三、四星的洞悉最高是 2）。</p>
<div class="sheet-a"><button class="btn" value="x">取消</button><button type="button" class="btn primary" id="df-ok">完成</button></div>`);
  wireSteppers(T.form, d);
  T.form.querySelector('#df-ok').addEventListener('click', () => { p.def = { ...p.def, ...d }; T.dlg.close(); commit(); });
}
