// 道具詳情：說明、取得方式、哪些角色會用到。
import { esc, enc, sec, empty, artUrl, itemImg } from '../lib/ui.js';

export default {
  game: true, needs: ['items', 'story'],
  render({ G, X, arg }) {
    const it = X.items.find(x => String(x.id) === arg);
    if (!it) return '';
    const users = [];
    Object.entries(G.heroes).forEach(([n, h]) => {
      let q = 0; h.insight.concat(h.reson).forEach(row => row.m.forEach(m => { if (String(m.g) === arg) q += m.q; }));
      if (q) users.push([n, q, h.r]);
    });
    users.sort((a, b) => b[1] - a[1]);
    const stages = it.src.filter(x => x.c != null), other = it.src.filter(x => x.c == null);
    // 關卡名稱對回主線關卡頁（「2-6（困難）「…」」取前面的編號）
    const ST = {}; X.story.chapters.forEach(c => c.s.forEach(s => { ST[s.no] = '#/story?ch=' + c.id + '&s=' + s.id; }));
    const stLink = t => { const m = /^([0-9A-Za-z]+-[0-9]+)/.exec(t || ''); return m && ST[m[1]] ? `<a href="${ST[m[1]]}">${esc(t)}</a>` : esc(t); };
    return `<div class="crumb small"><a href="#/items">道具圖鑑</a></div>
<header class="page-h itm-h"><div style="display:flex;gap:18px;align-items:center"><span class="itm-i big r${it.r}">${it.img ? `<img src="${itemImg(it)}" alt="" decoding="async">` : ''}</span><div><h1>${esc(it.n)}</h1><p>${it.r ? '<span class="stars">' + '★'.repeat(it.r) + '</span>' : ''}${it.mat ? '　<span class="tag">養成材料</span>' : ''}${it.st === 'cur' ? '　<span class="tag">貨幣</span>' : ''}</p></div></div></header>
<div class="card">${it.use ? `<p style="margin:0 0 10px">${esc(it.use)}</p>` : ''}${it.desc ? `<p class="flavor">${esc(it.desc)}</p>` : ''}</div>
${stages.length ? sec('掉落關卡', `<div class="tbl"><table><thead><tr><th>關卡</th><th class="num">活性</th><th class="num">掉落標記</th></tr></thead><tbody>${stages.map(x => `<tr><td>${stLink(x.t)}</td><td class="num">${x.c}</td><td class="num">${x.d != null ? '◆'.repeat(Math.min(3, x.d)) : ''}</td></tr>`).join('')}</tbody></table></div><p class="muted small">掉落標記越大越容易掉；實際機率未公開。</p>`, stages.length + ' 關') : ''}
${other.length ? sec('其他取得方式', `<div class="chs">${other.map(x => `<span class="ch">${esc(x.t)}</span>`).join('')}</div>`) : ''}
${users.length ? sec('會用到的角色', `<div class="users">${users.map(([n, q]) => `<a href="#/c/${enc(n)}?tab=grow">${artUrl(n, 'icon') ? `<img src="${artUrl(n, 'icon')}" alt="" loading="lazy">` : ''}<span>${esc(n)}</span><b>${q.toLocaleString()}</b></a>`).join('')}</div><p class="muted small">數量是洞悉三階加上共鳴全部升滿的總量。</p>`, users.length + ' 位') : ''}
${!stages.length && !other.length && !users.length ? empty('遊戲資料沒有寫這個道具的取得方式') : ''}`;
  },
};
