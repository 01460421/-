// 編隊室：最多 8 支隊伍，每隊三位上場＋一位替補，每人一個心相（雙生舞伶可裝兩個）。
// 每支隊伍即時分析：靈感對位、傷害類型、技能定位、估算數值、心相是否為推薦，以及主線首領的建議與迴避。
import { esc, enc, head, aff, eqIcon } from '../lib/ui.js';
import * as B from '../lib/box.js';
import { previewBar, toolsBar, dialogs, wireTools, workspace, headOf } from './box.js';

const fmt = n => Math.round(n).toLocaleString('en-US');
const affRow = (vs) => `<div class="tm-vs">${B.AFFS.map(a => { const v = vs[a], s = v.adv - v.dis; return `<div class="tm-v ${s > 0 ? 'good' : s < 0 ? 'bad' : ''}"><span>${aff(a)}對${a}</span><b class="num">${v.adv ? '克' + v.adv : ''}${v.adv && v.dis ? '／' : ''}${v.dis ? '被' + v.dis : ''}${!v.adv && !v.dis ? '—' : ''}</b></div>`; }).join('')}</div>`;

export default {
  game: true,
  needs: ['story'],
  render(ctx) {
    const { G, X } = ctx;
    const { R, w } = workspace(ctx), p = w.p;
    const bosses = bossList(X.story);
    const ownedN = Object.keys(p.ch).length;
    return `${head('編隊室', '<span class="lede">三人上場，一人候補；靈感相生相剋，陣容便是一局尚未落子的棋。</span>每隊三位上場、一位替補，各配一個心相。排好以後會列出靈感克制、傷害類型、技能定位和估算數值，也會告訴你哪些主線首領好打、哪些最好避開。')}
${previewBar(w, R)}
<div class="bx-top">${toolsBar()}${p.teams.length < B.TEAM_MAX ? '<button class="btn" type="button" id="tm-add">新增隊伍</button>' : ''}<span class="muted small">${ownedN ? `手提箱裡有 ${ownedN} 位角色可以選。` : '手提箱還是空的，選角色時會列出全部角色；先到<a href="#/box">我的手提箱</a>登記會更方便。'}</span></div>
<div class="tm-list">${p.teams.map((t, ti) => teamCard(G, p, t, ti, bosses)).join('')}</div>
<p class="muted small">獸克木、木克星、星克岩、岩克獸，靈智互克。「克 n」「被 n」是上場角色裡克制、被克制的人數。數值不含共鳴、心相與塑造。</p>
${dialogs()}`;
  },
  mount(ctx, el) {
    const { G, X } = ctx;
    const { R, w } = workspace(ctx), p = w.p;
    const keep = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
    const commit = () => { B.save(ctx.store, w); keep(); };
    const T = wireTools(ctx, el, w, R, keep);
    const add = el.querySelector('#tm-add');
    if (add) add.addEventListener('click', () => { p.teams.push(B.emptyTeam(p.teams.length)); commit(); });
    el.querySelectorAll('[data-tname]').forEach(inp => {
      const ti = +inp.dataset.tname, hint = el.querySelector(`#tm-hint-${ti}`);
      inp.addEventListener('input', () => { hint.hidden = [...inp.value].length <= B.NAME_MAX; });
      inp.addEventListener('change', () => { p.teams[ti].n = [...inp.value].slice(0, B.NAME_MAX).join(''); commit(); });
    });
    el.querySelectorAll('[data-tm]').forEach(b => b.addEventListener('click', () => {
      const [act, ti, k] = b.dataset.tm.split(':').map((x, i) => i ? +x : x);
      const t = p.teams[ti];
      if (act === 'char') return pickChar(T, G, R, p, t, k, commit);
      if (act === 'eq' || act === 'eq2') return pickEq(T, G, p, t, k, act === 'eq2', commit);
      if (act === 'clear') { if (confirm(`清空「${t.n}」？`)) { t.m = B.emptyTeam(ti).m; commit(); } }
      if (act === 'del') { if (confirm(`刪除「${t.n}」？`)) { p.teams.splice(ti, 1); commit(); } }
      if (act === 'up' && ti > 0) { [p.teams[ti - 1], p.teams[ti]] = [p.teams[ti], p.teams[ti - 1]]; commit(); }
      if (act === 'swap' && k < 3) { [t.m[k], t.m[k + 1]] = [t.m[k + 1], t.m[k]]; commit(); }
    }));
  },
};

