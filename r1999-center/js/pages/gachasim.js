// 抽卡模擬：仿遊戲的徵集畫面。卡池宣傳圖、雨滴花費、暴雨開場動畫、翻牌、NEW／UP 標記、收藏與塑造。
// 機率完全照 lib/gacha.js 的模型；抽到誰：六星 UP／常駐、五星 UP／常駐、四星以下從遊戲資料隨機。
import { MODEL, simulate, rngFrom, expectedPerSix } from '../lib/gacha.js';
import { isLimited, upCount } from '../lib/data.js';
import { status, fmtSpan } from '../lib/time.js';
import { esc, enc, sec, pct, artUrl, aff } from '../lib/ui.js';

const fresh = () => ({ pity: 0, guaranteed: false, spark: 0, total: 0, n6: 0, n5: 0, up: 0, lost: 0, log: [], last: [], seed: null, step: 0, owned: {}, hist: [] });
const norm = S => ({ ...fresh(), ...(S || {}), owned: (S && S.owned) || {}, hist: (S && S.hist) || [], last: ((S && S.last) || []).filter(p => p.n) });
const RC = { 6: 'r6', 5: 'r5', 4: 'r4', 3: 'r3', 2: 'r2' };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

function pickBanner(D, id, now) {
  if (id && D.EVT[id]) return D.EVT[id];
  const live = D.banners.filter(e => upCount(e) && status(D.span(e), now) === 'live');
  return live.find(isLimited) || live[0] || D.banners.filter(e => upCount(e)).slice(-1)[0];
}
/* 各星級的角色池：限定角色不進常駐；四星以下用遊戲資料補齊。 */
function pools(D, G, b) {
  const vi = b ? D.VIDX[b.ver] : 1e9, out = { 6: [], 5: [], 4: [], 3: [], 2: [] };
  const ok = n => { const c = D.CHR[n]; return !c || D.VIDX[c.first] == null || D.VIDX[c.first] <= vi; };
  Object.entries(G.heroes).forEach(([n, h]) => {
    const c = D.CHR[n], r = h.r || (c && c.r);
    if (!out[r] || !ok(n)) return;
    if (r === 6 && c && (c.ltd || !c.pool)) return;
    if (r === 5 && c && c.ltd) return;
    out[r].push(n);
  });
  return out;
}
const cardHtml = (D, G, p, i, big) => {
  const h = G.heroes[p.n] || {}, a = (D.CHR[p.n] && D.CHR[p.n].a) || h.aff || '';
  return `<div class="gcard ${RC[p.r]}${p.up ? ' up' : ''}${big ? ' big' : ''}" style="--d:${i}">
  <div class="gc-in"><div class="gc-back"></div><div class="gc-front">
    ${artUrl(p.n, 'i0') ? `<img src="${artUrl(p.n, 'i0')}" alt="" decoding="async">` : `<span class="gc-ph">${esc((p.n || '?')[0])}</span>`}
    <span class="gc-stars">${'★'.repeat(p.r)}</span>${p.isNew ? '<span class="gc-new">NEW</span>' : ''}${p.up ? '<span class="gc-up">UP</span>' : ''}
    <span class="gc-name">${a ? aff(a) : ''}<span class="gc-nm">${esc(p.n)}</span></span>
  </div></div></div>`;
};

