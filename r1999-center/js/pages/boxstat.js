// 箱子診斷：把手提箱拆開來看。收集率、靈感與星級分布、養成深度、估算投入、材料缺口、
// 心相契合、對各靈感敵人的應對能力、主線首領的對策人選，以及還沒有的六星。
import { esc, enc, head, empty, sec, aff, pct, rareStars, eqIcon } from '../lib/ui.js';
import { matCell, sumMats } from './char.js';
import { charStats } from './chars.js';
import * as B from '../lib/box.js';
import { previewBar, toolsBar, dialogs, wireTools, workspace, headOf } from './box.js';
import { bossList } from './teams.js';

const fmt = n => Math.round(n).toLocaleString('en-US');
const bars = (obj, label = k => k, total) => { const max = Math.max(1, ...Object.values(obj)); const tot = total || Object.values(obj).reduce((s, v) => s + v, 0) || 1; return `<div class="hb">${Object.entries(obj).map(([k, v]) => `<div class="hb-r"><span class="hb-k">${label(k)}</span><span class="hb-b"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span class="hb-v num">${v}<small>${pct(v / tot)}</small></span></div>`).join('')}</div>`; };
const mini = (x, p, extra = '') => `<a class="bs-u" href="#/c/${enc(x.n)}"><img src="${headOf(x, p.ch[x.n], p)}" alt="" loading="lazy"><span>${aff(x.a)}${esc(x.n)}</span>${extra}</a>`;

