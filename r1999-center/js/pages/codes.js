// 兌換碼：台服、日服、國際服目前可用的兌換碼。來源是巴哈姆特《重返未來：1999》板的兌換碼集中串，
// 由本站的伺服器每小時讀一次；同一個碼在多個伺服器都能用時，各伺服器都會列出並標記。
// 「已兌換」與「看過」只記在這台裝置。
import { esc, head, empty } from '../lib/ui.js';

const SV = [['tw', '台服', 'UTC+8'], ['jp', '日服', 'UTC+9'], ['gl', '國際服', 'UTC-5']];
const norm = s => s.toUpperCase().replace(/\s+/g, '');
let cache = null, cacheAt = 0;

export default {
  render(ctx) {
    const q = Object.fromEntries(ctx.q);
    const sv = SV.some(s => s[0] === q.sv) ? q.sv : 'tw';
    return `${head('兌換碼', '<span class="lede">兌換碼是官方偶爾遞來的一份薄禮；有期限，不等人。</span>台服、日服、國際服目前可用的兌換碼。點碼即可複製，兌換完勾「已兌換」，下次來就知道哪些是新的。兌換碼只能在對應的伺服器使用。')}
<nav class="tabs" role="tablist">${SV.map(([k, n]) => `<a role="tab" href="#/codes${k === 'tw' ? '' : '?sv=' + k}" aria-selected="${k === sv}">${n}</a>`).join('')}</nav>
<div id="cd-body"><div class="loading" role="status"><i></i>正在讀取兌換碼……</div></div>
<div class="card cd-how"><h3>兌換時的錯誤訊息</h3><p>「禮包碼已領取」＝還有效，但你已經領過；「禮包碼已過期」＝過期了；「服務不可用」＝碼打錯了，或是輸入了其他伺服器的碼。字母大小寫都可以，期限以該伺服器的時間為準。</p><p class="muted small">複製後，到遊戲的兌換碼畫面貼上。</p></div>`;
  },
  async mount(ctx, el) {
    const q = Object.fromEntries(ctx.q), store = ctx.store;
    const sv = SV.some(s => s[0] === q.sv) ? q.sv : 'tw';
    const body = el.querySelector('#cd-body');
    let data;
    try {
      if (!cache || Date.now() - cacheAt > 10 * 60e3) {
        try { const r = await fetch('/api/codes'); data = await r.json(); if (!r.ok || !Object.keys(data.servers || {}).length) throw new Error(data.error || r.status); }
        catch (e) { const r = await fetch('data/codes.json'); if (!r.ok) throw e; data = { ...(await r.json()), snapshot: true }; }
        cache = data; cacheAt = Date.now();
      }
      data = cache;
    } catch (e) {
      body.innerHTML = empty('暫時讀不到兌換碼', `來源沒有回應（${esc(e.message)}）。直接看<a href="https://forum.gamer.com.tw/C.php?bsn=75028&snA=2034" target="_blank" rel="noopener">巴哈姆特兌換碼集中串</a>。`);
      return;
    }
    if (!el.isConnected) return;
    const st = store.get('codes') || {}; st.done = st.done || {}; st.seen = st.seen || {};
    const list = (data.servers[sv] || []);
    const others = code => SV.filter(([k]) => k !== sv && (data.servers[k] || []).some(x => norm(x.code) === norm(code))).map(s => s[1]);
    const key = c => sv + ':' + norm(c);
    const firstVisit = !Object.keys(st.seen).some(k => k.startsWith(sv + ':'));
    const isNew = c => !firstVisit && !st.seen[key(c)];
    const nNew = list.filter(x => isNew(x.code)).length, nDone = list.filter(x => st.done[key(x.code)]).length;
    const [, name, tz] = SV.find(s => s[0] === sv);
    body.innerHTML = list.length ? `<p class="muted small">${name}目前列出 ${list.length} 個兌換碼${nNew ? `，其中 <b>${nNew} 個是你上次來之後新增的</b>` : ''}；你已兌換 ${nDone} 個。期限以 ${tz} 為準。${data.tested ? `來源最近一次把全部兌換碼實際試過，是 ${esc(data.tested)}。` : ''}</p>
<div class="cd-list">${list.map(x => { const d = !!st.done[key(x.code)], o = others(x.code); return `<div class="card cd${d ? ' done' : ''}">
<button type="button" class="cd-code" data-copy="${esc(x.code)}" aria-label="複製 ${esc(x.code)}"><b>${esc(x.code)}</b><span>複製</span></button>
<div class="cd-meta">${isNew(x.code) ? '<span class="tag new">新</span>' : ''}${x.date ? `<span class="muted small">更新 ${esc(x.date)}</span>` : '<span class="muted small">長期</span>'}${x.note ? `<span class="small">${esc(x.note)}</span>` : ''}${o.length ? `<span class="tag">也能用於${o.join('、')}</span>` : ''}</div>
<label class="cd-done"><input type="checkbox" data-done="${esc(x.code)}"${d ? ' checked' : ''}>已兌換</label></div>`; }).join('')}</div>
<p class="muted small">來源：<a href="${esc(data.source)}" target="_blank" rel="noopener">巴哈姆特《重返未來：1999》板・兌換碼集中串</a>（${esc(data.updated || '')}），${data.snapshot ? '來源暫時讀不到，以下是快照，' : ''}${data.snapshot ? '快照時間' : '最後讀取'} ${esc(new Date(data.fetched).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }))}。</p>`
      : empty(`${name}目前沒有列出的兌換碼`);
    // 標記為看過（下一次進來才不會再顯示「新」）
    list.forEach(x => { st.seen[key(x.code)] = st.seen[key(x.code)] || Date.now(); });
    store.set('codes', st);
    body.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const t = b.dataset.copy; try { await navigator.clipboard.writeText(t); } catch (e) { prompt('複製這個兌換碼：', t); return; }
      const s = b.querySelector('span'); s.textContent = '已複製'; setTimeout(() => { s.textContent = '複製'; }, 1500);
    }));
    body.querySelectorAll('[data-done]').forEach(c => c.addEventListener('change', () => {
      const k = key(c.dataset.done); if (c.checked) st.done[k] = Date.now(); else delete st.done[k];
      store.set('codes', st); c.closest('.cd').classList.toggle('done', c.checked);
    }));
  },
};