export function bossList(story) {
  if (!story) return [];
  return story.enemies.filter(e => e.boss && e.a).map(e => ({ n: e.n, a: e.a, at: e.at && e.at[0] }));
}
function teamCard(G, p, t, ti, bosses) {
  const r = B.teamReport(G, p, t, bosses);
  const slot = (m, k) => {
    const id = `${ti}:${k}`;
    if (!m.c) return `<div class="tm-slot empty"><span class="tm-pos">${k < 3 ? '位置 ' + (k + 1) : '替補'}</span><button type="button" class="tm-add" data-tm="char:${id}" aria-label="${esc(t.n)} ${k < 3 ? '位置 ' + (k + 1) : '替補'}：選角色">＋</button></div>`;
    const h = G.heroes[m.c], c = p.ch[m.c], x = { n: m.c, h };
    const eqs = [['eq', m.e], ...(m.c === B.TWIN.hero ? [['eq2', m.e2]] : [])];
    return `<div class="tm-slot"><span class="tm-pos">${k < 3 ? '位置 ' + (k + 1) : '替補'}</span>
<button type="button" class="tm-av a-${h.aff}" data-tm="char:${id}" aria-label="更換 ${esc(m.c)}"><img src="${headOf(x, c, p)}" alt="" loading="lazy">${c && c.p ? `<span class="bx-por">塑${c.p}</span>` : ''}</button>
<div class="tm-info"><a href="#/c/${enc(m.c)}"><b>${aff(h.aff)}${esc(m.c)}</b></a><span class="muted small num">${c ? `Lv.${c.lv}・洞悉 ${c.i}・共鳴 ${c.r}` : '未持有'}</span>
<div class="tm-eqs">${eqs.map(([a, e]) => { const E = e && G.EQ[e]; const rec = (h.rec || []).includes(e); return `<button type="button" class="tm-eq${E ? '' : ' none'}" data-tm="${a}:${id}" aria-label="${esc(m.c)} 的心相：${E ? esc(E.name) : '未裝備'}">${E ? `<img src="${eqIcon(E)}" alt="" loading="lazy"><span>${esc(E.name)}${p.eq[e] > 1 ? ` <b class="num">${p.eq[e]}</b>` : ''}${rec ? '<i class="rec">推薦</i>' : ''}</span>` : '<span>＋ 心相</span>'}</button>`; }).join('')}</div></div>
${k < 3 ? `<button type="button" class="tm-sw" data-tm="swap:${id}" aria-label="和下一個位置交換">⇄</button>` : ''}</div>`;
  };
  return `<section class="card tm" aria-label="${esc(t.n)}">
<div class="tm-h"><label><span class="sr">隊伍名稱</span><input class="field tm-name" data-tname="${ti}" value="${esc(t.n)}" aria-label="隊伍名稱"></label><span class="tm-hint" id="tm-hint-${ti}" hidden>隊名最多 ${B.NAME_MAX} 個字，超過的部分不會保存。</span>
<span class="tm-act">${ti ? `<button class="btn ghost" type="button" data-tm="up:${ti}:0" aria-label="往上移">上移</button>` : ''}<button class="btn ghost" type="button" data-tm="clear:${ti}:0">清空</button>${p.teams.length > 1 ? `<button class="btn ghost" type="button" data-tm="del:${ti}:0">刪除</button>` : ''}</span></div>
<div class="tm-slots">${t.m.map(slot).join('')}</div>
${r.empty ? '' : `<details class="tm-rep" open><summary>隊伍分析</summary>
<div class="tm-grid">
<div><h4>估算基礎數值（上場三位合計）</h4><dl class="tm-stat"><div><dt>攻擊</dt><dd class="num">${fmt(r.atk)}</dd></div><div><dt>生命</dt><dd class="num">${fmt(r.hp)}</dd></div><div><dt>現實防禦</dt><dd class="num">${fmt(r.def)}</dd></div><div><dt>精神防禦</dt><dd class="num">${fmt(r.mdef)}</dd></div></dl>
<p class="muted small">平均洞悉 ${r.avgIns.toFixed(1)}・平均共鳴 ${r.avgRes.toFixed(1)}・傷害類型 ${Object.entries(r.dmg).map(([k, v]) => `${esc(k.replace('創傷', ''))} ${v}`).join('、')}</p></div>
<div><h4>技能定位</h4><div class="tm-roles">${B.ROLE_ORDER.map(k => `<span class="tag${r.rl.includes(k) ? ' on' : ''}">${k}</span>`).join('')}</div></div>
<div class="wide"><h4>靈感對位</h4>${affRow(r.vs)}</div>
${r.best.length ? `<div><h4>適合挑戰的主線首領</h4><ul class="tm-boss">${r.best.map(b => `<li>${aff(b.a)}<a href="#/enemies?q=${enc(b.n)}">${esc(b.n)}</a>${b.at ? `<a class="muted small" href="#/story?ch=${b.at[0]}&s=${b.at[1]}">${esc(b.at[2])}</a>` : ''}</li>`).join('')}</ul></div>` : ''}
${r.worst.length ? `<div><h4>要小心的首領</h4><ul class="tm-boss">${r.worst.map(b => `<li>${aff(b.a)}<a href="#/enemies?q=${enc(b.n)}">${esc(b.n)}</a>${b.at ? `<a class="muted small" href="#/story?ch=${b.at[0]}&s=${b.at[1]}">${esc(b.at[2])}</a>` : ''}</li>`).join('')}</ul></div>` : ''}
${r.notes.length ? `<div class="wide"><h4>建議</h4><ul class="tm-notes">${r.notes.map(([k, s]) => `<li class="${k}">${esc(s)}</li>`).join('')}</ul></div>` : ''}
</div></details>`}
</section>`;
}

