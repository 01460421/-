// 分享網址的入口：#/share?c=S1.xxxx → 解開、清理，進入「預覽」，再帶到手提箱。
// 預覽只存在這個分頁的 sessionStorage，不會覆蓋使用者自己的資料，要匯入得自己按。
import { esc } from '../lib/ui.js';
import * as B from '../lib/box.js';

export default {
  game: true,
  render() { return '<div class="loading" role="status"><i></i>正在打開分享的手提箱……</div>'; },
  async mount(ctx, el) {
    const { G, go } = ctx, q = Object.fromEntries(ctx.q);
    try {
      const p = await B.decode(q.c, G);
      if (!B.startPreview(p)) throw new Error('瀏覽器不允許暫存，無法進入預覽');
      location.replace('#/' + (q.to === 'teams' ? 'teams' : 'box'));
    } catch (e) {
      el.innerHTML = `<div class="empty"><b>這個分享網址打不開</b><p>網址不完整，多半是複製時被截斷了。請對方重新複製一次，或改用匯出圖片。</p><p><a href="#/box">回到我的手提箱</a></p></div>`;
    }
  },
};