export default {
  game: true,
  render({ D, G, q, now, store }) {
    const S = norm(store.get('sim'));
    const b = pickBanner(D, q.get('b'), now), ups = b ? (b.chars || []).filter(c => c.r === 6).map(c => c.n) : [];
    const ups5 = b ? (b.chars || []).filter(c => c.r === 5).map(c => c.n) : [];
    const upRate = ups.length >= 2 ? MODEL.upRate2 : MODEL.upRate, spark = b && isLimited(b) && /巡遊|週年|度朔/.test(b.btype || '');
    const choices = D.banners.filter(e => upCount(e)).slice().reverse().slice(0, 80);
    const luck = S.n6 ? (S.total / S.n6) : null, sp = b && D.span(b), st = b ? status(sp, now) : '';
    const owned = Object.entries(S.owned).sort((x, y) => ((G.heroes[y[0]] || {}).r || 0) - ((G.heroes[x[0]] || {}).r || 0) || y[1] - x[1]);
    return `<header class="page-h"><div><h1>抽卡模擬</h1><p><span class="lede">雨往上落，光圈亮起；這裡的每一抽都不花雨滴，只花一點好奇。</span>仿遊戲的徵集畫面，機率、保底、UP 與大保底都照官方模型。結果只存在這台裝置。</p></div></header>
<section class="gs-stage${b && b.img ? ' has-img' : ''}">
  ${b && b.img ? `<img class="gs-bg" src="${esc(b.img)}" alt="" decoding="async">` : ''}
  <div class="gs-top"><span class="gs-type">${b ? esc(b.btype || '徵集') : ''}</span><span class="gs-time">${b && sp ? esc(fmtSpan(sp.raw, true)) : ''}${st === 'live' ? '<b>進行中</b>' : ''}</span></div>
  <div class="gs-title"><small>徵集・SUMMON</small><h2>${b ? esc(b.name) : '沒有卡池'}</h2>${b ? `<a href="#/e/${enc(b.id)}">卡池詳情 ›</a>` : ''}</div>
  <div class="gs-ups">${ups.map(n => `<a href="#/c/${enc(n)}" class="gs-up6">${artUrl(n, 'i0') ? `<img src="${artUrl(n, 'i0')}" alt="" decoding="async">` : ''}<span>${esc(n)}<i>★★★★★★</i></span></a>`).join('')}${ups5.length ? `<div class="gs-up5">${ups5.map(n => `<span>${artUrl(n, 'icon/thumbnails') ? `<img src="${artUrl(n, 'icon/thumbnails')}" alt="" loading="lazy">` : ''}${esc(n)}</span>`).join('')}</div>` : ''}</div>
  <div class="gs-hud">
    <div class="gs-pity"><small>距離保底</small><b>${MODEL.hard - S.pity}</b><small>抽${S.guaranteed ? '・<em>下一個六星必定 UP</em>' : ''}</small></div>
    ${spark ? `<div class="gs-pity"><small>兌換進度</small><b>${S.spark}</b><small>/ 200</small>${S.spark >= 200 && ups.length ? `<button class="btn" type="button" data-spark="1">兌換 ${esc(ups[0])}</button>` : ''}</div>` : ''}
    <div class="gs-pity"><small>已花費</small><b>${(S.total * MODEL.cost).toLocaleString()}</b><small>雨滴</small></div>
  </div>
  <div class="gs-btns">
    <button type="button" class="gs-btn" data-sim="1"><span>徵集一次</span><small><i class="drop"></i>${MODEL.cost}</small></button>
    <button type="button" class="gs-btn ten" data-sim="10"><span>徵集十次</span><small><i class="drop"></i>${(MODEL.cost * 10).toLocaleString()}</small></button>
  </div>
</section>
<div class="gs-ctl">
  <select class="field" id="sim-b" aria-label="卡池">${choices.map(e => `<option value="${esc(e.id)}"${b && e.id === b.id ? ' selected' : ''}>${esc(e.ver)}・${esc(e.name)}（${esc((e.chars || []).filter(c => c.r === 6).map(c => c.n).join('、'))}）</option>`).join('')}</select>
  <button class="btn ghost" type="button" data-sim="up">抽到 UP 為止</button>
  <label class="gs-fast"><input type="checkbox" id="sim-fast"${store.get('simFast') ? ' checked' : ''}> 跳過動畫</label>
  <details class="gs-adv"><summary>種子與重來</summary><input class="field" id="sim-seed" type="number" placeholder="種子（可留空）" value="${S.seed == null ? '' : S.seed}" aria-label="亂數種子"><button class="btn ghost" type="button" data-sim="reset">清空紀錄重新開始</button></details>
</div>
${b ? `<p class="small muted">出六星時 ${pct(upRate)} 是 UP${ups.length >= 2 ? '之一' : ''}，歪了下一個必定是 UP；五星有一半是 UP${spark ? '；限定徵集 200 抽可以兌換' : ''}。第 ${MODEL.softStart + 1} 抽起六星機率逐抽提高，第 ${MODEL.hard} 抽必出。</p>` : ''}
${S.last.length ? sec('這一次', `<div class="gs-result">${S.last.map((p, i) => cardHtml(D, G, p, i)).join('')}</div>`) : ''}
<div class="card"><div class="kpi">
  <div><b>${S.total}</b><span>總抽數</span></div><div><b>${S.n6}</b><span>六星</span></div><div><b>${S.up}</b><span>UP</span></div><div><b>${S.lost}</b><span>歪</span></div><div><b>${S.n5}</b><span>五星</span></div>
  <div><b>${luck ? luck.toFixed(1) : '—'}</b><span>每個六星平均抽數（期望 ${expectedPerSix().toFixed(1)}）</span></div>
</div></div>
${owned.length ? sec('我的收藏', `<div class="gs-owned">${owned.map(([n, k]) => { const r = (G.heroes[n] || {}).r || 0; return `<a href="#/c/${enc(n)}" class="${RC[r] || ''}">${artUrl(n, 'icon') ? `<img src="${artUrl(n, 'icon')}" alt="" loading="lazy">` : ''}<b>${esc(n)}</b><small>${k > 1 ? '塑造 ' + ROMAN[Math.min(5, k - 1)] + (k > 6 ? `・溢出 ${k - 6}` : '') : '★'.repeat(r)}</small></a>`; }).join('')}</div>`, `${owned.length} 位`) : ''}
${S.log.length ? sec('六星紀錄', `<div class="tbl"><table><thead><tr><th class="num">#</th><th>角色</th><th>結果</th><th class="num">墊了幾抽</th><th class="num">累計抽數</th></tr></thead><tbody>${S.log.slice().reverse().map((x, i) => `<tr><td class="num">${S.log.length - i}</td><td>${esc(x.n || '')}</td><td>${x.up ? '<span class="pill-ok">UP</span>' : '<span class="pill-bad">歪</span>'}</td><td class="num">${x.at}</td><td class="num">${x.total}</td></tr>`).join('')}</tbody></table></div>`) : ''}
${S.hist.length ? sec('最近 100 抽', `<div class="gs-hist">${S.hist.slice().reverse().map(x => `<span class="${RC[x.r]}" title="${esc(x.n)}・${x.r} 星">${esc(x.n)}</span>`).join('')}</div>`) : ''}
<p class="small muted" style="margin-top:12px">模擬只是抽好玩的，每一抽都是獨立的機率；真正的機率看遊戲裡的公示。角色圖取自 Kornblume。</p>`;
  },
  mount(ctx, el) {
    const { store, D, G, now, setQ } = ctx;
    const sel = el.querySelector('#sim-b');
    sel.addEventListener('change', () => { store.set('sim', fresh()); setQ('b', sel.value); });
    const fast = el.querySelector('#sim-fast');
    fast.addEventListener('change', () => store.set('simFast', fast.checked));
    el.querySelector('[data-spark]')?.addEventListener('click', () => {
      const S = { ...fresh(), ...(store.get('sim') || {}) }, b = pickBanner(D, ctx.q.get('b'), now);
      const up = b && (b.chars || []).find(c => c.r === 6); if (!up || S.spark < 200) return;
      S.spark -= 200; S.up++; S.n6++; S.owned = { ...S.owned, [up.n]: (S.owned[up.n] || 0) + 1 };
      S.log = S.log.concat({ n: up.n, up: true, at: 0, total: S.total, spark: true });
      store.set('sim', S); setQ('_', '');
    });
    el.querySelectorAll('[data-sim]').forEach(btn => btn.addEventListener('click', () => {
      let S = norm(store.get('sim'));
      const seedEl = el.querySelector('#sim-seed'), seed = seedEl.value === '' ? null : Number(seedEl.value);
      if (btn.dataset.sim === 'reset' || seed !== S.seed) { S = fresh(); S.seed = seed; }
      if (btn.dataset.sim === 'reset') { store.set('sim', S); setQ('_', ''); return; }
      const rng = S.seed == null ? Math.random : rngFrom(S.seed * 1000003 + S.step);
      const b = pickBanner(D, ctx.q.get('b'), now), ups = b ? (b.chars || []).filter(c => c.r === 6).map(c => c.n) : [];
      const ups5 = b ? (b.chars || []).filter(c => c.r === 5).map(c => c.n) : [];
      const P = pools(D, G, b), any = a => a[Math.floor(rng() * a.length)];
      const upRate = ups.length >= 2 ? MODEL.upRate2 : MODEL.upRate;
      const not = (a, x) => { const f = a.filter(n => !x.includes(n)); return f.length ? f : a; };
      const who = p => {
        if (p.r === 6) return p.up && ups.length ? any(ups) : any(not(P[6], ups));
        if (p.r === 5) return ups5.length && rng() < 0.5 ? any(ups5) : any(not(P[5], ups5));
        return any(P[p.r].length ? P[p.r] : P[3]);
      };
      const run = n => {
        const res = simulate(n, { pity: S.pity, guaranteed: S.guaranteed, spark: S.spark, done: S.total, had5: S.n6 + S.n5 > 0 }, rng, MODEL, upRate);
        res.pulls.forEach((p, i) => {
          p.n = who(p) || '？';
          p.isNew = !S.owned[p.n]; S.owned[p.n] = (S.owned[p.n] || 0) + 1;
          if (p.r === 5) S.n5++;
          if (p.r === 6) { S.n6++; if (p.up) S.up++; else S.lost++; S.log.push({ n: p.n, up: p.up, at: p.at, total: S.total + i + 1 }); }
          S.hist.push({ n: p.n, r: p.r });
        });
        S.total += n; S.pity = res.state.pity; S.guaranteed = res.state.guaranteed; S.spark = res.state.spark; S.step++;
        return res.pulls;
      };
      let got;
      if (btn.dataset.sim === 'up') {
        let all = [], guard = 0;
        while (guard++ < 30) { const p = run(10); all = all.concat(p); if (p.some(x => x.up)) break; }
        // 只把六星和最後一輪攤開，前面的抽數在紀錄裡
        got = all.length > 10 ? all.slice(0, -10).filter(x => x.r === 6).concat(all.slice(-10)).slice(-10) : all;
      } else got = run(Number(btn.dataset.sim));
      S.last = got;
      if (S.log.length > 200) S.log = S.log.slice(-200);
      if (S.hist.length > 100) S.hist = S.hist.slice(-100);
      store.set('sim', S);
      const done = () => setQ('_', '');
      if (store.get('simFast') || matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
      summon(D, G, got, done);
    }));
  },
};

/* 開場動畫：暴雨（顏色看這一抽最高星級）→ 翻牌。點一下跳到下一步。 */
function summon(D, G, pulls, done) {
  const top = Math.max(...pulls.map(p => p.r)), wait = top >= 6 ? 2600 : top === 5 ? 2000 : 1500;
  const ov = document.createElement('div');
  ov.className = `summon ${RC[top]}`;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '徵集結果');
  ov.innerHTML = `<div class="sm-rain" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--t:${(0.5 + ((i * 7) % 10) / 14).toFixed(2)}s;--o:${(-((i * 13) % 20) / 10).toFixed(1)}s"></i>`).join('')}</div>
<div class="sm-core" aria-hidden="true"><span class="sm-ring"></span><span class="sm-ring b"></span><span class="sm-glow"></span></div>
<p class="sm-hint">點一下畫面繼續</p>
<div class="sm-cards${pulls.length === 1 ? ' one' : ''}">${pulls.map((p, i) => cardHtml(D, G, p, i, pulls.length === 1)).join('')}</div>
<button type="button" class="sm-ok">確定</button>`;
  document.body.appendChild(ov);
  document.body.classList.add('summoning');
  let stage = 0;
  const key = ev => { if (ev.key === 'Escape') close(); else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); next(); } };
  const close = () => { if (!ov.isConnected) return; ov.remove(); document.body.classList.remove('summoning'); document.removeEventListener('keydown', key); done(); };
  const next = () => {
    if (stage === 0) { stage = 1; ov.classList.add('reveal'); return; }
    if (stage === 1) { stage = 2; ov.classList.add('all'); return; }
    close();
  };
  document.addEventListener('keydown', key);
  ov.addEventListener('click', ev => { if (ev.target.closest('.sm-ok')) close(); else next(); });
  setTimeout(() => { if (stage === 0) next(); }, wait);
  setTimeout(() => { if (stage === 1) { stage = 2; ov.classList.add('all'); } }, wait + 220 * pulls.length + 700);
  ov.querySelector('.sm-ok').focus({ preventScroll: true });
}
