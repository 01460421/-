import { esc, bannerCard, sec, head, empty } from '../lib/ui.js';
import { favRow } from './home.js';

export default {
  render({ D, now, store }) {
    const cs = store.favs('c').map(n => D.CHR[n]).filter(Boolean);
    const bs = store.favs('b').map(id => D.EVT[id]).filter(Boolean);
    return `${head('我的收藏', '<span class="lede">留一顆星，是替日後的自己折一個書角。</span>在角色或卡池旁邊按 ☆ 收藏。收藏只存在這台裝置，可以在<a href="#/settings">設定</a>匯出備份。')}
${sec('角色', cs.length ? `<div class="list">${cs.map(c => favRow(D, c, now)).join('')}</div>` : empty('還沒有收藏角色', '到<a href="#/chars">角色圖鑑</a>按 ☆。'), cs.length + ' 位')}
${sec('卡池', bs.length ? `<div class="grid g2">${bs.map(e => bannerCard(D, e, now, store)).join('')}</div>` : empty('還沒有收藏卡池', '到<a href="#/banners">卡池列表</a>按 ☆。'), bs.length + ' 個')}`;
  },
};
