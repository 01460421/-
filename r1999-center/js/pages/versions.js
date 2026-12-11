import { curVer } from '../lib/data.js';
import { ymd, daysBetween } from '../lib/time.js';
import { esc, enc, chip, head } from '../lib/ui.js';

export default {
  render({ D, now }) {
    const { cur } = curVer(D, now);
    const rows = D.vers.slice().reverse().map((v, i, arr) => {
      const nx = arr[i - 1], days = nx ? daysBetween(v.date, nx.date) : null, nc = (v.new && v.new.chars) || [], ev = D.events.filter(e => e.ver === v.id);
      return `<tr class="${v.id === cur.id ? 'cur' : ''}"><td class="nowrap"><a href="#/v/${enc(v.id)}"><b>${esc(v.id)}</b></a>${v.id === cur.id ? ' <span class="tag live">現在</span>' : ''}</td><td><a href="#/v/${enc(v.id)}">${esc(v.name)}</a>${v.tag ? `<div class="small muted">${esc(v.tag)}</div>` : ''}</td><td class="nowrap num">${ymd(v.date)}${v.guess ? '＊' : ''}</td><td class="num">${days != null ? days : '—'}</td><td><div class="chs" style="margin:0">${nc.map(([r, n]) => chip(D, n, '', r)).join('')}</div></td><td class="num">${ev.length}</td><td class="num">${ev.filter(e => e.kind === 'banner').length}</td></tr>`;
    }).join('');
    return `${head('版本總覽', '<span class="lede">自公測以來，一版一頁，疊成了這一本編年。</span>台版從公測到現在的每一個版本。開始日是更新維護的那一天；點版本看那一版整理好的全部內容。之後的版本請看<a href="#/forecast">版本預測</a>。')}
<div class="tbl"><table><thead><tr><th>版本</th><th>名稱</th><th>開始</th><th class="num">天數</th><th>新角色</th><th class="num">活動</th><th class="num">卡池</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="small muted" style="margin-top:8px">＊ 維護公告還沒貼出，日期取自版本活動一覽。公測版本沒有維護公告，新角色欄空白。</p>`;
  },
};
