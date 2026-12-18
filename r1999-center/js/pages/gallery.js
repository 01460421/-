// 美術館：全部衣著卡面；點一張打開大圖（Live2D 背景＋卡面）。
import { esc, enc, head, empty, filterChip, aff, skinImg } from '../lib/ui.js';
import { AFF } from '../lib/data.js';

const kindOf = s => /初始/.test(s.des) ? 'base' : /進階|洞悉/.test(s.des) ? 'ins' : 'skin';
export default {
  game: true,
  render({ D, G, q, store }) {
    const cn = q.get('c') || '', a = q.get('a') || '', k = q.get('k') || '';
    const all = [];
    Object.entries(G.heroes).forEach(([n, h]) => h.skins.forEach(s => s.img && all.push({ n, h, s, k: kindOf(s), a: (D.CHR[n] && D.CHR[n].a) || h.aff })));
    const L = all.filter(x => (!cn || x.n === cn) && (!a || (x.a || '').includes(a)) && (!k || x.k === k));
    const names = Object.keys(G.heroes).filter(n => G.heroes[n].skins.some(s => s.img)).sort((x, y) => x.localeCompare(y, 'zh-Hant'));
    const K = [['', '全部'], ['skin', '衣著'], ['base', '初始'], ['ins', '洞悉後']];
    return `${head('美術館', `<span class="lede">衣著是另一種履歷；換一身行頭，便換了一段時光。</span>共 ${all.length} 張衣著卡面，來自遊戲拆包素材。點一張可以看大圖與 Live2D 背景。`)}${store.get('imgs') === false ? '<div class="card preview-bar" role="status"><b>遊戲圖片目前是關的</b><span class="muted small">這一頁全是圖片。</span><span class="count"><a class="btn" href="#/settings">到設定打開</a></span></div>' : ''}
<div class="filters"><select class="field" data-q="c" aria-label="角色"><option value="">全部角色</option>${names.map(n => `<option${n === cn ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${K.map(([v, l]) => filterChip('k', v, l, k)).join('')}<span class="count">${L.length} 張</span></div>
<div class="filters" role="group" aria-label="靈感">${filterChip('a', '', '全部靈感', a)}${AFF.map(x => filterChip('a', x, aff(x) + ' ' + x, a)).join('')}</div>
${L.length ? `<div class="museum">${L.map((x, i) => `<button type="button" class="frame a-${(x.a || 'x')[0]}" data-show="${i}"><img src="${skinImg(x.s.id)}" alt="${esc(x.n)}・${esc(x.s.name)}" loading="lazy" decoding="async"><span class="plate"><b>${esc(x.s.k === 'base' ? x.n : x.s.name)}</b><small>${esc(x.n)}${x.s.des && x.s.des !== x.s.name ? '・' + esc(x.s.des) : ''}</small></span></button>`).join('')}</div>` : empty('沒有符合的卡面')}
<dialog class="lightbox" aria-label="衣著大圖"><button type="button" class="lb-x" aria-label="關閉">×</button><div class="lb-stage"></div><div class="lb-cap"></div><div class="lb-nav"><button type="button" data-lb="-1" aria-label="上一張">‹</button><button type="button" data-lb="1" aria-label="下一張">›</button></div></dialog>
<p class="muted small">國服卡面，台版還沒上架的也在內。</p>`;
  },
  mount({ D, G, q }, view) {
    const items = [...view.querySelectorAll('.frame')], dlg = view.querySelector('.lightbox');
    if (!dlg) return;
    let cur = 0;
    const show = i => {
      cur = (i + items.length) % items.length;
      const b = items[cur], img = b.querySelector('img'), id = img.src.match(/(\d+)\.png$/)[1];
      dlg.querySelector('.lb-stage').innerHTML = `<img class="lb-bg" src="${skinImg(id, 'bg')}" alt=""><img class="lb-fg" src="${img.src}" alt="${esc(img.alt)}">`;
      dlg.querySelector('.lb-cap').innerHTML = b.querySelector('.plate').innerHTML + `<a href="#/c/${enc(b.querySelector('small').textContent.split('・')[0])}?tab=skin">角色頁</a>`;
      if (!dlg.open) dlg.showModal();
    };
    items.forEach((f, i) => f.addEventListener('click', () => show(i)));
    dlg.addEventListener('click', ev => {
      const n = ev.target.closest('[data-lb]'); if (n) { show(cur + +n.dataset.lb); return; }
      if (ev.target.closest('.lb-x') || ev.target === dlg || ev.target.closest('.lb-cap a')) dlg.close();
    });
    dlg.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight') show(cur + 1); if (ev.key === 'ArrowLeft') show(cur - 1); });
  },
};
