import { esc, head, sec } from '../lib/ui.js';

const SKINS = [['classic', '原版', '暖白紙張與黃銅色，最好讀'], ['literary', '文青版', '深藍 × 香檳金、襯線字、直角細框'], ['storm', '暴雨版', '永遠深色、冷藍訊號色、背景落雨']];
const THEMES = [['auto', '跟著系統'], ['light', '淺色'], ['dark', '深色']];
export default {
  render({ store, NAV, PAGES }) {
    const skin = store.get('skin') || 'classic', theme = store.get('theme') || 'auto', closed = store.get('navClosed') || [];
    return `${head('設定', '這些設定只存在這台裝置的瀏覽器裡。換裝置或清除資料前，可以先匯出備份。')}
${sec('顯示版本', `<div class="grid g3">${SKINS.map(([id, n, d]) => `<button type="button" class="card" data-skin="${id}" aria-pressed="${skin === id}" style="text-align:left;cursor:pointer;${skin === id ? 'border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)' : ''}"><b>${n}</b><div class="small muted">${d}</div></button>`).join('')}</div>`)}
${sec('深淺色', `<div class="seg" role="group" aria-label="深淺色">${THEMES.map(([id, n]) => `<button type="button" data-theme="${id}" aria-pressed="${theme === id}">${n}</button>`).join('')}</div><p class="small muted">暴雨版一律是深色。</p>`)}
${sec('遊戲圖片', `<p class="small muted">卡池、活動與衣著的圖片取自官網公告的官方圖床，角色頭像、卡面與立繪取自 GitHub 上的 Kornblume，本站都不另外存放。用行動網路想省流量，可以關掉。</p><label class="check"><input type="checkbox" id="imgs" ${store.get('imgs') === false ? '' : 'checked'}> 顯示官方配圖</label>`)}
${sec('側欄', `<p class="small muted">收起的群組只留標題（目前所在的頁面仍會顯示）。也可以直接點側欄的群組標題。</p><div class="filters">${NAV.map(([l]) => `<label class="check"><input type="checkbox" data-navc="${esc(l)}" ${closed.includes(l) ? '' : 'checked'}> ${esc(l)}</label>`).join('')}</div>`)}
${sec('備份與還原', `<p class="small muted">包含收藏、存雨滴規劃、抽卡模擬與以上設定。</p><div class="filters"><button class="btn" type="button" data-bk="export">匯出備份檔</button><label class="btn ghost" style="cursor:pointer">匯入備份檔<input type="file" accept="application/json,.json" data-bk="import" hidden></label><button class="btn ghost" type="button" data-bk="reset">清除本站的全部資料</button></div><p class="small" id="bk-msg" role="status"></p>`)}`;
  },
  mount(ctx, el) {
    const { store } = ctx, msg = el.querySelector('#bk-msg');
    const apply = () => ctx.applySkin();
    el.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => { ctx.applySkin(b.dataset.skin); ctx.setQ('_', ''); }));
    el.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => { ctx.applySkin(null, b.dataset.theme); ctx.setQ('_', ''); }));
    el.querySelector('#imgs').addEventListener('change', ev => { store.set('imgs', ev.target.checked); ctx.applySkin(); });
    el.querySelectorAll('[data-navc]').forEach(c => c.addEventListener('change', () => { const l = c.dataset.navc, s = (store.get('navClosed') || []).filter(x => x !== l); store.set('navClosed', c.checked ? s : s.concat(l)); ctx.setQ('_', ''); }));
    el.querySelector('[data-bk="export"]').addEventListener('click', () => {
      const blob = new Blob([store.exportAll()], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'r1999-center-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg.textContent = '已匯出。';
    });
    el.querySelector('[data-bk="import"]').addEventListener('change', ev => {
      const f = ev.target.files[0]; if (!f) return;
      f.text().then(t => { store.importAll(t); apply(); msg.textContent = '已匯入。'; ctx.setQ('_', ''); }).catch(e => { msg.textContent = '匯入失敗：' + e.message; });
    });
    el.querySelector('[data-bk="reset"]').addEventListener('click', () => { if (confirm('確定要清除本站存在這台裝置的全部資料？收藏與規劃都會消失。')) { store.reset(); apply(); ctx.setQ('_', ''); } });
  },
};
