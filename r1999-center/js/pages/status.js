import { esc, head, sec } from '../lib/ui.js';

export default {
  render({ D }) {
    const ageH = Math.round((Date.now() - Date.parse(D.meta.built.replace(' ', 'T') + ':00+08:00')) / 3600e3);
    return `${head('系統狀態', '資料的更新時間，以及即時公告服務是否正常。')}
<div class="grid g2">
<div class="card"><h3>整理好的資料</h3><dl class="dl" style="margin-top:8px"><dt>整理時間</dt><dd>${esc(D.meta.built)}（${ageH < 48 ? ageH + ' 小時前' : Math.round(ageH / 24) + ' 天前'}）</dd><dt>公告</dt><dd>${D.meta.posts} 則，最新 ${esc(D.meta.newest)}</dd><dt>內容</dt><dd>版本 ${D.vers.length}・活動 ${D.events.length}・卡池 ${D.banners.length}・角色 ${D.chars.length}・衣著 ${D.outfits.length}・禮包 ${D.packs.length}</dd></dl></div>
<div class="card"><h3>即時服務</h3><dl class="dl" style="margin-top:8px" id="svc"><dt>官網公告清單</dt><dd>檢查中…</dd><dt>本站後端</dt><dd>檢查中…</dd></dl></div>
</div>
${sec('還沒整理進來的官網公告', '<div id="fresh" class="small muted">檢查中…</div>')}`;
  },
  mount({ D }, el) {
    const t0 = performance.now();
    fetch('/api/status').then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))).then(j => {
      el.querySelector('#svc').innerHTML = `<dt>官網公告清單</dt><dd>${j.upstream && j.upstream.ok ? `<span class="pill-ok">正常</span>（${j.upstream.ms} ms，${j.upstream.items} 則）` : '<span class="pill-bad">連不上</span>'}</dd><dt>本站後端</dt><dd><span class="pill-ok">正常</span>（${Math.round(performance.now() - t0)} ms，版本 ${esc(j.version || '')}）</dd>`;
      const fresh = (j.latest || []).filter(p => !D.POST[p.slug]);
      el.querySelector('#fresh').innerHTML = fresh.length ? `<div class="list">${fresh.map(p => `<div class="row"><span class="d">${esc(p.date)}</span><span class="t"><a href="${esc(D.src(p.slug))}" target="_blank" rel="noopener"><b>${esc(p.title)}</b></a></span><span class="r"><span class="tag new">新</span></span></div>`).join('')}</div>` : '沒有：官網目前的公告都已經整理進資料。';
    }).catch(e => {
      el.querySelector('#svc').innerHTML = `<dt>本站後端</dt><dd><span class="pill-bad">無法連線</span>（${esc(e.message)}）；整理好的資料仍可正常使用。</dd>`;
      el.querySelector('#fresh').textContent = '無法檢查。';
    });
  },
};