function pickChar(T, G, R, p, t, k, commit) {
  const owned = R.filter(x => p.ch[x.n]);
  const list0 = owned.length ? owned : R.filter(x => !x.future || p.future);
  const inTeam = new Set(t.m.map(m => m.c).filter(Boolean));
  let a = '', kw = '';
  const draw = () => {
    const list = list0.filter(x => (!a || x.a === a) && (!kw || (x.n + x.en).toLowerCase().includes(kw)));
    T.form.querySelector('#pk-l').innerHTML = list.map(x => { const dis = inTeam.has(x.n) && t.m[k].c !== x.n; const c = p.ch[x.n]; return `<button type="button" class="pk-i${t.m[k].c === x.n ? ' on' : ''}" data-n="${esc(x.n)}"${dis ? ' disabled title="同一隊不能重複"' : ''}><img src="${headOf(x, c, p)}" alt="" loading="lazy"><span>${aff(x.a)}${esc(x.n)}</span>${c ? `<small class="num">洞${c.i}・鳴${c.r}${c.p ? '・塑' + c.p : ''}</small>` : ''}</button>`; }).join('') || '<p class="muted">沒有符合的角色。</p>';
    T.form.querySelectorAll('.pk-i:not([disabled])').forEach(b => b.addEventListener('click', () => {
      const n = b.dataset.n, m = t.m[k]; if (m.c !== n) { m.c = n; m.e = null; m.e2 = null; const rec = (G.heroes[n].rec || []).find(id => p.eq[id]); if (rec) m.e = rec; }
      T.dlg.close(); commit();
    }));
  };
  T.open(`<h2 id="bx-dlg-h">${esc(t.n)}・${k < 3 ? '位置 ' + (k + 1) : '替補'}</h2><p class="muted small">${owned.length ? '只列出手提箱裡的角色。' : '手提箱還是空的，先列出全部角色。'}選了角色會自動裝上你持有的推薦心相。</p>
<div class="filters"><input class="field" id="pk-q" placeholder="搜尋" aria-label="搜尋角色"><span class="pk-a">${['', ...B.AFFS].map(x => `<button type="button" class="chip" data-a="${x}" aria-pressed="${x === a}">${x ? aff(x) + x : '全部'}</button>`).join('')}</span></div>
<div class="pk" id="pk-l"></div><div class="sheet-a">${t.m[k].c ? '<button type="button" class="btn bad" id="pk-rm">移出隊伍</button>' : ''}<span></span><button class="btn" value="x">取消</button></div>`);
  T.form.querySelector('#pk-q').addEventListener('input', e => { kw = e.target.value.trim().toLowerCase(); draw(); });
  T.form.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { a = b.dataset.a; T.form.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
  const rm = T.form.querySelector('#pk-rm'); if (rm) rm.addEventListener('click', () => { t.m[k] = { c: null, e: null, e2: null }; T.dlg.close(); commit(); });
  draw();
}
function pickEq(T, G, p, t, k, second, commit) {
  const m = t.m[k], h = G.heroes[m.c], rec = new Set(h.rec || []);
  const ownedIds = Object.keys(p.eq).map(Number);
  let list = (ownedIds.length ? ownedIds.map(id => G.EQ[id]) : G.equips).filter(Boolean);
  if (m.c === B.TWIN.hero) list = list.filter(e => second ? e.id === B.TWIN.b : true);
  list = list.slice().sort((a, b) => rec.has(b.id) - rec.has(a.id) || b.rare - a.rare || b.id - a.id);
  T.open(`<h2 id="bx-dlg-h">${esc(m.c)} 的心相${second ? '（第二個）' : ''}</h2><p class="muted small">${ownedIds.length ? '只列出持有的心相，' : '還沒登記心相，先列出全部，'}推薦心相排在最前面。同一個心相可以裝在不同隊伍。${m.c === B.TWIN.hero ? '雙生舞伶可以同時裝「藝術原子能」與「科學編舞法」。' : ''}</p>
<div class="pk eq">${list.map(e => `<button type="button" class="pk-i${(second ? m.e2 : m.e) === e.id ? ' on' : ''}" data-e="${e.id}"><img src="${eqIcon(e)}" alt="" loading="lazy"><span>${esc(e.name)}${rec.has(e.id) ? '<i class="rec">推薦</i>' : ''}</span><small>${'★'.repeat(e.rare + 1)}${p.eq[e.id] > 1 ? `・${p.eq[e.id]} 階` : ''}</small></button>`).join('')}</div>
<div class="sheet-a">${(second ? m.e2 : m.e) ? '<button type="button" class="btn bad" id="pe-rm">卸下</button>' : ''}<span></span><button class="btn" value="x">取消</button></div>`);
  T.form.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.e;
    if (second) m.e2 = id; else m.e = id;
    // 雙生舞伶先裝「藝術原子能」時，自動持有並裝上「科學編舞法」
    if (m.c === B.TWIN.hero && !second && id === B.TWIN.a && !m.e2) { if (!p.eq[B.TWIN.b]) p.eq[B.TWIN.b] = 1; m.e2 = B.TWIN.b; }
    if (!p.eq[id] && Object.keys(p.eq).length === 0) { /* 沒登記心相時不強迫持有 */ }
    T.dlg.close(); commit();
  }));
  const rm = T.form.querySelector('#pe-rm'); if (rm) rm.addEventListener('click', () => { if (second) m.e2 = null; else m.e = null; T.dlg.close(); commit(); });
}