export default {
  game: true,
  needs: ['story'],
  render(ctx) {
    const { G, D, X } = ctx, q = Object.fromEntries(ctx.q);
    const { R, w } = workspace(ctx), p = w.p;
    const A = B.analyze(G, R, p);
    const top = `${head('箱子診斷', '把手提箱拆開來看：收集進度、靈感與星級的分布、養成深度、估算投入、還缺多少材料、心相是否對口，以及面對每一種靈感與主線首領時，箱子裡誰最派得上用場。')}${previewBar(w, R)}<div class="bx-top">${toolsBar()}<a class="btn" href="#/box">編輯手提箱</a><a class="btn" href="#/teams">編隊室</a></div>`;
    if (!A.owned.length) return top + empty('手提箱還是空的', '先到<a href="#/box">我的手提箱</a>登記持有的角色，這裡就會開始分析。') + dialogs();
    const tot = A.pool.length;
    // 材料缺口設定
    const tg = { ins: q.ti || 'max', res: +(q.tr || 10), only: q.to || 'five' };
    const gap = sumMats(B.materialGap(G, p, tg));
    // 未持有的六星：依最後一次主打卡池的時間（越久沒上越前面＝越可能復刻）
    const miss6 = A.pool.filter(x => x.r === 6 && !p.ch[x.n]).map(x => { const c = D.CHR[x.n]; const st = c ? charStats(D, c) : null; const last = st && st.last && st.last.sp ? st.last.sp.s : null; return { ...x, last, nb: st ? st.leads.length : 0, ltd: c && c.ltd }; }).sort((a, b) => (a.last || 0) - (b.last || 0));
    const bosses = bossList(X.story);
    const bossPlan = bosses.map(b => ({ ...b, team: A.owned.filter(x => B.ADV[x.a] === b.a).sort((x, y) => y.st.atk - x.st.atk).slice(0, 3) }));
    const weakAff = B.AFFS.slice().sort((a, b) => A.counter[a].n - A.counter[b].n)[0];
    const ltd = A.owned.filter(x => x.c && D.CHR[x.n] && D.CHR[x.n].ltd).length;
    const ltdAll = A.pool.filter(x => D.CHR[x.n] && D.CHR[x.n].ltd).length;
    const summary = [
      `持有 ${A.owned.length} 位角色（${pct(A.owned.length / tot)}），其中六星 ${A.six.length} 位、限定 ${ltd} 位。`,
      `${A.full} 位已經養滿（洞悉、等級、共鳴都到上限），平均洞悉 ${A.avgIns.toFixed(2)}、平均共鳴 ${A.avgRes.toFixed(1)}。`,
      `克制「${weakAff}」靈感的角色最少（${A.counter[weakAff].n} 位）${A.counter[weakAff].n < 2 ? '，遇到這種敵人時選擇不多，可以優先補強。' : '。'}`,
      A.recMiss.length ? `${A.recMiss.length} 位持有角色一個推薦心相都沒有。` : '每位持有角色都至少有一個推薦心相。',
    ];
    return `${top}
<div class="bs-sum card"><h2>診斷摘要</h2><ul>${summary.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
<div class="bs-kpi">
<div class="card bs-k"><span>角色收集</span><b class="num">${A.owned.length}<small>/${tot}</small></b><i>${pct(A.owned.length / tot)}</i></div>
<div class="card bs-k"><span>六星</span><b class="num">${A.byR[6] ? A.byR[6].own : 0}<small>/${A.byR[6] ? A.byR[6].all : 0}</small></b><i>塑造合計 ${A.six.reduce((s, x) => s + x.c.p, 0)}</i></div>
<div class="card bs-k"><span>限定角色</span><b class="num">${ltd}<small>/${ltdAll}</small></b><i>依台版卡池紀錄</i></div>
<div class="card bs-k"><span>心相</span><b class="num">${A.eqOwned.length}<small>/${G.equips.length}</small></b><i>五階 ${A.eqAmp[5]} 個</i></div>
<div class="card bs-k"><span>已養滿</span><b class="num">${A.full}</b><i>洞悉、等級、共鳴全滿</i></div>
<div class="card bs-k"><span>六星估算投入</span><b class="num">${fmt(A.pulls6)}<small> 抽</small></b><i>約 ${fmt(A.rain6)} 雨滴</i></div>
</div>
<p class="muted small">「六星估算投入」＝六星的總份數（每位 1＋塑造）×每出一隻六星的期望抽數 ${A.per6.toFixed(1)}（依官方機率與保底），不含歪掉與五星以下，只是量級參考。</p>

${sec('靈感 × 星級', `<div class="tbl"><table class="bs-grid"><thead><tr><th>靈感</th>${[6, 5, 4, 3].map(r => `<th>${r}★</th>`).join('')}<th>合計</th></tr></thead><tbody>${B.AFFS.map(a => { const row = A.grid[a]; const o = [6, 5, 4, 3].reduce((s, r) => s + row[r].own, 0), t = [6, 5, 4, 3].reduce((s, r) => s + row[r].all, 0); return `<tr><th>${aff(a)}${a}</th>${[6, 5, 4, 3].map(r => `<td class="num" style="--f:${row[r].all ? row[r].own / row[r].all : 0}">${row[r].own}<small>/${row[r].all}</small></td>`).join('')}<td class="num"><b>${o}</b><small>/${t}</small></td></tr>`; }).join('')}</tbody></table></div>
<div class="bs-two"><div><h4>傷害類型</h4>${bars(A.dmg, k => esc(k))}</div><div><h4>技能定位（自動判斷）</h4>${bars(A.roleCount, k => esc(k), A.owned.length)}</div></div>`, `${A.owned.length} 位`)}

${sec('養成深度', `<div class="bs-three"><div><h4>洞悉</h4>${bars(A.ins, k => '洞悉 ' + k)}</div><div><h4>共鳴</h4>${bars(A.res, k => '共鳴 ' + k)}</div><div><h4>塑造</h4>${bars(A.por, k => k + ' 塑')}</div></div>`)}

${sec('材料缺口', `<div class="filters"><span class="muted small">把</span>
${[['five', '五星以上'], ['six', '只看六星'], ['all', '全部持有']].map(([v, t]) => `<button class="chip" type="button" data-k="to" data-v="${v}" data-sticky aria-pressed="${tg.only === v}">${t}</button>`).join('')}
<span class="muted small">養到</span>${[['max', '洞悉最高'], ['2', '洞悉二']].map(([v, t]) => `<button class="chip" type="button" data-k="ti" data-v="${v}" data-sticky aria-pressed="${String(tg.ins) === v}">${t}</button>`).join('')}
${[5, 10, 15].map(v => `<button class="chip" type="button" data-k="tr" data-v="${v}" data-sticky aria-pressed="${tg.res === v}">共鳴 ${v}</button>`).join('')}</div>
${gap.length ? `<div class="mats big">${gap.map(matCell).join('')}</div><p class="muted small">不含升級所需的經驗與利齒子兒，也不扣你已經有的庫存。點材料可以看在哪幾關掉落。</p>` : '<p class="muted">照這個目標已經不缺材料了。</p>'}`)}

${sec('估算數值排行', `<div class="bs-two"><div><h4>攻擊</h4><ol class="bs-rank">${A.topAtk.map(x => `<li>${mini(x, p)}<b class="num">${fmt(x.st.atk)}</b></li>`).join('')}</ol></div><div><h4>生命</h4><ol class="bs-rank">${A.topHp.map(x => `<li>${mini(x, p)}<b class="num">${fmt(x.st.hp)}</b></li>`).join('')}</ol></div></div><p class="muted small">依目前洞悉與等級估算的基礎數值，不含共鳴、心相與塑造；遊戲只給了每個洞悉滿級的數值，中間等級用線性內插。</p>`)}

${sec('靈感應對', `<div class="bs-aff">${B.AFFS.map(a => { const c = A.counter[a]; const atk = Object.keys(B.ADV).find(k => B.ADV[k] === a); return `<div class="card bs-a${c.n < 2 ? ' weak' : ''}"><h4>面對 ${aff(a)}${a} 敵人</h4><p class="muted small">由 ${aff(atk)}${atk} 靈感克制；你有 ${c.n} 位，其中 ${c.inv} 位洞悉二以上。</p>${c.top.length ? `<div class="bs-us">${c.top.map(x => mini(x, p, `<small class="num">攻 ${fmt(x.st.atk)}</small>`)).join('')}</div>` : '<p class="bad small">箱子裡沒有克制這種靈感的角色。</p>'}</div>`; }).join('')}</div>`)}

${sec('主線首領對策', bossPlan.length ? `<div class="tbl"><table class="bs-boss"><thead><tr><th>首領</th><th>出現</th><th>推薦人選（克制靈感・估算攻擊最高）</th></tr></thead><tbody>${bossPlan.map(b => `<tr><th>${aff(b.a)}<a href="#/enemies?q=${enc(b.n)}">${esc(b.n)}</a></th><td>${b.at ? `<a href="#/story?ch=${b.at[0]}&s=${b.at[1]}">${esc(b.at[2])}</a>` : ''}</td><td>${b.team.length ? b.team.map(x => `<a href="#/c/${enc(x.n)}">${aff(x.a)}${esc(x.n)}</a>`).join('、') : '<span class="muted">沒有克制的角色</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">沒有首領資料。</p>', `${bossPlan.length} 位首領`)}

${sec('心相契合', `<div class="bs-two"><div><h4>增幅分布</h4>${bars(A.eqAmp, k => k + ' 階', A.eqOwned.length || 1)}</div>
<div><h4>缺少推薦心相的角色</h4>${A.recMiss.length ? `<ul class="bs-miss">${A.recMiss.slice(0, 16).map(x => `<li><a href="#/c/${enc(x.n)}">${esc(x.n)}</a>：${x.rec.map(id => G.EQ[id] ? `<a href="#/p/${id}">${esc(G.EQ[id].name)}</a>` : '').join('、')}</li>`).join('')}</ul>` : '<p class="muted">每位都有推薦心相。</p>'}</div></div>
${A.eqIdle.length ? `<h4>沒有任何持有角色推薦的心相（${A.eqIdle.length}）</h4><div class="bs-eqs">${A.eqIdle.slice(0, 24).map(id => `<a href="#/p/${id}" title="${esc(G.EQ[id].name)}"><img src="${eqIcon(G.EQ[id])}" alt="${esc(G.EQ[id].name)}" loading="lazy"></a>`).join('')}</div><p class="muted small">「推薦」來自遊戲內角色檔案的推薦心相；沒被推薦不代表不能用。</p>` : ''}`)}

${sec('還沒有的六星', miss6.length ? `<div class="bs-us wide">${miss6.map(x => mini(x, p, `<small>${x.ltd ? '限定・' : ''}${x.last ? '上次主打 ' + new Date(x.last + 8 * 3600e3).toISOString().slice(0, 10) : '未上過主打'}${x.nb ? `・${x.nb} 次` : ''}</small>`)).join('')}</div><p class="muted small">依上一次主打卡池的時間排序，越久沒出現的排越前面，比較可能復刻。<a href="#/forecast">版本預測</a>有預測的卡池檔期。</p>` : '<p class="muted">台版已開放的六星全部都有了。</p>', `${miss6.length} 位`)}
${dialogs()}`;
  },
  mount(ctx, el) {
    const { R, w } = workspace(ctx);
    wireTools(ctx, el, w, R, () => window.dispatchEvent(new HashChangeEvent('hashchange')));
  },
};
