import { MODEL, simulate, rngFrom, expectedPerSix } from '../lib/gacha.js';
import { isLimited, upCount, curVer } from '../lib/data.js';
import { status } from '../lib/time.js';
import { esc, enc, head, sec, pct, chip } from '../lib/ui.js';

const fresh = () => ({ pity: 0, guaranteed: false, spark: 0, total: 0, n6: 0, n5: 0, up: 0, lost: 0, log: [], last: [], seed: null, step: 0 });
let rng = Math.random;

function pickBanner(D, id, now) {
  if (id && D.EVT[id]) return D.EVT[id];
  const live = D.banners.filter(e => upCount(e) && status(D.span(e), now) === 'live');
  return live.find(isLimited) || live[0] || D.banners.filter(e => upCount(e)).slice(-1)[0];
}
export default {
  render({ D, q, now, store }) {
    const S = store.get('sim') || fresh();
    const b = pickBanner(D, q.get('b'), now), ups = b ? (b.chars || []).filter(c => c.r === 6).map(c => c.n) : [];
    const upRate = ups.length >= 2 ? MODEL.upRate2 : MODEL.upRate, spark = b && isLimited(b) && /巡遊|週年|度朔/.test(b.btype || '');
    const choices = D.banners.filter(e => upCount(e)).slice().reverse().slice(0, 60);
    const luck = S.n6 ? (S.total / S.n6) : null;
    return `${head('抽卡模擬', '照官方機率模型模擬徵集：保底、UP 機率與大保底都和真的一樣。結果只存在這台裝置；填種子可以重現同一串結果，方便和朋友比。')}
<div class="card"><div class="filters" style="margin:0">
  <select class="field" id="sim-b" aria-label="卡池">${choices.map(e => `<option value="${esc(e.id)}"${b && e.id === b.id ? ' selected' : ''}>${esc(e.ver)}・${esc(e.name)}（${esc((e.chars || []).filter(c => c.r === 6).map(c => c.n).join('、'))}）</option>`).join('')}</select>
  <input class="field" id="sim-seed" type="number" placeholder="種子（可留空）" value="${S.seed == null ? '' : S.seed}" aria-label="亂數種子">
</div>
${b ? `<p class="small" style="margin:10px 0 0">UP：${ups.map(n => chip(D, n, ' lead', 6)).join(' ')}　出六星時 ${pct(upRate)} 是 UP${ups.length >= 2 ? '之一' : ''}，歪了下一個必定是 UP${spark ? '；限定徵集，200 抽可以兌換' : ''}。<a href="#/e/${enc(b.id)}">卡池詳情</a></p>` : ''}
<div class="filters" style="margin:12px 0 0"><button class="btn" type="button" data-sim="1">單抽</button><button class="btn" type="button" data-sim="10">十連</button><button class="btn ghost" type="button" data-sim="up">抽到 UP 為止</button><button class="btn ghost" type="button" data-sim="reset">重新開始</button></div></div>
<div class="card" style="margin-top:12px"><div class="kpi">
  <div><b>${S.total}</b><span>總抽數（${(S.total * MODEL.cost).toLocaleString()} 雨滴）</span></div>
  <div><b>${S.n6}</b><span>六星</span></div><div><b>${S.up}</b><span>UP</span></div><div><b>${S.lost}</b><span>歪</span></div><div><b>${S.n5}</b><span>五星</span></div>
  <div><b>${S.pity}</b><span>目前墊抽${S.guaranteed ? '（大保底中）' : ''}</span></div>
  ${spark ? `<div><b>${S.spark}</b><span>兌換道具 / 200</span></div>` : ''}
  <div><b>${luck ? luck.toFixed(1) : '—'}</b><span>每個六星平均抽數（期望 ${expectedPerSix().toFixed(1)}）</span></div>
</div></div>
${S.last.length ? sec('這一次', `<div class="pulls">${S.last.map(p => `<div class="pull r${p.r}${p.up ? ' up' : ''}" title="${p.r} 星${p.r === 6 ? '・第 ' + p.at + ' 抽出' : ''}">${p.r}★</div>`).join('')}</div>`) : ''}
${S.log.length ? sec('六星紀錄', `<div class="tbl"><table><thead><tr><th class="num">#</th><th>結果</th><th class="num">墊了幾抽</th><th class="num">累計抽數</th></tr></thead><tbody>${S.log.slice().reverse().map((x, i) => `<tr><td class="num">${S.log.length - i}</td><td>${x.up ? '<span class="pill-ok">UP</span>' : '<span class="pill-bad">歪</span>'}</td><td class="num">${x.at}</td><td class="num">${x.total}</td></tr>`).join('')}</tbody></table></div>`) : ''}
<p class="small muted" style="margin-top:12px">模擬只是好玩：每一抽都是獨立的機率，不會因為之前的結果而改變（墊抽數除外）。真正的機率以遊戲內公示為準。</p>`;
  },
  mount(ctx, el) {
    const { store, D, now, setQ } = ctx;
    const sel = el.querySelector('#sim-b');
    sel.addEventListener('change', () => { store.set('sim', fresh()); setQ('b', sel.value); });
    el.querySelectorAll('[data-sim]').forEach(btn => btn.addEventListener('click', () => {
      let S = store.get('sim') || fresh();
      const seedEl = el.querySelector('#sim-seed'), seed = seedEl.value === '' ? null : Number(seedEl.value);
      if (btn.dataset.sim === 'reset' || seed !== S.seed) { S = fresh(); S.seed = seed; }
      if (btn.dataset.sim === 'reset') { store.set('sim', S); ctx.setQ('_', ''); return; }
      rng = S.seed == null ? Math.random : rngFrom(S.seed * 1000003 + S.step);
      const b = pickBanner(D, ctx.q.get('b'), now), ups = b ? (b.chars || []).filter(c => c.r === 6).length : 1;
      const upRate = ups >= 2 ? MODEL.upRate2 : MODEL.upRate;
      const run = n => {
        const res = simulate(n, { pity: S.pity, guaranteed: S.guaranteed, spark: S.spark, fresh: S.total === 0 }, rng, MODEL, upRate);
        res.pulls.forEach((p, i) => {
          if (p.r === 5) S.n5++;
          if (p.r === 6) { S.n6++; if (p.up) S.up++; else S.lost++; S.log.push({ up: p.up, at: p.at, total: S.total + i + 1 }); }
        });
        S.total += n; S.pity = res.state.pity; S.guaranteed = res.state.guaranteed; S.spark = res.state.spark; S.step++;
        return res.pulls;
      };
      if (btn.dataset.sim === 'up') {
        let got = [], guard = 0;
        while (guard++ < 30) { const p = run(10); got = got.concat(p); if (p.some(x => x.up)) break; }
        S.last = got.slice(-10);
      } else S.last = run(Number(btn.dataset.sim));
      if (S.log.length > 200) S.log = S.log.slice(-200);
      store.set('sim', S); ctx.setQ('_', '');
    }));
  },
};
